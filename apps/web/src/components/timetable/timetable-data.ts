// ── Shared types & data for timetable — ZAMIN xususiy maktabi ──

import {
  ZAMIN_SUBJECTS,
  ZAMIN_TEACHERS,
  ZAMIN_ROOMS,
  ZAMIN_CLASSES,
  ZAMIN_DAYS,
  ZAMIN_DAY_SHORT,
  ZAMIN_PERIOD_LABELS,
  getZaminSubject,
  getZaminTeacher,
  getZaminRoom,
  type ZaminSubject,
  type ZaminTeacher,
  type ZaminRoom,
} from '@/data/zamin-school-data';

// ── Re-export compatible types ──────────────────────────────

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

// ── Map ZAMIN data to timetable-compatible shapes ───────────

function mapSubject(z: ZaminSubject): Subject {
  return { id: z.id, name: z.name, short: z.shortName, color: z.color };
}
function mapTeacher(z: ZaminTeacher): Teacher {
  return { id: z.id, name: z.name, short: z.shortName };
}
function mapRoom(z: ZaminRoom): Room {
  return { id: z.id, name: z.name, short: z.shortName };
}

// ── Reference data (from ZAMIN) ─────────────────────────────

export const SUBJECTS: Subject[] = ZAMIN_SUBJECTS.map(mapSubject);
export const TEACHERS: Teacher[] = ZAMIN_TEACHERS.map(mapTeacher);
export const ROOMS: Room[] = ZAMIN_ROOMS.map(mapRoom);

export const CLASSES = ZAMIN_CLASSES.map((c) => ({ id: c.id, name: c.name }));

export const DAYS = ZAMIN_DAYS;
export const DAY_SHORT = ZAMIN_DAY_SHORT;
export const PERIODS = ZAMIN_PERIOD_LABELS; // 9 periods: 8 lessons + To'garak

// ── Helpers ─────────────────────────────────────────────────

export function getSubject(id: string) {
  const z = getZaminSubject(id);
  return z ? mapSubject(z) : undefined;
}
export function getTeacher(id: string) {
  const z = getZaminTeacher(id);
  return z ? mapTeacher(z) : undefined;
}
export function getRoom(id: string) {
  const z = getZaminRoom(id);
  return z ? mapRoom(z) : undefined;
}

/** Get display names for all teachers in a lesson */
export function getTeacherNames(teacherIds: string[], short = false): string {
  return teacherIds
    .map((id) => {
      const t = getTeacher(id);
      return t ? (short ? t.short : t.name) : '—';
    })
    .join(', ');
}

export function pastelColor(hex: string, opacity = 0.15): string {
  return `${hex}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`;
}

// ── Sample timetable for 1A uz (class teacher: Z.Zaripova) ─
// Extended LessonDef: [subjectId, teacherIds[], roomId, parallelGroupId?, levelGroupLabel?]

type LessonDef = [string, string[], string, string?, string?];

// 1A uz — 5 days × up to 5 periods (boshlang'ich sinf: 4 dars + 1 uyga vazifa)
const MOCK_1A_UZ_GRID: (LessonDef | null)[][] = [
  // Monday
  [['zs1', ['zt1'], 'zr1'], ['zs2', ['zt1'], 'zr1'], ['zs4', ['zt10'], 'zr1', 'pg-eng-1a', 'Level 1'], ['zs5', ['zt15'], 'zr6'], ['zs31', ['zt1'], 'zr1'], null, null, null, null],
  // Tuesday
  [['zs2', ['zt1'], 'zr1'], ['zs1', ['zt1'], 'zr1'], ['zs3', ['zt1'], 'zr1'], ['zs6', ['zt1'], 'zr1'], ['zs31', ['zt1'], 'zr1'], null, null, null, null],
  // Wednesday
  [['zs1', ['zt1'], 'zr1'], ['zs2', ['zt1'], 'zr1'], ['zs9', ['zt1'], 'zr1'], ['zs4', ['zt10'], 'zr1', 'pg-eng-1b', 'Level 1'], ['zs31', ['zt1'], 'zr1'], null, null, null, null],
  // Thursday
  [['zs3', ['zt1'], 'zr1'], ['zs1', ['zt1'], 'zr1'], ['zs10', ['zt1'], 'zr1'], ['zs8', ['zt1'], 'zr1'], ['zs31', ['zt1'], 'zr1'], null, null, null, null],
  // Friday
  [['zs2', ['zt1'], 'zr1'], ['zs1', ['zt1'], 'zr1'], ['zs11', ['zt1'], 'zr1'], ['zs5', ['zt15'], 'zr6'], ['zs31', ['zt1'], 'zr1'], null, null, null, null],
];

