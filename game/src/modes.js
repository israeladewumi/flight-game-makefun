// The 4 modes. Campaign is the 24-course ladder; the other three reuse
// the same valley with different pressure: a clock, a crosswind landing,
// or no pressure at all.
export const MODES = [
  {
    key: 'campaign', label: 'CAMPAIGN', icon: '◈',
    blurb: '24 courses, 312 rings, land to bank every pot',
    timeLimit: null, crosswindKt: 0, scoring: true,
  },
  {
    key: 'timetrial', label: 'TIME TRIAL', icon: '◷',
    blurb: '13 rings against the clock, +8 s per clean ring',
    timeLimit: 150, crosswindKt: 6, scoring: true,
  },
  {
    key: 'landing', label: 'LANDING CHALLENGE', icon: '⌖',
    blurb: 'crosswind final approach, grease it or go around',
    timeLimit: null, crosswindKt: 18, scoring: true,
  },
  {
    key: 'freeflight', label: 'FREE FLIGHT', icon: '✈',
    blurb: 'the whole valley, 18 landmarks, no clock, no pot',
    timeLimit: null, crosswindKt: 0, scoring: false,
  },
];
export function modeByKey(key) {
  return MODES.find((m) => m.key === key) || MODES[0];
}
