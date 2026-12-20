// Glassharbor main loop: title, three sorties, pause, landing and crash verdicts,
// plus deterministic screenshot presets (?shot=cover|aurora|lighthouse|landing).
import { VIEW, SORTIES } from "./config-sorties.js";
import { seedFromText } from "./seeded-rng.js";
import { createInput, readStickDemand } from "./input-controls.js";
import { createAudio } from "./audio-synth.js";
import { createParticles } from "./particles-juice.js";
import { buildCourse, insideCurtain, insideCloud } from "./aurora-world.js";
import { createAircraft, updateAircraft, gradeTouchdown } from "./aircraft-physics.js";
import { createSortieState, updateObjectives, updateWind, sortieStars, say } from "./missions-sorties.js";
import { drawScene, projectPoint } from "./render-scene.js";
import { drawAircraft } from "./render-aircraft.js";
import { drawHud } from "./hud-instruments.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const titleCard = document.getElementById("title-card");
const endCard = document.getElementById("end-card");
const pauseCard = document.getElementById("pause-card");
const input = createInput(canvas);
const audio = createAudio();
const particles = createParticles();

const params = new URLSearchParams(location.search);
const seed = params.get("seed") ? Number(params.get("seed")) : seedFromText("glassharbor-aurora-ferry");
const shotName = params.get("shot");

let mode = "title"; // title | flying | paused | ended
let sortieIndex = 0;
let course = null;
let plane = null;
let state = null;
let time = 0;
let lastTimestamp = performance.now();
let scrapeCooldown = 0;
let warningCooldown = 0;

function setupSortie(index) {
  sortieIndex = index;
  const sortie = SORTIES[index];
  course = buildCourse(sortie, seed + index * 7919);
  plane = createAircraft(sortie);
  state = createSortieState(sortie);
  document.querySelectorAll(".sortie").forEach((button) => {
    button.classList.toggle("selected", Number(button.dataset.sortie) === index);
  });
}

function startSortie(index) {
  setupSortie(index);
  mode = "flying";
  titleCard.classList.add("hidden");
  endCard.classList.add("hidden");
  pauseCard.classList.add("hidden");
  audio.unlock();
  audio.click();
  say(state, `${state.sortie.name} — ${state.sortie.brief}`, 6);
}

// Screenshot presets pose the real simulation mid-sortie; the same code draws them.
function applyShotPreset(name) {
  setupSortie(name === "landing" ? 1 : 0);
  mode = "flying";
  titleCard.classList.add("hidden");
  state.score = 2450;
  state.combo = 3;
  state.bestCombo = 4;
  state.time = 96;
  plane.charge = 78;
  plane.fuel = 71;
  if (name === "cover") {
    const ring = course.rings[2];
    course.rings[0].taken = true;
    course.rings[1].taken = true;
    for (const light of course.lighthouses) {
      if (light.z < ring.z + 320) { light.lit = true; state.lightsLit += 1; }
    }
    plane.z = ring.z - 470;
    plane.x = ring.x - 0.16;
    plane.altitude = ring.alt + 70;
    plane.speed = 118;
    plane.bank = 0.22;
    plane.heading = 14;
    state.ringsHit = 2;
    say(state, "Gold ring ahead — thread it, then relight the lighthouse ✦", 99);
  } else if (name === "aurora") {
    const light = course.lighthouses[0];
    for (const ring of course.rings) if (ring.z < light.z - 700) ring.taken = true;
    plane.z = light.z - 760;
    plane.x = light.x * 0.4;
    plane.altitude = 1520;
    plane.speed = 112;
    plane.bank = -0.34;
    plane.heading = 338;
    plane.charge = 64;
    state.ringsHit = 2;
    say(state, "Inside the aurora curtain — wing-lamps charging ✦✦✦", 99);
  } else if (name === "lighthouse") {
    const light = course.lighthouses[0];
    for (const ring of course.rings) if (ring.z < light.z + 200) ring.taken = true;
    plane.z = light.z - 430;
    plane.x = light.x * 0.55;
    plane.altitude = 840;
    plane.speed = 104;
    plane.bank = 0.3;
    plane.heading = 24;
    plane.charge = 92;
    state.ringsHit = 3;
    say(state, "Dark lighthouse in reach — SPACE releases the aurora light!", 99);
  } else if (name === "landing") {
    for (const ring of course.rings) ring.taken = true;
    for (const light of course.lighthouses) light.lit = true;
    state.ringsHit = course.rings.length;
    state.lightsLit = course.lighthouses.length;
    state.score = 6850;
    plane.z = course.runwayZ - 400;
    plane.x = 0.04;
    plane.altitude = 215;
    plane.speed = 78;
    plane.throttle = 0.34;
    plane.pitch = -0.22;
    plane.verticalSpeed = -280;
    plane.gearDown = true;
    plane.flaps = true;
    plane.heading = 4;
    plane.fuel = 38;
    say(state, "Final approach — gear down, flaps set, feather her onto the ice", 99);
  }
}

