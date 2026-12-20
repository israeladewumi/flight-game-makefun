// The aircraft in rear three-quarter chase view: a polished little mail
// plane seen from behind and above - swept tapered wings with panel
// lines and roundels, a shaded fuselage with a dorsal spine, teardrop
// glass canopy with the pilot's helmet and scarf from behind, prop blur
// at the nose, fin and tailplane toward the viewer, gear with fairings,
// wingtip vortices and gold charge trails when the gauge is loaded.
// This sprite is the cover of every screenshot, so it is shaded like a
// model kit rather than drawn as a flat cartoon.
export function drawAircraft(ctx, w, h, aircraft, livery, time) {
  const cx = w / 2;
  const cy = h * 0.585 - aircraft.pitch * 46 + Math.sin(time * 7) * 1.6;
  drawGroundShadow(ctx, w, h, cx, cy, aircraft);
  drawVortices(ctx, cx, cy, aircraft, time);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(aircraft.bank * 0.92);
  const S = 0.92;
  // Pitch foreshortens the fuselage: nose-up climbing reads shorter.
  ctx.scale(S, S * (1 - aircraft.pitch * 0.2));
  drawPropBlur(ctx, aircraft, time);
  drawWing(ctx, livery, -1, time, aircraft);
  drawWing(ctx, livery, 1, time, aircraft);
  if (aircraft.flaps > 0) drawFlaps(ctx, livery, aircraft);
  if (aircraft.gearDown) drawGear(ctx, livery);
  drawFuselage(ctx, livery, time);
  drawTail(ctx, livery);
  drawNavLights(ctx, time);
  ctx.restore();
  drawExhaust(ctx, cx, cy, aircraft, time);
}

function drawGroundShadow(ctx, w, h, cx, cy, aircraft) {
  // A plane-shaped shadow on the ground far below sells the height; it
  // shrinks and fades as AGL grows and slides against the bank.
  const agl = aircraft.aglFt || 900;
  const alpha = Math.max(0.05, 0.3 - agl / 7000);
  const spread = Math.max(0.55, 1.15 - agl / 4200);
  const sx = cx + aircraft.bank * 120 - 46;
  const sy = Math.min(h * 0.945, cy + 168 + agl * 0.045);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(aircraft.bank * 0.45);
  ctx.scale(spread, spread * 0.32);
  ctx.fillStyle = `rgba(18,42,66,${alpha})`;
  ctx.beginPath(); // wing bar
  ctx.moveTo(-205, 6); ctx.quadraticCurveTo(0, -22, 205, 6);
  ctx.quadraticCurveTo(0, 26, -205, 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); // fuselage + tail
  ctx.ellipse(0, 16, 26, 92, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-82, 92); ctx.quadraticCurveTo(0, 76, 82, 92);
  ctx.quadraticCurveTo(0, 106, -82, 92); ctx.closePath(); ctx.fill();
  ctx.restore();
  void w;
}

