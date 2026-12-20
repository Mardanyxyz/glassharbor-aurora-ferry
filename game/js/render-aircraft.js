// The aurora ferry from chase view: twin props, lit cabin windows, wing-lamps that
// brighten with aurora charge, frost creeping over the wings as icing builds.
export function drawAircraft(ctx, plane, time) {
  const cx = 640;
  const cy = 314 - plane.pitch * 26 + Math.sin(time * 2.2) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.94, 0.94);
  ctx.rotate(plane.bank * 0.52);

  // Wing-lamp glow grows with stored aurora light.
  if (plane.charge > 4) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(0, 0, 30, 0, 0, 330);
    glow.addColorStop(0, `rgba(94,234,212,${0.05 + plane.charge / 420})`);
    glow.addColorStop(1, "rgba(94,234,212,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-340, -190, 680, 380);
    ctx.restore();
  }

  // Main wing with dihedral, teal-and-cream livery, frost when iced.
  const wingGradient = ctx.createLinearGradient(-300, 0, 300, 0);
  wingGradient.addColorStop(0, "#0f766e");
  wingGradient.addColorStop(0.5, "#f3ead2");
  wingGradient.addColorStop(1, "#0f766e");
  ctx.fillStyle = wingGradient;
  ctx.beginPath();
  ctx.moveTo(-302, -34); ctx.lineTo(-64, 8); ctx.lineTo(64, 8); ctx.lineTo(302, -34);
  ctx.lineTo(296, -6); ctx.lineTo(70, 30); ctx.lineTo(-70, 30); ctx.lineTo(-296, -6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(4,32,44,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Wing stripes and rivet lines.
  ctx.strokeStyle = "rgba(180,83,9,0.8)";
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 236, -25);
    ctx.lineTo(side * 232, -2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(15,60,80,0.35)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side * 120, -4);
    ctx.lineTo(side * 282, -30);
    ctx.stroke();
    ctx.strokeStyle = "rgba(180,83,9,0.8)";
    ctx.lineWidth = 5;
  }
  if (plane.icing > 8) {
    ctx.fillStyle = `rgba(234,246,255,${Math.min(0.75, plane.icing / 130)})`;
    ctx.beginPath();
    ctx.moveTo(-302, -34); ctx.lineTo(-64, 8); ctx.lineTo(64, 8); ctx.lineTo(302, -34);
    ctx.lineTo(300, -24); ctx.lineTo(0, 16); ctx.lineTo(-300, -24);
    ctx.closePath(); ctx.fill();
  }
  // Flaps drop as dark trailing panels.
  if (plane.flaps) {
    ctx.fillStyle = "#134e4a";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 84, 26); ctx.lineTo(side * 238, 2);
      ctx.lineTo(side * 238, 20); ctx.lineTo(side * 84, 44);
      ctx.closePath(); ctx.fill();
    }
  }

  // Engine nacelles and spinning prop discs.
  for (const side of [-1, 1]) {
    const ex = side * 148;
    ctx.save();
    ctx.globalAlpha = 0.2 + plane.throttle * 0.24;
    ctx.fillStyle = "#dbeafe";
    ctx.beginPath(); ctx.ellipse(ex, -16, 17, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(226,246,255,0.65)";
    ctx.lineWidth = 3;
    const bladeAngle = time * (24 + plane.throttle * 46) * side;
    for (let blade = 0; blade < 3; blade++) {
      const a = bladeAngle + (blade * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(ex, -16);
      ctx.lineTo(ex + Math.sin(a) * 15, -16 + Math.cos(a) * 56);
      ctx.stroke();
    }
    const nacelle = ctx.createLinearGradient(ex - 24, 0, ex + 24, 0);
    nacelle.addColorStop(0, "#0b4f4a");
    nacelle.addColorStop(0.5, "#14b8a6");
    nacelle.addColorStop(1, "#083f3a");
    ctx.fillStyle = nacelle;
    ctx.beginPath();
    ctx.ellipse(ex, -8, 25, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(ex, -16, 7, 0, Math.PI * 2); ctx.fill();
  }

  // Fuselage: rounded hull, cheatline, lit cabin windows, cockpit glass.
  const hull = ctx.createLinearGradient(-58, 0, 58, 0);
  hull.addColorStop(0, "#8fb8cf");
  hull.addColorStop(0.32, "#fdf6e0");
  hull.addColorStop(0.62, "#e8ddba");
  hull.addColorStop(1, "#7ba7c2");
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.bezierCurveTo(46, -88, 60, -38, 56, 22);
  ctx.bezierCurveTo(52, 66, 30, 92, 0, 96);
  ctx.bezierCurveTo(-30, 92, -52, 66, -56, 22);
  ctx.bezierCurveTo(-60, -38, -46, -88, 0, -96);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(8,47,73,0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#0f766e";
  ctx.beginPath();
  ctx.moveTo(-56, 34); ctx.quadraticCurveTo(0, 52, 56, 34);
  ctx.lineTo(52, 58); ctx.quadraticCurveTo(0, 76, -52, 58);
  ctx.closePath(); ctx.fill();
  // Cockpit windows with instrument glow inside.
  ctx.fillStyle = "#0b2b47";
  ctx.beginPath();
  ctx.moveTo(-34, -72); ctx.quadraticCurveTo(0, -88, 34, -72);
  ctx.lineTo(28, -48); ctx.quadraticCurveTo(0, -58, -28, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(94,234,212,0.85)";
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * 12 - 3, -60 + Math.abs(i) * 2, 6, 4);
  ctx.fillStyle = "rgba(186,230,253,0.55)";
  ctx.beginPath();
  ctx.moveTo(-30, -70); ctx.lineTo(-8, -80); ctx.lineTo(-16, -54); ctx.lineTo(-27, -52);
  ctx.closePath(); ctx.fill();
  // Cabin windows, warm and lit.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = "#fde68a";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.ellipse(side * (40 - i * 2), -26 + i * 21, 6.5, 8.5, side * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.shadowBlur = 0;

  // Tail fin with the harbour-star emblem, plus stabilisers.
  ctx.fillStyle = "#0f766e";
  ctx.beginPath();
  ctx.moveTo(-9, 58); ctx.lineTo(0, -6); ctx.lineTo(9, 58); ctx.lineTo(4, 92); ctx.lineTo(-4, 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fbbf24";
  ctx.save();
  ctx.translate(0, 34);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 ? 5 : 13;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#115e59";
  ctx.beginPath();
  ctx.moveTo(-104, 74); ctx.lineTo(0, 60); ctx.lineTo(104, 74); ctx.lineTo(100, 88); ctx.lineTo(0, 78); ctx.lineTo(-100, 88);
  ctx.closePath(); ctx.fill();

  // Wingtip lamps: red port, green starboard, brightness follows aurora charge.
  const lampAlpha = 0.45 + plane.charge / 180;
  for (const [side, colour] of [[-1, "#fb7185"], [1, "#34d399"]]) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = lampAlpha;
    ctx.fillStyle = colour;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 26;
    ctx.beginPath(); ctx.arc(side * 300, -24, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // White tail strobe, double flash.
  if ((time * 1.4) % 1 < 0.07 || ((time * 1.4 + 0.14) % 1) < 0.07) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.arc(0, 94, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Landing gear with skis for the ice strip.
  if (plane.gearDown) {
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 34, 62);
      ctx.lineTo(side * 52, 104);
      ctx.stroke();
      ctx.fillStyle = "#b45309";
      ctx.beginPath();
      ctx.ellipse(side * 54, 110, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Exhaust shimmer and snow spray at low altitude.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.14 + plane.throttle * 0.16;
  ctx.fillStyle = "#bae6fd";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 148, 42 + Math.sin(time * 31 + side) * 4, 13, 30 + plane.throttle * 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}
