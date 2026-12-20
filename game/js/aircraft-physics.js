// The ferry's flight model: throttle, bank-to-turn, stall, icing, fuel and hull.
// Speed answers the throttle and the dive; the wing answers the speed. No free lunch.
import { FLIGHT } from "./config-sorties.js";

export function createAircraft(sortie) {
  return {
    z: 0, x: 0, altitude: 980, speed: 104, heading: 352,
    bank: 0, pitch: 0, throttle: FLIGHT.cruiseThrottle,
    verticalSpeed: 0, fuel: sortie.fuel, icing: 0, charge: 18, hull: 100,
    gearDown: false, flaps: false, stalled: false, onGround: false,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const approach = (v, target, rate, dt) => v + clamp(target - v, -rate * dt, rate * dt);

export function updateAircraft(plane, stick, input, environment, dt) {
  const events = [];
  if (input.isDown("w")) plane.throttle = clamp(plane.throttle + dt * 0.55, 0, 1);
  if (input.isDown("s")) plane.throttle = clamp(plane.throttle - dt * 0.55, 0, 1);
  const boosting = input.isDown("shift") && plane.fuel > 1;
  const iceDrag = plane.icing / 100;

  // Bank rolls the heading and slides the ferry across the fjord; gusts shove it too.
  plane.bank = approach(plane.bank, stick.roll * (0.92 - iceDrag * 0.35), 2.6, dt);
  plane.pitch = approach(plane.pitch, stick.pitch, 2.2, dt);
  plane.heading = (plane.heading + plane.bank * 26 * dt + 360) % 360;
  plane.x = clamp(plane.x + (plane.bank * 0.34 + environment.windPush) * dt, -1.12, 1.12);

  // Energy: throttle and diving buy speed, climbing and ice spend it.
  const flapDrag = plane.flaps ? 9 : 0;
  const gearDrag = plane.gearDown ? 6 : 0;
  const targetSpeed = 34 + plane.throttle * 128 + (boosting ? 22 : 0)
    - plane.pitch * 26 - iceDrag * 30 - flapDrag - gearDrag;
  plane.speed = approach(plane.speed, clamp(targetSpeed, 24, FLIGHT.maxSpeed), 15, dt);
  plane.stalled = plane.speed < FLIGHT.minSpeed + iceDrag * 22;

  const lift = clamp((plane.speed - 38) / 70, 0, 1.25) * (1 - iceDrag * 0.55);
  const climbRate = plane.pitch * 1180 * lift - (plane.stalled ? 780 : 0)
    - iceDrag * 260 + (plane.flaps ? 130 : 0);
  plane.verticalSpeed = approach(plane.verticalSpeed, climbRate, 1500, dt);
  plane.altitude = clamp(plane.altitude + (plane.verticalSpeed / 60) * dt, 0, FLIGHT.maxAltitude);
  plane.z += plane.speed * 1.62 * dt;

  // Fuel burns with throttle; boost and de-ice burn it faster. Empty tanks glide.
  const burn = (0.34 + plane.throttle * 0.95 + (boosting ? 0.9 : 0) + (environment.deIcing ? 1.5 : 0)) * dt;
  plane.fuel = clamp(plane.fuel - burn, 0, 100);
  if (plane.fuel <= 0) plane.throttle = approach(plane.throttle, 0, 0.4, dt);

  // Icing grows in cold cloud, melts in warm low air, and de-ice strips it fast.
  if (environment.inCloud) plane.icing = clamp(plane.icing + dt * 7.5 * environment.icingRate, 0, 100);
  else if (plane.altitude < 720) plane.icing = clamp(plane.icing - dt * 6, 0, 100);
  else plane.icing = clamp(plane.icing - dt * 1.1, 0, 100);
  if (environment.deIcing) plane.icing = clamp(plane.icing - dt * 26, 0, 100);

  // Aurora light soaks into the wing-lamps while the ferry crosses a curtain.
  if (environment.inCurtain && plane.altitude > 520) {
    const before = plane.charge;
    plane.charge = clamp(plane.charge + dt * 17, 0, 100);
    if (Math.floor(before / 25) < Math.floor(plane.charge / 25)) events.push("chargeMilestone");
  }
  return events;
}

// Touchdown grading: gentle, slow, centred and gear-down reads as a landing;
// anything else reads as damage, and a hard arrival reads as a crash.
export function gradeTouchdown(plane) {
  const sink = -plane.verticalSpeed;
  if (!plane.gearDown) return { outcome: "crash", reason: "Belly landing — the gear was still up (G)." };
  if (Math.abs(plane.x) > 0.42) return { outcome: "crash", reason: "Off the ice strip, into the pressure ridges." };
  if (plane.speed > FLIGHT.landingMaxSpeed + 34) return { outcome: "crash", reason: "Far too fast — the ferry ran out of ice." };
  if (sink > FLIGHT.landingMaxSink + 420) return { outcome: "crash", reason: "Slammed down hard enough to break the spar." };
  let grade = "Firm arrival";
  let points = 400;
  if (sink < 190 && plane.speed < 78 && Math.abs(plane.x) < 0.16) { grade = "Feather landing"; points = 1200; }
  else if (sink < 330 && plane.speed < 90) { grade = "Smooth touchdown"; points = 800; }
  const damage = Math.max(0, Math.round((sink - 300) / 14) + Math.max(0, plane.speed - 92));
  return { outcome: "landed", grade, points, damage };
}
