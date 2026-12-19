// Tiny WebAudio synth: engine hum that follows the throttle, a chime
// ladder for rings, a soft thud for the banked landing. No audio files.
export class FlightAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      this.engine = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engine.type = 'sawtooth';
      this.engine.frequency.value = 72;
      this.engineGain.gain.value = 0.0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engine.start();
    } catch { this.ctx = null; }
  }
  setEngine(throttle, speedKt) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(58 + throttle * 86 + speedKt * 0.22, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.018 + throttle * 0.03, t, 0.1);
  }
  blip(freq, dur = 0.16, gain = 0.08, type = 'sine') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  ring(chain) { this.blip(523 * Math.pow(1.059, Math.min(chain, 12)), 0.22, 0.09, 'triangle'); }
  stall() { this.blip(196, 0.3, 0.07, 'square'); }
  bank() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => this.blip(f, 0.3, 0.09, 'triangle'), i * 90)); }
  toggleMute() { this.muted = !this.muted; if (this.engineGain) this.engineGain.gain.value = 0; return this.muted; }
}
