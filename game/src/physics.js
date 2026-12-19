// Flight model built around the one rule: DIVE TO CHARGE, CLIMB TO SPEND.
// Descending banks charge; climbing and hard turns spend it; charge feeds
// the score multiplier and a burst of climb power. Too slow is a stall:
// the nose drops, the pot halves, and only a dive buys the speed back.
import { WORLD, clamp, wrapAngle } from './config.js';
import { terrainHeight } from './terrain.js';
import { thermalLiftAt } from './world.js';

export class Aircraft {
  constructor(start) { this.reset(start); }
  reset(start) {
    this.x = start.x; this.z = start.z; this.y = start.y;
    this.heading = start.heading || 0;
    this.bank = 0; this.pitch = 0;
    this.speedKt = 112; this.throttle = 0.62;
    this.charge = 42; this.vSpeed = 0;
    this.stalled = false; this.stallCount = 0;
    this.onGround = false; this.crashed = false;
    this.gearDown = true; this.flaps = 0;
    this.inThermal = 0; this.gForce = 1;
  }
  get altitudeFt() { return Math.round(this.y * 3.281); }
  get aglFt() { return Math.max(0, Math.round((this.y - terrainHeight(this.x, this.z)) * 3.281)); }
  step(dt, controls, thermals, wind) {
    const targetBank = clamp(controls.roll, -1, 1) * 1.05;
    this.bank += (targetBank - this.bank) * Math.min(1, dt * 3.4);
    const targetPitch = clamp(controls.pitch, -1, 1) * 0.52;
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 2.6);
    this.throttle = clamp(this.throttle + controls.throttleDelta * dt * 0.55, 0, 1);

    // Turn rate grows with bank; hard turns bleed speed and charge.
    this.heading = wrapAngle(this.heading + Math.sin(this.bank) * dt * 0.62);
    const turnLoad = Math.abs(Math.sin(this.bank));
    this.gForce = 1 / Math.max(0.42, Math.cos(this.bank));

    // Energy: throttle pushes, pitch trades speed for height, drag bites.
    const pitchEffect = -Math.sin(this.pitch) * 46;
    const thrust = (this.throttle - 0.34) * 34;
    const drag = (this.speedKt - 96) * 0.055 + turnLoad * 9 + this.flaps * 5;
    this.speedKt = clamp(this.speedKt + (thrust + pitchEffect - drag) * dt, 24, WORLD.redlineKt + 26);

    // Vertical speed from pitch, charge-assisted climb and thermals.
    this.inThermal = thermalLiftAt(thermals, this.x, this.z);
    const chargeBoost = this.pitch > 0.08 && this.charge > 0 ? Math.min(9, this.charge * 0.09) : 0;
    let climb = Math.sin(this.pitch) * this.speedKt * 0.16 + this.inThermal * 13 + chargeBoost;
    if (this.stalled) climb = -26 - (WORLD.stallKt - this.speedKt) * 0.4;
    this.vSpeed = climb;
    this.y += climb * dt;

    // The rule itself: dive charges, climb + hard turns spend.
    if (climb < -3) this.charge = clamp(this.charge + (-climb) * dt * 1.9, 0, WORLD.chargeMax);
    if (climb > 3) this.charge = clamp(this.charge - climb * dt * 1.15, 0, WORLD.chargeMax);
    if (turnLoad > 0.62) this.charge = clamp(this.charge - (turnLoad - 0.62) * dt * 14, 0, WORLD.chargeMax);
    if (this.inThermal > 0.25) this.charge = clamp(this.charge + this.inThermal * dt * 7, 0, WORLD.chargeMax);

    // Stall: below the line the wing gives up until speed returns.
    const wasStalled = this.stalled;
    this.stalled = this.speedKt < WORLD.stallKt + turnLoad * 16 && !this.onGround;
    if (this.stalled && !wasStalled) this.stallCount += 1;
    if (this.stalled) this.pitch += (-0.34 - this.pitch) * Math.min(1, dt * 2);

    // Move through the world, with a whisper of crosswind drift.
    const speedMs = this.speedKt * 0.514;
    this.x += (Math.sin(this.heading) * speedMs + (wind?.x || 0)) * dt;
    this.z += (Math.cos(this.heading) * speedMs + (wind?.z || 0)) * dt;
    this.y = Math.min(this.y, WORLD.ceilingFt / 3.281);

    const ground = terrainHeight(this.x, this.z);
    if (this.y <= ground + 2.2) {
      this.y = ground + 2.2;
      this.onGround = true;
      if (climb < -9 || Math.abs(this.bank) > 0.5 || this.speedKt > 132) this.crashed = true;
    } else if (this.y > ground + 9) {
      this.onGround = false;
    }
    return this;
  }
}
export function landingGrade(aircraft, runway) {
  const lateral = Math.abs(aircraft.x - runway.x);
  const along = aircraft.z - (runway.z - runway.lengthM / 2);
  const onStrip = lateral < runway.widthM / 2 && along > 0 && along < runway.lengthM;
  const aligned = Math.abs(wrapAngle(aircraft.heading - runway.heading)) < 0.22;
  return { onStrip, aligned, lateral, along };
}