function drawPropBlur(ctx, aircraft, time) {
  // Translucent prop disc glimpsed around the nose, with two blade
  // ghosts and a spinner cone; faster throttle = fainter, wider disc.
  const rx = 82 + aircraft.throttle * 14;
  ctx.save();
  ctx.globalAlpha = 0.16 + aircraft.throttle * 0.1;
  ctx.fillStyle = '#dbeafe';
  ctx.beginPath(); ctx.ellipse(0, -80, rx, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = '#17324a'; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.ellipse(0, -80, rx, 27, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 7;
  for (let i = 0; i < 2; i++) {
    const a = time * 31 + i * Math.PI;
    ctx.beginPath();
    ctx.ellipse(0, -80, rx * 0.94, 25, 0, a, a + 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWing(ctx, livery, side, time, aircraft) {
  // One swept, tapered wing: lit top surface, shaded trailing edge,
  // panel lines, aileron hinge, tip stripe, roundel, registration.
  const tipX = side * 218;
  const grad = ctx.createLinearGradient(0, -40, 0, 26);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.34, livery.wing);
  grad.addColorStop(1, shade(livery.wing, -38));
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(23,50,74,0.6)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(side * 26, -38);                       // root leading edge
  ctx.quadraticCurveTo(side * 130, -30, tipX, -8); // leading edge sweep
  ctx.quadraticCurveTo(side * 226, 2, side * 212, 13); // rounded tip
  ctx.quadraticCurveTo(side * 120, 22, side * 26, 20); // trailing edge
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Underside shadow strip along the trailing edge.
  ctx.fillStyle = 'rgba(23,50,74,0.22)';
  ctx.beginPath();
  ctx.moveTo(side * 30, 13);
  ctx.quadraticCurveTo(side * 120, 16, side * 210, 9);
  ctx.quadraticCurveTo(side * 120, 22, side * 26, 20);
  ctx.closePath(); ctx.fill();
  // Leading-edge highlight; glows gold when the charge gauge is loaded.
  const loaded = aircraft.charge >= 78;
  ctx.strokeStyle = loaded
    ? `rgba(255,181,46,${0.65 + Math.sin(time * 6) * 0.25})`
    : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = loaded ? 4.4 : 3;
  ctx.beginPath();
  ctx.moveTo(side * 30, -36);
  ctx.quadraticCurveTo(side * 130, -28, tipX - side * 4, -9);
  ctx.stroke();
  // Panel lines + aileron hinge.
  ctx.strokeStyle = 'rgba(23,50,74,0.28)'; ctx.lineWidth = 1.4;
  for (const fx of [74, 118, 162]) {
    ctx.beginPath();
    ctx.moveTo(side * fx, -34 + fx * 0.1);
    ctx.lineTo(side * fx, 19 - fx * 0.03);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(side * 108, 8); ctx.quadraticCurveTo(side * 160, 10, side * 206, 6);
  ctx.stroke();
  // Tip stripe in the livery accent.
  ctx.fillStyle = livery.stripe;
  ctx.beginPath();
  ctx.moveTo(side * 184, -15); ctx.lineTo(side * 200, -12);
  ctx.lineTo(side * 198, 12); ctx.lineTo(side * 182, 14);
  ctx.closePath(); ctx.fill();
  // Roundel.
  const rx = side * 142, ry = -4;
  ctx.fillStyle = livery.body;
  ctx.beginPath(); ctx.arc(rx, ry, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7e3';
  ctx.beginPath(); ctx.arc(rx, ry, 8.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = livery.tail;
  ctx.beginPath(); ctx.arc(rx, ry, 3.9, 0, Math.PI * 2); ctx.fill();
  // Registration along the left wing, star on the right.
  ctx.fillStyle = 'rgba(23,50,74,0.78)';
  ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  if (side < 0) ctx.fillText('U L - 2 4', -92, 4);
  else ctx.fillText('✦', 92, 5);
}

function drawFlaps(ctx, livery, aircraft) {
  ctx.fillStyle = shade(livery.wing, -52);
  ctx.strokeStyle = 'rgba(23,50,74,0.5)'; ctx.lineWidth = 1.8;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 34, 19);
    ctx.rotate(side * aircraft.flaps * 0.13);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(side * 66, -2);
    ctx.lineTo(side * 66, 9); ctx.lineTo(0, 11);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function drawGear(ctx, livery) {
  for (const side of [-1, 1]) {
    // Strut with a livery fairing, wheel with hub and tyre highlight.
    ctx.strokeStyle = '#17324a'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(side * 28, 16); ctx.lineTo(side * 50, 62); ctx.stroke();
    ctx.fillStyle = livery.body;
    ctx.beginPath();
    ctx.moveTo(side * 24, 12); ctx.lineTo(side * 38, 14);
    ctx.lineTo(side * 56, 60); ctx.lineTo(side * 44, 62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c2735';
    ctx.beginPath(); ctx.ellipse(side * 52, 72, 10.5, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfd8e3';
    ctx.beginPath(); ctx.arc(side * 52, 72, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(side * 48, 64, 3, 6, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // Tailwheel.
  ctx.strokeStyle = '#17324a'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(0, 92); ctx.lineTo(0, 104); ctx.stroke();
  ctx.fillStyle = '#1c2735';
  ctx.beginPath(); ctx.ellipse(0, 108, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
}

function drawFuselage(ctx, livery, time) {
  // Tapered body, nose away from viewer: cylinder shading with a lit
  // spine, cheatlines, exhaust stacks, glass canopy, pilot from behind.
  const grad = ctx.createLinearGradient(-36, 0, 36, 0);
  grad.addColorStop(0, shade(livery.body, -58));
  grad.addColorStop(0.3, livery.body);
  grad.addColorStop(0.58, '#ffffff');
  grad.addColorStop(0.72, livery.body);
  grad.addColorStop(1, shade(livery.body, -66));
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(23,50,74,0.62)'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -92);
  ctx.quadraticCurveTo(-30, -84, -35, -38);
  ctx.quadraticCurveTo(-37, 6, -26, 46);
  ctx.quadraticCurveTo(-18, 80, -9, 98);
  ctx.lineTo(9, 98);
  ctx.quadraticCurveTo(18, 80, 26, 46);
  ctx.quadraticCurveTo(37, 6, 35, -38);
  ctx.quadraticCurveTo(30, -84, 0, -92);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Nose cowling + spinner.
  ctx.fillStyle = shade(livery.body, -34);
  ctx.beginPath(); ctx.ellipse(0, -80, 21, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = livery.tail;
  ctx.beginPath(); ctx.ellipse(0, -84, 7.5, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-2.5, -88, 2.4, 3.6, -0.3, 0, Math.PI * 2); ctx.fill();
  // Exhaust stacks.
  ctx.fillStyle = '#3c4654';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 27, -58, 5, 10, side * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  // Cheatlines sweeping toward the tail.
  ctx.strokeStyle = livery.stripe; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 34, -16);
    ctx.quadraticCurveTo(side * 30, 34, side * 13, 82);
    ctx.stroke();
  }
  // Dorsal spine highlight.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(3, 34); ctx.quadraticCurveTo(2, 66, 1, 94); ctx.stroke();
  // Rivet rows.
  ctx.fillStyle = 'rgba(23,50,74,0.45)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(-20 + i * 8, 52 + Math.abs(i - 2.5) * 2.4, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  drawCanopy(ctx, time);
}

function drawCanopy(ctx, time) {
  // Teardrop glass with sky reflection; inside, the back of the pilot's
  // helmet, headset band and a scarf streaming in the slipstream.
  const glass = ctx.createLinearGradient(-18, -62, 18, 6);
  glass.addColorStop(0, '#bfe9ff');
  glass.addColorStop(0.45, '#4a90c4');
  glass.addColorStop(1, '#1d4e89');
  ctx.fillStyle = glass;
  ctx.strokeStyle = 'rgba(23,50,74,0.7)'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.quadraticCurveTo(19, -52, 19, -24);
  ctx.quadraticCurveTo(19, 2, 0, 10);
  ctx.quadraticCurveTo(-19, 2, -19, -24);
  ctx.quadraticCurveTo(-19, -52, 0, -64);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Pilot from behind: helmet, headset, shoulders.
  ctx.fillStyle = '#5b3a22';
  ctx.beginPath(); ctx.arc(0, -16, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.arc(-2, -20, 8.5, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
  ctx.strokeStyle = '#17324a'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.arc(0, -16, 12.4, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = '#17324a';
  ctx.beginPath(); ctx.ellipse(-12, -13, 3.4, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12, -13, 3.4, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.ellipse(0, 2, 13, 8, 0, 0, Math.PI); ctx.fill();
  // Glass reflection streaks over the pilot.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-8, -40, 4.6, 17, -0.32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.ellipse(9, -30, 3, 11, -0.32, 0, Math.PI * 2); ctx.fill();
  // Canopy frame hoop.
  ctx.strokeStyle = 'rgba(23,50,74,0.55)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-18, -26); ctx.quadraticCurveTo(0, -19, 18, -26); ctx.stroke();
  // Scarf streaming back past the canopy.
  const wave = Math.sin(time * 13) * 6;
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.quadraticCurveTo(-34, 6 + wave, -58, -2 + wave * 1.6);
  ctx.quadraticCurveTo(-38, 14 + wave, -7, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb52e';
  ctx.beginPath();
  ctx.moveTo(-56, -2 + wave * 1.6); ctx.lineTo(-66, 4 + wave * 1.6);
  ctx.lineTo(-52, 9 + wave); ctx.closePath(); ctx.fill();
}

function drawTail(ctx, livery) {
  // Swept tailplane with tip stripes, then the fin rising toward the
  // viewer with rudder hinge and racing number.
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, 66, 0, 102);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, livery.wing);
    grad.addColorStop(1, shade(livery.wing, -40));
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(23,50,74,0.55)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(side * 8, 72);
    ctx.quadraticCurveTo(side * 52, 70, side * 90, 82);
    ctx.quadraticCurveTo(side * 94, 90, side * 86, 94);
    ctx.quadraticCurveTo(side * 46, 98, side * 8, 96);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = livery.stripe;
    ctx.beginPath();
    ctx.moveTo(side * 72, 78); ctx.lineTo(side * 84, 81);
    ctx.lineTo(side * 82, 93); ctx.lineTo(side * 70, 94);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(23,50,74,0.3)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(side * 14, 88); ctx.lineTo(side * 84, 88); ctx.stroke();
  }
  const finGrad = ctx.createLinearGradient(-8, 0, 24, 0);
  finGrad.addColorStop(0, shade(livery.tail, -30));
  finGrad.addColorStop(0.55, livery.tail);
  finGrad.addColorStop(1, shade(livery.tail, -52));
  ctx.fillStyle = finGrad;
  ctx.strokeStyle = 'rgba(23,50,74,0.6)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, 100);
  ctx.quadraticCurveTo(-6, 58, 2, 40);
  ctx.quadraticCurveTo(16, 34, 23, 52);
  ctx.quadraticCurveTo(20, 80, 13, 100);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(23,50,74,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(15, 54); ctx.quadraticCurveTo(13, 78, 10, 98); ctx.stroke();
  ctx.fillStyle = '#17324a';
  ctx.font = '900 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('24', 5, 78);
}

function drawNavLights(ctx, time) {
  const glow = (x, y, colour, r) => {
    const halo = ctx.createRadialGradient(x, y, 1, x, y, r * 3.4);
    halo.addColorStop(0, colour);
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  glow(-218, 2, '#ff3b30', 5);
  glow(218, 2, '#2ee66b', 5);
  if (Math.floor(time * 2.4) % 2 === 0) glow(0, 102, '#ffffff', 4);
}

function drawVortices(ctx, cx, cy, aircraft, time) {
  const load = Math.abs(Math.sin(aircraft.bank));
  if (load < 0.3 && aircraft.charge < 62) return;
  for (const side of [-1, 1]) {
    const tipX = cx + side * Math.cos(aircraft.bank * 0.92) * 208;
    const tipY = cy + side * Math.sin(aircraft.bank * 0.92) * 208;
    // Curling white vortex ribbon off each wingtip.
    for (let i = 0; i < 11; i++) {
      const t = i / 11;
      const x = tipX - side * t * 54 + Math.sin(time * 9 + i * 1.3) * 5;
      const y = tipY + 8 + t * 118;
      ctx.fillStyle = `rgba(255,255,255,${0.42 - t * 0.38})`;
      ctx.beginPath(); ctx.arc(x, y, 3 + t * 15, 0, Math.PI * 2); ctx.fill();
    }
    // Gold charge sparks streaming off the tips when the gauge is full.
    if (aircraft.charge >= 62) {
      for (let i = 0; i < 8; i++) {
        const t = (i + (time * 2.8) % 1) / 8;
        ctx.fillStyle = `rgba(255,181,46,${0.95 - t * 0.7})`;
        ctx.beginPath();
        ctx.arc(tipX - side * t * 46 + Math.sin(i * 2.4 + time * 7) * 4,
          tipY + 6 + t * 104, 3.1 - t * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawExhaust(ctx, cx, cy, aircraft, time) {
  for (let i = 0; i < 7; i++) {
    const t = ((time * 1.9 + i / 7) % 1);
    const x = cx + 24 + Math.sin(time * 8 + i * 2.2) * 7 - aircraft.bank * 64 * t;
    const y = cy + 52 + t * 92;
    ctx.fillStyle = `rgba(240,244,248,${0.3 - t * 0.26})`;
    ctx.beginPath(); ctx.arc(x, y, 3.5 + t * 14, 0, Math.PI * 2); ctx.fill();
  }
}

// Darken (negative amount) or lighten a #rrggbb colour for shading.
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp255 = (v) => Math.max(0, Math.min(255, v));
  const r = clamp255((n >> 16) + amount);
  const g = clamp255(((n >> 8) & 0xff) + amount);
  const b = clamp255((n & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

// The rival ace as a visible ghost aircraft, not just a HUD pace line.
// The ghost flies the par line off the port wing: when you are clear of
// the ace it drops back and down-left; when the ace is ahead it climbs
// up-right in front of you. Translucent cyan with a dashed outline and
// a name tag, so it reads as a recorded pace ghost, never a solid plane.
export function drawGhostRival(ctx, w, h, aircraft, rival, time) {
  const gap = Math.max(-45, Math.min(45, rival.gap));
  const gx = w * (0.315 - gap * 0.0012) + Math.sin(time * 1.7) * 5;
  const gy = h * (0.46 + gap * 0.0015) + Math.sin(time * 2.3) * 4;
  const bank = aircraft.bank * 0.55 - 0.18;
  // Dotted ghost trail streaming back from the wingtips.
  ctx.save();
  ctx.strokeStyle = 'rgba(125,240,255,0.55)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([2, 9]);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    const tx = gx + side * Math.cos(bank) * 74;
    const ty = gy + side * Math.sin(bank) * 74;
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx - side * 26, ty + 62, tx - side * 58, ty + 128);
    ctx.stroke();
  }
  ctx.restore();
  // Ghost airframe: same silhouette language as the player plane,
  // scaled down, filled translucent and outlined dashed.
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(bank);
  ctx.scale(0.37, 0.37);
  ctx.globalAlpha = 0.82;
  const ghostLivery = { wing: '#67e8f9', body: '#0891b2', stripe: '#f0abfc', tail: '#164e63' };
  drawWing(ctx, ghostLivery, -1, time, { charge: 0 });
  drawWing(ctx, ghostLivery, 1, time, { charge: 0 });
  drawFuselage(ctx, ghostLivery, time);
  drawTail(ctx, ghostLivery);
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = 'rgba(224,254,255,0.95)';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 11]);
  ctx.beginPath();
  ctx.moveTo(-218, -8);
  ctx.quadraticCurveTo(0, -118, 218, -8);
  ctx.quadraticCurveTo(120, 44, 0, 108);
  ctx.quadraticCurveTo(-120, 44, -218, -8);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // Name tag under the ghost.
  const tag = `GHOST · ${rival.ace.name.toUpperCase()}`;
  ctx.save();
  ctx.font = '800 12.5px system-ui, sans-serif';
  const tw = ctx.measureText(tag).width + 26;
  const tx = Math.max(8, Math.min(w - tw - 8, gx - tw / 2));
  const ty = gy + 52;
  ctx.fillStyle = 'rgba(8,47,73,0.82)';
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, 24, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125,240,255,0.8)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#a5f3fc';
  ctx.textAlign = 'center';
  ctx.fillText(tag, tx + tw / 2, ty + 16.5);
  ctx.restore();
}
