// Screen-space juice: snow streaks, aurora motes, ring bursts, spray and trauma shake.
// Effects sit on top of the simulation and never change its outcome.
export function createParticles() {
  const flakes = [];
  const bursts = [];
  let trauma = 0;
  let shakeX = 0;
  let shakeY = 0;

  for (let i = 0; i < 130; i++) {
    flakes.push({ x: Math.random(), y: Math.random(), z: 0.25 + Math.random() * 0.75, drift: Math.random() * 6.28 });
  }

  return {
    addTrauma(amount) { trauma = Math.min(1, trauma + amount); },
    burst(x, y, colour, count = 26, power = 260) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.3 + Math.random() * 0.7) * power;
        bursts.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
          life: 0.7 + Math.random() * 0.6, age: 0, colour, size: 2 + Math.random() * 3.4,
        });
      }
    },
    update(dt, speedFactor, windPush) {
      trauma = Math.max(0, trauma - dt * 1.7);
      const shake = trauma * trauma * 15;
      shakeX = (Math.random() * 2 - 1) * shake;
      shakeY = (Math.random() * 2 - 1) * shake * 0.7;
      for (const flake of flakes) {
        flake.y += dt * (0.05 + flake.z * 0.16) * (0.6 + speedFactor);
        flake.x += dt * (windPush * 0.05 * flake.z) + Math.sin(flake.drift += dt * 2) * dt * 0.012;
        if (flake.y > 1.02) { flake.y = -0.02; flake.x = Math.random(); }
        if (flake.x > 1.02) flake.x = -0.02;
        if (flake.x < -0.02) flake.x = 1.02;
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const p = bursts[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 190 * dt;
        p.vx *= 1 - dt * 1.6;
        if (p.age >= p.life) bursts.splice(i, 1);
      }
    },
    drawSnow(ctx, width, height) {
      ctx.save();
      for (const flake of flakes) {
        ctx.globalAlpha = 0.16 + flake.z * 0.5;
        ctx.fillStyle = "#eaf6ff";
        const r = 0.7 + flake.z * 1.9;
        ctx.beginPath();
        ctx.ellipse(flake.x * width, flake.y * height, r * 2.4, r * 0.75, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    drawBursts(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of bursts) {
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    get shakeX() { return shakeX; },
    get shakeY() { return shakeY; },
  };
}
