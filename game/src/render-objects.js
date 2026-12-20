// Scattered life on the ground: pine and round trees, farmhouses with
// red roofs, hay bales, sailboats, the town, and the 18 landmarks drawn
// as recognisable structures with name plates when close.
import { hash2 } from './random.js';
import { terrainHeight, isWater } from './terrain.js';
import { LANDMARKS } from './landmarks.js';

export function drawGroundObjects(ctx, camera, aircraft, time) {
  const cell = 47, range = 1350;
  const items = [];
  const x0 = Math.floor((aircraft.x - range) / cell), x1 = Math.floor((aircraft.x + range) / cell);
  const z0 = Math.floor((aircraft.z - range) / cell), z1 = Math.floor((aircraft.z + range) / cell);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const roll = hash2(gx, gz);
      if (roll > 0.93) continue;
      const wx = gx * cell + hash2(gx, gz + 500) * cell;
      const wz = gz * cell + hash2(gx + 500, gz) * cell;
      // Keep the home strip and its approach corridor clear of clutter.
      if (Math.abs(wx) < 95 && wz > -560 && wz < 680) continue;
      const wy = terrainHeight(wx, wz);
      const p = camera.project(wx, Math.max(wy, 0), wz);
      if (!p || p.depth < 45 || p.depth > 1500) continue;
      if (p.x < -90 || p.x > camera.w + 90) continue;
      items.push({ wx, wz, wy, p, roll });
    }
  }
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const it of items) {
    const s = it.p.scale;
    if (isWater(it.wx, it.wz)) { if (it.roll < 0.16) drawBoat(ctx, it.p, s, time); continue; }
    if (it.wy > 620) continue;
    if (it.roll < 0.34) drawTree(ctx, it.p, s, it.roll);
    else if (it.roll < 0.44) drawHouse(ctx, it.p, s, it.roll);
    else if (it.roll < 0.52) drawHayBale(ctx, it.p, s);
    else drawTree(ctx, it.p, s * 0.8, it.roll);
  }
  drawLandmarks(ctx, camera, time);
}
function drawTree(ctx, p, s, roll) {
  const h = Math.min(72, 16.5 * s), wdt = h * 0.62;
  // Ground shadow anchors the tree to the field.
  ctx.fillStyle = 'rgba(23,50,74,0.22)';
  ctx.beginPath();
  ctx.ellipse(p.x + wdt * 0.34, p.y + 2, wdt * 0.62, Math.max(2, h * 0.09), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(p.x - 1.6 * s * 0.4, p.y - h * 0.32, Math.max(2, 3 * s * 0.4), h * 0.32);
  if (roll < 0.18) { // pine, layered with shaded side and lit tips
    for (let i = 0; i < 3; i++) {
      const ty = p.y - h * (0.28 + i * 0.24), tw = wdt * (1 - i * 0.26);
      ctx.fillStyle = '#24543a';
      ctx.beginPath();
      ctx.moveTo(p.x - tw / 2, ty); ctx.lineTo(p.x, ty - h * 0.34); ctx.lineTo(p.x, ty);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#35855a';
      ctx.beginPath();
      ctx.moveTo(p.x, ty - h * 0.34); ctx.lineTo(p.x + tw / 2, ty); ctx.lineTo(p.x, ty);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(p.x - wdt * 0.09, p.y - h * 1.0);
    ctx.lineTo(p.x, p.y - h * 1.1);
    ctx.lineTo(p.x + wdt * 0.09, p.y - h * 1.0);
    ctx.closePath(); ctx.fill();
  } else { // round orchard tree
    ctx.fillStyle = roll < 0.26 ? '#3f9142' : '#57a639';
    ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.62, wdt * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(p.x - wdt * 0.18, p.y - h * 0.74, wdt * 0.26, 0, Math.PI * 2); ctx.fill();
    if (roll > 0.3) {
      ctx.fillStyle = '#ff5d47';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(p.x + (hash2(i, Math.floor(p.x)) - 0.5) * wdt * 0.7,
          p.y - h * 0.62 + (hash2(i, 9) - 0.5) * h * 0.4, Math.max(1.4, s * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
function drawHouse(ctx, p, s, roll) {
  const wdt = Math.min(92, 22 * s), h = wdt * 0.52;
  ctx.fillStyle = 'rgba(23,50,74,0.22)';
  ctx.beginPath();
  ctx.ellipse(p.x + wdt * 0.3, p.y + 2, wdt * 0.66, Math.max(2.4, h * 0.13), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = roll < 0.39 ? '#fff3dd' : '#ffe1b8';
  ctx.fillRect(p.x - wdt / 2, p.y - h, wdt, h);
  // Shaded side wall + chimney for a hint of 3D.
  ctx.fillStyle = 'rgba(160,110,70,0.4)';
  ctx.fillRect(p.x + wdt * 0.28, p.y - h, wdt * 0.22, h);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(p.x + wdt * 0.18, p.y - h - wdt * 0.3, wdt * 0.1, wdt * 0.2);
  ctx.fillStyle = roll < 0.39 ? '#c0392b' : '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(p.x - wdt * 0.58, p.y - h);
  ctx.lineTo(p.x, p.y - h - wdt * 0.34);
  ctx.lineTo(p.x + wdt * 0.58, p.y - h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  const win = Math.max(2, wdt * 0.13);
  ctx.fillRect(p.x - wdt * 0.32, p.y - h * 0.68, win, win);
  ctx.fillRect(p.x + wdt * 0.18, p.y - h * 0.68, win, win);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(p.x - win * 0.4, p.y - h * 0.52, win * 0.8, h * 0.52);
}
function drawHayBale(ctx, p, s) {
  const r = Math.min(20, 4.6 * s);
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.8, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b98a24'; ctx.lineWidth = Math.max(1, s * 0.3);
  ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.8, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.8, r * 0.3, 0, Math.PI * 2); ctx.stroke();
}
function drawBoat(ctx, p, s, time) {
  const wdt = Math.min(70, 17 * s);
  const bob = Math.sin(time * 1.6 + p.x) * 2;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - wdt * 0.95 + bob);
  ctx.lineTo(p.x, p.y - wdt * 0.14 + bob);
  ctx.lineTo(p.x + wdt * 0.42, p.y - wdt * 0.14 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath();
  ctx.moveTo(p.x - wdt * 0.5, p.y + bob);
  ctx.lineTo(p.x + wdt * 0.55, p.y + bob);
  ctx.lineTo(p.x + wdt * 0.38, p.y + wdt * 0.17 + bob);
  ctx.lineTo(p.x - wdt * 0.34, p.y + wdt * 0.17 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x - wdt * 0.9, p.y + wdt * 0.24); ctx.lineTo(p.x - wdt * 0.4, p.y + wdt * 0.2); ctx.stroke();
}
function drawLandmarks(ctx, camera, time) {
  for (const lm of LANDMARKS) {
    const ground = Math.max(0, terrainHeight(lm.x, lm.z));
    const p = camera.project(lm.x, ground, lm.z);
    if (!p || p.depth < 60 || p.depth > 1750) continue;
    if (p.x < -140 || p.x > camera.w + 140) continue;
    const s = p.scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    const u = Math.min(3.2, Math.max(0.35, s * 0.55));
    ctx.scale(u, u);
    if (lm.kind === 'lighthouse') {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : '#d93a2b';
        ctx.fillRect(-7 + i * 0.7, -14 * (i + 1), 14 - i * 1.4, 14);
      }
      ctx.fillStyle = '#17324a'; ctx.fillRect(-6, -80, 12, 10);
      ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, -75, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,217,122,0.28)';
      ctx.beginPath(); ctx.moveTo(0, -75);
      ctx.lineTo(Math.cos(time * 0.7) * 95, -75 + Math.sin(time * 0.7) * 26 - 9);
      ctx.lineTo(Math.cos(time * 0.7) * 95, -75 + Math.sin(time * 0.7) * 26 + 9);
      ctx.closePath(); ctx.fill();
    } else if (lm.kind === 'windmill') {
      ctx.fillStyle = '#f6e7c8';
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-6, -52); ctx.lineTo(6, -52); ctx.lineTo(11, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath(); ctx.moveTo(-8, -52); ctx.lineTo(0, -64); ctx.lineTo(8, -52); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff7e3'; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const a = time * 0.9 + i * Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(0, -56);
        ctx.lineTo(Math.cos(a) * 30, -56 + Math.sin(a) * 30); ctx.stroke();
      }
    } else if (lm.kind === 'town' || lm.kind === 'harbour') {
      for (let i = 0; i < 9; i++) {
        const hx = -52 + i * 13, hh = 15 + hash2(i, 3) * 17;
        ctx.fillStyle = ['#fff3dd', '#ffe1b8', '#ffd9c9'][i % 3];
        ctx.fillRect(hx, -hh, 11, hh);
        ctx.fillStyle = i % 2 ? '#c0392b' : '#8a5a33';
        ctx.beginPath(); ctx.moveTo(hx - 1.5, -hh); ctx.lineTo(hx + 5.5, -hh - 7); ctx.lineTo(hx + 12.5, -hh); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#f6e7c8'; ctx.fillRect(6, -58, 9, 58);
      ctx.fillStyle = '#17324a';
      ctx.beginPath(); ctx.moveTo(4, -58); ctx.lineTo(10.5, -76); ctx.lineTo(17, -58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(10.5, -50, 3, 0, Math.PI * 2); ctx.fill();
    } else if (lm.kind === 'dome') {
      ctx.fillStyle = '#fff3dd'; ctx.fillRect(-17, -16, 34, 16);
      ctx.fillStyle = '#c98a2b';
      ctx.beginPath(); ctx.arc(0, -16, 17, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#17324a'; ctx.fillRect(-2.5, -34, 5, 12);
    } else if (lm.kind === 'tower' || lm.kind === 'station') {
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-11, 0); ctx.lineTo(-5, -46); ctx.moveTo(11, 0); ctx.lineTo(5, -46);
      ctx.moveTo(-8, -22); ctx.lineTo(8, -22); ctx.stroke();
      ctx.fillStyle = '#c0392b'; ctx.fillRect(-11, -58, 22, 13);
      ctx.fillStyle = '#ffd97a'; ctx.fillRect(-7, -55, 14, 6);
    } else if (lm.kind === 'arch') {
      ctx.fillStyle = '#c75f33';
      ctx.beginPath();
      ctx.moveTo(-44, 0); ctx.lineTo(-38, -52); ctx.quadraticCurveTo(0, -74, 38, -52);
      ctx.lineTo(44, 0); ctx.lineTo(24, 0); ctx.quadraticCurveTo(18, -38, 0, -40);
      ctx.quadraticCurveTo(-18, -38, -24, 0); ctx.closePath(); ctx.fill();
    } else if (lm.kind === 'chapel' || lm.kind === 'cabin') {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-14, -24, 28, 24);
      ctx.fillStyle = '#17324a';
      ctx.beginPath(); ctx.moveTo(-17, -24); ctx.lineTo(0, -38); ctx.lineTo(17, -24); ctx.closePath(); ctx.fill();
      ctx.fillRect(-2, -50, 4, 13); ctx.fillRect(-6, -45, 12, 3.4);
    } else if (lm.kind === 'peak') {
      ctx.fillStyle = '#d93a2b';
      ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(20, -58); ctx.lineTo(0, -50); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#17324a'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -66); ctx.stroke();
    }
    ctx.restore();
    // Beacon pillar so a landmark reads from a course away, not only
    // when its structure is already big in frame.
    if (lm.kind !== 'runway' && p.depth > 320) {
      const top = camera.project(lm.x, ground + 330, lm.z);
      if (top) {
        const beam = ctx.createLinearGradient(0, top.y, 0, p.y);
        beam.addColorStop(0, 'rgba(255,217,122,0)');
        beam.addColorStop(1, 'rgba(255,217,122,0.4)');
        ctx.fillStyle = beam;
        const bw = Math.max(3, p.scale * 2.2);
        ctx.fillRect(p.x - bw / 2, top.y, bw, p.y - top.y);
        ctx.fillStyle = '#ffd97a';
        ctx.beginPath();
        ctx.arc(p.x, top.y, 3.6 + Math.sin(time * 3 + lm.x) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (p.depth < 1050 && lm.kind !== 'runway' && p.x > 110 && p.x < camera.w - 110) {
      ctx.font = '700 12px system-ui, sans-serif';
      const label = lm.name.toUpperCase();
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(23,50,74,0.78)';
      ctx.beginPath(); ctx.roundRect(p.x - tw / 2 - 7, p.y - 96 * Math.min(1.6, u) - 8, tw + 14, 19, 9); ctx.fill();
      ctx.fillStyle = '#fff7e3'; ctx.textAlign = 'center';
      ctx.fillText(label, p.x, p.y - 96 * Math.min(1.6, u) + 6);
      ctx.textAlign = 'left';
    }
  }
}
