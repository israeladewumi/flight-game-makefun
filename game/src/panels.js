// Full-screen panels: the Atlas (catalog of 24 courses, 18 landmarks,
// 12 liveries, 96 medals, 4 modes and 24 rival aces) and the pause/help
// card. The Atlas is a real progression screen - counts here read the
// same data modules the game logic uses, so the catalog can never drift
// from the game. It is opaque and stat-tiled: the catalog shot must sell
// the whole campaign in one frame, with the score math spelled out.
import { COURSES, REGIONS, TOTAL_RINGS } from './courses.js';
import { LANDMARKS } from './landmarks.js';
import { LIVERIES } from './liveries.js';
import { MEDALS, MEDAL_KINDS } from './medals.js';
import { MODES } from './modes.js';
import { rivalForCourse } from './rivals.js';
import { RULE_LINE, fmt } from './config.js';
import { panel, label } from './hud.js';

export function drawAtlas(ctx, w, h, state) {
  ctx.fillStyle = '#0d2236';
  ctx.fillRect(0, 0, w, h);
  // Region-tinted backdrop bands behind the panel edge.
  REGIONS.forEach((region, i) => {
    ctx.fillStyle = region.tint;
    ctx.globalAlpha = 0.16;
    ctx.fillRect((w / 4) * i, 0, w / 4, h);
    ctx.globalAlpha = 1;
  });
  panel(ctx, 28, 18, w - 56, h - 48, 'rgba(13,34,52,0.97)');
  label(ctx, 'UPDRAFT LEDGER — PILOT ATLAS', 56, 56, 29, '#fff7e3');
  label(ctx, `${RULE_LINE} · PRESS C TO FLY`, 56, 80, 14, '#ffb52e');
  label(ctx, `BEST ${fmt(state.ledger.best)} · BANKED ${fmt(state.ledger.score)} · POT +${fmt(state.ledger.pot)}`,
    w - 56, 56, 14, '#9fd0f5', 'right');
  label(ctx, `MEDALS ${state.medals}/96 · LANDMARKS LOGGED ${state.landmarksSeen}/18`,
    w - 56, 80, 14, '#2ee6a8', 'right');
  drawStatTiles(ctx, w, state);
  drawCourseGrid(ctx, state);
  drawLandmarkList(ctx, state);
  drawRightRail(ctx, state);
  drawExplainerCards(ctx, w, h);
  label(ctx, 'Every course: 13 rings, 3 thermals, one runway, one rival ace. Bronze finish · Silver beat par · Gold beat gold score · Thermal Ace full-charge landing, no stall.',
    56, h - 40, 12.5, '#cfe8ff', 'left', 600);
}
// Six big-number tiles: the whole content spec readable at thumbnail size.
function drawStatTiles(ctx, w, state) {
  const tiles = [
    ['24', 'COURSES · 4 REGIONS'], [String(TOTAL_RINGS), 'RINGS TO THREAD'],
    [`${state.medals}/96`, 'MEDALS EARNED'], [`${state.landmarksSeen}/18`, 'LANDMARKS LOGGED'],
    ['12', 'LIVERIES · L TO SWAP'], ['4', 'MODES · KEYS 1-4'],
  ];
  const tw = (w - 112 - 5 * 10) / 6;
  tiles.forEach(([big, small], i) => {
    const x = 56 + i * (tw + 10);
    ctx.fillStyle = 'rgba(255,181,46,0.13)';
    ctx.strokeStyle = 'rgba(255,181,46,0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(x, 92, tw, 46, 10); ctx.fill(); ctx.stroke();
    label(ctx, big, x + tw / 2, 120, 23, '#ffd97a', 'center');
    label(ctx, small, x + tw / 2, 134, 9.5, '#9fd0f5', 'center');
  });
}
function drawCourseGrid(ctx, state) {
  const x0 = 56, y0 = 158;
  label(ctx, 'CAMPAIGN — 24 COURSES, A RIVAL ACE ON EVERY ONE', x0, y0, 13, '#9fd0f5');
  COURSES.forEach((course, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = x0 + col * 156, y = y0 + 10 + row * 45;
    const region = REGIONS[Math.floor(i / 6)];
    const current = course.id === state.course.id;
    ctx.fillStyle = current ? 'rgba(255,181,46,0.26)' : 'rgba(255,247,227,0.07)';
    ctx.strokeStyle = current ? '#ffb52e' : 'rgba(255,247,227,0.22)';
    ctx.lineWidth = current ? 2.2 : 1.2;
    ctx.beginPath(); ctx.roundRect(x, y, 148, 40, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = region.tint;
    ctx.beginPath(); ctx.roundRect(x, y, 9, 40, 4); ctx.fill();
    label(ctx, `${course.id}. ${course.name}`, x + 15, y + 16, 11, '#fff7e3');
    label(ctx, `par ${Math.floor(course.parSeconds / 60)}:${String(course.parSeconds % 60).padStart(2, '0')} · gold ${(course.goldScore / 1000000).toFixed(2)}M`,
      x + 15, y + 31, 9.8, '#9fd0f5', 'left', 600);
    MEDAL_KINDS.forEach((kind, k) => {
      const earned = state.earnedMedals.has(`${course.id}-${kind.key}`);
      ctx.fillStyle = earned ? kind.colour : 'rgba(255,247,227,0.18)';
      ctx.beginPath(); ctx.arc(x + 112 + k * 9, y + 29, 3.4, 0, Math.PI * 2); ctx.fill();
    });
  });
  const ace = rivalForCourse(state.course.id);
  label(ctx, `COURSE ${state.course.id} RIVAL ACE: ${ace.name.toUpperCase()} — ${ace.taunt}`,
    x0, y0 + 10 + 8 * 45 + 16, 11.5, '#ffd97a');
}
function drawLandmarkList(ctx, state) {
  const x0 = 548, y0 = 158;
  label(ctx, 'LANDMARK ATLAS — 18 TO LOG', x0, y0, 13, '#9fd0f5');
  LANDMARKS.forEach((lm, i) => {
    const y = y0 + 20 + i * 20.6;
    const seen = state.seenLandmarks.has(lm.name);
    ctx.fillStyle = seen ? '#2ee6a8' : 'rgba(255,247,227,0.3)';
    ctx.beginPath(); ctx.arc(x0 + 6, y - 4, 4, 0, Math.PI * 2); ctx.fill();
    label(ctx, `${i + 1}. ${lm.name}`, x0 + 18, y, 11.8, seen ? '#fff7e3' : '#cfe8ff');
    label(ctx, seen ? '✓ logged' : lm.note, x0 + 196, y, 10, seen ? '#2ee6a8' : '#7fa8c9', 'left', 600);
  });
  label(ctx, 'Fly within 700 m to log one.',
    x0, y0 + 20 + 18 * 20.6 + 6, 10.8, '#9fd0f5', 'left', 600);
}
function drawRightRail(ctx, state) {
  const x0 = 884, y0 = 158;
  label(ctx, '12 LIVERIES (L TO SWAP)', x0, y0, 13, '#9fd0f5');
  LIVERIES.forEach((livery, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = x0 + col * 108, y = y0 + 10 + row * 45;
    const active = i === state.liveryIndex;
    ctx.fillStyle = active ? 'rgba(255,181,46,0.24)' : 'rgba(255,247,227,0.07)';
    ctx.strokeStyle = active ? '#ffb52e' : 'rgba(255,247,227,0.22)';
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.beginPath(); ctx.roundRect(x, y, 100, 39, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = livery.wing;
    ctx.beginPath(); ctx.roundRect(x + 12, y + 10, 76, 9, 4); ctx.fill();
    ctx.fillStyle = livery.body;
    ctx.beginPath(); ctx.ellipse(x + 50, y + 14, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = livery.stripe;
    ctx.fillRect(x + 12, y + 16, 76, 3.4);
    label(ctx, livery.name, x + 50, y + 34, 9.8, '#fff7e3', 'center', 700);
  });
  const modesY = y0 + 10 + 4 * 45 + 14;
  label(ctx, '4 MODES (KEYS 1–4)', x0, modesY, 13, '#9fd0f5');
  MODES.forEach((mode, i) => {
    const y = modesY + 10 + i * 35;
    const active = mode.key === state.mode.key;
    ctx.fillStyle = active ? 'rgba(46,230,168,0.2)' : 'rgba(255,247,227,0.07)';
    ctx.strokeStyle = active ? '#2ee6a8' : 'rgba(255,247,227,0.22)';
    ctx.beginPath(); ctx.roundRect(x0, y, 316, 30, 9); ctx.fill(); ctx.stroke();
    label(ctx, `${mode.icon} ${mode.label}`, x0 + 12, y + 19, 12, '#fff7e3');
    const shortBlurb = ['312 rings, bank every pot', '+8 s per clean ring',
      'crosswind final approach', '18 landmarks, no clock'][i];
    label(ctx, shortBlurb, x0 + 170, y + 19, 9.6, '#9fd0f5', 'left', 600);
  });
  const medalsY = modesY + 10 + 4 * 35 + 16;
  label(ctx, `MEDAL WALL — ${state.medals}/96 EARNED`, x0, medalsY, 13, '#9fd0f5');
  MEDALS.forEach((medal, i) => {
    const col = i % 24, row = Math.floor(i / 24);
    const earned = state.earnedMedals.has(medal.id);
    ctx.fillStyle = earned ? medal.colour : 'rgba(255,247,227,0.16)';
    ctx.beginPath();
    ctx.arc(x0 + 8 + col * 13, medalsY + 15 + row * 14, 4.6, 0, Math.PI * 2);
    ctx.fill();
  });
}
// Four explainer cards along the bottom: rule, risk, math, bank - the
// whole game argued in one row, winner-style.
function drawExplainerCards(ctx, w, h) {
  const cards = [
    ['ONE RULE', 'Dive to charge. Climb to spend.', 'Land to bank. That is the game.'],
    ['RISK PAYS', 'The pot rides unbanked.', 'Stall or crash and it halves.'],
    ['SCORE MATH', '4,000 × CHARGE × CHAIN × CENTRE', 'Dead centre pays ×3.'],
    ['BANK OR BUST', '13 rings, then Home Strip.', 'Grease it: +60,000 and the pot.'],
  ];
  const cw = (w - 112 - 3 * 10) / 4, y = h - 118;
  cards.forEach(([title, line1, line2], i) => {
    const x = 56 + i * (cw + 10);
    ctx.fillStyle = i === 2 ? 'rgba(255,181,46,0.18)' : 'rgba(255,247,227,0.07)';
    ctx.strokeStyle = i === 2 ? '#ffb52e' : 'rgba(255,247,227,0.25)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(x, y, cw, 58, 10); ctx.fill(); ctx.stroke();
    label(ctx, title, x + 13, y + 20, 12, '#ffb52e');
    label(ctx, line1, x + 13, y + 38, 11.3, '#fff7e3', 'left', 700);
    label(ctx, line2, x + 13, y + 52, 10.8, '#cfe8ff', 'left', 600);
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
