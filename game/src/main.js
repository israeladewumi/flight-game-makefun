// UPDRAFT LEDGER - boot, game state and the main loop.
// One rule runs the whole game: DIVE TO CHARGE, CLIMB TO SPEND,
// LAND TO BANK. 24 courses x 13 rings = 312 rings, 96 medals,
// 18 landmarks, 12 liveries, 4 modes, one valley to learn by heart.
import { ChaseCamera } from './camera.js';
import { Aircraft, landingGrade } from './physics.js';
import { buildCourse } from './world.js';
import { courseById, COURSES } from './courses.js';
import { modeByKey, MODES } from './modes.js';
import { Ledger, ringValue, landingBonus } from './score.js';
import { medalCount } from './medals.js';
import { LANDMARKS } from './landmarks.js';
import { liveryByIndex, LIVERIES } from './liveries.js';
import { Input } from './input.js';
import { FlightAudio } from './audio.js';
import { Particles, drawSpeedStreaks } from './particles.js';
import { loadProgress, saveProgress } from './progress.js';
import { drawSky } from './render-sky.js';
import { drawTerrain } from './render-terrain.js';
import { drawGroundObjects } from './render-objects.js';
import { drawRings, drawThermals, drawRunway } from './render-rings.js';
import { drawAircraft, drawGhostRival } from './render-aircraft.js';
import { rivalLine } from './rivals.js';
import { drawHud } from './hud.js';
import { drawAtlas, drawPause, drawCourseComplete } from './panels.js';
import { stageShot } from './shots.js';
import { judgeHoopCrossing } from './hoop.js';
import { ChargeTrail, ScorePopups } from './trail.js';
import { fmt, clamp } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const statusEl = document.getElementById('status');

class Game {
  constructor() {
    this.progress = loadProgress();
    this.earnedMedals = new Set(this.progress.medals);
    this.seenLandmarks = new Set(this.progress.landmarks);
    this.ledger = new Ledger();
    this.ledger.best = this.progress.best || 0;
    this.camera = new ChaseCamera(W, H);
    this.particles = new Particles();
    this.trail = new ChargeTrail();
    this.popups = new ScorePopups();
    this.prevPos = null;
    this.audio = new FlightAudio();
    this.liveryIndex = this.progress.livery || 0;
    this.paused = false;
    this.atlas = false;
    this.complete = false;
    this.frozen = false;
    this.fixedTime = 0;
    this.message = '';
    this.messageUntil = 0;
    this.elapsed = 0;
    this.timeLeft = null;
    this.courseStalls = 0;
    this.courseStartScore = 0;
    this.wasStalled = false;
    this.input = new Input(canvas, (key) => this.onKey(key));
    canvas.addEventListener('pointerdown', () => this.audio.ensure());
    this.startCourse(this.progress.course || 1, this.progress.mode || 'campaign');
    this.say('DIVE TO CHARGE · CLIMB TO SPEND · THREAD RING 1', 5);
  }
  get course() { return courseById(this.courseId); }
  get mode() { return modeByKey(this.modeKey); }
  get medals() { return medalCount(this.earnedMedals); }
  get landmarksSeen() { return this.seenLandmarks.size; }
  get ringsHit() { return this.world.rings.filter((r) => r.hit).length; }
  get nextRing() { return this.world.rings[this.nextIndex] || null; }
  get landingPhase() { return this.nextIndex >= this.world.rings.length; }

