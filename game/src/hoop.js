// True hoop-plane ring detection. A ring counts only when the flight
// segment between the last two positions actually pierces the hoop's
// plane inside its radius - flying near a ring, or past its edge, does
// not collect it. The CENTRE multiplier is measured from where the
// segment crosses the plane, so dead-centre really means dead centre.
import { WORLD } from './config.js';

// Signed distance from a point to the hoop plane (plane normal = the
// ring's heading direction). Negative = still approaching.
export function hoopPlaneDistance(ring, p) {
  const nx = Math.sin(ring.heading), nz = Math.cos(ring.heading);
  return (p.x - ring.x) * nx + (p.z - ring.z) * nz;
}
// Where segment prev->now crosses the hoop plane, or null if it does not
// cross this step. Returns the crossing point plus its radial offset
// from the hoop centre in metres.
export function hoopCrossing(ring, prev, now) {
  const d0 = hoopPlaneDistance(ring, prev);
  const d1 = hoopPlaneDistance(ring, now);
  if (d0 === d1) return null;
  if ((d0 < 0 && d1 < 0) || (d0 > 0 && d1 > 0)) return null;
  const t = d0 / (d0 - d1);
  const cross = {
    x: prev.x + (now.x - prev.x) * t,
    y: prev.y + (now.y - prev.y) * t,
    z: prev.z + (now.z - prev.z) * t,
  };
  const radialM = Math.hypot(cross.x - ring.x, cross.y - ring.y, cross.z - ring.z);
  return { ...cross, radialM, t };
}
// Full verdict for one step: threaded (inside radius), rimmed (crossed
// the plane within 1.6 radii - a near miss worth a warning), or nothing.
// centre is 1 at the bullseye, 0 at the rim, feeding score.ringValue.
export function judgeHoopCrossing(ring, prev, now, radiusM = WORLD.ringRadiusM) {
  const cross = hoopCrossing(ring, prev, now);
  if (!cross) return { threaded: false, rimmed: false, centre: 0, radialM: Infinity };
  const centre = Math.max(0, 1 - cross.radialM / radiusM);
  return {
    threaded: cross.radialM <= radiusM,
    rimmed: cross.radialM > radiusM && cross.radialM <= radiusM * 1.6,
    centre,
    radialM: cross.radialM,
    cross,
  };
}
