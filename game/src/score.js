// Scoring: rings feed an UNBANKED pot. The multiplier is spelled out on
// the HUD as CHARGE x CHAIN x CENTRE so the arithmetic is always visible.
// Crashing or stalling halves the pot; landing banks it into the score.
export function ringValue({ centre, charge, chain }) {
  const base = 4000;
  const chargeMult = Math.min(5, 1 + Math.floor(charge / 20)); // x1..x5, x5 from 80%
  const chainMult = 1 + Math.min(chain, 12);           // x1..x13
  const centreMult = centre > 0.82 ? 3 : centre > 0.55 ? 2 : 1;
  return {
    base, chargeMult, chainMult, centreMult,
    total: base * chargeMult * chainMult * centreMult,
    label: `${base.toLocaleString('en-GB')} × CHARGE ${chargeMult} × CHAIN ${chainMult} × CENTRE ${centreMult}`,
  };
}
export function landingBonus({ sinkRate, centrelineM, charge }) {
  const grease = sinkRate < 1.6 ? 60000 : sinkRate < 3 ? 30000 : 10000;
  const line = Math.max(0, 40000 - Math.round(centrelineM) * 900);
  const chargeBonus = Math.round(charge) * 450;
  return { grease, line, chargeBonus, total: grease + line + chargeBonus };
}
export class Ledger {
  constructor() { this.reset(); }
  reset() {
    this.score = 0; this.pot = 0; this.best = 0;
    this.chain = 0; this.ringsHit = 0; this.lastMath = '';
    this.lastGain = 0; this.bankedTotal = 0;
  }
  addRing(value) {
    this.pot += value.total;
    this.chain += 1;
    this.ringsHit += 1;
    this.lastMath = value.label;
    this.lastGain = value.total;
    return value.total;
  }
  halvePot(reason) {
    const lost = Math.floor(this.pot / 2);
    this.pot -= lost; this.chain = 0;
    this.lastMath = `${reason}: pot halved, −${lost.toLocaleString('en-GB')}`;
    return lost;
  }
  bank(bonus) {
    const banked = this.pot + bonus.total;
    this.score += banked;
    this.bankedTotal += banked;
    this.best = Math.max(this.best, this.score);
    this.pot = 0; this.chain = 0;
    this.lastMath = `LANDED: pot + grease ${bonus.grease.toLocaleString('en-GB')} + line ${bonus.line.toLocaleString('en-GB')}`;
    this.lastGain = banked;
    return banked;
  }
}
