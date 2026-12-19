// The 24-course campaign: four regions of six courses each. Every course
// threads exactly 13 rings (24 x 13 = 312 rings in the full campaign),
// ending over a runway where the unbanked pot is landed or lost.
export const REGIONS = [
  { name: 'PATCHWORK VALLEY', tint: '#58b368', sky: 'morning' },
  { name: 'TURQUOISE COAST', tint: '#17a2b8', sky: 'midday' },
  { name: 'RED MESA CANYONS', tint: '#e07a3f', sky: 'afternoon' },
  { name: 'SNOWCROWN RIDGE', tint: '#7d9fd1', sky: 'sunset' },
];
const COURSE_NAMES = [
  'First Thermal', 'Hayfield Slalom', 'Riverbend Run', 'Market Town Circuit',
  'Windmill Alley', 'Valley Graduation',
  'Harbour Mouth', 'Lighthouse Loop', 'Cliff-Edge Commute', 'Ferry Wake Chase',
  'Island Hopper', 'Coastguard Exam',
  'Canyon Postman', 'Arch Threader', 'Dust Devil Alley', 'Mesa Tabletop',
  'Slot Canyon Sprint', 'Red Rock Final',
  'Pine Ridge Climb', 'Glacier Post', 'Summit Ledger', 'Storm Shelf',
  'Aurora Approach', 'The Last Updraft',
];
export const RINGS_PER_COURSE = 13;
export const COURSES = COURSE_NAMES.map((name, i) => {
  const region = REGIONS[Math.floor(i / 6)];
  return {
    id: i + 1,
    name,
    region: region.name,
    sky: region.sky,
    rings: RINGS_PER_COURSE,
    parSeconds: 150 + i * 7,
    goldScore: 420000 + i * 185000,
    windKt: 4 + (i % 6) * 3,
    thermalStrength: 0.8 + (i % 5) * 0.22,
    seed: 1900 + i * 137,
  };
});
export const TOTAL_RINGS = COURSES.reduce((sum, c) => sum + c.rings, 0);
export function courseById(id) {
  return COURSES[Math.max(1, Math.min(COURSES.length, id)) - 1];
}
