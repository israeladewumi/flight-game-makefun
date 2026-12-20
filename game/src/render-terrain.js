// Terrain mesh: camera-space rows of quads sampled from the height and
// land-cover functions, drawn far to near with distance fog. Patchwork
// fields, the winding river, turquoise sea, mesa bands and snow all come
// from terrain.js so what you see is what the altimeter measures. The
// mesh is dense and every facet is slope-shaded on both axes with a
// deterministic per-quad tint jitter, near quads get furrow/contour
// strokes and snow facets get sparkle, so the ground reads as textured
// country rather than flat polygons.
import { terrainHeight, landColour } from './terrain.js';
import { hash2 } from './random.js';
import { mixColour } from './camera.js';

const ROW_DEPTHS = [16, 28, 42, 60, 82, 108, 140, 178, 222, 274, 334, 402, 478,
  562, 656, 760, 874, 998, 1132, 1276, 1430, 1594, 1768];
export function drawTerrain(ctx, camera) {
  const sinH = Math.sin(camera.heading), cosH = Math.cos(camera.heading);
  const rows = ROW_DEPTHS.map((depth) => {
    const step = Math.max(21, depth * 0.058);
    const cols = [];
    for (let c = -27; c <= 27; c++) {
      const right = c * step;
      const wx = camera.x + sinH * depth + cosH * right;
      const wz = camera.z + cosH * depth - sinH * right;
      const wy = terrainHeight(wx, wz);
      const p = camera.project(wx, wy, wz);
      if (p) p.y = Math.max(p.y, camera.h * 0.345); // sky band always survives
      cols.push({ wx, wz, wy, p });
    }
    return { depth, cols };
  });
  for (let r = rows.length - 2; r >= 0; r--) {
    const far = rows[r + 1], near = rows[r];
    for (let c = 0; c < near.cols.length - 1; c++) {
      const a = near.cols[c], b = near.cols[c + 1];
      const d = far.cols[c], e = far.cols[c + 1];
      if (!a.p || !b.p || !d.p || !e.p) continue;
      const cx = (a.wx + e.wx) / 2, cz = (a.wz + e.wz) / 2;
      const ch = (a.wy + b.wy + d.wy + e.wy) / 4;
      const base = landColour(cx, cz, ch);
      // Slope shading on both axes: sun from the south-east, so facets
      // falling away east or north sit in blue shadow.
      const slopeX = (b.wy - a.wy + e.wy - d.wy) / 2;
      const slopeZ = (d.wy - a.wy + e.wy - b.wy) / 2;
      let shade = Math.max(-0.3, Math.min(0.3, slopeX * 0.005 - slopeZ * 0.0022));
      // Deterministic tint jitter breaks up big flat colour fields,
      // strongest on snow and rock where facets used to read chunky.
      const jitter = (hash2(Math.floor(cx / 46), Math.floor(cz / 46)) - 0.5)
        * (ch > 520 ? 0.44 : 0.13);
      shade += jitter;
      const fog = camera.fogMix(far.depth) * 0.82;
      const baseHex = base.startsWith('#') ? base : '#7ec850';
      const shadeColour = (extra) => {
        const sh = shade + extra;
        return mixColour(baseHex, sh > 0 ? '#ffffff' : '#17324a',
          Math.min(0.92, Math.abs(sh) * (1 - fog) + fog));
      };
      // Split every quad on its diagonal with opposed shading: the two
      // triangles catch the sun differently, so slopes read as modelled
      // relief instead of flat low-poly facets.
      const lift = Math.max(-0.16, Math.min(0.16, (e.wy - a.wy) * 0.0022));
      ctx.fillStyle = shadeColour(lift);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y + 1.5);
      ctx.lineTo(b.p.x, b.p.y + 1.5);
      ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shadeColour(-lift * 0.85);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y + 1.5);
      ctx.lineTo(e.p.x, e.p.y);
      ctx.lineTo(d.p.x, d.p.y);
      ctx.closePath();
      ctx.fill();
      if (near.depth < 760) detailQuad(ctx, a, b, d, e, cx, cz, ch, near.depth);
    }
  }
  drawHorizonRidge(ctx, camera);
  // Aerial-perspective haze band where ground meets sky.
  const haze = ctx.createLinearGradient(0, camera.h * 0.3, 0, camera.h * 0.52);
  haze.addColorStop(0, 'rgba(207,232,255,0)');
  haze.addColorStop(0.62, 'rgba(207,232,255,0.2)');
  haze.addColorStop(1, 'rgba(207,232,255,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, camera.h * 0.3, camera.w, camera.h * 0.22);
}