function finishSortie(landed, title, detail, bonus = 0) {
  mode = "ended";
  state.finished = true;
  state.score += bonus;
  const stars = sortieStars(state, course, landed);
  document.getElementById("end-eyebrow").textContent =
    landed ? `${state.sortie.name} COMPLETE · ${"★".repeat(stars)}${"☆".repeat(3 - stars)}` : `${state.sortie.name} LOST`;
  document.getElementById("end-title").textContent = title;
  document.getElementById("end-detail").textContent = detail;
  document.getElementById("end-stats").innerHTML = [
    [state.score.toLocaleString("en-US"), "SCORE"],
    [`${state.ringsHit}/${course.rings.length}`, "RINGS"],
    [`${state.lightsLit}/${course.lighthouses.length}`, "LIGHTHOUSES"],
    [`×${state.bestCombo}`, "BEST COMBO"],
    [`${Math.round(plane.fuel)}%`, "FUEL LEFT"],
  ].map(([value, labelText]) => `<div><b>${value}</b><span>${labelText}</span></div>`).join("");
  document.getElementById("next-button").style.display =
    landed && sortieIndex < SORTIES.length - 1 ? "" : "none";
  endCard.classList.remove("hidden");
  if (landed) audio.lighthouseChord(); else audio.crash();
}

function handleGroundContact() {
  const onRunway = plane.z >= course.runwayZ - 60 && plane.z <= course.runwayZ + 780;
  if (!onRunway) {
    particles.addTrauma(1);
    finishSortie(false, "Down on the dark ice",
      plane.z < course.runwayZ
        ? "The ferry touched down far from the strip and slewed into a pressure ridge. The harbour lights stay dark tonight."
        : "You overshot the ice strip and ran into the far shore. Come in slower, gear down, centred.");
    return;
  }
  const touchdown = gradeTouchdown(plane);
  if (touchdown.outcome === "crash") {
    particles.addTrauma(1);
    finishSortie(false, "A landing that wasn't", touchdown.reason);
    return;
  }
  plane.hull = Math.max(0, plane.hull - touchdown.damage);
  particles.addTrauma(0.35);
  particles.burst(VIEW.width / 2, 438, "#eaf6ff", 34, 300);
  audio.touchdown();
  const allLit = state.lightsLit === course.lighthouses.length;
  finishSortie(true,
    allLit ? "The harbour lights again" : "Home, with dark water behind you",
    `${touchdown.grade} (+${touchdown.points}). ${state.lightsLit} of ${course.lighthouses.length} lighthouses relit, ` +
    `${state.ringsHit} of ${course.rings.length} rings threaded, hull at ${Math.round(plane.hull)}%.`,
    touchdown.points + Math.round(plane.fuel) * 6 + Math.round(plane.hull) * 4);
}

