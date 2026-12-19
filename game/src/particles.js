// Screen-space particles: ring confetti, charge sparks, landing dust
// and speed streaks. Pure decoration, pooled and capped.
export class Particles {
  constructor() { this.items = []; }
  burst(x, y, colours, count = 46, speed = 300) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.items.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
        life: 0.9 + Math.random() * 0.7, age: 0,
        size: 3 + Math.random() * 5,
        colour: colours[i % colours.length],
        spin: Math.random() * 9,
      });
    }
    if (this.items.length > 420) this.items.splice(0, this.items.length - 420);
  }
  dust(x, y) { this.burst(x, y, ['#e8d9b0', '#cbb98a', '#ffffff'], 34, 190); }
  update(dt) {
    for (const p of this.items) {
      p.age += dt;
      p.vy += 420 * dt;
      p.vx *= (1 - dt * 1.6);
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.items = this.items.filter((p) => p.age < p.life);
  }
  draw(ctx) {
    for (const p of this.items) {
      const fade = 1 - p.age / p.life;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin * p.age * 4);
      ctx.globalAlpha = fade;
      ctx.fillStyle = p.colour;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
export function drawSpeedStreaks(ctx, w, h, speedKt, time) {
  if (speedKt < 128) return;
  const strength = Math.min(1, (speedKt - 128) / 62);
  ctx.strokeStyle = `rgba(255,255,255,${0.34 * strength})`;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.2;
    const r0 = 330 + ((time * 900 + i * 173) % 260);
    const len = 44 + strength * 70;
    const cx = w / 2, cy = h * 0.54;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.62);
    ctx.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 0.62);
    ctx.stroke();
  }
}