// 5A uz — 5 days × up to 8 periods
const MOCK_5A_UZ_GRID: (LessonDef | null)[][] = [
  // Monday
  [['zs1', ['zt26'], 'zr2'], ['zs2', ['zt28'], 'zr2'], ['zs4', ['zt11'], 'zr2'], ['zs6', ['zt29'], 'zr2'], ['zs5', ['zt16'], 'zr6'], ['zs7', ['zt30'], 'zr2'], ['zs12', ['zt19'], 'zr2'], null, null],
  // Tuesday
  [['zs2', ['zt28'], 'zr2'], ['zs1', ['zt26'], 'zr2'], ['zs6', ['zt29'], 'zr2'], ['zs4', ['zt11'], 'zr2'], ['zs7', ['zt30'], 'zr2'], ['zs18', ['zt21'], 'zr5'], ['zs8', ['zt30'], 'zr2'], null, null],
  // Wednesday
  [['zs1', ['zt26'], 'zr2'], ['zs4', ['zt11'], 'zr2'], ['zs2', ['zt28'], 'zr2'], ['zs5', ['zt16'], 'zr6'], ['zs6', ['zt29'], 'zr2'], ['zs12', ['zt19'], 'zr2'], null, null, null],
  // Thursday
  [['zs6', ['zt29'], 'zr2'], ['zs1', ['zt26'], 'zr2'], ['zs2', ['zt28'], 'zr2'], ['zs4', ['zt11'], 'zr2'], ['zs17', ['zt22'], 'zr5'], ['zs7', ['zt30'], 'zr2'], null, null, null],
  // Friday
  [['zs1', ['zt26'], 'zr2'], ['zs2', ['zt28'], 'zr2'], ['zs5', ['zt16'], 'zr6'], ['zs6', ['zt29'], 'zr2'], ['zs4', ['zt11'], 'zr2'], ['zs26', ['zt28'], 'zr2'], null, null, null],
];

// 9A uz — 5 days × up to 8 periods
const MOCK_9A_UZ_GRID: (LessonDef | null)[][] = [
  // Monday
  [['zs1', ['zt27'], 'zr3'], ['zs6', ['zt29'], 'zr3'], ['zs4', ['zt13'], 'zr3'], ['zs2', ['zt28'], 'zr3'], ['zs7', ['zt30'], 'zr3'], ['zs18', ['zt21'], 'zr5'], ['zs19', ['zt24'], 'zr5'], ['zs5', ['zt16'], 'zr6'], null],
  // Tuesday
  [['zs2', ['zt28'], 'zr3'], ['zs1', ['zt27'], 'zr3'], ['zs6', ['zt29'], 'zr3'], ['zs4', ['zt13'], 'zr3'], ['zs12', ['zt19'], 'zr3'], ['zs7', ['zt30'], 'zr3'], ['zs20', ['zt21'], 'zr5'], null, null],
  // Wednesday
  [['zs1', ['zt27'], 'zr3'], ['zs4', ['zt13'], 'zr3'], ['zs2', ['zt28'], 'zr3'], ['zs6', ['zt29'], 'zr3'], ['zs5', ['zt16'], 'zr6'], ['zs19', ['zt24'], 'zr5'], ['zs27', ['zt32'], 'zr3'], null, null],
  // Thursday
  [['zs6', ['zt29'], 'zr3'], ['zs1', ['zt27'], 'zr3'], ['zs4', ['zt13'], 'zr3'], ['zs2', ['zt28'], 'zr3'], ['zs7', ['zt30'], 'zr3'], ['zs8', ['zt30'], 'zr3'], ['zs12', ['zt19'], 'zr3'], null, null],
  // Friday
  [['zs1', ['zt27'], 'zr3'], ['zs2', ['zt28'], 'zr3'], ['zs6', ['zt29'], 'zr3'], ['zs4', ['zt13'], 'zr3'], ['zs18', ['zt21'], 'zr5'], ['zs5', ['zt16'], 'zr6'], ['zs26', ['zt28'], 'zr3'], null, null],
];

