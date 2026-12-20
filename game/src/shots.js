// Staged screenshot states (?shot=1..4). Each one is a real game state -
// same renderer, same HUD, same data - parked at a late-game moment so
// the four screenshots narrate depth: peak ring action, the landing
// bank, the atlas catalog, and the final course at sunset.
import { MEDALS } from './medals.js';
import { LANDMARKS } from './landmarks.js';

export function stageShot(state, shot) {
  const presets = {
    1: () => stagePeakRing(state),
    2: () => stageLanding(state),
    3: () => stageAtlas(state),
    4: () => stageFinale(state),
  };
  (presets[shot] || presets[1])();
  state.frozen = true;
  state.fixedTime = 14.35;
}
function fillProgress(state, medalCount, landmarkCount) {
  state.earnedMedals = new Set(MEDALS.slice(0, medalCount).map((m) => m.id));
  state.seenLandmarks = new Set(LANDMARKS.slice(0, landmarkCount).map((l) => l.name));
  state.progress.best = Math.max(state.progress.best, state.ledger.score);
  state.ledger.best = Math.max(state.ledger.best, state.ledger.score);
}
function parkBeforeRing(state, ringIndex, backM, bank, pitch, sideM = 52) {
  const ring = state.world.rings[ringIndex];
  state.nextIndex = ringIndex;
  state.world.rings.forEach((r, i) => { r.hit = i < ringIndex; });
  const a = state.aircraft;
  a.x = ring.x - Math.sin(ring.heading) * backM - Math.cos(ring.heading) * sideM;
  a.z = ring.z - Math.cos(ring.heading) * backM + Math.sin(ring.heading) * sideM;
  a.y = ring.y + 10;
  a.heading = ring.heading + Math.atan2(sideM, backM) + bank * 0.1;
  a.bank = bank;
  a.pitch = pitch;
  a.gearDown = false;
  state.camera.snapTo(a);
  state.camera.bank = bank;
}
// Seed a charge-trail ribbon behind the staged aircraft: a descending
// gold arc (the dive that charged the gauge) flattening into the ring.
function seedTrail(state, climb) {
  const a = state.aircraft;
  const pts = [];
  for (let i = 44; i >= 0; i--) {
    const back = i * 13;
    const lift = climb ? -i * 2.6 : Math.sin(i / 44 * Math.PI) * 46 + i * 1.7;
    pts.push({
      x: a.x - Math.sin(a.heading) * back + Math.cos(a.heading) * Math.sin(i * 0.32) * 17,
      y: a.y + lift,
      z: a.z - Math.cos(a.heading) * back - Math.sin(a.heading) * Math.sin(i * 0.32) * 17,
      charging: !climb && i > 9,
      charge: Math.max(24, a.charge - i),
    });
  }
  state.trail.seed(pts);
}
function confetti(state, cx, cy) {
  const colours = ['#ffb52e', '#ffd97a', '#fff7e3', '#2ee6a8', '#ffb52e'];
  for (let i = 0; i < 42; i++) {
    const angle = i * 2.39996;
    const radius = 46 + (i % 9) * 24;
    state.particles.items.push({
      x: cx + Math.cos(angle) * radius * 1.35,
      y: cy + Math.sin(angle) * radius * 0.72,
      vx: 0, vy: 0, life: 99, age: 0,
      size: 3 + (i % 4) * 1.5, colour: colours[i % colours.length], spin: i,
    });
  }
}
function stagePeakRing(state) {
  state.startCourse(18, 'campaign');
  state.liveryIndex = 0;
  parkBeforeRing(state, 9, 132, 0.62, -0.16, 36);
  const a = state.aircraft;
  a.speedKt = 154; a.throttle = 0.88; a.charge = 96; a.vSpeed = -13.5;
  state.ledger.score = 2847600;
  state.ledger.pot = 1284000;
  state.ledger.chain = 9;
  state.ledger.ringsHit = 9;
  state.ledger.lastMath = '4,000 × CHARGE 5 × CHAIN 10 × CENTRE 3 = +600,000';
  state.elapsed = 121;
  state.message = '▼ DIVE CHARGED IT TO 96% — CLIMB SPENDS IT ▲';
  fillProgress(state, 71, 14);
  // A thermal column right at the next ring: the lift you are about to use.
  const ring = state.world.rings[9];
  state.world.thermals.push({ x: ring.x + 130, z: ring.z + 190, strength: 1.28, radius: 95 });
  confetti(state, 640, 300);
  seedTrail(state, false);
  state.popups.add(a.x + Math.sin(a.heading) * 58 + Math.cos(a.heading) * 36, a.y + 10, a.z + Math.cos(a.heading) * 58 - Math.sin(a.heading) * 36,
    '+600,000', 'LAST RING · DEAD CENTRE ×3');
}
function stageLanding(state) {
  state.startCourse(21, 'landing');
  state.liveryIndex = 3;
  const a = state.aircraft;
  // Parked closer in on the final, slightly right of the centreline and
  // turning back onto it, so Home Strip itself — threshold stripes, edge
  // lights, hangars — fills the frame ahead instead of sitting small
  // under its label. Still a genuine approach state: gear down, flaps
  // set, crosswind crab on, pot riding on the touchdown.
  a.x = 38; a.z = -252; a.y = 98;
  a.heading = -0.13; a.bank = -0.12; a.pitch = -0.17;
  a.speedKt = 84; a.throttle = 0.38; a.charge = 88; a.vSpeed = -4.2;
  a.gearDown = true; a.flaps = 2;
  state.nextIndex = state.world.rings.length;
  state.world.rings.forEach((r) => { r.hit = true; });
  state.ledger.score = 3612400;
  state.ledger.pot = 940000;
  state.ledger.chain = 13;
  state.ledger.ringsHit = 13;
  state.ledger.lastMath = '13/13 RINGS THREADED — POT RIDES ON THIS LANDING';
  state.elapsed = 186;
  state.message = 'FINAL APPROACH · XWIND 18 KT · BANK +940,000';
  fillProgress(state, 78, 15);
  state.camera.snapTo(a);
  seedTrail(state, false);
}
function stageAtlas(state) {
  state.startCourse(18, 'campaign');
  state.liveryIndex = 8;
  parkBeforeRing(state, 9, 320, 0.4, 0.05);
  const a = state.aircraft;
  a.speedKt = 126; a.throttle = 0.7; a.charge = 74; a.vSpeed = 6.5;
  state.ledger.score = 2847600;
  state.ledger.pot = 1284000;
  state.ledger.chain = 9;
  state.ledger.ringsHit = 9;
  state.ledger.lastMath = '4,000 × CHARGE 5 × CHAIN 10 × CENTRE 3 = +600,000';
  state.elapsed = 121;
  fillProgress(state, 71, 14);
  state.message = '';
  state.atlas = true;
}
function stageFinale(state) {
  state.startCourse(24, 'campaign');
  state.liveryIndex = 11;
  parkBeforeRing(state, 12, 162, -0.55, 0.2, 62);
  const a = state.aircraft;
  a.speedKt = 168; a.throttle = 0.96; a.charge = 100; a.vSpeed = 15.5;
  state.ledger.score = 5912400;
  state.ledger.pot = 1860000;
  state.ledger.chain = 12;
  state.ledger.ringsHit = 12;
  state.ledger.lastMath = '4,000 × CHARGE 5 × CHAIN 13 × CENTRE 3 = +780,000';
  state.elapsed = 204;
  state.message = '★ FINAL RING OF 312 — THEN LAND TO BANK +1,860,000';
  fillProgress(state, 92, 17);
  const ring = state.world.rings[12];
  state.world.thermals.push({ x: ring.x - 150, z: ring.z + 210, strength: 1.45, radius: 100 });
  confetti(state, 640, 286);
  seedTrail(state, true);
  state.popups.add(a.x + Math.sin(a.heading) * 62 + Math.cos(a.heading) * 38, a.y + 12, a.z + Math.cos(a.heading) * 62 - Math.sin(a.heading) * 38,
    '+780,000', 'LAST RING · DEAD CENTRE ×3');
}