  startCourse(courseId, modeKey) {
    this.courseId = clamp(courseId, 1, COURSES.length);
    this.modeKey = modeKey || this.modeKey || 'campaign';
    this.world = buildCourse(this.courseId);
    this.aircraft = new Aircraft(this.world.start);
    this.nextIndex = 0;
    this.elapsed = 0;
    this.complete = false;
    this.courseStalls = 0;
    this.courseStartScore = this.ledger.score;
    this.timeLeft = this.mode.timeLimit;
    if (this.modeKey === 'landing') {
      // Parked on final approach with a pot already riding on the landing.
      const a = this.aircraft;
      a.x = 60; a.z = -900; a.y = 210; a.heading = -0.05;
      a.speedKt = 96; a.gearDown = true; a.flaps = 1; a.charge = 72;
      this.nextIndex = this.world.rings.length;
      this.world.rings.forEach((r) => { r.hit = true; });
      if (this.ledger.pot === 0) this.ledger.pot = 640000;
      this.say('LANDING CHALLENGE — CROSSWIND 18 KT, BANK THE POT', 5);
    }
    this.camera.snapTo(this.aircraft);
    this.trail.clear();
    this.prevPos = null;
    this.progress.course = this.courseId;
    this.progress.mode = this.modeKey;
    this.persist();
  }
  say(text, seconds = 3.4) {
    this.message = text;
    this.messageUntil = performance.now() / 1000 + seconds;
    if (statusEl) statusEl.textContent = text;
  }
  persist() {
    this.progress.medals = [...this.earnedMedals];
    this.progress.landmarks = [...this.seenLandmarks];
    this.progress.best = Math.max(this.progress.best || 0, this.ledger.best, this.ledger.score);
    this.progress.livery = this.liveryIndex;
    saveProgress(this.progress);
  }
  onKey(key) {
    this.audio.ensure();
    if (key === 'c') { this.atlas = !this.atlas; return; }
    if (key === 'p' || key === 'escape') { this.paused = !this.paused; return; }
    if (key === 'm') { this.say(this.audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.6); return; }
    if (key === 'l') {
      this.liveryIndex = (this.liveryIndex + 1) % LIVERIES.length;
      this.say(`LIVERY: ${liveryByIndex(this.liveryIndex).name.toUpperCase()} — ${liveryByIndex(this.liveryIndex).perk}`, 2.6);
      this.persist();
      return;
    }
    if (key === 'g') { this.aircraft.gearDown = !this.aircraft.gearDown; return; }
    if (key === 'f') { this.aircraft.flaps = (this.aircraft.flaps + 1) % 3; return; }
    if (key === 'r') { this.startCourse(this.courseId, this.modeKey); this.say('COURSE RESTARTED', 2); return; }
    if (key === 'n') {
      const next = this.courseId >= COURSES.length ? 1 : this.courseId + 1;
      this.startCourse(next, this.modeKey === 'landing' ? 'campaign' : this.modeKey);
      this.say(`COURSE ${next}/24 — ${this.course.name.toUpperCase()}`, 3.4);
      return;
    }
    const modeIdx = ['1', '2', '3', '4'].indexOf(key);
    if (modeIdx >= 0) {
      this.startCourse(this.courseId, MODES[modeIdx].key);
      this.say(`${MODES[modeIdx].label} — ${MODES[modeIdx].blurb.toUpperCase()}`, 3.6);
    }
  }
  update(dt) {
    if (this.paused || this.atlas || this.complete) return;
    this.elapsed += dt;
    if (this.timeLeft != null) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = this.mode.timeLimit;
        this.ledger.halvePot('TIME UP');
        this.say('⏱ TIME UP — POT HALVED, CLOCK RESET', 3.4);
      }
    }
    const controls = this.input.controls();
    const wind = this.mode.crosswindKt
      ? { x: this.mode.crosswindKt * 0.42, z: 0 }
      : { x: this.course.windKt * 0.16, z: 0 };
    const a = this.aircraft;
    // Charge-burst: spend the gauge on a powered climb.
    if (controls.burst && a.charge > 4) {
      a.y += dt * 21;
      a.charge = Math.max(0, a.charge - dt * 26);
      a.pitch += (0.34 - a.pitch) * Math.min(1, dt * 4);
    }
    this.prevPos = { x: a.x, y: a.y, z: a.z };
    a.step(dt, controls, this.world.thermals, wind);
    this.trail.record(a, dt);
    this.popups.update(dt);
    this.camera.follow(a, dt);
    this.audio.setEngine(a.throttle, a.speedKt);
    if (a.stalled && !this.wasStalled) {
      this.courseStalls += 1;
      this.camera.shake = 0.8;
      this.audio.stall();
      if (this.ledger.pot > 0) this.ledger.halvePot('STALL');
      this.say('⚠ STALL — POT HALVED, DIVE TO RECOVER', 3);
    }
    this.wasStalled = a.stalled;
    this.checkRing();
    this.checkLandmarks();
    this.checkLanding();
    this.particles.update(dt);
  }
  checkRing() {
    const ring = this.nextRing;
    if (!ring || !this.prevPos) return;
    const a = this.aircraft;
    // True hoop-plane crossing: the segment flown this step must pierce
    // the ring's plane inside its 26 m radius. Near misses warn instead.
    const verdict = judgeHoopCrossing(ring, this.prevPos, a);
    if (verdict.rimmed) {
      this.say(`RIMMED RING ${ring.index}/13 — ${Math.round(verdict.radialM)} m OFF CENTRE, COME BACK THROUGH THE HOOP`, 2.6);
      return;
    }
    if (!verdict.threaded) return;
    ring.hit = true;
    this.nextIndex += 1;
    const centre = verdict.centre;
    if (this.mode.scoring) {
      const value = ringValue({ centre, charge: a.charge, chain: this.ledger.chain });
      this.ledger.addRing(value);
      this.ledger.lastMath = `${value.label} = +${fmt(value.total)}`;
      this.say(`RING ${ring.index}/13 ✓ +${fmt(value.total)} — ${centre > 0.82 ? 'DEAD CENTRE ×3' : 'THREADED'}`, 2.8);
      this.popups.add(ring.x, ring.y + 30, ring.z, `+${fmt(value.total)}`,
        centre > 0.82 ? 'DEAD CENTRE ×3' : value.label);
    } else {
      this.say(`RING ${ring.index}/13 ✓ — FREE FLIGHT, NO POT`, 2.4);
    }
    if (this.timeLeft != null) this.timeLeft += 8;
    this.audio.ring(this.ledger.chain);
    this.particles.burst(W / 2, H * 0.42, ['#ffb52e', '#ff5d47', '#2ee6a8', '#fff7e3'], 52, 340);
    if (this.landingPhase) this.say('ALL 13 RINGS ✓ — LAND AT HOME STRIP TO BANK THE POT', 4.5);
  }
  checkLandmarks() {
    const a = this.aircraft;
    for (const lm of LANDMARKS) {
      if (this.seenLandmarks.has(lm.name)) continue;
      if (Math.hypot(lm.x - a.x, lm.z - a.z) < 700) {
        this.seenLandmarks.add(lm.name);
        this.say(`📍 LANDMARK LOGGED ${this.seenLandmarks.size}/18 — ${lm.name.toUpperCase()}`, 3.2);
        this.persist();
      }
    }
  }
  checkLanding() {
    const a = this.aircraft;
    if (a.crashed) {
      this.ledger.halvePot('CRASH');
      this.camera.shake = 1.4;
      this.say('💥 HARD ARRIVAL — POT HALVED, BACK IN THE AIR', 3.6);
      const start = this.world.start;
      a.reset({ ...start, y: start.y + 160 });
      a.charge = 30;
      this.camera.snapTo(a);
      return;
    }
    if (!a.onGround || !this.landingPhase || this.complete) return;
    const grade = landingGrade(a, this.world.runway);
    if (grade.onStrip && grade.aligned && a.speedKt < 118) {
      const bonus = landingBonus({
        sinkRate: Math.abs(Math.min(0, a.vSpeed)),
        centrelineM: grade.lateral,
        charge: a.charge,
      });
      const banked = this.ledger.bank(bonus);
      this.progress.landings = (this.progress.landings || 0) + 1;
      this.awardMedals();
      this.complete = true;
      this.audio.bank();
      this.particles.dust(W / 2 - 90, H * 0.72);
      this.particles.dust(W / 2 + 90, H * 0.72);
      this.say(`🏆 LANDED — BANKED +${fmt(banked)}`, 5);
      this.persist();
    } else if (a.speedKt < 40) {
      this.say('TOUCHED DOWN OFF THE STRIP — THROTTLE UP AND GO AROUND', 3.4);
    }
  }
  awardMedals() {
    const id = this.courseId;
    this.earnedMedals.add(`${id}-bronze`);
    if (this.elapsed <= this.course.parSeconds) this.earnedMedals.add(`${id}-silver`);
    if (this.ledger.score - this.courseStartScore >= this.course.goldScore) this.earnedMedals.add(`${id}-gold`);
    if (this.aircraft.charge >= 80 && this.courseStalls === 0) this.earnedMedals.add(`${id}-ace`);
  }
  render(time) {
    const a = this.aircraft;
    drawSky(ctx, W, H, this.course.sky, time, a.heading);
    drawTerrain(ctx, this.camera);
    drawGroundObjects(ctx, this.camera, a, time);
    drawRunway(ctx, this.camera, this.world.runway, time, this.landingPhase);
    drawThermals(ctx, this.camera, this.world.thermals, time);
    drawRings(ctx, this.camera, this.world.rings, this.nextIndex, a, time);
    this.trail.draw(ctx, this.camera);
    if (!this.landingPhase && !this.atlas) {
      drawGhostRival(ctx, W, H, a, rivalLine(this.course, this.ringsHit, this.elapsed), time);
    }
    drawAircraft(ctx, W, H, a, liveryByIndex(this.liveryIndex), time);
    drawSpeedStreaks(ctx, W, H, a.speedKt, time);
    this.particles.draw(ctx);
    this.popups.draw(ctx, this.camera);
    const showMessage = this.frozen || performance.now() / 1000 < this.messageUntil;
    drawHud(ctx, W, H, {
      aircraft: a,
      ledger: this.ledger,
      course: this.course,
      mode: this.mode,
      nextRing: this.nextRing,
      nextIndex: this.nextIndex,
      rings: this.world.rings,
      runway: this.world.runway,
      ringsHit: this.ringsHit,
      medals: this.medals,
      landmarksSeen: this.landmarksSeen,
      elapsed: this.elapsed,
      timeLeft: this.timeLeft,
      message: showMessage && !a.stalled && a.inThermal <= 0.3 ? this.message : '',
    });
    if (this.atlas) {
      drawAtlas(ctx, W, H, {
        course: this.course, mode: this.mode, ledger: this.ledger,
        medals: this.medals, landmarksSeen: this.landmarksSeen,
        earnedMedals: this.earnedMedals, seenLandmarks: this.seenLandmarks,
        liveryIndex: this.liveryIndex, progress: this.progress,
      });
    }
    if (this.paused) drawPause(ctx, W, H);
    if (this.complete && !this.frozen) {
      drawCourseComplete(ctx, W, H, {
        course: this.course, ledger: this.ledger, medals: this.medals, progress: this.progress,
      });
    }
  }
}

const game = new Game();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(game, Number(shot));
window.__updraft = game; // playtest hook: state inspection from the console

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) game.update(dt);
  game.render(game.frozen ? game.fixedTime : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
