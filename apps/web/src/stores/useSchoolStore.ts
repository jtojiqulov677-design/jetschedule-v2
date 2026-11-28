'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  ZAMIN_TEACHERS,
  ZAMIN_SUBJECTS,
  ZAMIN_CLASSES,
  ZAMIN_ROOMS,
  ZAMIN_BELL_SCHEDULE,
  ZAMIN_SCHOOL,
  type ZaminTeacher,
  type ZaminSubject,
  type ZaminClass,
  type ZaminRoom,
  type ZaminBellPeriod,
} from '@/data/zamin-school-data';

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

// ── Helpers to convert ZAMIN types → store types ────────────

function mapTeacher(t: ZaminTeacher): Teacher {
  return { id: t.id, name: t.name, shortName: t.shortName, subjects: t.subjects };
}
function mapSubject(s: ZaminSubject): Subject {
  return { id: s.id, name: s.name, shortName: s.shortName, color: s.color };
}
function mapClass(c: ZaminClass): SchoolClass {
  return { id: c.id, name: c.name, gradeLevel: c.gradeLevel, language: c.language };
}
function mapRoom(r: ZaminRoom): Room {
  return { id: r.id, name: r.name, shortName: r.shortName, type: r.type };
}
function mapBell(b: ZaminBellPeriod): BellPeriod {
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
            schoolName: ZAMIN_SCHOOL.name,
            teachers: ZAMIN_TEACHERS.map(mapTeacher),
            subjects: ZAMIN_SUBJECTS.map(mapSubject),
            classes: ZAMIN_CLASSES.map(mapClass),
            rooms: ZAMIN_ROOMS.map(mapRoom),
            bellSchedule: ZAMIN_BELL_SCHEDULE.map(mapBell),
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
