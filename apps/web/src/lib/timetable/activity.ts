// Pure helpers around activities (no React, no database): lesson lengths,
// fixed times, merging rows that describe the same lessons, and keeping the
// placed lessons in line with the curriculum.

import type { Activity, FixedSlot, Lesson } from './types';

export const MAX_LESSONS = 20; // lessons of one activity per week
export const MAX_LENGTH = 4; // periods in one lesson

const clampLength = (v: unknown) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(MAX_LENGTH, Math.max(1, n)) : 1;
};

/** Lesson lengths from the current shape (`durations`) or the old one (`perWeek` × `duration`). */
export function readLengths(raw: { durations?: unknown; perWeek?: unknown; duration?: unknown }): number[] {
  if (Array.isArray(raw.durations) && raw.durations.length > 0) {
    return raw.durations.slice(0, MAX_LESSONS).map(clampLength).sort((a, b) => b - a);
  }
  const count = Math.min(MAX_LESSONS, Math.max(1, Math.round(Number(raw.perWeek)) || 1));
  return new Array<number>(count).fill(clampLength(raw.duration ?? 1));
}

function readFixed(v: unknown): FixedSlot[] {
  if (!Array.isArray(v)) return [];
  const out: FixedSlot[] = [];
  for (const f of v) {
    if (!f || typeof f !== 'object') continue;
    const { day, period, duration } = f as Record<string, unknown>;
    if (!Number.isInteger(day) || !Number.isInteger(period)) continue;
    out.push({ day: day as number, period: period as number, ...(Number.isInteger(duration) ? { duration: clampLength(duration) } : {}) });
  }
  return out;
}

/** An activity in today's shape, whatever shape it was saved in (old versions, imports). */
export function normalizeActivity(input: object): Activity {
  const raw = input as Record<string, unknown>;
  const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  return {
    id: String(raw.id ?? ''),
    subjectId: String(raw.subjectId ?? ''),
    classIds: ids(raw.classIds),
    teacherIds: ids(raw.teacherIds),
    roomId: typeof raw.roomId === 'string' && raw.roomId ? raw.roomId : null,
    roomType: typeof raw.roomType === 'string' && raw.roomType ? raw.roomType : null,
    durations: readLengths(raw),
    fixedSlots: readFixed(raw.fixedSlots),
    note: typeof raw.note === 'string' && raw.note ? raw.note : null,
  };
}

/** Periods per week. */
export const totalPeriods = (a: Pick<Activity, 'durations'>) => a.durations.reduce((s, d) => s + d, 0);

/** "5×1", "3×2" or, for mixed lengths, "2+2+2+1". */
export function splitLabel(durations: number[]): string {
  if (durations.length === 0) return '0';
  return durations.every((d) => d === durations[0]) ? `${durations.length}×${durations[0]}` : durations.join('+');
}

/**
 * The activity's fixed times, each with the length of the lesson that sits
 * there. A fixed time without a length takes the longest lesson still free;
 * one that asks for a length the activity does not have is ignored.
 */
export function fixedLessons(a: Pick<Activity, 'durations' | 'fixedSlots'>): Required<FixedSlot>[] {
  const left = [...a.durations];
  const out: Required<FixedSlot>[] = [];
  for (const f of a.fixedSlots) {
    const i = f.duration ? left.indexOf(f.duration) : left.length > 0 ? 0 : -1;
    if (i === -1) continue;
    out.push({ day: f.day, period: f.period, duration: left[i] });
    left.splice(i, 1);
  }
  return out;
}

// ── Merging rows ─────────────────────────────────────────────

/** Two activities with the same key describe lessons of the same subject for the same classes, teachers and room. */
export function mergeKey(a: Pick<Activity, 'subjectId' | 'classIds' | 'teacherIds' | 'roomId' | 'roomType'>): string {
  return [
    a.subjectId,
    [...a.classIds].sort().join(','),
    [...a.teacherIds].sort().join(','),
    a.roomId ?? '',
    a.roomId ? '' : (a.roomType ?? ''),
  ].join('|');
}

export interface MergePlan {
  /** the first row of the group, now carrying the lessons of all of them */
  keep: Activity;
  /** ids of the rows that disappear */
  remove: string[];
}

/** Groups of rows that differ only in lesson length and can become one row ("2+2+2+1"). */
export function planMerge(activities: Activity[]): MergePlan[] {
  const groups = new Map<string, Activity[]>();
  for (const a of activities) {
    const key = mergeKey(a);
    const group = groups.get(key);
    if (group) group.push(a);
    else groups.set(key, [a]);
  }
  const plans: MergePlan[] = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const durations = group.flatMap((a) => a.durations).sort((x, y) => y - x);
    if (durations.length > MAX_LESSONS) continue;
    const seen = new Set<string>();
    const fixedSlots = group
      .flatMap((a) => fixedLessons(a))
      .filter((f) => !seen.has(`${f.day}-${f.period}`) && !!seen.add(`${f.day}-${f.period}`));
    const notes = [...new Set(group.map((a) => a.note).filter((n): n is string => !!n))];
    plans.push({
      keep: { ...group[0], durations, fixedSlots, note: notes.length ? notes.join(' · ').slice(0, 200) : null },
      remove: group.slice(1).map((a) => a.id),
    });
  }
  return plans;
}

