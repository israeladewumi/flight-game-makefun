// Charge trail + floating score popups. The trail is the game's rule
// drawn in the sky: gold motes while a dive is charging the gauge, teal
// while a climb spends it, so a still screenshot shows the dive/climb
// bargain as a ribbon behind the aircraft. Popups stamp each ring's
// value where it was earned instead of hiding it in the HUD corner.
export class ChargeTrail {
  constructor(capacity = 90) {
    this.capacity = capacity;
    this.points = [];
    this.sinceLast = 0;
  }
  record(aircraft, dt) {
    this.sinceLast += dt;
    if (this.sinceLast < 0.07) return;
    this.sinceLast = 0;
    this.points.push({
      x: aircraft.x, y: aircraft.y, z: aircraft.z,
      charging: aircraft.vSpeed < -1.5,
      charge: aircraft.charge,
    });
    if (this.points.length > this.capacity) this.points.shift();
  }
  seed(points) { this.points = points.slice(-this.capacity); }
  clear() { this.points = []; }
  draw(ctx, camera) {
    const projected = this.points
      .map((p) => ({ p, s: camera.project(p.x, p.y, p.z) }))
      .filter((e) => e.s && e.s.depth > 24);
    for (let i = 1; i < projected.length; i++) {
      const a = projected[i - 1], b = projected[i];
      const fade = i / projected.length;
      ctx.strokeStyle = b.p.charging
        ? `rgba(255,181,46,${0.22 + fade * 0.72})`
        : `rgba(46,230,168,${0.2 + fade * 0.68})`;
      ctx.lineWidth = 2.4 + fade * 7.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.s.x, a.s.y);
      ctx.lineTo(b.s.x, b.s.y);
      ctx.stroke();
      // Charge motes thicken as the gauge fills.
      if (i % 3 === 0 && b.p.charge > 55) {
        ctx.fillStyle = `rgba(255,217,122,${fade * 0.9})`;
        ctx.beginPath();
        ctx.arc(b.s.x, b.s.y, 1.8 + fade * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.lineCap = 'butt';
  }
}

export class ScorePopups {
  constructor() { this.items = []; }
  add(x, y, z, title, detail, colour = '#ffd97a') {
    this.items.push({ x, y, z, title, detail, colour, age: 0 });
    if (this.items.length > 4) this.items.shift();
  }
  update(dt) {
    for (const item of this.items) item.age += dt;
    this.items = this.items.filter((item) => item.age < 2.6);
  }
  draw(ctx, camera) {
    for (const item of this.items) {
      const p = camera.project(item.x, item.y + item.age * 14, item.z);
      if (!p || p.depth > 1500) continue;
      const alpha = Math.max(0, 1 - item.age / 2.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 27px system-ui, sans-serif';
      const tw = Math.max(ctx.measureText(item.title).width,
        ctx.measureText(item.detail).width * 0.62);
      ctx.fillStyle = 'rgba(13,34,52,0.82)';
      ctx.beginPath();
      ctx.roundRect(p.x - tw / 2 - 14, p.y - 34, tw + 28, 52, 12);
      ctx.fill();
      ctx.strokeStyle = item.colour;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = item.colour;
      ctx.fillText(item.title, p.x, p.y - 6);
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillStyle = '#fff7e3';
      ctx.fillText(item.detail, p.x, p.y + 12);
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }
}
