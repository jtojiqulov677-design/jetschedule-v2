// ── Shared types & data for timetable ──
// Data comes from the store or is empty for new users.

// ── Types ───────────────────────────────────────────────────

export interface Subject {
  id: string;
  name: string;
  short: string;
  color: string;
}

export interface Teacher {
  id: string;
  name: string;
  short: string;
}

export interface Room {
  id: string;
  name: string;
  short: string;
}

export interface TimetableLesson {
  id: string;
  subjectId: string;
  teacherIds: string[];
  roomId: string;
  classId: string;
  day: number; // 0-4 (Mon-Fri)
  period: number; // 0-8 (1-dars through To'garak)
  pinned?: boolean;
  conflict?: boolean;
  parallelGroupId?: string;
  levelGroupLabel?: string;
}

export interface DiagnosticItem {
  id: string;
  type: 'hard' | 'soft';
  message: string;
  entity: string;
}

// ── Default empty data (new users start empty) ──────────────

export const SUBJECTS: Subject[] = [];
export const TEACHERS: Teacher[] = [];
export const ROOMS: Room[] = [];
export const CLASSES: { id: string; name: string }[] = [];

export const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma'];
export const DAY_SHORT = ['Du', 'Se', 'Cho', 'Pay', 'Ju'];
export const PERIODS = [
  '1-dars', '2-dars', '3-dars', '4-dars',
  '5-dars', '6-dars', '7-dars', '8-dars', "To'garak",
];

// ── Helpers (search provided arrays) ────────────────────────

export function getSubject(id: string, subjects: Subject[] = SUBJECTS) {
  return subjects.find((s) => s.id === id);
}
export function getTeacher(id: string, teachers: Teacher[] = TEACHERS) {
  return teachers.find((t) => t.id === id);
}
export function getRoom(id: string, rooms: Room[] = ROOMS) {
  return rooms.find((r) => r.id === id);
}

/** Get display names for all teachers in a lesson */
export function getTeacherNames(teacherIds: string[], short = false, teachers: Teacher[] = TEACHERS): string {
  return teacherIds
    .map((id) => {
      const t = getTeacher(id, teachers);
      return t ? (short ? t.short : t.name) : '—';
    })
    .join(', ');
}

export function pastelColor(hex: string, opacity = 0.15): string {
  return `${hex}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`;
}

// ── Mock timetable lessons (empty for new users) ────────────

export function generateMock5A(): TimetableLesson[] {
  return [];
}

export function generateAllMockLessons(): TimetableLesson[] {
  return [];
}

export function generateShuffledVariant(_seed: number): TimetableLesson[] {
  return [];
}

// ── Mock diagnostics (empty for new users) ──────────────────

export const MOCK_DIAGNOSTICS: DiagnosticItem[] = [];
