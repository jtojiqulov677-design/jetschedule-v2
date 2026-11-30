// Finds the things that stop a complete timetable from being built — before
// the generator runs — and says where to fix each one.
//
// Every issue has a `code`; the UI turns it into a sentence (what is wrong)
// and an advice (how to fix it) and links to the page where it can be fixed.

import { DEFAULT_SOLVER, type Activity, type Availability, type Limits, type RoomInfo, type SolverSettings } from './types';
import { allowedStarts, blockedSlots, roomChoices } from './solver';
import { fixedLessons, totalPeriods } from './activity';

export type IssuePage = 'curriculum' | 'constraints' | 'settings' | 'rooms';

export interface Issue {
  severity: 'error' | 'warning';
  code:
    | 'missingRef'
    | 'classOverload'
    | 'teacherOverload'
    | 'roomOverload'
    | 'roomTypeOverload'
    | 'roomTypeMissing'
    | 'classLimit'
    | 'teacherLimit'
    | 'durationTooLong'
    | 'durationOverLimit'
    | 'noCommonTime'
    | 'notEnoughTime'
    | 'fixedOutside'
    | 'fixedBlocked'
    | 'fixedClash'
    | 'tooManyPerWeek'
    | 'classEmpty';
  page: IssuePage;
  /** ids the UI resolves to names */
  activityId?: string;
  classId?: string;
  teacherId?: string;
  roomId?: string;
  otherActivityId?: string;
  /** numbers / plain words for the message */
  need?: number;
  have?: number;
  day?: number;
  period?: number;
  text?: string;
}

export interface DiagnoseInput {
  activities: Activity[];
  days: number;
  periods: number;
  blocks: number[];
  availability: Availability[];
  rooms: RoomInfo[];
  limits: Limits[];
  settings?: Partial<SolverSettings>;
  /** ids that exist right now */
  known: { subjects: Set<string>; classes: Set<string>; teachers: Set<string>; rooms: Set<string> };
}

