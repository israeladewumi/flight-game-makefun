// Rival aces: every one of the 24 courses has a named house pilot whose
// ghost pace you race. The ace flies the par line - reach a ring ahead of
// par pace and the HUD shows you clear; dawdle and the ace's name turns
// red. Beating the ace to the bank is what the gold medal really means.
const ACE_NAMES = [
  'Mabel "Thermal" Hart', 'Old Fenwick', 'Petra Postmark', 'Kite-Runner Jo',
  'The Windmill Twins', 'Graduate Gus', 'Harbourmaster Hale', 'Lampie Lou',
  'Cliffside Clara', 'Ferry-Wake Fred', 'Island Ida', 'Examiner Exley',
  'Canyon Rosa', 'Archie Threader', 'Dust-Devil Dan', 'Tabletop Tess',
  'Slot-Canyon Sue', 'Red Rock Rook', 'Pine-Ridge Pia', 'Glacier Postman Pru',
  'Summit Ledger Len', 'Storm-Shelf Stella', 'Aurora Aunty', 'The Last Postman',
];
const ACE_TAUNTS = [
  'dives first, asks later', 'never brakes for weather', 'posts letters at 150 kt',
  'charges on every descent', 'banks with the gauge full', 'has never stalled. Allegedly',
];
export const RIVAL_ACES = ACE_NAMES.map((name, i) => ({
  courseId: i + 1,
  name,
  taunt: ACE_TAUNTS[i % ACE_TAUNTS.length],
  // Pace factor: later aces fly a tighter line than par.
  pace: 0.92 - i * 0.006,
}));
export function rivalForCourse(courseId) {
  return RIVAL_ACES[Math.max(1, Math.min(RIVAL_ACES.length, courseId)) - 1];
}
// Gap in seconds against the ace at the current ring: positive = ahead.
// The ace's split at ring k is par * pace * k/13, so the comparison is
// honest at every point of the course, not just at the finish.
export function rivalGapSeconds(course, ringsHit, elapsed) {
  const ace = rivalForCourse(course.id);
  const aceSplit = course.parSeconds * ace.pace * (ringsHit / course.rings);
  return aceSplit - elapsed;
}
export function rivalLine(course, ringsHit, elapsed) {
  const ace = rivalForCourse(course.id);
  const gap = rivalGapSeconds(course, ringsHit, elapsed);
  const ahead = gap >= 0;
  return {
    ace,
    gap,
    text: `RIVAL ACE ${ace.name.toUpperCase()} · ${ahead ? '+' : '−'}${Math.abs(gap).toFixed(0)}s ${ahead ? 'CLEAR' : 'BEHIND'}`,
    colour: ahead ? '#2ee6a8' : '#ff8a75',
  };
}