// ── Placed lessons follow the curriculum ─────────────────────

/**
 * Brings placed lessons in line with the current curriculum: a lesson follows
 * its activity (subject, classes, teachers, length, room), and lessons whose
 * activity was deleted or reduced are dropped.
 *
 * `previous` are the activities as they were when the lessons were saved. With
 * them a lesson whose row has disappeared (rows were merged, or deleted and
 * entered again) moves to the row that describes the same lessons now.
 */
export function syncLessons(
  lessons: Lesson[], activities: Activity[], previous: Activity[] = []
): { lessons: Lesson[]; updated: number; dropped: number } {
  const byId = new Map(activities.map((a) => [a.id, a]));
  const left = new Map<string, number[]>(); // lesson lengths not taken yet, per activity
  for (const a of activities) left.set(a.id, [...a.durations]);
  const take = (id: string, duration: number) => {
    const rest = left.get(id);
    const i = rest ? rest.indexOf(duration) : -1;
    if (i === -1) return false;
    rest!.splice(i, 1);
    return true;
  };

  const target: ({ act: Activity; duration: number } | null)[] = lessons.map(() => null);
  const pending: number[] = [];
  // 1. the activity is still there and still has a lesson of this length
  lessons.forEach((l, i) => {
    const act = byId.get(l.activityId);
    if (act && take(act.id, l.duration)) target[i] = { act, duration: l.duration };
    else pending.push(i);
  });
  // 2. the row is gone: the lesson moves to the row that describes the same lessons now
  if (previous.length > 0) {
    const was = new Map(previous.map((a) => [a.id, a]));
    const byKey = new Map<string, Activity[]>();
    for (const a of activities) {
      const key = mergeKey(a);
      const list = byKey.get(key);
      if (list) list.push(a);
      else byKey.set(key, [a]);
    }
    for (const i of pending) {
      const l = lessons[i];
      const old = byId.has(l.activityId) ? undefined : was.get(l.activityId);
      if (!old) continue;
      const act = (byKey.get(mergeKey(old)) ?? []).find((a) => take(a.id, l.duration));
      if (act) target[i] = { act, duration: l.duration };
    }
  }
  // 3. the activity is there but its lesson lengths changed: the lesson keeps its place and takes a free length
  for (const i of pending) {
    if (target[i]) continue;
    const act = byId.get(lessons[i].activityId);
    const rest = act ? left.get(act.id)! : [];
    if (act && rest.length > 0) target[i] = { act, duration: rest.shift()! };
  }

  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  let updated = 0;
  let dropped = 0;
  const out: Lesson[] = [];
  lessons.forEach((l, i) => {
    const t = target[i];
    if (!t) {
      dropped++;
      return;
    }
    const { act, duration } = t;
    const roomId = act.roomId ?? (act.roomType ? l.roomId : null);
    if (
      l.activityId === act.id && l.subjectId === act.subjectId && l.duration === duration && l.roomId === roomId &&
      same(l.classIds, act.classIds) && same(l.teacherIds, act.teacherIds)
    ) {
      out.push(l);
    } else {
      updated++;
      out.push({ ...l, activityId: act.id, subjectId: act.subjectId, classIds: act.classIds, teacherIds: act.teacherIds, duration, roomId });
    }
  });
  return updated + dropped === 0 ? { lessons, updated, dropped } : { lessons: out, updated, dropped };
}

/** Lessons of the curriculum that are not on the timetable yet, per activity and lesson length. */
export function missingLessons(activities: Activity[], lessons: Lesson[]): { activity: Activity; duration: number; missing: number }[] {
  const placed = new Map<string, number[]>();
  for (const l of lessons) {
    const list = placed.get(l.activityId);
    if (list) list.push(l.duration);
    else placed.set(l.activityId, [l.duration]);
  }
  const out: { activity: Activity; duration: number; missing: number }[] = [];
  for (const activity of activities) {
    const left = [...activity.durations];
    for (const d of placed.get(activity.id) ?? []) {
      const i = left.indexOf(d);
      if (i !== -1) left.splice(i, 1);
      else left.shift(); // a lesson of another length still takes one place
    }
    for (const duration of [...new Set(left)]) {
      out.push({ activity, duration, missing: left.filter((d) => d === duration).length });
    }
  }
  return out;
}
