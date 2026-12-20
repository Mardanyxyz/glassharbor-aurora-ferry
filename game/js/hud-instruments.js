// Lit instruments over the chase view: compass ribbon, speed tape, altimeter dial,
// fuel / icing / aurora-charge / hull bars, mission checklist and warnings.
// Altitude, speed and heading stay big enough to read in a shrunk screenshot.
import { VIEW, PALETTE } from "./config-sorties.js";
import { projectPoint } from "./render-scene.js";
import { nextObjective } from "./aurora-world.js";

const W = VIEW.width;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size = 10, colour = PALETTE.dim, align = "left") {
  ctx.fillStyle = colour;
  ctx.font = `700 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function bigValue(ctx, text, x, y, size = 30, colour = "#ffffff", align = "left") {
  ctx.fillStyle = colour;
  ctx.font = `900 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.shadowColor = "rgba(56,189,248,0.8)";
  ctx.shadowBlur = 12;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

function drawCompassRibbon(ctx, plane) {
  const cx = W / 2;
  panel(ctx, cx - 190, 12, 380, 46);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - 186, 15, 372, 40, 9);
  ctx.clip();
  const points = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  for (let deg = -70; deg <= 70; deg += 5) {
    const heading = ((Math.round(plane.heading / 5) * 5 + deg) % 360 + 360) % 360;
    const x = cx + deg * 2.55;
    const major = heading % 45 === 0;
    ctx.strokeStyle = major ? PALETTE.goldSoft : "rgba(147,197,232,0.7)";
    ctx.lineWidth = major ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 46);
    ctx.lineTo(x, major ? 34 : 40);
    ctx.stroke();
    if (major) label(ctx, points[heading], x, 30, 14, heading === 0 ? PALETTE.gold : "#ffffff", "center");
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(cx - 8, 12); ctx.lineTo(cx + 8, 12); ctx.lineTo(cx, 24);
  ctx.closePath(); ctx.fill();
  bigValue(ctx, `${String(Math.round(plane.heading)).padStart(3, "0")}°`, cx + 158, 45, 20, PALETTE.goldSoft, "center");
}

function drawSpeedTape(ctx, plane) {
  panel(ctx, 16, 300, 150, 164);
  label(ctx, "SPEED · KT", 30, 326, 11);
  bigValue(ctx, `${Math.round(plane.speed)}`, 30, 368, 44, plane.stalled ? PALETTE.danger : "#ffffff");
  // Throttle lever bar with boost zone.
  label(ctx, "THROTTLE  W/S", 30, 394, 10);
  ctx.fillStyle = "rgba(147,197,232,0.25)";
  ctx.beginPath(); ctx.roundRect(30, 402, 122, 13, 6); ctx.fill();
  const throttleGradient = ctx.createLinearGradient(30, 0, 152, 0);
  throttleGradient.addColorStop(0, "#2dd4bf");
  throttleGradient.addColorStop(0.8, "#fbbf24");
  throttleGradient.addColorStop(1, "#fb7185");
  ctx.fillStyle = throttleGradient;
  ctx.beginPath(); ctx.roundRect(30, 402, Math.max(8, 122 * plane.throttle), 13, 6); ctx.fill();
  label(ctx, plane.flaps ? "FLAPS DOWN · F" : plane.gearDown ? "GEAR DOWN · G" : "CLEAN CONFIG", 30, 442, 10,
    plane.gearDown || plane.flaps ? PALETTE.aurora : PALETTE.dim);
  if (plane.stalled) label(ctx, "⚠ STALL — DIVE!", 30, 346, 13, PALETTE.danger);
}