function updateFlying(dt) {
  const stick = readStickDemand(input);
  if (input.wasTapped("g")) { plane.gearDown = !plane.gearDown; say(state, plane.gearDown ? "Gear down — skis locked for the ice." : "Gear up — cleaner, faster."); audio.click(); }
  if (input.wasTapped("f")) { plane.flaps = !plane.flaps; say(state, plane.flaps ? "Flaps down — slower, floatier, draggier." : "Flaps up."); audio.click(); }
  const deIcing = input.isDown("h") && plane.icing > 1 && plane.fuel > 1;
  const environment = {
    inCurtain: insideCurtain(course, plane.z),
    inCloud: insideCloud(course, plane.z, plane.altitude),
    icingRate: state.sortie.icingRate,
    deIcing,
    windPush: updateWind(state, dt),
    nearRunway: plane.z > course.runwayZ - 1500,
  };
  const physicsEvents = updateAircraft(plane, stick, input, environment, dt);
  if (physicsEvents.includes("chargeMilestone")) audio.chargeTick();

  for (const event of updateObjectives(state, course, plane, input, dt)) {
    if (event.type === "ring") {
      audio.ringChime(state.combo);
      const p = projectPoint(plane, event.ring.x, event.ring.alt, event.ring.z);
      if (p) particles.burst(p.x, p.y, event.perfect ? "#fde68a" : "#fbbf24", event.perfect ? 42 : 28, 320);
    } else if (event.type === "lighthouse") {
      audio.lighthouseChord();
      const p = projectPoint(plane, event.light.x, 330, event.light.z);
      if (p) particles.burst(p.x, p.y, "#fde68a", 54, 380);
      particles.addTrauma(0.14);
    } else if (event.type === "dim" || event.type === "missed") {
      audio.warningBeep();
    }
  }

  // Scraping the pine shores at low altitude tears the hull.
  scrapeCooldown = Math.max(0, scrapeCooldown - dt);
  if (Math.abs(plane.x) > 1.02 && plane.altitude < 760 && scrapeCooldown <= 0) {
    plane.hull = Math.max(0, plane.hull - 9);
    plane.x = Math.sign(plane.x) * 0.98;
    scrapeCooldown = 1.1;
    particles.addTrauma(0.55);
    say(state, "Wingtip through the pines! Hull torn — climb or centre up.");
    audio.crash();
    if (plane.hull <= 0) {
      finishSortie(false, "Broken against the shore", "The ferry came apart in the pines. The aurora watched, indifferent and beautiful.");
      return environment;
    }
  }

  warningCooldown = Math.max(0, warningCooldown - dt);
  if ((plane.stalled || plane.icing > 78) && warningCooldown <= 0) {
    audio.warningBeep();
    warningCooldown = 1.4;
  }
  if (plane.altitude <= 2) handleGroundContact();
  else if (plane.z > course.length + 500) {
    finishSortie(false, "Past the end of the fjord", "The strip slid by underneath and the night ran out of harbour. Turn the approach into a landing next time.");
  }
  audio.updateEngine(plane.throttle, plane.speed, mode === "flying");
  return environment;
}

function draw(environment) {
  ctx.save();
  ctx.translate(particles.shakeX, particles.shakeY);
  drawScene(ctx, course, plane, time, environment);
  drawAircraft(ctx, plane, time);
  particles.drawSnow(ctx, VIEW.width, VIEW.height);
  particles.drawBursts(ctx);
  ctx.restore();
  if (mode !== "title") drawHud(ctx, state, course, plane, environment, time);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  time += dt;
  let environment = {
    inCurtain: insideCurtain(course, plane.z),
    inCloud: insideCloud(course, plane.z, plane.altitude),
    nearRunway: plane.z > course.runwayZ - 1500,
  };

  if (input.wasTapped("m")) { const muted = audio.toggleMute(); if (state) say(state, muted ? "Sound muted." : "Sound on."); }
  if (mode === "title") {
    plane.z += dt * 46; // slow cinematic drift behind the title card
    plane.bank = Math.sin(time * 0.4) * 0.16;
    if (plane.z > course.length - 900) plane.z = 0;
    if (input.wasTapped("1")) setupSortie(0);
    if (input.wasTapped("2")) setupSortie(1);
    if (input.wasTapped("3")) setupSortie(2);
    if (input.wasTapped("enter", " ")) startSortie(sortieIndex);
  } else if (mode === "flying") {
    if (input.wasTapped("p")) { mode = "paused"; pauseCard.classList.remove("hidden"); }
    else if (input.wasTapped("r")) startSortie(sortieIndex);
    else if (!shotName) environment = updateFlying(dt);
  } else if (mode === "paused") {
    if (input.wasTapped("p", "enter")) { mode = "flying"; pauseCard.classList.add("hidden"); }
    if (input.wasTapped("r")) startSortie(sortieIndex);
  } else if (mode === "ended") {
    if (input.wasTapped("r")) startSortie(sortieIndex);
    else if (input.wasTapped("enter") && sortieIndex < SORTIES.length - 1) startSortie(sortieIndex + 1);
  }

  particles.update(dt, plane.speed / 170, environment.windPush || 0);
  draw(environment);
  input.endFrame();
  requestAnimationFrame(frame);
}

document.querySelectorAll(".sortie").forEach((button) => {
  button.addEventListener("click", () => { setupSortie(Number(button.dataset.sortie)); audio.unlock(); audio.click(); });
});
document.getElementById("start-button").addEventListener("click", () => startSortie(sortieIndex));
document.getElementById("again-button").addEventListener("click", () => startSortie(sortieIndex));
document.getElementById("next-button").addEventListener("click", () => startSortie(Math.min(SORTIES.length - 1, sortieIndex + 1)));

setupSortie(0);
if (shotName) applyShotPreset(shotName);
requestAnimationFrame(frame);
