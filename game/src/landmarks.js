// 18 named landmarks scattered through the valley, coast, canyons and
// ridge. Flying within sighting range logs each one in the atlas; the
// catalog shot and HUD counter both read this same list.
export const LANDMARKS = [
  { name: 'Kite Market Town', kind: 'town', x: 320, z: 1500, note: 'red roofs, church spire' },
  { name: 'Old Windmill Row', kind: 'windmill', x: -520, z: 2100, note: 'five sails turning' },
  { name: 'Saffron Lighthouse', kind: 'lighthouse', x: -1250, z: 3200, note: 'striped, on the point' },
  { name: 'Harbour of Bells', kind: 'harbour', x: -980, z: 2600, note: 'ferry + fishing fleet' },
  { name: 'Twin Arch Rock', kind: 'arch', x: 1400, z: 4200, note: 'thread the left eye' },
  { name: 'Copper Mesa Table', kind: 'mesa', x: 1900, z: 5000, note: 'flat-top landing dare' },
  { name: 'Glacier Post Office', kind: 'cabin', x: 600, z: 7600, note: 'mail drops in winter' },
  { name: 'Snowcrown Summit', kind: 'peak', x: 1100, z: 8400, note: '9,800 ft ceiling test' },
  { name: 'Riverbend Ferry', kind: 'ferry', x: -240, z: 1100, note: 'crosses on the hour' },
  { name: 'Sunflower Observatory', kind: 'dome', x: 760, z: 1900, note: 'brass dome, open slit' },
  { name: 'Cliff Chapel', kind: 'chapel', x: -1420, z: 3900, note: 'white walls, sea below' },
  { name: 'Slot Canyon Gate', kind: 'canyon', x: 1650, z: 4600, note: 'walls 40 m apart' },
  { name: 'Pine Ridge Fire Tower', kind: 'tower', x: 240, z: 6800, note: 'ranger waves back' },
  { name: 'Aurora Weather Station', kind: 'station', x: -420, z: 8200, note: 'balloons at dawn' },
  { name: 'Patchwork Quilt Fields', kind: 'fields', x: 80, z: 700, note: '31 colours of crop' },
  { name: 'Turquoise Lagoon', kind: 'lagoon', x: -1700, z: 2900, note: 'sandbar shaped like a wing' },
  { name: 'Dust Devil Flats', kind: 'flats', x: 2100, z: 5600, note: 'free lift, rough ride' },
  { name: 'Home Strip Aerodrome', kind: 'runway', x: 0, z: 0, note: 'where every pot banks' },
];
export function nearestLandmark(x, z) {
  let best = null, bestD = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - x, lm.z - z);
    if (d < bestD) { bestD = d; best = lm; }
  }
  return { landmark: best, distanceM: bestD };
}
