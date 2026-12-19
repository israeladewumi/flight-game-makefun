// Chase camera and hand-rolled perspective projection. The camera sits
// behind and above the aircraft; world points are rotated into camera
// space (right, up, forward) and divided by depth. No 3D library: the
// whole valley is canvas polygons, which keeps the game one static folder.
import { clamp } from './config.js';

export class ChaseCamera {
  constructor(width, height) {
    this.w = width; this.h = height;
    this.focal = height * 1.02;
    this.x = 0; this.y = 380; this.z = -60;
    this.heading = 0; this.bank = 0; this.pitch = 0;
    this.shake = 0;
  }
  follow(aircraft, dt) {
    const back = 42, up = 15;
    const tx = aircraft.x - Math.sin(aircraft.heading) * back;
    const tz = aircraft.z - Math.cos(aircraft.heading) * back;
    const ty = aircraft.y + up - aircraft.pitch * 22;
    const k = Math.min(1, dt * 5.5);
    this.x += (tx - this.x) * k;
    this.z += (tz - this.z) * k;
    this.y += (ty - this.y) * Math.min(1, dt * 3.2);
    let dh = aircraft.heading - this.heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.heading += dh * Math.min(1, dt * 4.2);
    this.bank += (aircraft.bank - this.bank) * Math.min(1, dt * 3.6);
    this.pitch += (aircraft.pitch - this.pitch) * Math.min(1, dt * 3);
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }
  snapTo(aircraft) {
    this.x = aircraft.x - Math.sin(aircraft.heading) * 42;
    this.z = aircraft.z - Math.cos(aircraft.heading) * 42;
    this.y = aircraft.y + 15;
    this.heading = aircraft.heading;
    this.bank = aircraft.bank;
    this.pitch = aircraft.pitch;
  }
  // Returns {x, y, depth, scale} or null when behind the camera.
  project(wx, wy, wz) {
    const dx = wx - this.x, dz = wz - this.z;
    const sinH = Math.sin(this.heading), cosH = Math.cos(this.heading);
    const forward = dx * sinH + dz * cosH;
    if (forward < 6) return null;
    const right = dx * cosH - dz * sinH;
    const up = wy - this.y;
    const horizon = this.h * 0.46 + this.pitch * this.h * 0.34;
    let sx = this.w / 2 + (right / forward) * this.focal;
    let sy = horizon - (up / forward) * this.focal;
    // Roll the world a little against the bank so turns feel physical
    // without making the HUD swim.
    const roll = -this.bank * 0.34;
    const cx = this.w / 2, cy = this.h * 0.52;
    const rx = sx - cx, ry = sy - cy;
    sx = cx + rx * Math.cos(roll) - ry * Math.sin(roll);
    sy = cy + rx * Math.sin(roll) + ry * Math.cos(roll);
    if (this.shake > 0) {
      sx += (Math.random() - 0.5) * this.shake * 9;
      sy += (Math.random() - 0.5) * this.shake * 9;
    }
    return { x: sx, y: sy, depth: forward, scale: this.focal / forward };
  }
  fogMix(depth) { return clamp((depth - 480) / 1050, 0, 0.84); }
}
export function mixColour(hex, target, t) {
  const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = parse(hex), b = parse(target);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
