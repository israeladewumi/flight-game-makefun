// Keyboard + mouse controls. Arrows / WASD fly, Shift-Ctrl or W-S work
// the throttle, the mouse steers gently when held, Space spends charge
// on a climb burst, G gear, F flaps, 1-4 modes, C catalog, P pause.
export class Input {
  constructor(canvas, onAction) {
    this.keys = new Set();
    this.mouse = { down: false, x: 0.5, y: 0.5 };
    this.onAction = onAction;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.onAction(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (e) => { this.mouse.down = true; this.track(e, canvas); });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
    canvas.addEventListener('pointermove', (e) => this.track(e, canvas));
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.wheelDelta = (this.wheelDelta || 0) - Math.sign(e.deltaY) * 0.08;
    }, { passive: false });
  }
  track(e, canvas) {
    const r = canvas.getBoundingClientRect();
    this.mouse.x = (e.clientX - r.left) / r.width;
    this.mouse.y = (e.clientY - r.top) / r.height;
  }
  controls() {
    const k = this.keys;
    let roll = 0, pitch = 0, throttleDelta = 0;
    if (k.has('arrowleft') || k.has('a')) roll -= 1;
    if (k.has('arrowright') || k.has('d')) roll += 1;
    if (k.has('arrowup')) pitch += 1;
    if (k.has('arrowdown')) pitch -= 1;
    if (k.has('w')) throttleDelta += 1;
    if (k.has('s')) throttleDelta -= 1;
    if (k.has('shift')) throttleDelta += 1;
    if (k.has('control')) throttleDelta -= 1;
    if (this.mouse.down) {
      roll += (this.mouse.x - 0.5) * 2.2;
      pitch += (0.5 - this.mouse.y) * 1.7;
    }
    if (this.wheelDelta) { throttleDelta += this.wheelDelta * 6; this.wheelDelta = 0; }
    return {
      roll: Math.max(-1, Math.min(1, roll)),
      pitch: Math.max(-1, Math.min(1, pitch)),
      throttleDelta,
      burst: k.has(' '),
    };
  }
}
