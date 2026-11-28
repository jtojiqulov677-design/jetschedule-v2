import { type TimetableLesson, getSubject, getTeacher, getRoom, CLASSES, DAYS } from './timetable-data';

export interface DiagnosticItem {
  id: string;
  type: 'hard' | 'soft';
  message: string;
  entity: string;
}

export function computeDiagnostics(lessons: TimetableLesson[]): DiagnosticItem[] {
  const items: DiagnosticItem[] = [];
  let counter = 0;

  // 1. Teacher double-booking: same teacher, same day+period in different lessons
  const teacherSlots = new Map<string, TimetableLesson[]>();
  for (const lesson of lessons) {
    for (const tid of lesson.teacherIds) {
      const key = `${tid}-${lesson.day}-${lesson.period}`;
      if (!teacherSlots.has(key)) teacherSlots.set(key, []);
      teacherSlots.get(key)!.push(lesson);
    }
  }
  for (const [key, slots] of teacherSlots) {
    if (slots.length > 1) {
      const [tid, dayStr, periodStr] = key.split('-');
      const teacher = getTeacher(tid);
      const dayName = DAYS[Number(dayStr)] ?? dayStr;
      const periodLabel = `${Number(periodStr) + 1}-dars`;
      const classes = slots
        .map((s) => CLASSES.find((c) => c.id === s.classId)?.name ?? s.classId)
        .join(', ');
      items.push({
        id: `diag-${++counter}`,
        type: 'hard',
        message: `${teacher?.name ?? tid} — bir vaqtda 2 joyda: ${classes}`,
        entity: `${teacher?.name ?? tid} (${dayName} ${periodLabel})`,
      });
    }
  }

  // 2. Room double-booking: same room, same day+period in different lessons
  const roomSlots = new Map<string, TimetableLesson[]>();
  for (const lesson of lessons) {
    if (!lesson.roomId) continue;
    const key = `${lesson.roomId}-${lesson.day}-${lesson.period}`;
    if (!roomSlots.has(key)) roomSlots.set(key, []);
    roomSlots.get(key)!.push(lesson);
  }
  for (const [key, slots] of roomSlots) {
    if (slots.length > 1) {
      // Skip if same parallel group
      const groups = new Set(slots.map((s) => s.parallelGroupId).filter(Boolean));
      if (groups.size === 1) continue;
      const [roomId, dayStr, periodStr] = key.split('-');
      const room = getRoom(roomId);
      const dayName = DAYS[Number(dayStr)] ?? dayStr;
      const periodLabel = `${Number(periodStr) + 1}-dars`;
      const classes = slots
        .map((s) => CLASSES.find((c) => c.id === s.classId)?.name ?? s.classId)
        .join(', ');
      items.push({
        id: `diag-${++counter}`,
        type: 'hard',
        message: `${room?.name ?? roomId} — bir vaqtda 2 sinf: ${classes}`,
        entity: `${room?.name ?? roomId} (${dayName} ${periodLabel})`,
      });
    }
  }

  // 3. Same subject too many times per day for a class (> 2)
  const classSubjectPerDay = new Map<string, number>();
  for (const lesson of lessons) {
    const key = `${lesson.classId}-${lesson.day}-${lesson.subjectId}`;
    classSubjectPerDay.set(key, (classSubjectPerDay.get(key) ?? 0) + 1);
  }
  for (const [key, count] of classSubjectPerDay) {
    if (count > 2) {
      const parts = key.split('-');
      const classId = parts[0];
      const subjectId = parts[2];
      const dayIdx = Number(parts[1]);
      const cls = CLASSES.find((c) => c.id === classId);
      const subject = getSubject(subjectId);
      const dayName = DAYS[dayIdx] ?? String(dayIdx);
      items.push({
        id: `diag-${++counter}`,
        type: 'soft',
        message: `${cls?.name ?? classId} — ${subject?.name ?? subjectId} kuniga ${count} marta (ko'p)`,
        entity: `${cls?.name ?? classId} (${dayName})`,
      });
    }
  }

  // 4. Gaps in a class's day schedule
  const classDayLessons = new Map<string, number[]>();
  for (const lesson of lessons) {
    const key = `${lesson.classId}-${lesson.day}`;
    if (!classDayLessons.has(key)) classDayLessons.set(key, []);
    classDayLessons.get(key)!.push(lesson.period);
  }
  for (const [key, periods] of classDayLessons) {
    if (periods.length < 2) continue;
    const sorted = [...periods].sort((a, b) => a - b);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const gaps = (last - first + 1) - sorted.length;
    if (gaps > 0) {
      const [classId, dayStr] = key.split('-');
      const cls = CLASSES.find((c) => c.id === classId);
      const dayName = DAYS[Number(dayStr)] ?? dayStr;
      items.push({
        id: `diag-${++counter}`,
        type: 'soft',
        message: `${cls?.name ?? classId} — ${dayName} kuni ${gaps} ta bo'sh oyna`,
        entity: `${cls?.name ?? classId} (${dayName})`,
      });
    }
  }

  return items;
}