// Near-ground texture: furrow strokes on fields, strata lines on mesas,
// sparkle and blue crease lines on snow, wave flecks on water.
function detailQuad(ctx, a, b, d, e, cx, cz, ch, depth) {
  const mx = (a.p.x + e.p.x) / 2, my = (a.p.y + e.p.y) / 2;
  const wpx = Math.abs(b.p.x - a.p.x);
  if (wpx < 16) return;
  const roll = hash2(Math.floor(cx / 46) + 900, Math.floor(cz / 46));
  if (ch > 700) {
    // Snow: sparkle glints + a shadow crease along the low edge.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 3; i++) {
      const fx = hash2(Math.floor(cx) + i * 7, Math.floor(cz));
      const fy = hash2(Math.floor(cx), Math.floor(cz) + i * 11);
      ctx.beginPath();
      ctx.arc(a.p.x + (e.p.x - a.p.x) * fx, a.p.y + (e.p.y - a.p.y) * fy,
        Math.max(1, 2.6 - depth / 320), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,130,190,0.4)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
    ctx.stroke();
  } else if (ch > 170 && cx > 720 && cz > 2400 && cz < 6800) {
    // Mesa strata: two contour strokes following the facet.
    ctx.strokeStyle = 'rgba(120,52,26,0.45)';
    ctx.lineWidth = 1.8;
    for (const t of [0.36, 0.68]) {
      ctx.beginPath();
      ctx.moveTo(a.p.x + (d.p.x - a.p.x) * t, a.p.y + (d.p.y - a.p.y) * t);
      ctx.lineTo(b.p.x + (e.p.x - b.p.x) * t, b.p.y + (e.p.y - b.p.y) * t);
      ctx.stroke();
    }
  } else if (ch <= 2 && roll > 0.4) {
    // Water flecks.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(mx - wpx * 0.22, my);
    ctx.quadraticCurveTo(mx, my - 3, mx + wpx * 0.22, my);
    ctx.stroke();
  } else if (roll > 0.25) {
    // Field furrows / crop rows running away from the camera.
    ctx.strokeStyle = 'rgba(46,90,40,0.28)';
    ctx.lineWidth = Math.max(1, 2.4 - depth / 380);
    for (const t of [0.3, 0.55, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(a.p.x + (b.p.x - a.p.x) * t, a.p.y + (b.p.y - a.p.y) * t);
      ctx.lineTo(d.p.x + (e.p.x - d.p.x) * t, d.p.y + (e.p.y - d.p.y) * t);
      ctx.stroke();
    }
  }
}

function drawHorizonRidge(ctx, camera) {
  // Two painted far ridges so the horizon never reads as a flat cut:
  // a pale blue back range with snow caps, a darker front range.
  const w = camera.w, h = camera.h;
  const ridgeY = (x, seed, amp) => h * 0.47 - 16
    - Math.abs(Math.sin(x * 0.009 + camera.heading * 3 + seed) * amp
      + Math.sin(x * 0.0037 - camera.heading * 2 + seed * 2) * amp * 1.25);
  ctx.fillStyle = 'rgba(110,150,195,0.42)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.47);
  for (let x = 0; x <= w; x += 32) ctx.lineTo(x, ridgeY(x, 0, 30));
  ctx.lineTo(w, h * 0.47);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(244,248,251,0.8)';
  for (let x = 24; x < w; x += 96) {
    const y = ridgeY(x, 0, 30);
    ctx.beginPath();
    ctx.moveTo(x - 15, y + 12); ctx.lineTo(x, y); ctx.lineTo(x + 15, y + 12);
    ctx.lineTo(x + 5, y + 8); ctx.lineTo(x, y + 13); ctx.lineTo(x - 6, y + 8);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(70,110,140,0.36)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.475);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, ridgeY(x, 2.4, 17) + 26);
  ctx.lineTo(w, h * 0.475);
  ctx.closePath(); ctx.fill();
}
