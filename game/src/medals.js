// 96 medals: four earned on every one of the 24 courses. A course medal
// set is Bronze (finish), Silver (beat par), Gold (beat the gold score)
// and Thermal Ace (bank a full-charge landing without a stall).
import { COURSES } from './courses.js';
export const MEDAL_KINDS = [
  { key: 'bronze', label: 'BRONZE', colour: '#c98a4b', rule: 'finish the course' },
  { key: 'silver', label: 'SILVER', colour: '#cfd8e3', rule: 'beat par time' },
  { key: 'gold', label: 'GOLD', colour: '#ffb52e', rule: 'beat gold score' },
  { key: 'ace', label: 'THERMAL ACE', colour: '#2ee6a8', rule: 'full-charge landing, no stall' },
];
export const MEDALS = COURSES.flatMap((course) =>
  MEDAL_KINDS.map((kind) => ({
    id: `${course.id}-${kind.key}`,
    courseId: course.id,
    courseName: course.name,
    kind: kind.key,
    label: kind.label,
    colour: kind.colour,
    rule: kind.rule,
  })));
export function medalCount(earned) {
  return MEDALS.filter((m) => earned.has(m.id)).length;
}
export function medalsForCourse(courseId, earned) {
  return MEDALS.filter((m) => m.courseId === courseId)
    .map((m) => ({ ...m, earned: earned.has(m.id) }));
}
