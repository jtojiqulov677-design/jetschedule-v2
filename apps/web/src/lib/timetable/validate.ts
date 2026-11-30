// Server-side validation of activity payloads.

import { fixedLessons, readLengths } from './activity';

export interface ActivityInput {
  subjectId: string;
  classIds: string[];
  teacherIds: string[];
  roomId: string | null;
  roomType: string | null;
  /** length of every weekly lesson, longest first */
  durations: number[];
  /** number of lessons and the longest one — stored next to `durations` for older data readers */
  perWeek: number;
  duration: number;
  fixedSlots: { day: number; period: number; duration: number }[];
  note: string | null;
}

function idList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 64))];
}

export function int(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? Math.round(v) : parseInt(String(v), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function parseActivity(body: Record<string, unknown>): ActivityInput | { error: string } {
  const subjectId = typeof body.subjectId === 'string' ? body.subjectId : '';
  const classIds = idList(body.classIds);
  if (!subjectId) return { error: 'subjectRequired' };
  if (classIds.length === 0) return { error: 'classRequired' };

  // `durations: [2, 2, 1]`, or the older `perWeek` + `duration`
  const durations = readLengths(body);

  const seen = new Set<string>();
  const slots = Array.isArray(body.fixedSlots)
    ? body.fixedSlots
        .filter(
          (s): s is { day: number; period: number; duration?: unknown } =>
            !!s && typeof s === 'object' && Number.isInteger(s.day) && Number.isInteger(s.period)
        )
        .map((s) => ({
          day: int(s.day, 0, 6, 0),
          period: int(s.period, 0, 30, 0),
          ...(Number.isInteger(s.duration) ? { duration: int(s.duration, 1, 4, 1) } : {}),
        }))
        .filter((s) => {
          const key = `${s.day}-${s.period}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
    : [];

  const roomId = typeof body.roomId === 'string' && body.roomId ? body.roomId : null;
  return {
    subjectId,
    classIds,
    teacherIds: idList(body.teacherIds),
    roomId,
    // a specific room wins over "any room of a type"
    roomType: !roomId && typeof body.roomType === 'string' && body.roomType ? body.roomType.slice(0, 40) : null,
    durations,
    perWeek: durations.length,
    duration: Math.max(...durations),
    // every fixed time is tied to a lesson of the activity; the ones that do not fit are dropped
    fixedSlots: fixedLessons({ durations, fixedSlots: slots }),
    note: typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 200) : null,
  };
}