// 11A uz — 5 days × up to 8 periods
const MOCK_11A_UZ_GRID: (LessonDef | null)[][] = [
  // Monday
  [['zs1', ['zt27'], 'zr4'], ['zs2', ['zt28'], 'zr4'], ['zs4', ['zt13'], 'zr4'], ['zs6', ['zt29'], 'zr4'], ['zs7', ['zt30'], 'zr4'], ['zs24', ['zt21'], 'zr5'], ['zs5', ['zt16'], 'zr6'], null, null],
  // Tuesday
  [['zs6', ['zt29'], 'zr4'], ['zs1', ['zt27'], 'zr4'], ['zs2', ['zt28'], 'zr4'], ['zs4', ['zt13'], 'zr4'], ['zs12', ['zt19'], 'zr4'], ['zs7', ['zt30'], 'zr4'], ['zs27', ['zt32'], 'zr4'], null, null],
  // Wednesday
  [['zs1', ['zt27'], 'zr4'], ['zs4', ['zt13'], 'zr4'], ['zs6', ['zt29'], 'zr4'], ['zs2', ['zt28'], 'zr4'], ['zs5', ['zt16'], 'zr6'], ['zs23', ['zt22'], 'zr5'], ['zs8', ['zt30'], 'zr4'], null, null],
  // Thursday
  [['zs2', ['zt28'], 'zr4'], ['zs1', ['zt27'], 'zr4'], ['zs4', ['zt13'], 'zr4'], ['zs6', ['zt29'], 'zr4'], ['zs7', ['zt30'], 'zr4'], ['zs22', ['zt24'], 'zr5'], ['zs12', ['zt19'], 'zr4'], null, null],
  // Friday
  [['zs1', ['zt27'], 'zr4'], ['zs6', ['zt29'], 'zr4'], ['zs2', ['zt28'], 'zr4'], ['zs4', ['zt13'], 'zr4'], ['zs24', ['zt21'], 'zr5'], ['zs5', ['zt16'], 'zr6'], ['zs26', ['zt28'], 'zr4'], null, null],
];

export function generateMock5A(): TimetableLesson[] {
  return generateMockClass(MOCK_1A_UZ_GRID, 'zc2', 'l1auz-');
}

function generateMockClass(
  grid: (LessonDef | null)[][],
  classId: string,
  idPrefix: string
): TimetableLesson[] {
  const lessons: TimetableLesson[] = [];
  let counter = 0;
  for (let day = 0; day < grid.length; day++) {
    for (let period = 0; period < grid[day].length; period++) {
      const def = grid[day][period];
      if (!def) continue;
      counter++;
      lessons.push({
        id: `${idPrefix}${counter}`,
        subjectId: def[0],
        teacherIds: def[1],
        roomId: def[2],
        classId,
        day,
        period,
        ...(def[3] ? { parallelGroupId: def[3], levelGroupLabel: def[4] } : {}),
      });
    }
  }
  return lessons;
}

export function generateAllMockLessons(): TimetableLesson[] {
  return [
    ...generateMockClass(MOCK_1A_UZ_GRID, 'zc2', 'l1auz-'),
    ...generateMockClass(MOCK_5A_UZ_GRID, 'zc11', 'l5auz-'),
    ...generateMockClass(MOCK_9A_UZ_GRID, 'zc17', 'l9auz-'),
    ...generateMockClass(MOCK_11A_UZ_GRID, 'zc21', 'l11auz-'),
  ];
}

// ── Generate a shuffled variant of all mock lessons ────────
export function generateShuffledVariant(seed: number): TimetableLesson[] {
  const base = generateAllMockLessons();
  const byClass: Record<string, TimetableLesson[]> = {};
  for (const l of base) {
    (byClass[l.classId] ??= []).push(l);
  }
  const result: TimetableLesson[] = [];
  for (const classId of Object.keys(byClass)) {
    const cls = byClass[classId];
    const unpinned = cls.filter((l) => !l.pinned);
    const pinned = cls.filter((l) => l.pinned);
    const usedSlots = new Set(pinned.map((l) => `${l.day}-${l.period}`));
    const slots: { day: number; period: number }[] = [];
    for (let d = 0; d < 5; d++) {
      for (let p = 0; p < 9; p++) {
        if (!usedSlots.has(`${d}-${p}`)) slots.push({ day: d, period: p });
      }
    }
    for (let i = slots.length - 1; i > 0; i--) {
      const j = ((seed * (i + 1) * 2654435761) >>> 0) % (i + 1);
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    for (let i = 0; i < unpinned.length && i < slots.length; i++) {
      result.push({ ...unpinned[i], day: slots[i].day, period: slots[i].period });
    }
    result.push(...pinned);
  }
  return result;
}

// ── Mock diagnostics ────────────────────────────────────────

export const MOCK_DIAGNOSTICS: DiagnosticItem[] = [
  {
    id: 'd1',
    type: 'soft',
    message: 'Z.Zaripova — kuniga 5 ta dars (max 4 tavsiya)',
    entity: 'Z.Zaripova (Dushanba)',
  },
  {
    id: 'd2',
    type: 'soft',
    message: "Matematika — seshanba kuni 2 marta (1 marta tavsiya)",
    entity: '5A uz — Seshanba',
  },
  {
    id: 'd3',
    type: 'hard',
    message: 'H.Esanov — Dushanba 1-dars & 11A uz Dushanba 1-dars bir vaqtda',
    entity: 'H.Esanov (Dush 1-dars)',
  },
];
