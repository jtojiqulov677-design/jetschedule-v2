'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// ── Types ───────────────────────────────────────────────────

export interface Teacher {
  id: string;
  name: string;
  shortName: string;
  subjects: string[];
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  color: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  gradeLevel: number;
  language: 'uz' | 'rus';
}

export interface Room {
  id: string;
  name: string;
  shortName: string;
  type: string;
}

export interface BellPeriod {
  id: string;
  order: number;
  label: string;
  startTime: string;
  endTime: string;
  type: string;
  durationMin: number;
}

export interface SchoolDataState {
  schoolName: string;
  teachers: Teacher[];
  subjects: Subject[];
  classes: SchoolClass[];
  rooms: Room[];
  bellSchedule: BellPeriod[];
  _hasData: boolean;

  // Actions
  setSchoolName: (name: string) => void;

  setTeachers: (t: Teacher[]) => void;
  addTeacher: (t: Teacher) => void;
  updateTeacher: (id: string, t: Partial<Teacher>) => void;
  deleteTeacher: (id: string) => void;

  setSubjects: (s: Subject[]) => void;
  addSubject: (s: Subject) => void;
  updateSubject: (id: string, s: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;

  setClasses: (c: SchoolClass[]) => void;
  addClass: (c: SchoolClass) => void;
  updateClass: (id: string, c: Partial<SchoolClass>) => void;
  deleteClass: (id: string) => void;

  setRooms: (r: Room[]) => void;
  addRoom: (r: Room) => void;
  updateRoom: (id: string, r: Partial<Room>) => void;
  deleteRoom: (id: string) => void;

  setBellSchedule: (b: BellPeriod[]) => void;

  importDemoData: () => void;
  resetData: () => void;
}

// ── DEMO data (generic, not ZAMIN) ─────────────────────────

const DEMO_TEACHERS: Teacher[] = [
  { id: 'dt1', name: 'Karimova Nilufar', shortName: 'N.Karimova', subjects: ['ds1', 'ds2'] },
  { id: 'dt2', name: 'Raximov Sardor', shortName: 'S.Raximov', subjects: ['ds1'] },
  { id: 'dt3', name: 'Toshmatova Gulnora', shortName: 'G.Toshmatova', subjects: ['ds3', 'ds4'] },
  { id: 'dt4', name: 'Jurayev Anvar', shortName: 'A.Jurayev', subjects: ['ds5'] },
  { id: 'dt5', name: 'Nazarova Dildora', shortName: 'D.Nazarova', subjects: ['ds6'] },
  { id: 'dt6', name: 'Xolmatov Bobur', shortName: 'B.Xolmatov', subjects: ['ds7'] },
  { id: 'dt7', name: 'Ergasheva Mohira', shortName: 'M.Ergasheva', subjects: ['ds8'] },
  { id: 'dt8', name: 'Abdullayev Farhod', shortName: 'F.Abdullayev', subjects: ['ds9'] },
  { id: 'dt9', name: 'Saidova Zulfiya', shortName: 'Z.Saidova', subjects: ['ds10'] },
  { id: 'dt10', name: 'Mirzayev Ulugbek', shortName: 'U.Mirzayev', subjects: ['ds5', 'ds7'] },
];

const DEMO_SUBJECTS: Subject[] = [
  { id: 'ds1', name: 'Matematika', shortName: 'Mat', color: '#3B82F6' },
  { id: 'ds2', name: 'Algebra', shortName: 'Alg', color: '#2563EB' },
  { id: 'ds3', name: 'Ona tili', shortName: 'OT', color: '#22C55E' },
  { id: 'ds4', name: "O'qish", shortName: "O'q", color: '#10B981' },
  { id: 'ds5', name: 'Ingliz tili', shortName: 'Eng', color: '#8B5CF6' },
  { id: 'ds6', name: 'Tarix', shortName: 'Tar', color: '#A855F7' },
  { id: 'ds7', name: 'Jismoniy tarbiya', shortName: 'JT', color: '#EF4444' },
  { id: 'ds8', name: 'Informatika', shortName: 'Inf', color: '#06B6D4' },
  { id: 'ds9', name: 'Musiqa', shortName: 'Mus', color: '#EC4899' },
  { id: 'ds10', name: 'Geografiya', shortName: 'Geo', color: '#F59E0B' },
];

const DEMO_CLASSES: SchoolClass[] = [
  { id: 'dc1', name: '1A', gradeLevel: 1, language: 'uz' },
  { id: 'dc2', name: '2A', gradeLevel: 2, language: 'uz' },
  { id: 'dc3', name: '3A', gradeLevel: 3, language: 'uz' },
  { id: 'dc4', name: '5A', gradeLevel: 5, language: 'uz' },
  { id: 'dc5', name: '5B', gradeLevel: 5, language: 'uz' },
  { id: 'dc6', name: '7A', gradeLevel: 7, language: 'uz' },
  { id: 'dc7', name: '9A', gradeLevel: 9, language: 'uz' },
  { id: 'dc8', name: '11A', gradeLevel: 11, language: 'uz' },
];

const DEMO_ROOMS: Room[] = [
  { id: 'dr1', name: '101-xona', shortName: '101', type: 'classroom' },
  { id: 'dr2', name: '102-xona', shortName: '102', type: 'classroom' },
  { id: 'dr3', name: '201-xona', shortName: '201', type: 'classroom' },
  { id: 'dr4', name: '202-xona', shortName: '202', type: 'classroom' },
  { id: 'dr5', name: 'Kompyuter xonasi', shortName: 'IT', type: 'it-lab' },
  { id: 'dr6', name: 'Sport zal', shortName: 'Sport', type: 'gym' },
];

const DEMO_BELL_SCHEDULE: BellPeriod[] = [
  { id: 'db1', order: 1, label: '1-dars', startTime: '08:30', endTime: '09:15', type: 'lesson', durationMin: 45 },
  { id: 'db2', order: 2, label: 'Tanaffus', startTime: '09:15', endTime: '09:25', type: 'break', durationMin: 10 },
  { id: 'db3', order: 3, label: '2-dars', startTime: '09:25', endTime: '10:10', type: 'lesson', durationMin: 45 },
  { id: 'db4', order: 4, label: 'Tanaffus', startTime: '10:10', endTime: '10:20', type: 'break', durationMin: 10 },
  { id: 'db5', order: 5, label: '3-dars', startTime: '10:20', endTime: '11:05', type: 'lesson', durationMin: 45 },
  { id: 'db6', order: 6, label: 'Tanaffus', startTime: '11:05', endTime: '11:15', type: 'break', durationMin: 10 },
  { id: 'db7', order: 7, label: '4-dars', startTime: '11:15', endTime: '12:00', type: 'lesson', durationMin: 45 },
  { id: 'db8', order: 8, label: 'Tushlik', startTime: '12:00', endTime: '12:30', type: 'lunch', durationMin: 30 },
  { id: 'db9', order: 9, label: '5-dars', startTime: '12:30', endTime: '13:15', type: 'lesson', durationMin: 45 },
  { id: 'db10', order: 10, label: 'Tanaffus', startTime: '13:15', endTime: '13:25', type: 'break', durationMin: 10 },
  { id: 'db11', order: 11, label: '6-dars', startTime: '13:25', endTime: '14:10', type: 'lesson', durationMin: 45 },
];

function mapBell(b: BellPeriod): BellPeriod {
  return { id: b.id, order: b.order, label: b.label, startTime: b.startTime, endTime: b.endTime, type: b.type, durationMin: b.durationMin };
}

// ── Store factory (keyed by userId) ─────────────────────────

const storeCache = new Map<string, ReturnType<typeof createSchoolStore>>();

function createSchoolStore(userId: string) {
  return create<SchoolDataState>()(
    persist(
      (set) => ({
        schoolName: '',
        teachers: [],
        subjects: [],
        classes: [],
        rooms: [],
        bellSchedule: [],
        _hasData: false,

        setSchoolName: (name) => set({ schoolName: name }),

        setTeachers: (t) => set({ teachers: t, _hasData: true }),
        addTeacher: (t) => set((s) => ({ teachers: [...s.teachers, t], _hasData: true })),
        updateTeacher: (id, t) =>
          set((s) => ({ teachers: s.teachers.map((x) => (x.id === id ? { ...x, ...t } : x)) })),
        deleteTeacher: (id) =>
          set((s) => ({ teachers: s.teachers.filter((x) => x.id !== id) })),

        setSubjects: (sub) => set({ subjects: sub, _hasData: true }),
        addSubject: (sub) => set((s) => ({ subjects: [...s.subjects, sub], _hasData: true })),
        updateSubject: (id, sub) =>
          set((s) => ({ subjects: s.subjects.map((x) => (x.id === id ? { ...x, ...sub } : x)) })),
        deleteSubject: (id) =>
          set((s) => ({ subjects: s.subjects.filter((x) => x.id !== id) })),

        setClasses: (c) => set({ classes: c, _hasData: true }),
        addClass: (c) => set((s) => ({ classes: [...s.classes, c], _hasData: true })),
        updateClass: (id, c) =>
          set((s) => ({ classes: s.classes.map((x) => (x.id === id ? { ...x, ...c } : x)) })),
        deleteClass: (id) =>
          set((s) => ({ classes: s.classes.filter((x) => x.id !== id) })),

        setRooms: (r) => set({ rooms: r, _hasData: true }),
        addRoom: (r) => set((s) => ({ rooms: [...s.rooms, r], _hasData: true })),
        updateRoom: (id, r) =>
          set((s) => ({ rooms: s.rooms.map((x) => (x.id === id ? { ...x, ...r } : x)) })),
        deleteRoom: (id) =>
          set((s) => ({ rooms: s.rooms.filter((x) => x.id !== id) })),

        setBellSchedule: (b) => set({ bellSchedule: b, _hasData: true }),

        importDemoData: () =>
          set({
            schoolName: "Namuna umumiy o'rta ta'lim maktabi",
            teachers: DEMO_TEACHERS,
            subjects: DEMO_SUBJECTS,
            classes: DEMO_CLASSES,
            rooms: DEMO_ROOMS,
            bellSchedule: DEMO_BELL_SCHEDULE,
            _hasData: true,
          }),

        resetData: () =>
          set({
            schoolName: '',
            teachers: [],
            subjects: [],
            classes: [],
            rooms: [],
            bellSchedule: [],
            _hasData: false,
          }),
      }),
      {
        name: `jetschedule-school-${userId}`,
        storage: createJSONStorage(() => {
          if (typeof window === 'undefined') {
            return {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            };
          }
          return localStorage;
        }),
      }
    )
  );
}

export function getSchoolStore(userId: string) {
  if (!storeCache.has(userId)) {
    storeCache.set(userId, createSchoolStore(userId));
  }
  return storeCache.get(userId)!;
}

// ── Helper: get a subject/teacher/room by ID from store arrays ──

export function findSubject(subjects: Subject[], id: string): Subject | undefined {
  return subjects.find((s) => s.id === id);
}

export function findTeacher(teachers: Teacher[], id: string): Teacher | undefined {
  return teachers.find((t) => t.id === id);
}

export function findRoom(rooms: Room[], id: string): Room | undefined {
  return rooms.find((r) => r.id === id);
}