export function diagnose(input: DiagnoseInput): Issue[] {
  const { activities, days: D, periods: P, blocks, known } = input;
  const settings = { ...DEFAULT_SOLVER, ...(input.settings ?? {}) };
  const issues: Issue[] = [];
  if (P === 0 || D === 0) return issues;

  const blocked = blockedSlots(input.availability, D, P);
  const free = (key: string) => D * P - (blocked.get(key)?.size ?? 0);

  const ownLimit = new Map<string, Limits>();
  for (const l of input.limits) ownLimit.set(`${l.targetType[0]}:${l.targetId}`, l);

  // longest run of periods without a block border (lunch)
  let longest = 0;
  for (let p = 0, run = 0; p < P; p++) {
    run = p > 0 && blocks[p] === blocks[p - 1] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  const classNeed = new Map<string, number>();
  const teacherNeed = new Map<string, number>();
  const roomNeed = new Map<string, number>();
  const typeNeed = new Map<string, number>();
  const add = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n);

  interface Pin { act: Activity; slot: number; keys: string[] }
  const pins: Pin[] = [];

  for (const act of activities) {
    // 1. references to things that were deleted
    const gone =
      !known.subjects.has(act.subjectId) ||
      act.classIds.some((id) => !known.classes.has(id)) ||
      act.teacherIds.some((id) => !known.teachers.has(id)) ||
      (act.roomId !== null && !known.rooms.has(act.roomId));
    if (gone) {
      issues.push({ severity: 'error', code: 'missingRef', page: 'curriculum', activityId: act.id });
      continue;
    }

    const periodsNeeded = totalPeriods(act);
    const count = act.durations.length;
    const longestLesson = Math.max(1, ...act.durations);
    for (const c of act.classIds) add(classNeed, c, periodsNeeded);
    for (const t of act.teacherIds) add(teacherNeed, t, periodsNeeded);

    const choice = roomChoices(act, input.rooms);
    if (choice.fixed) add(roomNeed, choice.fixed, periodsNeeded);
    else if (act.roomType) {
      if (choice.candidates.length === 0) {
        issues.push({ severity: 'error', code: 'roomTypeMissing', page: 'rooms', activityId: act.id, text: act.roomType });
      } else add(typeNeed, act.roomType, periodsNeeded);
    }

    // 2. the lesson is longer than any stretch of the day
    if (longestLesson > longest) {
      issues.push({ severity: 'error', code: 'durationTooLong', page: 'curriculum', activityId: act.id, need: longestLesson, have: longest });
      continue;
    }
    // … or longer than a lessons-per-day limit allows
    const dayLimits = [
      ...act.classIds.map((id) => ownLimit.get(`c:${id}`)?.maxPerDay || settings.classMaxPerDay),
      ...act.teacherIds.map((id) => ownLimit.get(`t:${id}`)?.maxPerDay || settings.teacherMaxPerDay),
    ].filter((n) => n > 0);
    const tightest = dayLimits.length ? Math.min(...dayLimits) : 0;
    if (tightest > 0 && longestLesson > tightest) {
      issues.push({ severity: 'error', code: 'durationOverLimit', page: 'constraints', activityId: act.id, need: longestLesson, have: tightest });
      continue;
    }

    // 3. fixed times
    const keys = [
      ...act.classIds.map((id) => `c:${id}`),
      ...act.teacherIds.map((id) => `t:${id}`),
      ...(act.roomId ? [`r:${act.roomId}`] : []),
    ];
    let fixedBad = false;
    for (const f of fixedLessons(act)) {
      const outside = f.day >= D || f.period + f.duration > P || blocks[f.period] !== blocks[Math.min(P - 1, f.period + f.duration - 1)];
      if (outside) {
        issues.push({ severity: 'error', code: 'fixedOutside', page: 'curriculum', activityId: act.id, day: f.day, period: f.period });
        fixedBad = true;
        continue;
      }
      let hit = '';
      for (let k = 0; k < f.duration && !hit; k++) {
        for (const key of keys) if (blocked.get(key)?.has(f.day * P + f.period + k)) hit = key;
      }
      if (hit) {
        issues.push({
          severity: 'error', code: 'fixedBlocked', page: 'constraints', activityId: act.id, day: f.day, period: f.period,
          ...(hit[0] === 'c' ? { classId: hit.slice(2) } : hit[0] === 't' ? { teacherId: hit.slice(2) } : { roomId: hit.slice(2) }),
        });
        fixedBad = true;
        continue;
      }
      for (let k = 0; k < f.duration; k++) pins.push({ act, slot: f.day * P + f.period + k, keys });
    }
    if (fixedBad) continue;

    // 4. is there any time at all — and enough of it? Checked for every lesson length of the activity.
    const daysWithRoom = new Set<number>();
    let short: { need: number; have: number } | null = null;
    let noTime = false;
    for (const length of [...new Set(act.durations)]) {
      const starts = allowedStarts(act, length, D, P, blocks, blocked);
      if (starts.length === 0) {
        noTime = true;
        break;
      }
      // how many lessons of this length fit without overlapping, and on which days
      let fit = 0;
      let lastEnd = -1;
      for (const s of starts) {
        daysWithRoom.add(Math.floor(s / P));
        // starts are sorted; a lesson may begin once the previous one has ended
        if (s >= lastEnd) {
          fit++;
          lastEnd = s + length;
        }
      }
      const need = act.durations.filter((d) => d === length).length;
      if (fit < need && !short) short = { need, have: fit };
    }
    if (noTime) {
      issues.push({ severity: 'error', code: 'noCommonTime', page: 'constraints', activityId: act.id });
      continue;
    }
    if (short) {
      issues.push({ severity: 'error', code: 'notEnoughTime', page: 'constraints', activityId: act.id, ...short });
    } else if (settings.spread === 'hard' && count <= D && daysWithRoom.size < count) {
      issues.push({ severity: 'error', code: 'notEnoughTime', page: 'constraints', activityId: act.id, need: count, have: daysWithRoom.size });
    }
    if (settings.spread !== 'off' && count > D) {
      issues.push({ severity: 'warning', code: 'tooManyPerWeek', page: 'curriculum', activityId: act.id, need: count, have: D });
    }
  }

  // 5. two fixed lessons that need the same class / teacher / room at once
  const pinAt = new Map<string, Pin>();
  const clashSeen = new Set<string>();
  for (const pin of pins) {
    for (const key of pin.keys) {
      const k = `${key}@${pin.slot}`;
      const other = pinAt.get(k);
      if (!other) {
        pinAt.set(k, pin);
        continue;
      }
      const pair = [other.act.id, pin.act.id].sort().join('|') + '@' + pin.slot;
      if (clashSeen.has(pair)) continue;
      clashSeen.add(pair);
      issues.push({
        severity: 'error', code: 'fixedClash', page: 'curriculum', activityId: pin.act.id, otherActivityId: other.act.id,
        day: Math.floor(pin.slot / P), period: pin.slot % P,
        ...(key[0] === 'c' ? { classId: key.slice(2) } : key[0] === 't' ? { teacherId: key.slice(2) } : { roomId: key.slice(2) }),
      });
    }
  }

  // 6. more lessons than time
  for (const [id, need] of classNeed) {
    const have = free(`c:${id}`);
    if (need > have) issues.push({ severity: 'error', code: 'classOverload', page: 'curriculum', classId: id, need, have });
    const lim = ownLimit.get(`c:${id}`)?.maxPerDay || settings.classMaxPerDay;
    if (lim > 0 && need > lim * D) issues.push({ severity: 'error', code: 'classLimit', page: 'constraints', classId: id, need, have: lim * D });
  }
  for (const [id, need] of teacherNeed) {
    const have = free(`t:${id}`);
    if (need > have) issues.push({ severity: 'error', code: 'teacherOverload', page: 'curriculum', teacherId: id, need, have });
    const own = ownLimit.get(`t:${id}`);
    const lim = own?.maxPerDay || settings.teacherMaxPerDay;
    const workDays = own?.maxDays && own.maxDays > 0 ? Math.min(D, own.maxDays) : D;
    const cap = (lim > 0 ? lim : P) * workDays;
    if ((lim > 0 || workDays < D) && need > cap) {
      issues.push({ severity: 'error', code: 'teacherLimit', page: 'constraints', teacherId: id, need, have: cap });
    }
  }
  for (const [id, need] of roomNeed) {
    const have = free(`r:${id}`);
    if (need > have) issues.push({ severity: 'error', code: 'roomOverload', page: 'curriculum', roomId: id, need, have });
  }
  for (const [type, need] of typeNeed) {
    const have = input.rooms
      .filter((r) => r.type === type)
      .reduce((sum, r) => sum + Math.max(0, free(`r:${r.id}`) - (roomNeed.get(r.id) ?? 0)), 0);
    if (need > have) issues.push({ severity: 'error', code: 'roomTypeOverload', page: 'rooms', text: type, need, have });
  }

  // 7. classes nobody teaches
  for (const id of known.classes) {
    if (!classNeed.has(id)) issues.push({ severity: 'warning', code: 'classEmpty', page: 'curriculum', classId: id });
  }

  return issues.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
}
