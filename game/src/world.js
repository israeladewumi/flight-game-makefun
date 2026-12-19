// World generation: a course is 13 rings strung along a turning path
// through its region, three thermals to climb in, and the home runway
// waiting at the end for the bank-or-bust landing.
import { mulberry32 } from './random.js';
import { courseById } from './courses.js';
import { terrainHeight } from './terrain.js';

export const RUNWAY = { x: 0, z: 260, heading: 0, lengthM: 620, widthM: 58 };
const REGION_ANCHORS = [
  { x: 60, z: 60 }, { x: -820, z: 1650 }, { x: 1250, z: 2550 }, { x: 260, z: 5550 },
];
export function buildCourse(courseId) {
  const course = courseById(courseId);
  const rng = mulberry32(course.seed);
  const anchor = REGION_ANCHORS[Math.floor((courseId - 1) / 6)];
  const rings = [];
  let x = anchor.x, z = anchor.z, heading = (rng() - 0.5) * 0.7;
  let alt = 300 + rng() * 120;
  for (let i = 0; i < course.rings; i++) {
    heading += (rng() - 0.5) * 0.95 - heading * 0.22
      + Math.max(-0.15, Math.min(0.15, (anchor.x - x) / 3200));
    heading = Math.max(-1.15, Math.min(1.15, heading));
    const step = 272 + rng() * 132;
    x += Math.sin(heading) * step;
    z += Math.cos(heading) * step;
    // Altitude profile: dives and climbs alternate so the charge rule bites.
    const wave = Math.sin(i * 1.35 + courseId) * 150;
    alt = Math.max(190, Math.min(760, 430 + wave + (rng() - 0.5) * 130));
    rings.push({
      index: i + 1, x, z, y: Math.max(alt, terrainHeight(x, z) + 150),
      heading, hit: false, missed: false,
      kind: i === course.rings - 1 ? 'final' : i % 4 === 3 ? 'thermal' : 'standard',
    });
  }
  const thermals = [2, 6, 10].map((ringIdx) => {
    const r = rings[ringIdx];
    return {
      x: r.x + (rng() - 0.5) * 260, z: r.z + (rng() - 0.5) * 260,
      strength: course.thermalStrength * (0.85 + rng() * 0.5),
      radius: 90,
    };
  });
  return {
    course, rings, thermals,
    start: { x: anchor.x, z: anchor.z - 520, y: 360, heading: 0 },
    runway: { ...RUNWAY },
  };
}
export function thermalLiftAt(thermals, x, z) {
  let lift = 0;
  for (const t of thermals) {
    const d = Math.hypot(t.x - x, t.z - z);
    if (d < t.radius) lift = Math.max(lift, t.strength * (1 - d / t.radius));
  }
  return lift;
}
