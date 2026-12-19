// Rings, thermals and the runway: the three things you fly at. The next
// ring is gold and labelled with its distance; thermals are stacked
// translucent hoops with rising motes; the runway carries threshold
// stripes, edge lights, PAPI lamps and a windsock.
import { WORLD } from './config.js';
import { terrainHeight } from './terrain.js';

function ringPoints(ring, radius = WORLD.ringRadiusM) {
  const pts = [];
  const rightX = Math.cos(ring.heading), rightZ = -Math.sin(ring.heading);
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    pts.push({
      x: ring.x + rightX * Math.cos(a) * radius,
      y: ring.y + Math.sin(a) * radius,
      z: ring.z + rightZ * Math.cos(a) * radius,
    });
  }
  return pts;
}
export function drawRings(ctx, camera, rings, nextIndex, aircraft, time) {
  const ordered = rings
    .map((ring, i) => ({ ring, i, d: Math.hypot(ring.x - aircraft.x, ring.z - aircraft.z) }))
    .filter((e) => e.d < 2100)
    .sort((a, b) => b.d - a.d);
  for (const { ring, i, d } of ordered) {
    const isNext = i === nextIndex;
    const pulse = isNext ? 1 + Math.sin(time * 5) * 0.045 : 1;
    const pts = ringPoints(ring, WORLD.ringRadiusM * pulse)
      .map((p) => camera.project(p.x, p.y, p.z));
    if (pts.some((p) => !p)) continue;
    const centre = camera.project(ring.x, ring.y, ring.z);
    if (!centre) continue;
    const colour = ring.hit ? '#2ee6a8' : isNext ? '#ffb52e'
      : ring.kind === 'thermal' ? '#2ee6a8' : ring.kind === 'final' ? '#ff5d47' : '#19c2d8';
    ctx.save();
    if (isNext) { ctx.shadowColor = 'rgba(255,181,46,0.9)'; ctx.shadowBlur = 26; }
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(2.4, Math.min(17, centre.scale * (isNext ? 2.5 : 1.7)));
    ctx.beginPath();
    pts.forEach((p, j) => (j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1.1, Math.min(5, centre.scale * 0.62));
    ctx.setLineDash([10, 14]);
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath();
    pts.forEach((p, j) => (j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    // Segment studs around the hoop, like lamps on a fairground arch.
    ctx.fillStyle = colour;
    for (let sIdx = 0; sIdx < 12; sIdx++) {
      const p = pts[sIdx * 3];
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.8, Math.min(6.5, centre.scale * 0.95)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if ((isNext || d < 620) && centre.x > 90 && centre.x < camera.w - 90 && centre.y > 120 && centre.y < camera.h - 70) {
      const label = ring.hit ? `RING ${ring.index} ✓`
        : `${isNext ? '▶ NEXT ' : ''}RING ${ring.index}/13 · ${Math.round(d)} m`;
      ctx.font = `800 ${isNext ? 15 : 12}px system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      const ly = centre.y - Math.max(30, centre.scale * WORLD.ringRadiusM) - (isNext ? 66 : 16);
      ctx.fillStyle = isNext ? 'rgba(255,181,46,0.94)' : 'rgba(23,50,74,0.8)';
      ctx.beginPath(); ctx.roundRect(centre.x - tw / 2 - 9, ly - 14, tw + 18, 24, 12); ctx.fill();
      ctx.fillStyle = isNext ? '#17324a' : '#fff7e3';
      ctx.textAlign = 'center'; ctx.fillText(label, centre.x, ly + 3); ctx.textAlign = 'left';
      if (isNext) {
        // Guidance chevrons pouring through the hoop.
        ctx.fillStyle = 'rgba(255,181,46,0.9)';
        for (let cIdx = 0; cIdx < 3; cIdx++) {
          const bob = Math.sin(time * 6 - cIdx * 0.9) * 4;
          const cy = centre.y - 22 + cIdx * 22 + bob;
          ctx.beginPath();
          ctx.moveTo(centre.x - 15, cy); ctx.lineTo(centre.x, cy + 11); ctx.lineTo(centre.x + 15, cy);
          ctx.lineTo(centre.x + 15, cy + 7); ctx.lineTo(centre.x, cy + 18); ctx.lineTo(centre.x - 15, cy + 7);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  }
}
export function drawThermals(ctx, camera, thermals, time) {
  for (const t of thermals) {
    if (Math.hypot(t.x - camera.x, t.z - camera.z) > 1900) continue;
    const ground = Math.max(0, terrainHeight(t.x, t.z));
    for (let level = 0; level < 6; level++) {
      const y = ground + 60 + level * 95 + ((time * 34 + level * 23) % 40);
      const radius = t.radius * (0.55 + level * 0.1);
      const pts = [];
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * Math.PI * 2 + time * 0.7 + level * 0.5;
        pts.push(camera.project(t.x + Math.cos(a) * radius, y, t.z + Math.sin(a) * radius));
      }
      if (pts.some((p) => !p)) continue;
      ctx.strokeStyle = `rgba(46,230,168,${0.5 - level * 0.06})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      pts.forEach((p, j) => (j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }
    const top = camera.project(t.x, ground + 640, t.z);
    if (top && top.depth < 1600) {
      ctx.font = '800 12px system-ui, sans-serif';
      const label = `THERMAL +${Math.round(t.strength * 900)} fpm`;
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(14,90,74,0.85)';
      ctx.beginPath(); ctx.roundRect(top.x - tw / 2 - 8, top.y - 13, tw + 16, 22, 11); ctx.fill();
      ctx.fillStyle = '#d8fff2'; ctx.textAlign = 'center';
      ctx.fillText(label, top.x, top.y + 3); ctx.textAlign = 'left';
    }
    // Rising motes inside the column.
    ctx.fillStyle = 'rgba(216,255,242,0.85)';
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4 + time * 1.7;
      const y = ground + 40 + ((time * 62 + i * 53) % 560);
      const p = camera.project(t.x + Math.cos(a) * t.radius * 0.6, y, t.z + Math.sin(a) * t.radius * 0.6);
      if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 0.5), 0, Math.PI * 2); ctx.fill(); }
    }
  }
}
export function drawRunway(ctx, camera, runway, time, landingPhase) {
  const hw = runway.widthM / 2, hl = runway.lengthM / 2;
  const at = (ox, oz, oy = 1.2) => camera.project(runway.x + ox, oy, runway.z + oz);
  const quad = (pts, fill) => {
    if (pts.some((p) => !p)) return false;
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath(); ctx.fill();
    return true;
  };
  const groundQuad = (x0, z0, x1, z1, fill, oy = 0.5) =>
    quad([at(x0, z0, oy), at(x1, z0, oy), at(x1, z1, oy), at(x0, z1, oy)], fill);

  // Mown apron with alternating grass stripes so the strip sits in a
  // real aerodrome field, not on raw patchwork.
  for (let i = 0; i < 8; i++) {
    const z0 = -hl - 46 + i * ((2 * hl + 92) / 8);
    groundQuad(-hw - 42, z0, hw + 42, z0 + (2 * hl + 92) / 8,
      i % 2 ? '#8fce5a' : '#7cc24e', 0.35);
  }
  groundQuad(-hw - 8, -hl - 10, hw + 8, hl + 10, '#d9c9a3', 0.45); // gravel shoulder
  // Asphalt in two tones (sun side / shade side) with a worn centre.
  groundQuad(-hw, -hl, 0, hl, '#46525f', 0.6);
  groundQuad(0, -hl, hw, hl, '#39434f', 0.6);
  groundQuad(-7, -hl + 30, 7, hl - 30, 'rgba(20,28,38,0.35)', 0.7); // rubber
  const corners = [at(-hw, -hl, 0.6), at(hw, -hl, 0.6), at(hw, hl, 0.6), at(-hw, hl, 0.6)];
  if (corners.every((p) => p)) {
    ctx.strokeStyle = '#fff7e3'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath(); ctx.stroke();
  }
  // Threshold piano keys, touchdown bars and aiming-point blocks.
  for (let i = -3; i <= 3; i++) {
    groundQuad(i * 6 - 1.7, -hl + 7, i * 6 + 1.7, -hl + 62, '#ffffff', 0.8);
  }
  for (const side of [-1, 1]) {
    groundQuad(side * 13 - 2.4, -hl + 96, side * 13 + 2.4, -hl + 150, '#ffffff', 0.8);
    for (let i = 0; i < 3; i++) {
      groundQuad(side * 16 - 1.6, -hl + 176 + i * 34, side * 16 + 1.6, -hl + 196 + i * 34,
        '#ffffff', 0.8);
    }
  }
  // Centreline dashes.
  for (let oz = -hl + 96; oz < hl - 40; oz += 62) {
    groundQuad(-1.5, oz, 1.5, oz + 34, '#ffffff', 0.8);
  }
  // Painted runway number at the threshold, sized by projection.
  const numP = at(0, -hl + 84, 0.9);
  if (numP && numP.depth < 1500) {
    ctx.save();
    ctx.translate(numP.x, numP.y);
    ctx.scale(1, 0.42);
    ctx.font = `900 ${Math.max(13, Math.min(64, numP.scale * 17))}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.textAlign = 'center';
    ctx.fillText('36', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
  }
  // Approach light system: sequenced flashers running out from the
  // threshold toward the arriving aircraft, with a crossbar - the
  // classic final-approach picture, readable from a long way out.
  for (let i = 0; i < 9; i++) {
    const oz = -hl - 34 - i * 46;
    const p = at(0, oz, 2.2);
    if (!p) continue;
    const flash = (Math.floor(time * 3.2) + i) % 9 === 0;
    const r = Math.max(2.2, p.scale * (flash ? 2.6 : 1.5));
    const halo = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 4);
    halo.addColorStop(0, flash ? 'rgba(255,255,255,0.95)' : 'rgba(255,217,122,0.8)');
    halo.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#ffd97a';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    if (i === 4) { // crossbar
      for (const side of [-1, 1]) {
        const q = at(side * 15, oz, 2.2);
        if (q) {
          ctx.fillStyle = '#ffd97a';
          ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(2, q.scale * 1.4), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }
  // Edge lights with glow + PAPI lamps.
  for (let oz = -hl; oz <= hl; oz += 52) {
    for (const side of [-hw - 3.5, hw + 3.5]) {
      const p = at(side, oz, 1.6);
      if (!p) continue;
      const r = Math.max(2, p.scale * 0.95);
      ctx.fillStyle = 'rgba(255,217,122,0.35)';
      ctx.beginPath(); ctx.arc(p.x, p.y - 2, r * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = Math.floor(time * 2 + oz / 52) % 2 ? '#ffd97a' : '#ffb52e';
      ctx.beginPath(); ctx.arc(p.x, p.y - 2, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  const papi = at(-hw - 13, -hl + 190, 2);
  if (papi) {
    for (let i = 0; i < 4; i++) {
      const colour = i < 2 ? '#ffffff' : '#ff3b30';
      ctx.fillStyle = colour === '#ffffff' ? 'rgba(255,255,255,0.35)' : 'rgba(255,59,48,0.35)';
      ctx.beginPath(); ctx.arc(papi.x + i * 15, papi.y - 5, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.arc(papi.x + i * 15, papi.y - 5, 5.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawAerodrome(ctx, camera, runway, at, time);
  // Label parked left of the threshold so it never hides the strip.
  const labelP = at(-hw - 215, -hl - 6, 4);
  if (labelP && labelP.depth < 1900) {
    const label = landingPhase ? 'HOME STRIP · LAND TO BANK' : 'HOME STRIP · RWY 36';
    ctx.font = '800 15px system-ui, sans-serif';
    const tw = ctx.measureText(label).width;
    const lx = Math.max(tw / 2 + 12, Math.min(camera.w - tw / 2 - 12, labelP.x));
    ctx.fillStyle = landingPhase ? 'rgba(255,93,71,0.95)' : 'rgba(23,50,74,0.85)';
    ctx.beginPath(); ctx.roundRect(lx - tw / 2 - 11, labelP.y - 16, tw + 22, 28, 14); ctx.fill();
    ctx.fillStyle = '#fff7e3'; ctx.textAlign = 'center';
    ctx.fillText(label, lx, labelP.y + 4); ctx.textAlign = 'left';
  }
  // Windsock beside the threshold, bigger and striped.
  const sock = at(hw + 30, -hl + 64, 1);
  if (sock) {
    const sh = Math.max(26, Math.min(64, sock.scale * 15));
    ctx.strokeStyle = '#17324a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - sh); ctx.stroke();
    const flap = Math.sin(time * 6) * 5;
    ctx.fillStyle = '#ff7a45';
    ctx.beginPath();
    ctx.moveTo(sock.x, sock.y - sh); ctx.lineTo(sock.x + sh * 0.85, sock.y - sh + 5 + flap);
    ctx.lineTo(sock.x + sh * 0.85, sock.y - sh + 15 + flap); ctx.lineTo(sock.x, sock.y - sh + 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sock.x + sh * 0.3, sock.y - sh + 2 + flap * 0.4, sh * 0.16, 10);
    ctx.fillRect(sock.x + sh * 0.62, sock.y - sh + 4 + flap * 0.7, sh * 0.13, 9);
  }
}

// Hangars, a parked mail plane and fuel drums beside the strip: the
// aerodrome reads as a place, and landing there reads as coming home.
function drawAerodrome(ctx, camera, runway, at, time) {
  const hangars = [
    { ox: 96, oz: -40, wM: 52, hM: 17, colour: '#c75f33' },
    { ox: 104, oz: 150, wM: 62, hM: 20, colour: '#1d4e89' },
    { ox: -102, oz: 260, wM: 46, hM: 15, colour: '#2e7d4f' },
  ];
  for (const hg of hangars) {
    const base = at(hg.ox, hg.oz, 0.6);
    if (!base || base.depth > 1700) continue;
    const u = Math.min(2.6, Math.max(0.3, base.scale * 0.62));
    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.scale(u, u);
    ctx.fillStyle = 'rgba(23,50,74,0.22)';
    ctx.beginPath(); ctx.ellipse(10, 3, hg.wM * 0.72, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Arched hangar body with door slats and a lit window strip.
    ctx.fillStyle = hg.colour;
    ctx.beginPath();
    ctx.moveTo(-hg.wM / 2, 0);
    ctx.lineTo(-hg.wM / 2, -hg.hM * 0.55);
    ctx.quadraticCurveTo(0, -hg.hM * 1.5, hg.wM / 2, -hg.hM * 0.55);
    ctx.lineTo(hg.wM / 2, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(-hg.wM / 2, 0); ctx.lineTo(-hg.wM / 2, -hg.hM * 0.55);
    ctx.quadraticCurveTo(-hg.wM * 0.2, -hg.hM * 1.28, 0, -hg.hM * 1.32);
    ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(23,50,74,0.55)';
    ctx.fillRect(-hg.wM * 0.34, -hg.hM * 0.82, hg.wM * 0.68, hg.hM * 0.82);
    ctx.strokeStyle = 'rgba(255,247,227,0.5)'; ctx.lineWidth = 1.4;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-hg.wM * 0.34, -hg.hM * 0.82 + i * hg.hM * 0.2);
      ctx.lineTo(hg.wM * 0.34, -hg.hM * 0.82 + i * hg.hM * 0.2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(-hg.wM * 0.34, -hg.hM * 0.98, hg.wM * 0.68, 3);
    ctx.restore();
  }
  // Parked mail plane on the apron, prop still, tail to the strip.
  const parked = at(74, 52, 0.8);
  if (parked && parked.depth < 1500) {
    const u = Math.min(2.2, Math.max(0.28, parked.scale * 0.55));
    ctx.save();
    ctx.translate(parked.x, parked.y);
    ctx.scale(u, u);
    ctx.fillStyle = 'rgba(23,50,74,0.25)';
    ctx.beginPath(); ctx.ellipse(4, 3, 46, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6e7c8';
    ctx.beginPath();
    ctx.moveTo(-44, -6); ctx.quadraticCurveTo(0, -16, 44, -6);
    ctx.quadraticCurveTo(0, 0, -44, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d93a2b';
    ctx.beginPath(); ctx.ellipse(0, -8, 9, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath();
    ctx.moveTo(-5, 14); ctx.lineTo(0, -2); ctx.lineTo(9, 6); ctx.lineTo(6, 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#17324a';
    ctx.beginPath(); ctx.ellipse(-13, 2, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, 2, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Fuel drums + crate stack near the threshold.
  const drums = at(hwOf(runway) + 52, -runway.lengthM / 2 + 130, 0.8);
  if (drums && drums.depth < 1300) {
    const u = Math.min(1.8, Math.max(0.25, drums.scale * 0.5));
    ctx.save();
    ctx.translate(drums.x, drums.y);
    ctx.scale(u, u);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#d93a2b', '#ffb52e', '#1d4e89', '#2e7d4f'][i];
      ctx.fillRect(-16 + i * 9, -11, 7.5, 11);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(-16 + i * 9, -8, 7.5, 2);
    }
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(22, -9, 13, 9); ctx.fillRect(24, -17, 10, 8);
    ctx.restore();
  }
  void time;
}
function hwOf(runway) { return runway.widthM / 2; }
