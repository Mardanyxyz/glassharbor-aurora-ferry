// The night fjord in pseudo-3D: aurora curtains, layered snow mountains, ice water,
// pine shores, village lights, gold rings, lighthouses and the ice runway.
// Everything is drawn from the simulation state; there are no image assets.
import { VIEW, PALETTE } from "./config-sorties.js";

const W = VIEW.width;
const H = VIEW.height;
const CX = W / 2;

// Project a course point (lateral x in fjord widths, altitude feet, distance z)
// into screen space. Returns null behind the camera or beyond the far glow.
export function projectPoint(plane, x, altitude, z) {
  const distance = z - plane.z;
  if (distance < -80 || distance > 3000) return null;
  const scale = 520 / (Math.max(distance, -60) + 520);
  return {
    x: CX + (x - plane.x) * 560 * scale,
    y: VIEW.horizon + (plane.altitude - altitude) * 0.34 * scale + (1 - scale) * 34,
    scale, distance,
  };
}

function drawSky(ctx, course, plane, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 60);
  sky.addColorStop(0, "#030816");
  sky.addColorStop(0.42, "#0a1e42");
  sky.addColorStop(0.74, "#12456b");
  sky.addColorStop(1, "#c96f2e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  for (const star of course.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.4 + star.tw));
    ctx.globalAlpha = twinkle * 0.9;
    ctx.fillStyle = "#eaf6ff";
    ctx.beginPath();
    ctx.arc(((star.x + plane.heading / 720) % 1) * W, star.y * H, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with a cold halo, fixed over the far shore.
  const moonX = W * 0.772 - plane.x * 26;
  const halo = ctx.createRadialGradient(moonX, 66, 4, moonX, 66, 92);
  halo.addColorStop(0, "rgba(234,246,255,0.85)");
  halo.addColorStop(0.25, "rgba(186,230,253,0.28)");
  halo.addColorStop(1, "rgba(186,230,253,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 96, -30, 192, 192);
  ctx.fillStyle = "#f4fbff";
  ctx.beginPath(); ctx.arc(moonX, 66, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(148,197,232,0.5)";
  ctx.beginPath(); ctx.arc(moonX - 7, 59, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(moonX + 8, 74, 3.2, 0, Math.PI * 2); ctx.fill();
}

// Three aurora ribbons, each a sine curtain with a soft lower edge and ray streaks.
function drawAurora(ctx, plane, time, chargeGlow) {
  const ribbons = [
    { base: 34, amp: 26, colour: "45,212,191", alpha: 0.34, speed: 0.16 },
    { base: 66, amp: 34, colour: "94,234,212", alpha: 0.26, speed: -0.11 },
    { base: 104, amp: 24, colour: "167,139,250", alpha: 0.18, speed: 0.08 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const ribbon of ribbons) {
    const gradient = ctx.createLinearGradient(0, ribbon.base - 30, 0, ribbon.base + 130);
    gradient.addColorStop(0, `rgba(${ribbon.colour},0)`);
    gradient.addColorStop(0.45, `rgba(${ribbon.colour},${ribbon.alpha + chargeGlow * 0.16})`);
    gradient.addColorStop(1, `rgba(${ribbon.colour},0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = ribbon.base
        + Math.sin(x * 0.0042 + time * ribbon.speed + plane.x) * ribbon.amp
        + Math.sin(x * 0.011 - time * ribbon.speed * 1.7) * 11;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 32) {
      const y = ribbon.base + 118
        + Math.sin(x * 0.0042 + time * ribbon.speed + plane.x) * ribbon.amp * 1.25
        + Math.sin(x * 0.017 + time * 0.22) * 16;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    // Vertical rays inside the curtain.
    ctx.globalAlpha = 0.045 + chargeGlow * 0.05;
    ctx.strokeStyle = `rgba(${ribbon.colour},0.9)`;
    ctx.lineWidth = 9;
    for (let x = 30; x < W; x += 89) {
      const sway = Math.sin(x * 0.01 + time * 0.5) * 14;
      ctx.beginPath();
      ctx.moveTo(x + sway, ribbon.base + Math.sin(x * 0.0042 + time * ribbon.speed) * ribbon.amp);
      ctx.lineTo(x + sway * 1.7, ribbon.base + 104);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function mountainLayer(ctx, plane, baseY, height, colour, snowColour, parallax, seedPhase) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-60, baseY + 90);
  const peaks = [];
  for (let i = 0; i <= 14; i++) {
    const x = -60 + i * ((W + 120) / 14) - plane.x * parallax - ((plane.z * parallax * 0.012) % 96);
    const peakY = baseY - height * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.39 + seedPhase)));
    peaks.push({ x, y: peakY });
    ctx.lineTo(x, peakY);
    ctx.lineTo(x + 48, baseY - height * 0.22 * Math.abs(Math.cos(i * 1.71 + seedPhase)));
  }
  ctx.lineTo(W + 60, baseY + 90);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = snowColour;
  for (const peak of peaks) {
    ctx.beginPath();
    ctx.moveTo(peak.x - 17, peak.y + 24);
    ctx.lineTo(peak.x, peak.y);
    ctx.lineTo(peak.x + 17, peak.y + 24);
    ctx.lineTo(peak.x + 6, peak.y + 17);
    ctx.lineTo(peak.x - 2, peak.y + 25);
    ctx.lineTo(peak.x - 9, peak.y + 16);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFjord(ctx, course, plane, time) {
  const water = ctx.createLinearGradient(0, VIEW.horizon, 0, H);
  water.addColorStop(0, "#7c4a24");
  water.addColorStop(0.14, "#16456e");
  water.addColorStop(0.55, "#0a2c50");
  water.addColorStop(1, "#051a33");
  ctx.fillStyle = water;
  ctx.fillRect(0, VIEW.horizon + 26, W, H - VIEW.horizon);
  // The fjord itself: a lit wedge of ice water narrowing to the far shore,
  // so the terrain reads as a channel between shores, not a flat band.
  const channel = ctx.createLinearGradient(0, VIEW.horizon, 0, H);
  channel.addColorStop(0, "rgba(251,191,36,0.34)");
  channel.addColorStop(0.35, "rgba(56,189,248,0.20)");
  channel.addColorStop(1, "rgba(94,234,212,0.10)");
  ctx.fillStyle = channel;
  ctx.beginPath();
  ctx.moveTo(CX - 120 - plane.x * 60, VIEW.horizon + 28);
  ctx.lineTo(CX + 120 - plane.x * 60, VIEW.horizon + 28);
  ctx.lineTo(CX + 560 - plane.x * 260, H);
  ctx.lineTo(CX - 560 - plane.x * 260, H);
  ctx.closePath();
  ctx.fill();

  // Aurora and moonlight shimmering on the ice water.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) {
    const row = i / 46;
    const y = VIEW.horizon + 34 + row * row * 190;
    const wobble = Math.sin(time * 2.1 + i * 1.7) * (8 + row * 42);
    ctx.globalAlpha = 0.05 + row * 0.13;
    ctx.fillStyle = i % 3 === 0 ? "#5eead4" : "#bae6fd";
    ctx.fillRect(CX - 190 + wobble + (i % 5) * 76, y, 42 + row * 130, 2.2);
  }
  ctx.restore();

  // Ice floes sliding past under the ferry give the speed its read.
  for (const floe of course.iceFloes) {
    const wrappedZ = plane.z + (((floe.z - plane.z) % course.length) + course.length) % course.length;
    const p = projectPoint(plane, floe.x, 0, wrappedZ);
    if (!p || p.y > H + 30) continue;
    ctx.fillStyle = "rgba(207,238,255,0.78)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, floe.w * 560 * p.scale, Math.max(2, 26 * p.scale), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(125,211,252,0.5)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 3 * p.scale, floe.w * 500 * p.scale, Math.max(1.4, 17 * p.scale), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pine shores: dark triangles rushing past both edges.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const z = plane.z + i * 118 - (plane.z % 118);
      const p = projectPoint(plane, side * 1.14, 0, z);
      if (!p) continue;
      const treeH = 150 * p.scale;
      if (treeH < 5) continue;
      ctx.fillStyle = "#04182b";
      for (let tier = 0; tier < 3; tier++) {
        const wTier = (46 - tier * 11) * p.scale;
        const yTier = p.y - tier * treeH * 0.3;
        ctx.beginPath();
        ctx.moveTo(p.x - wTier, yTier);
        ctx.lineTo(p.x, yTier - treeH * 0.52);
        ctx.lineTo(p.x + wTier, yTier);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "rgba(234,246,255,0.75)";
      ctx.beginPath();
      ctx.moveTo(p.x - 7 * p.scale, p.y - treeH * 0.86);
      ctx.lineTo(p.x, p.y - treeH * 1.12);
      ctx.lineTo(p.x + 7 * p.scale, p.y - treeH * 0.86);
      ctx.closePath();
      ctx.fill();
    }
  }

  for (const light of course.villageLights) {
    const wrappedZ = plane.z + (((light.z - plane.z) % course.length) + course.length) % course.length;
    const p = projectPoint(plane, light.side * light.x, 26, wrappedZ);
    if (!p) continue;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.55 + 0.4 * Math.sin(time * 3 + light.warm * 20);
    ctx.fillStyle = light.warm > 0.4 ? "#fbbf24" : "#bae6fd";
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.1, 4.4 * p.scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCurtainGate(ctx, course, plane, time) {
  for (const curtain of course.curtains) {
    const p = projectPoint(plane, 0, 1500, curtain.zStart);
    if (!p || p.distance < 0) continue;
    const width = 980 * p.scale;
    const gradient = ctx.createLinearGradient(0, p.y - 190 * p.scale, 0, p.y + 150 * p.scale);
    gradient.addColorStop(0, "rgba(94,234,212,0)");
    gradient.addColorStop(0.5, `rgba(94,234,212,${0.16 + 0.1 * Math.sin(time * 2.4)})`);
    gradient.addColorStop(1, "rgba(167,139,250,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(CX - width / 2 - plane.x * 200 * p.scale, p.y - 190 * p.scale, width, 340 * p.scale);
  }
}

function drawCloudBands(ctx, course, plane) {
  for (const band of course.cloudBands) {
    const p = projectPoint(plane, 0, band.floor + 260, (band.zStart + band.zEnd) / 2);
    if (!p || p.distance < -200) continue;
    ctx.fillStyle = "rgba(203,225,245,0.30)";
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x + i * 150 * p.scale, p.y + Math.abs(i) * 7 * p.scale,
        170 * p.scale, 44 * p.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRing(ctx, ring, plane, time) {
  const p = projectPoint(plane, ring.x, ring.alt, ring.z);
  if (!p || p.distance < -30) return null;
  const rx = Math.max(7, 150 * p.scale);
  const ry = Math.max(5, 94 * p.scale);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(p.x, p.y, rx * 0.2, p.x, p.y, rx * 1.5);
  glow.addColorStop(0, "rgba(251,191,36,0.15)");
  glow.addColorStop(1, "rgba(251,191,36,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 1.5, ry * 1.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.lineWidth = Math.max(2.4, 11 * p.scale);
  ctx.strokeStyle = ring.taken ? "rgba(94,234,212,0.35)" : PALETTE.gold;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 22 * p.scale;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(1.4, 4.5 * p.scale);
  ctx.strokeStyle = "#fff7d6";
  ctx.setLineDash([16 * p.scale + 4, 11 * p.scale + 4]);
  ctx.lineDashOffset = -time * 90;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // Beacon lamps around the rim.
  for (let i = 0; i < 8; i++) {
    const a = ring.spin + time * 0.7 + (i * Math.PI) / 4;
    ctx.fillStyle = i % 2 ? "#5eead4" : "#fde68a";
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * rx, p.y + Math.sin(a) * ry, Math.max(1.6, 5.4 * p.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return p;
}

function drawLighthouse(ctx, light, plane, time) {
  const p = projectPoint(plane, light.x, 0, light.z);
  if (!p || p.distance < -40) return null;
  const towerH = 405 * p.scale;
  const towerW = 54 * p.scale;
  // Rock and reflection.
  ctx.fillStyle = "#0b2239";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 6 * p.scale, towerW * 1.9, 30 * p.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = light.lit ? 0.34 : 0.1;
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(p.x - 4 * p.scale, p.y + 12 * p.scale, 8 * p.scale, 90 * p.scale);
  ctx.restore();

  // Striped tower, wider at the base, with lit windows.
  for (let band = 0; band < 5; band++) {
    const y0 = p.y - (towerH * band) / 5;
    const y1 = p.y - (towerH * (band + 1)) / 5;
    const w0 = towerW * (1 - band * 0.09);
    const w1 = towerW * (1 - (band + 1) * 0.09);
    ctx.fillStyle = band % 2 ? "#e8f2fb" : "#c33d4e";
    ctx.beginPath();
    ctx.moveTo(p.x - w0 / 2, y0); ctx.lineTo(p.x + w0 / 2, y0);
    ctx.lineTo(p.x + w1 / 2, y1); ctx.lineTo(p.x - w1 / 2, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#fde68a";
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(p.x - 4 * p.scale, p.y - towerH * (0.24 + i * 0.24), 8 * p.scale, 11 * p.scale);
  }
  // Lamp room and roof.
  const lampY = p.y - towerH;
  ctx.fillStyle = "#10263f";
  ctx.fillRect(p.x - towerW * 0.42, lampY - 30 * p.scale, towerW * 0.84, 32 * p.scale);
  ctx.fillStyle = light.lit ? "#fff3b0" : "#334155";
  ctx.shadowColor = "#fbbf24";
  ctx.shadowBlur = light.lit ? 34 * p.scale : 0;
  ctx.beginPath(); ctx.arc(p.x, lampY - 14 * p.scale, 13 * p.scale, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#7f1d2d";
  ctx.beginPath();
  ctx.moveTo(p.x - towerW * 0.55, lampY - 30 * p.scale);
  ctx.lineTo(p.x, lampY - 62 * p.scale);
  ctx.lineTo(p.x + towerW * 0.55, lampY - 30 * p.scale);
  ctx.closePath(); ctx.fill();

  if (light.lit) {
    const sweep = Math.sin(time * 0.85 + light.beamAngle);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const dir of [1, -1]) {
      const beam = ctx.createLinearGradient(p.x, lampY, p.x + dir * 430 * p.scale, lampY + sweep * 60 * p.scale);
      beam.addColorStop(0, "rgba(253,230,138,0.55)");
      beam.addColorStop(1, "rgba(253,230,138,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(p.x, lampY - 14 * p.scale);
      ctx.lineTo(p.x + dir * 450 * p.scale, lampY + (sweep * 70 - 52) * p.scale);
      ctx.lineTo(p.x + dir * 450 * p.scale, lampY + (sweep * 70 + 52) * p.scale);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  } else if (Math.sin(time * 4.2) > 0.55) {
    ctx.fillStyle = PALETTE.danger;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(p.x, lampY - 66 * p.scale, Math.max(2, 5 * p.scale), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  return { x: p.x, y: lampY - 14 * p.scale, scale: p.scale, distance: p.distance };
}

function drawRunway(ctx, course, plane, time) {
  const near = projectPoint(plane, 0, 0, course.runwayZ);
  const far = projectPoint(plane, 0, 0, course.runwayZ + 760);
  if (!near || !far || near.distance > 2400) return;
  const halfNear = 0.4 * 560 * near.scale;
  const halfFar = 0.4 * 560 * far.scale;
  const ice = ctx.createLinearGradient(0, far.y, 0, near.y);
  ice.addColorStop(0, "#9fc7e8");
  ice.addColorStop(1, "#e6f4ff");
  ctx.fillStyle = ice;
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y);
  ctx.lineTo(far.x - halfFar, far.y);
  ctx.lineTo(far.x + halfFar, far.y);
  ctx.lineTo(near.x + halfNear, near.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(8,47,73,0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();
  // Approach light bar reaching toward the pilot, so the strip reads from far out.
  for (let i = 1; i <= 5; i++) {
    const p = projectPoint(plane, 0, 0, course.runwayZ - i * 110);
    if (!p || p.distance < 0) continue;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#fde68a";
    ctx.shadowColor = "#fbbf24";
    ctx.shadowBlur = 18 * p.scale;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, 7 * p.scale), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Centreline dashes and threshold stripes.
  ctx.fillStyle = "#f59e0b";
  for (let i = 0; i < 9; i++) {
    const z = course.runwayZ + 60 + i * 82;
    const p = projectPoint(plane, 0, 0, z);
    if (p) ctx.fillRect(p.x - 5 * p.scale, p.y - 3 * p.scale, 10 * p.scale, Math.max(2, 26 * p.scale));
  }
  ctx.fillStyle = "#ffffff";
  for (let i = -2; i <= 2; i++) {
    const p = projectPoint(plane, i * 0.11, 0, course.runwayZ + 26);
    if (p) ctx.fillRect(p.x - 9 * p.scale, p.y - 4 * p.scale, 18 * p.scale, Math.max(2, 34 * p.scale));
  }
  // Amber edge lights, chasing toward the threshold.
  for (let i = 0; i <= 10; i++) {
    for (const side of [-1, 1]) {
      const p = projectPoint(plane, side * 0.34, 0, course.runwayZ + i * 76);
      if (!p) continue;
      const chase = 0.45 + 0.55 * Math.abs(Math.sin(time * 5 - i * 0.8));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = chase;
      ctx.fillStyle = "#fbbf24";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 16 * p.scale;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 6 * p.scale), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

export function drawScene(ctx, course, plane, time, environment) {
  drawSky(ctx, course, plane, time);
  drawAurora(ctx, plane, time, environment.inCurtain ? 1 : plane.charge / 220);
  mountainLayer(ctx, plane, VIEW.horizon + 2, 126, "#1b4a73", "rgba(234,246,255,0.9)", 34, 1.3);
  mountainLayer(ctx, plane, VIEW.horizon + 30, 84, "#0d2f52", "rgba(207,238,255,0.85)", 72, 4.1);
  drawFjord(ctx, course, plane, time);
  drawCurtainGate(ctx, course, plane, time);
  drawCloudBands(ctx, course, plane);
  drawRunway(ctx, course, plane, time);

  // Far objects first so nearer rings and lighthouses overlap correctly.
  const drawable = [
    ...course.rings.filter((r) => !r.missed && !r.taken).map((r) => ({ z: r.z, draw: () => drawRing(ctx, r, plane, time) })),
    ...course.lighthouses.map((l) => ({ z: l.z, draw: () => drawLighthouse(ctx, l, plane, time) })),
  ].sort((a, b) => b.z - a.z);
  const projected = new Map();
  for (const item of drawable) {
    const point = item.draw();
    if (point) projected.set(item.z, point);
  }
  return projected;
}
