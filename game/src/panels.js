// Full-screen panels: the Atlas (catalog of 24 courses, 18 landmarks,
// 12 liveries, 96 medals and 4 modes) and the pause/help card. The Atlas
// is a real progression screen - counts here read the same data modules
// the game logic uses, so the catalog can never drift from the game.
import { COURSES, REGIONS, TOTAL_RINGS } from './courses.js';
import { LANDMARKS } from './landmarks.js';
import { LIVERIES } from './liveries.js';
import { MEDALS, MEDAL_KINDS } from './medals.js';
import { MODES } from './modes.js';
import { RULE_LINE, fmt } from './config.js';
import { panel, label } from './hud.js';

export function drawAtlas(ctx, w, h, state) {
  ctx.fillStyle = 'rgba(10,28,44,0.55)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, 56, 44, w - 112, h - 96, 'rgba(13,34,52,0.94)');
  label(ctx, 'UPDRAFT LEDGER — PILOT ATLAS', 84, 84, 27, '#fff7e3');
  label(ctx, `${RULE_LINE} · 24 COURSES · ${TOTAL_RINGS} RINGS · 96 MEDALS · 18 LANDMARKS · 12 LIVERIES · 4 MODES`,
    84, 108, 13.5, '#ffb52e');
  label(ctx, `MEDALS ${state.medals}/96 · LANDMARKS LOGGED ${state.landmarksSeen}/18 · BEST ${fmt(state.ledger.best)} · PRESS C TO FLY`,
    w - 84, 84, 13, '#9fd0f5', 'right');
  drawCourseGrid(ctx, state);
  drawLandmarkList(ctx, state);
  drawRightRail(ctx, state);
  label(ctx, 'Every course: 13 rings, 3 thermals, one runway. Bronze finish · Silver beat par · Gold beat gold score · Thermal Ace full-charge landing, no stall.',
    84, h - 68, 12.5, '#cfe8ff', 'left', 600);
}
function drawCourseGrid(ctx, state) {
  const x0 = 84, y0 = 128;
  label(ctx, 'CAMPAIGN — 24 COURSES IN 4 REGIONS', x0, y0, 13, '#9fd0f5');
  COURSES.forEach((course, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = x0 + col * 156, y = y0 + 12 + row * 54;
    const region = REGIONS[Math.floor(i / 6)];
    const current = course.id === state.course.id;
    ctx.fillStyle = current ? 'rgba(255,181,46,0.24)' : 'rgba(255,247,227,0.07)';
    ctx.strokeStyle = current ? '#ffb52e' : 'rgba(255,247,227,0.22)';
    ctx.lineWidth = current ? 2.2 : 1.2;
    ctx.beginPath(); ctx.roundRect(x, y, 148, 47, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = region.tint;
    ctx.beginPath(); ctx.roundRect(x, y, 9, 47, 4); ctx.fill();
    label(ctx, `${course.id}. ${course.name}`, x + 16, y + 19, 11.5, '#fff7e3');
    label(ctx, `13 rings · par ${Math.floor(course.parSeconds / 60)}:${String(course.parSeconds % 60).padStart(2, '0')}`,
      x + 16, y + 36, 10.5, '#9fd0f5', 'left', 600);
    // Medal pips for this course.
    MEDAL_KINDS.forEach((kind, k) => {
      const earned = state.earnedMedals.has(`${course.id}-${kind.key}`);
      ctx.fillStyle = earned ? kind.colour : 'rgba(255,247,227,0.18)';
      ctx.beginPath(); ctx.arc(x + 112 + k * 9, y + 36, 3.4, 0, Math.PI * 2); ctx.fill();
    });
  });
}
function drawLandmarkList(ctx, state) {
  const x0 = 572, y0 = 128;
  label(ctx, 'LANDMARK ATLAS — 18 TO LOG', x0, y0, 13, '#9fd0f5');
  LANDMARKS.forEach((lm, i) => {
    const y = y0 + 24 + i * 24.5;
    const seen = state.seenLandmarks.has(lm.name);
    ctx.fillStyle = seen ? '#2ee6a8' : 'rgba(255,247,227,0.3)';
    ctx.beginPath(); ctx.arc(x0 + 6, y - 4, 4, 0, Math.PI * 2); ctx.fill();
    label(ctx, `${i + 1}. ${lm.name}`, x0 + 18, y, 12.5, seen ? '#fff7e3' : '#cfe8ff');
    label(ctx, lm.note, x0 + 18, y + 0, 0.1, 'rgba(0,0,0,0)'); // spacing anchor, note in tooltip data
  });
  label(ctx, 'Fly within 700 m to log one.', x0, y0 + 24 + 18 * 24.5 + 8, 11.5, '#9fd0f5', 'left', 600);
}
function drawRightRail(ctx, state) {
  const x0 = 872, y0 = 128;
  label(ctx, '12 LIVERIES (L TO SWAP)', x0, y0, 13, '#9fd0f5');
  LIVERIES.forEach((livery, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = x0 + col * 108, y = y0 + 12 + row * 52;
    const active = i === state.liveryIndex;
    ctx.fillStyle = active ? 'rgba(255,181,46,0.24)' : 'rgba(255,247,227,0.07)';
    ctx.strokeStyle = active ? '#ffb52e' : 'rgba(255,247,227,0.22)';
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.beginPath(); ctx.roundRect(x, y, 100, 45, 9); ctx.fill(); ctx.stroke();
    // Mini plane swatch: wing bar + fuselage dot in livery colours.
    ctx.fillStyle = livery.wing;
    ctx.beginPath(); ctx.roundRect(x + 12, y + 13, 76, 9, 4); ctx.fill();
    ctx.fillStyle = livery.body;
    ctx.beginPath(); ctx.ellipse(x + 50, y + 17, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = livery.stripe;
    ctx.fillRect(x + 12, y + 19, 76, 3.4);
    label(ctx, livery.name, x + 50, y + 39, 10, '#fff7e3', 'center', 700);
  });
  const modesY = y0 + 12 + 4 * 52 + 16;
  label(ctx, '4 MODES (KEYS 1–4)', x0, modesY, 13, '#9fd0f5');
  MODES.forEach((mode, i) => {
    const y = modesY + 12 + i * 40;
    const active = mode.key === state.mode.key;
    ctx.fillStyle = active ? 'rgba(46,230,168,0.2)' : 'rgba(255,247,227,0.07)';
    ctx.strokeStyle = active ? '#2ee6a8' : 'rgba(255,247,227,0.22)';
    ctx.beginPath(); ctx.roundRect(x0, y, 316, 34, 9); ctx.fill(); ctx.stroke();
    label(ctx, `${mode.icon} ${mode.label}`, x0 + 12, y + 15, 12.5, '#fff7e3');
    label(ctx, mode.blurb, x0 + 12, y + 29, 10.5, '#9fd0f5', 'left', 600);
  });
  const medalsY = modesY + 12 + 4 * 40 + 14;
  label(ctx, `MEDAL WALL — ${state.medals}/96 EARNED`, x0, medalsY, 13, '#9fd0f5');
  MEDALS.forEach((medal, i) => {
    const col = i % 24, row = Math.floor(i / 24);
    const earned = state.earnedMedals.has(medal.id);
    ctx.fillStyle = earned ? medal.colour : 'rgba(255,247,227,0.16)';
    ctx.beginPath();
    ctx.arc(x0 + 8 + col * 13, medalsY + 16 + row * 15, 4.6, 0, Math.PI * 2);
    ctx.fill();
  });
}
export function drawPause(ctx, w, h) {
  ctx.fillStyle = 'rgba(10,28,44,0.6)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 330, h / 2 - 190, 660, 380, 'rgba(13,34,52,0.96)');
  label(ctx, 'PAUSED — UPDRAFT LEDGER', w / 2, h / 2 - 132, 28, '#fff7e3', 'center');
  label(ctx, RULE_LINE, w / 2, h / 2 - 102, 15, '#ffb52e', 'center');
  const lines = [
    'Dive to charge: descending fills the charge gauge.',
    'Climb to spend: charge boosts climbs and multiplies ring score.',
    'Thread all 13 rings, then land at Home Strip to bank the pot.',
    'Stall or crash and the unbanked pot halves. Thermals give free lift.',
    '',
    '←→ / A D bank · ↑↓ pitch · W/S throttle · mouse hold steers',
    'SPACE charge-burst · G gear · F flaps · 1–4 modes · C atlas',
    'L livery · N next course · R restart course · M mute · P resume',
  ];
  lines.forEach((line, i) => label(ctx, line, w / 2, h / 2 - 58 + i * 30, 15, '#cfe8ff', 'center', 600));
}
export function drawCourseComplete(ctx, w, h, state) {
  panel(ctx, w / 2 - 320, 120, 640, 210, 'rgba(13,60,44,0.94)');
  label(ctx, `🏆 COURSE ${state.course.id} BANKED — ${state.course.name.toUpperCase()}`, w / 2, 168, 24, '#fff7e3', 'center');
  label(ctx, state.ledger.lastMath, w / 2, 202, 14, '#d8fff2', 'center', 700);
  label(ctx, `SCORE ${fmt(state.ledger.score)} · MEDALS ${state.medals}/96 · LANDINGS ${state.progress.landings}`,
    w / 2, 238, 17, '#ffd97a', 'center');
  label(ctx, 'Press N for the next course · R to fly it again · C for the atlas', w / 2, 278, 14, '#cfe8ff', 'center', 600);
}