function drawAltimeter(ctx, plane) {
  const cx = W - 92;
  const cy = 382;
  panel(ctx, W - 166, 300, 150, 164);
  label(ctx, "ALTITUDE · FT", W - 30, 326, 11, PALETTE.dim, "right");
  bigValue(ctx, `${Math.round(plane.altitude).toLocaleString("en-US")}`, W - 30, 368, 36, "#ffffff", "right");
  // Round dial: needle sweeps once per 1,000 ft, small needle per 10,000.
  ctx.strokeStyle = "rgba(147,197,232,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + 34, 30, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + 34 + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 30, cy + 34 + Math.sin(a) * 30);
    ctx.stroke();
  }
  const needle = ((plane.altitude % 1000) / 1000) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 34);
  ctx.lineTo(cx + Math.cos(needle) * 26, cy + 34 + Math.sin(needle) * 26);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(cx, cy + 34, 4, 0, Math.PI * 2); ctx.fill();
  const vs = Math.round(plane.verticalSpeed / 10) * 10;
  label(ctx, `${vs >= 0 ? "▲" : "▼"} ${Math.abs(vs)} FT/MIN`, W - 30, 442, 11,
    vs < -620 ? PALETTE.danger : PALETTE.aurora, "right");
}

function statusBar(ctx, x, y, w, title, value, colour, warnAt, invertWarn = false) {
  label(ctx, title, x, y, 10);
  label(ctx, `${Math.round(value)}%`, x + w, y, 11, "#ffffff", "right");
  ctx.fillStyle = "rgba(147,197,232,0.22)";
  ctx.beginPath(); ctx.roundRect(x, y + 6, w, 10, 5); ctx.fill();
  const danger = invertWarn ? value > warnAt : value < warnAt;
  ctx.fillStyle = danger ? PALETTE.danger : colour;
  if (value > 1) {
    ctx.beginPath(); ctx.roundRect(x, y + 6, Math.max(7, (w * Math.min(100, value)) / 100), 10, 5); ctx.fill();
  }
}

function drawStatusBars(ctx, plane, environment) {
  panel(ctx, W / 2 - 215, 404, 430, 66);
  statusBar(ctx, W / 2 - 198, 428, 186, "FUEL", plane.fuel, "#f59e0b", 22);
  statusBar(ctx, W / 2 + 12, 428, 186, environment.inCurtain ? "✦ AURORA CHARGE +" : "✦ AURORA CHARGE",
    plane.charge, "#2dd4bf", 34);
  statusBar(ctx, W / 2 - 198, 458, 186, "❄ ICING  (H = DE-ICE)", plane.icing, "#7dd3fc", 55, true);
  statusBar(ctx, W / 2 + 12, 458, 186, "♥ HULL", plane.hull, "#34d399", 35);
}

function drawMissionPanel(ctx, state, course, plane) {
  panel(ctx, 16, 12, 300, 108);
  label(ctx, `SORTIE ${state.sortie.name}`, 30, 36, 13, PALETTE.goldSoft);
  label(ctx, `◎ RINGS  ${state.ringsHit} / ${course.rings.length}`, 30, 60, 14, "#ffffff");
  label(ctx, `✦ LIGHTHOUSES  ${state.lightsLit} / ${course.lighthouses.length}`, 30, 82, 14, "#ffffff");
  const toRunway = Math.max(0, Math.round((course.runwayZ - plane.z) / 10) * 10);
  label(ctx, plane.z > course.runwayZ - 1500 ? `▸ ICE RUNWAY ${toRunway} M — GEAR G, SLOW, CENTRED`
    : `▸ RUNWAY ${toRunway} M AHEAD`, 30, 104, 11, plane.z > course.runwayZ - 1500 ? PALETTE.gold : PALETTE.dim);
}

function drawScorePanel(ctx, state) {
  panel(ctx, W - 246, 12, 230, 84);
  label(ctx, "SCORE", W - 30, 36, 11, PALETTE.dim, "right");
  bigValue(ctx, state.score.toLocaleString("en-US"), W - 30, 70, 32, PALETTE.goldSoft, "right");
  const minutes = Math.floor(state.time / 60);
  const seconds = Math.floor(state.time % 60);
  label(ctx, `COMBO ×${state.combo}   ·   ${minutes}:${String(seconds).padStart(2, "0")}`,
    W - 30, 90, 12, state.combo >= 3 ? PALETTE.aurora : PALETTE.dim, "right");
}

