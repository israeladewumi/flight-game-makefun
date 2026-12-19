// Terrain height and land-cover colour. West is the turquoise coast, a
// river winds through patchwork fields in the middle, red mesas rise to
// the east and the snowcrown ridge closes the north. One height function
// feeds the renderer, the crash test and the altimeter's AGL readout.
import { fbm, hash2 } from './random.js';
import { clamp } from './config.js';

export function riverCentreX(z) {
  return -180 + Math.sin(z * 0.0016) * 420 + Math.sin(z * 0.00043) * 260;
}
export function coastX(z) {
  return -1150 + Math.sin(z * 0.0009) * 240;
}
export function terrainHeight(x, z) {
  const coast = coastX(z);
  if (x < coast - 60) return -14; // sea floor, drawn as water
  const beach = clamp((x - coast) / 260, 0, 1);
  let h = fbm(x * 0.0016 + 7, z * 0.0016 - 3) * 150 * beach;
  // Red mesas east: stepped plateaus from quantised noise.
  const mesaMask = clamp((x - 720) / 650, 0, 1) * clamp((z - 2600) / 900, 0, 1)
    * clamp((6800 - z) / 900, 0, 1);
  const mesaStep = Math.floor(fbm(x * 0.0011 + 31, z * 0.0011) * 5) / 5;
  h += mesaMask * (140 + mesaStep * 420);
  // Snowcrown ridge north.
  const ridge = clamp((z - 6200) / 1500, 0, 1);
  h += ridge * ridge * (520 + fbm(x * 0.0013 - 9, z * 0.0013) * 760);
  // Carve the river valley.
  const riverD = Math.abs(x - riverCentreX(z));
  h *= clamp(riverD / 210, 0.12, 1);
  // Flatten the home aerodrome bowl around the origin.
  const homeD = Math.hypot(x, z - 260);
  h *= clamp((homeD - 240) / 520, 0, 1);
  return h;
}
const FIELD_PALETTE = [
  '#7ec850', '#a8d94e', '#f2c94c', '#e8a13a', '#5dbb63', '#cde86b',
  '#8fd14f', '#f6e27a', '#69b7a5', '#d98e4a', '#9ccc65', '#e5d26b',
];
export function landColour(x, z, h) {
  const coast = coastX(z);
  if (x < coast - 40) return hash2(Math.floor(x / 90), Math.floor(z / 90)) > 0.5 ? '#19b8c9' : '#12a5bd';
  if (x < coast + 55) return '#f2ddab'; // sand
  const riverD = Math.abs(x - riverCentreX(z));
  if (riverD < 34 && z < 6400) return '#2fb9d8';
  if (riverD < 52 && z < 6400) return '#cfe8a8';
  if (h > 780) return '#f4f8fb'; // snow
  if (h > 560) return '#9db3c8'; // rock
  const mesaMask = x > 720 && z > 2400 && z < 6800;
  if (mesaMask && h > 170) {
    const band = Math.floor(h / 90) % 3;
    return ['#d97b45', '#c75f33', '#e89a5a'][band];
  }
  if (z > 6000) return hash2(Math.floor(x / 130), Math.floor(z / 130)) > 0.45 ? '#3f7d5a' : '#356e4f';
  // Patchwork fields: big rectangles, each a crop colour, hedgerow seams.
  const fx = Math.floor(x / 230), fz = Math.floor(z / 230);
  const seam = Math.abs(((x % 230) + 230) % 230) < 7 || Math.abs(((z % 230) + 230) % 230) < 7;
  if (seam) return '#4a7c43';
  return FIELD_PALETTE[Math.floor(hash2(fx, fz) * FIELD_PALETTE.length)];
}
export function isWater(x, z) {
  return x < coastX(z) - 40 || (Math.abs(x - riverCentreX(z)) < 34 && z < 6400);
}
