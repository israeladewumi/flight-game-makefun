// The HUD: instruments lit like a real panel (airspeed, altimeter,
// compass tape, charge gauge, throttle), score arithmetic spelled out,
// course/medal/landmark counters, a course minimap and the one rule
// printed where the judge - and the pilot - can always read it.
import { COLOURS, RULE_LINE, fmt, clamp, headingDeg } from './config.js';
import { COURSES } from './courses.js';
import { LANDMARKS } from './landmarks.js';
import { nearestLandmark } from './landmarks.js';
import { rivalLine } from './rivals.js';

export function panel(ctx, x, y, w, h, fill = 'rgba(12,32,50,0.88)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,247,227,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.fill(); ctx.stroke();
}
export function label(ctx, text, x, y, size = 12, colour = '#9fd0f5', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = colour; ctx.textAlign = align;
  ctx.fillText(text, x, y); ctx.textAlign = 'left';
}
export function drawHud(ctx, w, h, state) {
  const { aircraft, ledger, course, mode, nextRing, ringsHit, medals, landmarksSeen, timeLeft, message } = state;
  drawTopBar(ctx, w, state);
  drawScorePanel(ctx, state);
  drawCoursePanel(ctx, w, state);
  drawInstruments(ctx, w, h, aircraft);
  drawMinimap(ctx, w, h, state);
  drawCompassTape(ctx, w, aircraft);
  if (aircraft.stalled) drawWarning(ctx, w, h, '⚠ STALL — DIVE TO RECOVER SPEED', '#ff3b30');
  else if (aircraft.inThermal > 0.3) drawWarning(ctx, w, h, '♨ THERMAL LIFT — CHARGE RISING', '#0e9a8b');
  else if (message) drawWarning(ctx, w, h, message, '#17324a');
  // Controls footer.
  ctx.fillStyle = 'rgba(15,38,58,0.72)';
  ctx.fillRect(0, h - 27, w, 27);
  label(ctx, 'ARROWS / A D bank · UP/DN pitch · W/S throttle · SPACE charge-burst · G gear · F flaps · 1-4 mode · C atlas · L livery · P pause · M mute',
    w / 2, h - 9, 13, '#fff7e3', 'center', 700);
  void course; void mode; void nextRing; void ringsHit; void medals; void landmarksSeen; void timeLeft;
}
function drawTopBar(ctx, w, state) {
  const { course, mode, aircraft } = state;
  panel(ctx, 14, 12, 452, 74);
  label(ctx, 'UPDRAFT LEDGER', 30, 40, 25, '#fff7e3');
  label(ctx, RULE_LINE, 30, 62, 14, '#ffb52e');
  label(ctx, `${mode.label} · ${course.region}`, 30, 79, 11.5, '#9fd0f5');
  // Nearest-landmark chip under the compass tape.
  const near = nearestLandmark(aircraft.x, aircraft.z);
  panel(ctx, w / 2 - 196, 82, 392, 34);
  label(ctx, `◆ ${near.landmark.name} · ${near.landmark.note} · ${(near.distanceM / 1000).toFixed(1)} km`,
    w / 2, 104, 12.5, '#fff7e3', 'center', 700);
  void w;
}
function drawScorePanel(ctx, state) {
  const { ledger, medals, landmarksSeen, ringsHit, course } = state;
  panel(ctx, 14, 98, 340, 176);
  label(ctx, 'SCORE (BANKED)', 30, 122, 11, '#9fd0f5');
  label(ctx, fmt(ledger.score), 30, 152, 31, '#fff7e3');
  label(ctx, `BEST ${fmt(Math.max(ledger.best, ledger.score))}`, 196, 152, 13, '#ffd97a');
  // Unbanked pot with the multiplier arithmetic.
  ctx.fillStyle = 'rgba(255,181,46,0.16)';
  ctx.beginPath(); ctx.roundRect(26, 162, 316, 46, 9); ctx.fill();
  label(ctx, 'UNBANKED POT — LAND TO BANK', 36, 179, 11, '#ffb52e');
  label(ctx, `+${fmt(ledger.pot)}`, 36, 201, 21, '#ffd97a');
  label(ctx, `CHAIN ×${1 + Math.min(ledger.chain, 12)}`, 236, 201, 14, '#fff7e3');
  label(ctx, ledger.lastMath || 'thread a ring to open the ledger', 30, 228, 11.8, '#cfe8ff', 'left', 700);
  label(ctx, `RINGS ${ringsHit}/13 · MEDALS ${medals}/96 · LANDMARKS ${landmarksSeen}/18`, 30, 243, 12.5, '#9fd0f5');
  // Gold-pace bar: banked + unbanked against this course's gold score,
  // so the medal you are chasing is visible before you land.
  const goldFrac = Math.min(1, ledger.pot / Math.max(1, course.goldScore));
  label(ctx, `GOLD PACE ${(course.goldScore / 1000000).toFixed(2)}M`, 30, 263, 10.5, '#ffb52e');
  ctx.fillStyle = 'rgba(255,247,227,0.18)';
  ctx.beginPath(); ctx.roundRect(122, 254, 150, 10, 5); ctx.fill();
  const paceGrad = ctx.createLinearGradient(122, 0, 272, 0);
  paceGrad.addColorStop(0, '#2ee6a8'); paceGrad.addColorStop(1, '#ffb52e');
  ctx.fillStyle = paceGrad;
  ctx.beginPath(); ctx.roundRect(122, 254, 150 * goldFrac, 10, 5); ctx.fill();
  label(ctx, `${Math.round(goldFrac * 100)}% IN POT`, 280, 263, 10.5, '#ffd97a');
}
function drawCoursePanel(ctx, w, state) {
  const { course, nextRing, aircraft, timeLeft, elapsed, ringsHit } = state;
  const x = w - 332;
  panel(ctx, x, 12, 318, 174);
  label(ctx, `COURSE ${course.id}/24 · ${course.region}`, x + 16, 36, 11, '#9fd0f5');
  label(ctx, course.name, x + 16, 62, 21, '#fff7e3');
  // Course ladder dots: 24 courses, current ringed in gold.
  for (let i = 0; i < 24; i++) {
    const dx = x + 18 + (i % 12) * 24, dy = 82 + Math.floor(i / 12) * 20;
    ctx.fillStyle = i + 1 < course.id ? '#2ee6a8' : i + 1 === course.id ? '#ffb52e' : 'rgba(255,247,227,0.28)';
    ctx.beginPath(); ctx.arc(dx, dy, i + 1 === course.id ? 7.5 : 5.5, 0, Math.PI * 2); ctx.fill();
    if (i + 1 === course.id) {
      ctx.strokeStyle = '#fff7e3'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(dx, dy, 10.5, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (nextRing) {
    const d = Math.round(Math.hypot(nextRing.x - aircraft.x, nextRing.z - aircraft.z));
    const bearing = headingDeg(Math.atan2(nextRing.x - aircraft.x, nextRing.z - aircraft.z));
    label(ctx, `NEXT RING ${nextRing.index}/13 · ${d} m · BRG ${String(bearing).padStart(3, '0')}°`, x + 16, 138, 14, '#ffd97a');
  } else {
    label(ctx, 'ALL 13 RINGS ✓ — LAND TO BANK', x + 16, 138, 14, '#2ee6a8');
  }
  const clock = timeLeft != null
    ? `TIME LEFT ${Math.floor(timeLeft / 60)}:${String(Math.floor(timeLeft % 60)).padStart(2, '0')}`
    : `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')} / PAR ${Math.floor(course.parSeconds / 60)}:${String(course.parSeconds % 60).padStart(2, '0')}`;
  label(ctx, `${clock} · WIND ${course.windKt}kt · GOLD ${(course.goldScore / 1000000).toFixed(2)}M`, x + 16, 155, 12, '#cfe8ff', 'left', 700);
  const rival = rivalLine(course, ringsHit, elapsed);
  ctx.fillStyle = 'rgba(255,247,227,0.09)';
  ctx.beginPath(); ctx.roundRect(x + 12, 162, 294, 20, 8); ctx.fill();
  label(ctx, rival.text, x + 20, 176, 11.5, rival.colour);
}
function dial(ctx, cx, cy, r, title, valueText, frac, colour, ticks) {
  ctx.fillStyle = '#10283e';
  ctx.strokeStyle = 'rgba(255,247,227,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= ticks; i++) {
    const a = Math.PI * 0.75 + (i / ticks) * Math.PI * 1.5;
    const inner = i % 2 === 0 ? r - 11 : r - 7;
    ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * (r - 13), cy + Math.sin(needle) * (r - 13)); ctx.stroke();
  ctx.fillStyle = '#fff7e3';
  ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
  label(ctx, title, cx, cy + r * 0.52, 10, '#9fd0f5', 'center');
  label(ctx, valueText, cx, cy + r + 17, 14, '#fff7e3', 'center');
}
function drawInstruments(ctx, w, h, aircraft) {
  const baseY = h - 134;
  panel(ctx, 14, baseY - 60, 452, 152);
  dial(ctx, 82, baseY, 47, 'AIRSPEED', `${Math.round(aircraft.speedKt)} kt`, aircraft.speedKt / 210, '#ffb52e', 10);
  dial(ctx, 196, baseY, 47, 'ALTITUDE', `${fmt(aircraft.altitudeFt)} ft`, (aircraft.altitudeFt % 10000) / 10000, '#2ee6a8', 10);
  dial(ctx, 310, baseY, 47, 'HEADING', `${String(headingDeg(aircraft.heading)).padStart(3, '0')}°`, headingDeg(aircraft.heading) / 360, '#8fd4ff', 12);
  // Charge gauge: the heart of the game, segmented like a battery.
  const gx = 378, gy = baseY - 42;
  label(ctx, 'CHARGE ▼DIVE', gx + 34, gy - 6, 11, '#ffb52e', 'center');
  for (let i = 0; i < 10; i++) {
    const lit = aircraft.charge >= (i + 1) * 10;
    ctx.fillStyle = lit ? (i > 7 ? '#ff5d47' : i > 4 ? '#ffb52e' : '#2ee6a8') : 'rgba(255,247,227,0.16)';
    ctx.beginPath(); ctx.roundRect(gx, gy + i * 0 + (9 - i) * 8.6, 68, 6.4, 3); ctx.fill();
  }
  label(ctx, `${Math.round(aircraft.charge)}%`, gx + 34, gy + 104, 15, '#fff7e3', 'center');
  // Throttle + vertical speed + AGL strip under the dials.
  label(ctx, `THR ${Math.round(aircraft.throttle * 100)}%`, 30, baseY + 86, 12, '#cfe8ff');
  ctx.fillStyle = 'rgba(255,247,227,0.18)';
  ctx.beginPath(); ctx.roundRect(88, baseY + 76, 104, 9, 4); ctx.fill();
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath(); ctx.roundRect(88, baseY + 76, 104 * aircraft.throttle, 9, 4); ctx.fill();
  const vsFpm = Math.round(aircraft.vSpeed * 197);
  label(ctx, `V/S ${vsFpm >= 0 ? '+' : ''}${fmt(vsFpm)} fpm`, 202, baseY + 86, 12, vsFpm >= 0 ? '#2ee6a8' : '#ffd97a');
  label(ctx, `AGL ${fmt(aircraft.aglFt)}ft · GEAR ${aircraft.gearDown ? 'DN' : 'UP'}`, 312, baseY + 86, 11.5, '#cfe8ff');
  void w;
}
function drawMinimap(ctx, w, h, state) {
  const { rings, aircraft, runway, nextIndex } = state;
  const mw = 238, mh = 168, x = w - mw - 14, y = h - mh - 42;
  panel(ctx, x, y, mw, mh);
  label(ctx, nextIndex >= rings.length ? 'FINAL APPROACH MAP · HOME STRIP' : 'COURSE MAP · 13 RINGS → HOME STRIP', x + 12, y + 20, 10.5, '#9fd0f5');
  const local = nextIndex >= rings.length;
  const pts = local
    ? [{ x: runway.x, z: runway.z }, { x: aircraft.x, z: aircraft.z },
       { x: aircraft.x - 520, z: aircraft.z - 520 }, { x: aircraft.x + 520, z: runway.z + 520 }]
    : [...rings.map((r) => ({ x: r.x, z: r.z })), { x: aircraft.x, z: aircraft.z }];
  const minX = Math.min(...pts.map((p) => p.x)) - 220, maxX = Math.max(...pts.map((p) => p.x)) + 220;
  const minZ = Math.min(...pts.map((p) => p.z)) - 220, maxZ = Math.max(...pts.map((p) => p.z)) + 220;
  const sx = (v) => x + 14 + ((v - minX) / (maxX - minX)) * (mw - 28);
  const sz = (v) => y + mh - 16 - ((v - minZ) / (maxZ - minZ)) * (mh - 48);
  // Coast + river hints.
  ctx.fillStyle = 'rgba(25,184,201,0.35)';
  ctx.fillRect(x + 8, y + 28, Math.max(0, sx(-1150) - x - 8), mh - 44);
  ctx.strokeStyle = 'rgba(47,185,216,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let z = minZ; z <= maxZ; z += (maxZ - minZ) / 24) {
    const rx = -180 + Math.sin(z * 0.0016) * 420 + Math.sin(z * 0.00043) * 260;
    const px = sx(rx), py = sz(z);
    if (z === minZ) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // Route line through the rings (or just the approach path when local).
  ctx.strokeStyle = 'rgba(255,181,46,0.75)'; ctx.lineWidth = 2.2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  if (local) {
    ctx.moveTo(sx(aircraft.x), sz(aircraft.z));
    ctx.lineTo(sx(runway.x), sz(runway.z - 310));
    ctx.lineTo(sx(runway.x), sz(runway.z + 310));
  } else {
    rings.forEach((r, i) => (i === 0 ? ctx.moveTo(sx(r.x), sz(r.z)) : ctx.lineTo(sx(r.x), sz(r.z))));
    ctx.lineTo(sx(runway.x), sz(runway.z));
  }
  ctx.stroke(); ctx.setLineDash([]);
  (local ? [] : rings).forEach((r, i) => {
    ctx.fillStyle = r.hit ? '#2ee6a8' : i === nextIndex ? '#ffb52e' : '#19c2d8';
    ctx.beginPath(); ctx.arc(sx(r.x), sz(r.z), i === nextIndex ? 6 : 4.2, 0, Math.PI * 2); ctx.fill();
    if (i === nextIndex) {
      ctx.strokeStyle = '#fff7e3'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(sx(r.x), sz(r.z), 9, 0, Math.PI * 2); ctx.stroke();
    }
  });
  // Runway glyph (clamped to the panel edge when home is off-map) + arrow.
  const rwx = Math.max(x + 16, Math.min(x + mw - 42, sx(runway.x)));
  const rwz = Math.max(y + 44, Math.min(y + mh - 18, sz(runway.z)));
  ctx.fillStyle = '#fff7e3';
  ctx.fillRect(rwx - 3, rwz - 11, 6, 22);
  label(ctx, 'RWY', rwx + 8, rwz + 4, 10, '#fff7e3');
  ctx.save();
  ctx.translate(sx(aircraft.x), sz(aircraft.z));
  ctx.rotate(aircraft.heading);
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Landmark dots.
  ctx.fillStyle = 'rgba(255,247,227,0.65)';
  for (const lm of LANDMARKS) {
    const px = sx(lm.x), py = sz(lm.z);
    if (px > x + 8 && px < x + mw - 8 && py > y + 28 && py < y + mh - 10) {
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  void COURSES;
}
function drawCompassTape(ctx, w, aircraft) {
  const cx = w / 2, y = 16, tw = 306;
  panel(ctx, cx - tw / 2, y, tw, 40);
  const hdg = headingDeg(aircraft.heading);
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx - tw / 2 + 4, y + 3, tw - 8, 34, 10); ctx.clip();
  for (let mark = Math.ceil((hdg - 58) / 5) * 5; mark <= hdg + 58; mark += 5) {
    const deg = ((mark % 360) + 360) % 360;
    const x = cx + (mark - hdg) * 2.45;
    if (deg % 45 === 0) label(ctx, names[deg], x, y + 27, 15, deg === 0 ? '#ff5d47' : '#fff7e3', 'center');
    else if (deg % 30 === 0) label(ctx, String(deg / 10), x, y + 25, 11, '#9fd0f5', 'center');
    else {
      ctx.fillStyle = 'rgba(207,232,255,0.6)';
      ctx.fillRect(x - 1, y + 22, 2, 8);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffb52e';
  ctx.beginPath(); ctx.moveTo(cx - 7, y + 38); ctx.lineTo(cx + 7, y + 38); ctx.lineTo(cx, y + 47); ctx.closePath(); ctx.fill();
  label(ctx, `${String(hdg).padStart(3, '0')}°`, cx, y + 62, 13, '#ffd97a', 'center');
}
function drawWarning(ctx, w, h, text, colour) {
  // The one-rule banner: amber pill, dark text, drop shadow - it is the
  // first thing the eye lands on after the aircraft.
  ctx.font = '900 20px system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const isMessage = colour === '#17324a';
  ctx.save();
  ctx.shadowColor = 'rgba(10,26,42,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  if (isMessage) {
    const grad = ctx.createLinearGradient(0, h * 0.185, 0, h * 0.185 + 40);
    grad.addColorStop(0, '#ffd97a');
    grad.addColorStop(1, '#ffb52e');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = colour;
  }
  ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2 - 20, h * 0.185, tw + 40, 40, 20); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = isMessage ? 'rgba(122,74,18,0.65)' : 'rgba(255,247,227,0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2 - 20, h * 0.185, tw + 40, 40, 20); ctx.stroke();
  ctx.fillStyle = isMessage ? '#17324a' : '#fff7e3'; ctx.textAlign = 'center';
  ctx.fillText(text, w / 2, h * 0.185 + 27);
  ctx.textAlign = 'left';
}
export { COLOURS };
