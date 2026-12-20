// Node smoke test for the flight model and content counts.
// Run: node tools/smoke.mjs
import { COURSES, TOTAL_RINGS } from '../game/src/courses.js';
import { MEDALS } from '../game/src/medals.js';
import { LANDMARKS } from '../game/src/landmarks.js';
import { LIVERIES } from '../game/src/liveries.js';
import { MODES } from '../game/src/modes.js';
import { buildCourse } from '../game/src/world.js';
import { Aircraft, landingGrade } from '../game/src/physics.js';
import { Ledger, ringValue, landingBonus } from '../game/src/score.js';
import { judgeHoopCrossing } from '../game/src/hoop.js';
import { RIVAL_ACES, rivalGapSeconds } from '../game/src/rivals.js';

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok' : 'FAIL'} ${name} ${detail}`);
  if (!ok) failures++;
};
check('24 courses', COURSES.length === 24);
check('312 rings', TOTAL_RINGS === 312, `(${TOTAL_RINGS})`);
check('96 medals', MEDALS.length === 96);
check('18 landmarks', LANDMARKS.length === 18);
check('12 liveries', LIVERIES.length === 12);
check('4 modes', MODES.length === 4);
for (const id of [1, 12, 18, 24]) {
  const world = buildCourse(id);
  check(`course ${id} has 13 rings + 3 thermals`,
    world.rings.length === 13 && world.thermals.length === 3);
}
// Dive charges, climb spends.
const plane = new Aircraft({ x: 0, z: 0, y: 600, heading: 0 });
plane.charge = 20;
for (let i = 0; i < 180; i++) plane.step(1 / 60, { roll: 0, pitch: -0.9, throttleDelta: 0 }, [], null);
check('dive charges the gauge', plane.charge > 45, `(charge ${plane.charge.toFixed(0)}%, speed ${plane.speedKt.toFixed(0)}kt)`);
const charged = plane.charge;
for (let i = 0; i < 180; i++) plane.step(1 / 60, { roll: 0, pitch: 0.9, throttleDelta: 0.4 }, [], null);
check('climb spends charge', plane.charge < charged, `(charge ${charged.toFixed(0)}% -> ${plane.charge.toFixed(0)}%)`);
// Stall when slow and nose-high.
const slow = new Aircraft({ x: 0, z: 0, y: 800, heading: 0 });
slow.speedKt = 40;
slow.step(1 / 60, { roll: 0, pitch: 0.4, throttleDelta: -1 }, [], null);
check('stall triggers below the line', slow.stalled === true);
// Ring scoring arithmetic.
const value = ringValue({ centre: 0.95, charge: 96, chain: 9 });
check('ring value 4000x5x10x3', value.total === 600000, `(${value.label} = ${value.total})`);
const ledger = new Ledger();
ledger.addRing(value);
ledger.halvePot('STALL');
check('pot halves on stall', ledger.pot === 300000);
const bonus = landingBonus({ sinkRate: 1.2, centrelineM: 4, charge: 88 });
const banked = ledger.bank(bonus);
check('landing banks pot + bonus', banked === 300000 + bonus.total && ledger.pot === 0);
// Landing grade on the strip.
const world = buildCourse(1);
const onStrip = new Aircraft({ x: 3, z: 200, y: 2, heading: 0.02 });
check('landing grade recognises the strip', landingGrade(onStrip, world.runway).onStrip === true);
// True hoop-plane crossing: centre, rim and near-miss verdicts.
const hoop = { x: 0, y: 400, z: 1000, heading: 0 };
const dead = judgeHoopCrossing(hoop, { x: 0, y: 400, z: 940 }, { x: 0, y: 400, z: 1060 });
check('hoop dead-centre crossing threads', dead.threaded && dead.centre > 0.99, `(centre ${dead.centre.toFixed(2)})`);
const edge = judgeHoopCrossing(hoop, { x: 20, y: 400, z: 940 }, { x: 20, y: 400, z: 1060 });
check('hoop edge crossing threads at low centre', edge.threaded && edge.centre < 0.3, `(centre ${edge.centre.toFixed(2)})`);
const rim = judgeHoopCrossing(hoop, { x: 34, y: 400, z: 940 }, { x: 34, y: 400, z: 1060 });
check('hoop rim crossing warns, does not collect', !rim.threaded && rim.rimmed);
const near = judgeHoopCrossing(hoop, { x: 0, y: 400, z: 900 }, { x: 0, y: 400, z: 960 });
check('flying near a hoop does not collect it', !near.threaded && !near.rimmed);
check('24 rival aces, one per course', RIVAL_ACES.length === 24);
check('rival gap sign: fast pilot clear of the ace',
  rivalGapSeconds(COURSES[17], 9, 121) > 0 && rivalGapSeconds(COURSES[17], 9, 400) < 0);
console.log(failures === 0 ? 'SMOKE PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
