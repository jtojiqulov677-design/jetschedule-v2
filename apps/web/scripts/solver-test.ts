// Solver + diagnostics checks. Run with: node scripts/test.cjs
import { solve, findConflicts } from '../src/lib/timetable/solver';
import { diagnose } from '../src/lib/timetable/diagnose';
import { fixedLessons, missingLessons, normalizeActivity, planMerge, readLengths, splitLabel, syncLessons, totalPeriods } from '../src/lib/timetable/activity';
import type { Activity, Availability, Lesson, Limits, RoomInfo } from '../src/lib/timetable/types';

let failed = 0;
const check = (name: string, ok: boolean, info = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`);
};
/** `perWeek` lessons of `extra.duration` periods each (1 by default), or exactly `extra.durations`. */
const act = (id: string, subjectId: string, classIds: string[], teacherIds: string[], perWeek: number, extra: Partial<Activity> & { duration?: number } = {}): Activity => {
  const { duration = 1, ...rest } = extra;
  return { id, subjectId, classIds, teacherIds, roomId: null, roomType: null, durations: new Array<number>(perWeek).fill(duration), fixedSlots: [], note: null, ...rest };
};

async function main() {
  // ── 1. A large private school: 21 classes, 5 days × 9 periods ──
  const D = 5, P = 9;
  let n = 0;
  const acts: Activity[] = [];
  const add = (s: string, c: string[], t: string[], perWeek: number, extra: Partial<Activity> & { duration?: number } = {}) => acts.push(act(`a${++n}`, s, c, t, perWeek, extra));
  const availability: Availability[] = [];
  const primary: string[] = [], upper: string[] = [];
  for (let g = 1; g <= 4; g++) for (const s of ['uz', 'rus']) primary.push(`${g}${s}`);
  primary.push('1Brus');
  for (let g = 5; g <= 11; g++) for (const s of ['uz', 'rus']) if (!(g === 6 && s === 'rus') && !(g === 8 && s === 'rus')) upper.push(`${g}${s}`);
  const all = [...primary, ...upper];
  for (const c of all) {
    const lunch = primary.includes(c) ? 3 : 4;
    availability.push({ targetType: 'class', targetId: c, slots: [0, 1, 2, 3, 4].map((d) => `${d}-${lunch}`) });
    add('club', [c], [], 5, { fixedSlots: [0, 1, 2, 3, 4].map((d) => ({ day: d, period: 8 })) });
  }
  primary.forEach((c, pi) => {
    for (const s of ['math', 'native', 'reading', 'misc']) add(s, [c], [`ct-${c}`], 6);
    add('eng', [c], ['eng-p' + (pi % 2)], 5);
    add('pe', [c], ['pe-1'], 2);
    add('lego', [c], ['it'], 1, { duration: 2, roomId: '202' });
    add('cs', [c], ['it'], 1, { roomId: '202' });
    add('homework', [c], [`ct-${c}`], 1);
  });
  const uz = upper.filter((c) => c.endsWith('uz')), rus = upper.filter((c) => c.endsWith('rus'));
  upper.forEach((c, i) => {
    const li = (c.endsWith('uz') ? uz : rus).indexOf(c);
    add('math', [c], [c.endsWith('uz') ? 'math-uz' + (li % 3) : 'math-rus' + (li % 2)], 4, { duration: 2 });
    add('eng', [c], ['eng-' + (i % 3)], 3, { duration: 2 });
    add('it-major', [c], ['itm-' + (i % 4)], 3, { duration: 2, roomType: 'it-lab' });
    add('sci', [c], ['sci'], 2);
    add('hist', [c], ['hist-' + (i % 2)], 2);
    add('lang2', [c], ['lang-' + (i % 2)], 2);
    add('lit', [c], ['lit-' + (i % 2)], 2);
    add('pe', [c], ['pe-2', 'pe-3'], 2, { roomType: 'gym' });
    add('tarbiya', [c], ['hist-' + (i % 2)], 1);
    add('self', [c], [], 3);
  });
  for (let i = 0; i + 1 < uz.length && i + 1 < rus.length; i += 2) add('chqbt', [uz[i], rus[i]], ['military'], 1);
  const rooms: RoomInfo[] = [
    { id: '202', type: 'it-lab' }, { id: '203', type: 'it-lab' }, { id: '204', type: 'it-lab' },
    { id: 'gym1', type: 'gym' }, { id: 'gym2', type: 'gym' },
  ];
  const limits: Limits[] = [{ targetType: 'teacher', targetId: 'military', maxPerDay: 2, maxDays: 2 }];

  for (const seed of [1, 2, 3]) {
    const r = await solve({ activities: acts, days: D, periods: P, availability, rooms, limits, settings: { teacherMaxPerDay: 8 } }, { timeLimitMs: 30000, seed });
    const conflicts = findConflicts(r.lessons, availability, { limits, settings: { teacherMaxPerDay: 8 } });
    const fixedOk = r.lessons.filter((l) => l.subjectId === 'club').every((l) => l.period === 8 && l.locked);
    const roomsOk = r.lessons.filter((l) => l.subjectId === 'it-major').every((l) => ['202', '203', '204'].includes(l.roomId ?? '')) &&
      r.lessons.filter((l) => l.subjectId === 'pe' && l.teacherIds.length === 2).every((l) => ['gym1', 'gym2'].includes(l.roomId ?? ''));
    const milDays = new Set(r.lessons.filter((l) => l.teacherIds.includes('military')).map((l) => l.day)).size;
    check(`big school, seed ${seed}`, r.unplaced.length === 0 && conflicts.length === 0 && fixedOk && roomsOk && milDays <= 2,
      `${r.lessons.length}/${r.total} placed, conflicts ${conflicts.length}, classGaps ${r.classGaps}, teacherGaps ${r.teacherGaps}, military days ${milDays}, ${r.elapsedMs} ms`);
  }

  // ── 2. Rules ──
  const small = [act('m', 'math', ['c1'], ['t1'], 5), act('e', 'eng', ['c1'], ['t2'], 5), act('h', 'hist', ['c1'], ['t1'], 5)];
  let r = await solve({ activities: small, days: 5, periods: 6, availability: [], settings: { spread: 'hard', classMaxPerDay: 3 } }, { timeLimitMs: 4000, improveMs: 200, seed: 5 });
  const perDay = (ls: typeof r.lessons, d: number) => ls.filter((l) => l.day === d).length;
  check('class max 3 per day (hard)', r.unplaced.length === 0 && [0, 1, 2, 3, 4].every((d) => perDay(r.lessons, d) === 3));
  check('one lesson of an activity per day (hard)', [0, 1, 2, 3, 4].every((d) => new Set(r.lessons.filter((l) => l.day === d).map((l) => l.activityId)).size === 3));
  check('class starts in the morning, no gaps', r.classGaps === 0 && r.lessons.every((l) => l.period < 3), `gaps ${r.classGaps}`);

  r = await solve({ activities: [act('a', 's', ['c1'], ['t1'], 6), act('b', 's2', ['c2'], ['t1'], 6)], days: 5, periods: 6, availability: [], limits: [{ targetType: 'teacher', targetId: 't1', maxPerDay: 0, maxDays: 3 }] }, { timeLimitMs: 4000, improveMs: 200, seed: 2 });
  check('teacher works at most 3 days', r.unplaced.length === 0 && new Set(r.lessons.map((l) => l.day)).size <= 3, `days ${new Set(r.lessons.map((l) => l.day)).size}`);

  // locked lessons stay where they are, including their room
  const keepInput = { activities: [act('k', 's', ['c1'], ['t1'], 3, { roomType: 'lab' })], days: 5, periods: 4, availability: [], rooms: [{ id: 'L1', type: 'lab' }, { id: 'L2', type: 'lab' }] };
  r = await solve({ ...keepInput, keep: [{ id: 'k:x', activityId: 'k', subjectId: 's', classIds: ['c1'], teacherIds: ['t1'], roomId: 'L2', day: 4, period: 3, duration: 1, locked: true }] }, { timeLimitMs: 2000, improveMs: 100, seed: 1 });
  check('locked lesson keeps time and room', r.lessons.length === 3 && r.lessons.some((l) => l.day === 4 && l.period === 3 && l.roomId === 'L2' && l.locked));

  // ── 3. Impossible input is explained, not hidden ──
  r = await solve({ activities: [act('x', 's', ['c'], ['t'], 3)], days: 1, periods: 2, availability: [] }, { timeLimitMs: 2000, improveMs: 100 });
  check('over-full class: 2 placed, 1 explained', r.lessons.length === 2 && r.unplaced.length === 1 && r.unplaced[0].blockers.some((b) => b.targetType === 'class' && b.busy === 2), JSON.stringify(r.unplaced[0]));
  r = await solve({ activities: [act('x', 's', ['c1'], ['t'], 2), act('y', 's', ['c2'], ['t'], 2)], days: 1, periods: 3, availability: [] }, { timeLimitMs: 2000, improveMs: 100 });
  check('over-booked teacher is named as the blocker', r.unplaced.length === 1 && r.unplaced[0].blockers[0]?.targetType === 'teacher' && r.unplaced[0].blockers[0]?.targetId === 't');

  // ── 4. Diagnostics before generating ──
  const known = { subjects: new Set(['s', 'math']), classes: new Set(['c1', 'c2', 'c3']), teachers: new Set(['t1', 't2']), rooms: new Set(['r1']) };
  const base = { days: 5, periods: 6, blocks: [0, 0, 0, 1, 1, 1], availability: [] as Availability[], rooms: [{ id: 'r1', type: 'lab' }] as RoomInfo[], limits: [] as Limits[], known };
  const codes = (list: Activity[], extra: Partial<typeof base> & { settings?: object } = {}) => diagnose({ ...base, ...extra, activities: list }).map((i) => i.code);
  check('diag: class has more lessons than periods', codes([act('a', 's', ['c1'], ['t1'], 31)]).includes('classOverload'));
  check('diag: teacher has more lessons than free time', codes([act('a', 's', ['c1'], ['t1'], 15), act('b', 's', ['c2'], ['t1'], 15)], { availability: [{ targetType: 'teacher', targetId: 't1', slots: ['0-0', '0-1'] }] }).includes('teacherOverload'));
  check('diag: double lesson longer than any block', codes([act('a', 's', ['c1'], ['t1'], 1, { duration: 4 })]).includes('durationTooLong'));
  check('diag: deleted teacher still referenced', codes([act('a', 's', ['c1'], ['gone'], 1)]).includes('missingRef'));
  check('diag: fixed time is blocked', codes([act('a', 's', ['c1'], ['t1'], 1, { fixedSlots: [{ day: 0, period: 0 }] })], { availability: [{ targetType: 'class', targetId: 'c1', slots: ['0-0'] }] }).includes('fixedBlocked'));
  check('diag: two fixed lessons clash', codes([act('a', 's', ['c1'], ['t1'], 1, { fixedSlots: [{ day: 0, period: 0 }] }), act('b', 's', ['c2'], ['t1'], 1, { fixedSlots: [{ day: 0, period: 0 }] })]).includes('fixedClash'));
  check('diag: fixed double lesson crosses lunch', codes([act('a', 's', ['c1'], ['t1'], 1, { duration: 2, fixedSlots: [{ day: 0, period: 2 }] })]).includes('fixedOutside'));
  check('diag: teacher and class are never free together', codes([act('a', 's', ['c1'], ['t1'], 1)], { availability: [{ targetType: 'teacher', targetId: 't1', slots: [0, 1, 2, 3, 4].flatMap((d) => [0, 1, 2].map((p) => `${d}-${p}`)) }, { targetType: 'class', targetId: 'c1', slots: [0, 1, 2, 3, 4].flatMap((d) => [3, 4, 5].map((p) => `${d}-${p}`)) }] }).includes('noCommonTime'));
  check('diag: room type without rooms', codes([act('a', 's', ['c1'], ['t1'], 1, { roomType: 'gym' })]).includes('roomTypeMissing'));
  check('diag: not enough rooms of a type', codes([act('a', 's', ['c1'], ['t1'], 20, { roomType: 'lab' }), act('b', 's', ['c2'], ['t2'], 20, { roomType: 'lab' })]).includes('roomTypeOverload'));
  check('diag: lessons-per-day limit too low', codes([act('a', 's', ['c1'], ['t1'], 20)], { settings: { classMaxPerDay: 3 } }).includes('classLimit'));
  check('diag: teacher working-days limit too low', codes([act('a', 's', ['c1'], ['t1'], 20)], { limits: [{ targetType: 'teacher', targetId: 't1', maxPerDay: 0, maxDays: 2 }] }).includes('teacherLimit'));
  check('diag: class without lessons is a warning', diagnose({ ...base, activities: [act('a', 's', ['c1'], ['t1'], 1)] }).some((i) => i.code === 'classEmpty' && i.severity === 'warning' && i.classId === 'c2'));
  check('diag: a healthy plan has no errors', diagnose({ ...base, activities: [act('a', 's', ['c1', 'c2', 'c3'], ['t1'], 5), act('b', 'math', ['c1'], ['t2'], 4, { duration: 2, roomId: 'r1' })] }).filter((i) => i.severity === 'error').length === 0);

  // ── 5. One activity with lessons of different lengths ("2+2+2+1") ──
  const lengthsOf = (ls: Lesson[], id: string) => ls.filter((l) => l.activityId === id).map((l) => l.duration).sort((a, b) => b - a).join('+');
  const mixed = act('mx', 'math', ['c1'], ['t1'], 0, { durations: [2, 2, 2, 1] });
  r = await solve({ activities: [mixed, act('e', 'eng', ['c1'], ['t2'], 5)], days: 5, periods: 6, availability: [], settings: { spread: 'hard' } }, { timeLimitMs: 4000, improveMs: 200, seed: 3 });
  check('mixed lengths: 2+2+2+1 is placed as three doubles and a single', r.unplaced.length === 0 && lengthsOf(r.lessons, 'mx') === '2+2+2+1' && findConflicts(r.lessons, []).length === 0, lengthsOf(r.lessons, 'mx'));
  check('mixed lengths: doubles and the single are on different days (hard spread)', new Set(r.lessons.filter((l) => l.activityId === 'mx').map((l) => l.day)).size === 4);

  r = await solve({ activities: [act('f', 's', ['c1'], ['t1'], 0, { durations: [2, 1], fixedSlots: [{ day: 3, period: 4, duration: 1 }] })], days: 5, periods: 6, availability: [] }, { timeLimitMs: 2000, improveMs: 100, seed: 1 });
  check('mixed lengths: a fixed time pins the lesson of its own length', r.lessons.length === 2 && r.lessons.some((l) => l.day === 3 && l.period === 4 && l.duration === 1 && l.locked) && r.lessons.some((l) => l.duration === 2 && !l.locked));
  r = await solve({ activities: [act('f', 's', ['c1'], ['t1'], 0, { durations: [2, 1], fixedSlots: [{ day: 3, period: 4 }] })], days: 5, periods: 6, availability: [] }, { timeLimitMs: 2000, improveMs: 100, seed: 1 });
  check('mixed lengths: an old fixed time without a length takes the longest lesson', r.lessons.some((l) => l.day === 3 && l.period === 4 && l.duration === 2 && l.locked));
  r = await solve({ activities: [mixed], days: 5, periods: 6, availability: [], keep: [{ id: 'mx:k', activityId: 'mx', subjectId: 'math', classIds: ['c1'], teacherIds: ['t1'], roomId: null, day: 4, period: 4, duration: 2, locked: true }] }, { timeLimitMs: 2000, improveMs: 100, seed: 1 });
  check('mixed lengths: a locked double lesson stays, the rest is placed around it', r.lessons.length === 4 && lengthsOf(r.lessons, 'mx') === '2+2+2+1' && r.lessons.some((l) => l.day === 4 && l.period === 4 && l.duration === 2 && l.locked));
  r = await solve({ activities: [act('x', 's', ['c'], ['t'], 0, { durations: [2, 1] })], days: 1, periods: 2, availability: [] }, { timeLimitMs: 1500, improveMs: 100 });
  check('mixed lengths: the lesson that does not fit is reported with its length', r.unplaced.length === 1 && [1, 2].includes(r.unplaced[0].duration) && r.lessons.length === 1 && r.lessons[0].duration + r.unplaced[0].duration === 3, JSON.stringify(r.unplaced));

  check('old data: perWeek × duration is read as lesson lengths', readLengths({ perWeek: 3, duration: 2 }).join() === '2,2,2' && readLengths({ durations: [1, 2, 2] }).join() === '2,2,1' && readLengths({}).join() === '1');
  check('labels: 5×1, 3×2, 2+2+2+1', splitLabel([1, 1, 1, 1, 1]) === '5×1' && splitLabel([2, 2, 2]) === '3×2' && splitLabel([2, 2, 2, 1]) === '2+2+2+1' && totalPeriods(mixed) === 7);
  check('fixed times get the length of their lesson', JSON.stringify(fixedLessons({ durations: [2, 1], fixedSlots: [{ day: 0, period: 0 }, { day: 1, period: 0 }, { day: 2, period: 0 }] })) === JSON.stringify([{ day: 0, period: 0, duration: 2 }, { day: 1, period: 0, duration: 1 }])
    && fixedLessons({ durations: [1, 1], fixedSlots: [{ day: 0, period: 0, duration: 2 }] }).length === 0);

  // merging rows that differ only in lesson length
  const rowA = act('A', 'math', ['c1', 'c2'], ['t1'], 3, { duration: 2, fixedSlots: [{ day: 0, period: 0 }] });
  const rowB = act('B', 'math', ['c2', 'c1'], ['t1'], 1, { fixedSlots: [{ day: 1, period: 5 }], note: 'SAT' });
  const rowC = act('C', 'math', ['c1', 'c2'], ['t1', 't2'], 2); // other teachers: stays its own row
  const rowD = act('D', 'pe', ['c1'], ['t2'], 2, { roomType: 'gym' });
  const rowE = act('E', 'pe', ['c1'], ['t2'], 1, { duration: 2, roomId: 'r1' }); // other room: stays
  const plans = planMerge([rowA, rowB, rowC, rowD, rowE]);
  check('merge: only rows with the same subject, classes, teachers and room are joined', plans.length === 1 && plans[0].keep.id === 'A' && plans[0].remove.join() === 'B' && plans[0].keep.durations.join('+') === '2+2+2+1', JSON.stringify(plans.map((p) => [p.keep.id, p.remove, p.keep.durations])));
  check('merge: fixed times keep their lesson length, notes are kept', JSON.stringify(plans[0].keep.fixedSlots) === JSON.stringify([{ day: 0, period: 0, duration: 2 }, { day: 1, period: 5, duration: 1 }]) && plans[0].keep.note === 'SAT');
  const mergedList = [plans[0].keep, rowC, rowD, rowE];
  check('merge: the number of lessons and periods does not change', [rowA, rowB, rowC, rowD, rowE].reduce((s, a) => s + totalPeriods(a), 0) === mergedList.reduce((s, a) => s + totalPeriods(a), 0) && planMerge(mergedList).length === 0);

  // a timetable saved before the merge still belongs to the merged rows
  const lesson = (id: string, a: Activity, day: number, period: number, duration: number): Lesson => ({ id, activityId: a.id, subjectId: a.subjectId, classIds: a.classIds, teacherIds: a.teacherIds, roomId: a.roomId, day, period, duration });
  const savedLessons = [lesson('A:0', rowA, 0, 0, 2), lesson('A:1', rowA, 1, 0, 2), lesson('A:2', rowA, 2, 0, 2), lesson('B:0', rowB, 1, 5, 1), lesson('C:0', rowC, 3, 0, 1)];
  let sync = syncLessons(savedLessons, mergedList, [rowA, rowB, rowC, rowD, rowE]);
  check('after a merge, saved lessons move to the merged row and none is lost', sync.dropped === 0 && sync.updated === 1 && sync.lessons.length === 5 && sync.lessons.filter((l) => l.activityId === 'A').map((l) => l.duration).join('+') === '2+2+2+1' && sync.lessons[3].day === 1 && sync.lessons[3].period === 5);
  check('without the saved activities the lessons of a vanished row are dropped', syncLessons(savedLessons, mergedList).dropped === 1);
  sync = syncLessons(sync.lessons, mergedList, mergedList);
  check('a timetable that already matches is left untouched', sync.updated === 0 && sync.dropped === 0);
  sync = syncLessons(savedLessons.slice(0, 4), [{ ...plans[0].keep, durations: [2, 1] }], [rowA, rowB]);
  check('fewer lessons in the curriculum: the extra ones are dropped', sync.dropped === 2 && sync.lessons.map((l) => l.duration).join('+') === '2+1', `${sync.dropped} dropped, ${sync.lessons.map((l) => l.duration).join('+')}`);
  sync = syncLessons([lesson('m:0', mixed, 0, 0, 2)], [{ ...mixed, durations: [3, 1] }]);
  check('a changed lesson length: the lesson keeps its place', sync.updated === 1 && sync.lessons[0].duration === 3 && sync.lessons[0].day === 0);
  check('missing lessons are listed per length', JSON.stringify(missingLessons([mixed], [lesson('m:0', mixed, 0, 0, 2)]).map((m) => [m.duration, m.missing])) === '[[2,2],[1,1]]');
  check('old saved activities are read in the new shape', normalizeActivity({ id: 'o', subjectId: 's', classIds: ['c1'], teacherIds: [], roomId: null, roomType: null, perWeek: 2, duration: 2, fixedSlots: [{ day: 1, period: 2 }], note: null }).durations.join() === '2,2');

  check('diag: mixed lengths — no place for the double lesson', codes([act('a', 's', ['c1'], ['t1'], 0, { durations: [2, 1] })], { availability: [{ targetType: 'class', targetId: 'c1', slots: [0, 1, 2, 3, 4].flatMap((d) => [1, 3, 5].map((p) => `${d}-${p}`)) }] }).includes('noCommonTime'));
  check('diag: mixed lengths — only the fixed double lesson crosses lunch', (() => {
    const list = diagnose({ ...base, activities: [act('a', 's', ['c1', 'c2', 'c3'], ['t1'], 0, { durations: [2, 1], fixedSlots: [{ day: 0, period: 2, duration: 1 }] })] });
    const bad = diagnose({ ...base, activities: [act('a', 's', ['c1', 'c2', 'c3'], ['t1'], 0, { durations: [2, 1], fixedSlots: [{ day: 0, period: 2, duration: 2 }] })] });
    return !list.some((i) => i.code === 'fixedOutside') && bad.some((i) => i.code === 'fixedOutside');
  })());
  check('diag: load counts every lesson length', codes([act('a', 's', ['c1'], ['t1'], 0, { durations: [4, 4, 4, 4, 4, 4, 4, 2, 1] })], { blocks: [0, 0, 0, 0, 0, 0] }).includes('classOverload'));

  console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) FAILED.`);
  process.exit(failed === 0 ? 0 : 1);
}
main();