// Reticle, flight-path marker and an arrow that always points at the next objective.
function drawTargetGuide(ctx, course, plane, time) {
  const cx = W / 2;
  const cy = 238 - plane.pitch * 30;
  ctx.strokeStyle = "rgba(234,246,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 21, cy);
  ctx.moveTo(cx + 21, cy); ctx.lineTo(cx + 34, cy);
  ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 21);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();

  const objective = nextObjective(course, plane);
  const altitude = objective.kind === "lighthouse" ? 330 : objective.alt;
  const p = projectPoint(plane, objective.x, altitude, objective.z);
  if (!p) return;
  const dx = p.x - cx;
  const dy = p.y - cy;
  const distance = Math.hypot(dx, dy);
  const labelText = objective.kind === "ring" ? "◎ NEXT RING"
    : objective.kind === "lighthouse" ? (plane.charge >= 34 ? "✦ SPACE — RELIGHT!" : "✦ LIGHTHOUSE — CHARGE FIRST")
    : "▸ ICE RUNWAY";
  if (distance > 86) {
    const angle = Math.atan2(dy, dx);
    const ax = cx + Math.cos(angle) * 64;
    const ay = cy + Math.sin(angle) * 64;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const metres = Math.max(0, Math.round((objective.z - plane.z) / 10) * 10);
  ctx.fillStyle = "rgba(6,20,40,0.72)";
  ctx.beginPath();
  ctx.roundRect(cx - 118, 66, 236, 30, 15);
  ctx.fill();
  label(ctx, `${labelText} · ${metres} M`, cx, 86, 13,
    objective.kind === "lighthouse" && plane.charge >= 34 ? PALETTE.aurora : PALETTE.goldSoft, "center");
  void time;
}

function drawWarnings(ctx, plane, environment, time) {
  const warnings = [];
  if (plane.stalled) warnings.push("STALL — NOSE DOWN, ADD POWER");
  if (plane.icing > 62) warnings.push("SEVERE ICING — DIVE TO WARM AIR OR HOLD H");
  else if (environment.inCloud) warnings.push("ICING IN CLOUD — WINGS ARE FREEZING");
  if (plane.fuel < 16 && plane.fuel > 0) warnings.push("LOW FUEL — LAND SOON");
  if (plane.fuel <= 0) warnings.push("TANKS DRY — GLIDE TO THE ICE");
  if (environment.nearRunway && !plane.gearDown) warnings.push("RUNWAY CLOSE — GEAR DOWN (G)!");
  if (!warnings.length) return;
  if (Math.sin(time * 7) < -0.55) return; // blink, never a solid block
  ctx.fillStyle = "rgba(80,10,24,0.78)";
  ctx.strokeStyle = PALETTE.danger;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 250, 108, 500, 34, 17);
  ctx.fill();
  ctx.stroke();
  label(ctx, `⚠ ${warnings[0]}`, W / 2, 130, 15, "#ffe4e6", "center");
}

export function drawHud(ctx, state, course, plane, environment, time) {
  drawMissionPanel(ctx, state, course, plane);
  drawScorePanel(ctx, state);
  drawCompassRibbon(ctx, plane);
  drawTargetGuide(ctx, course, plane, time);
  drawWarnings(ctx, plane, environment, time);
  drawSpeedTape(ctx, plane);
  drawAltimeter(ctx, plane);
  drawStatusBars(ctx, plane, environment);
  if (state.messageTimer > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageTimer / 0.6);
    ctx.fillStyle = "rgba(6,20,40,0.78)";
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 330, 148, 660, 36, 18);
    ctx.fill();
    ctx.stroke();
    label(ctx, state.message, W / 2, 171, 15, "#ffffff", "center");
    ctx.globalAlpha = 1;
  }
}
