'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';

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
  language: string;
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
  _isLoading: boolean;

  setSchoolName: (name: string) => void;

  setTeachers: (t: Teacher[]) => void;
  addTeacher: (t: Teacher) => Promise<void>;
  updateTeacher: (id: string, t: Partial<Teacher>) => Promise<void>;
  deleteTeacher: (id: string) => Promise<void>;

  setSubjects: (s: Subject[]) => void;
  addSubject: (s: Subject) => Promise<void>;
  updateSubject: (id: string, s: Partial<Subject>) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;

  setClasses: (c: SchoolClass[]) => void;
  addClass: (c: SchoolClass) => Promise<void>;
  updateClass: (id: string, c: Partial<SchoolClass>) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;

  setRooms: (r: Room[]) => void;
  addRoom: (r: Room) => Promise<void>;
  updateRoom: (id: string, r: Partial<Room>) => Promise<void>;
  deleteRoom: (id: string) => Promise<void>;

  setBellSchedule: (b: BellPeriod[]) => Promise<void>;

  importDemoData: () => Promise<void>;
  resetData: () => void;

  refreshData: () => Promise<void>;
}

// ── DEMO data ─────────────────────────────────────────────

const DEMO_TEACHERS: Omit<Teacher, 'id'>[] = [
  { name: 'Karimova Nilufar', shortName: 'N.Karimova', subjects: [] },
  { name: 'Raximov Sardor', shortName: 'S.Raximov', subjects: [] },
  { name: 'Toshmatova Gulnora', shortName: 'G.Toshmatova', subjects: [] },
  { name: 'Jurayev Anvar', shortName: 'A.Jurayev', subjects: [] },
  { name: 'Nazarova Dildora', shortName: 'D.Nazarova', subjects: [] },
  { name: 'Xolmatov Bobur', shortName: 'B.Xolmatov', subjects: [] },
  { name: 'Ergasheva Mohira', shortName: 'M.Ergasheva', subjects: [] },
  { name: 'Abdullayev Farhod', shortName: 'F.Abdullayev', subjects: [] },
  { name: 'Saidova Zulfiya', shortName: 'Z.Saidova', subjects: [] },
  { name: 'Mirzayev Ulugbek', shortName: 'U.Mirzayev', subjects: [] },
];

const DEMO_SUBJECTS: Omit<Subject, 'id'>[] = [
  { name: 'Matematika', shortName: 'Mat', color: '#3B82F6' },
  { name: 'Algebra', shortName: 'Alg', color: '#2563EB' },
  { name: 'Ona tili', shortName: 'OT', color: '#22C55E' },
  { name: "O'qish", shortName: "O'q", color: '#10B981' },
  { name: 'Ingliz tili', shortName: 'Eng', color: '#8B5CF6' },
  { name: 'Tarix', shortName: 'Tar', color: '#A855F7' },
  { name: 'Jismoniy tarbiya', shortName: 'JT', color: '#EF4444' },
  { name: 'Informatika', shortName: 'Inf', color: '#06B6D4' },
  { name: 'Musiqa', shortName: 'Mus', color: '#EC4899' },
  { name: 'Geografiya', shortName: 'Geo', color: '#F59E0B' },
];

const DEMO_CLASSES: Omit<SchoolClass, 'id'>[] = [
  { name: '1A', gradeLevel: 1, language: 'uz' },
  { name: '2A', gradeLevel: 2, language: 'uz' },
  { name: '3A', gradeLevel: 3, language: 'uz' },
  { name: '5A', gradeLevel: 5, language: 'uz' },
  { name: '5B', gradeLevel: 5, language: 'uz' },
  { name: '7A', gradeLevel: 7, language: 'uz' },
  { name: '9A', gradeLevel: 9, language: 'uz' },
  { name: '11A', gradeLevel: 11, language: 'uz' },
];

const DEMO_ROOMS: Omit<Room, 'id'>[] = [
  { name: '101-xona', shortName: '101', type: 'classroom' },
  { name: '102-xona', shortName: '102', type: 'classroom' },
  { name: '201-xona', shortName: '201', type: 'classroom' },
  { name: '202-xona', shortName: '202', type: 'classroom' },
  { name: 'Kompyuter xonasi', shortName: 'IT', type: 'it-lab' },
  { name: 'Sport zal', shortName: 'Sport', type: 'gym' },
];

const DEMO_BELL_SCHEDULE: Omit<BellPeriod, 'id'>[] = [
  { order: 1, label: '1-dars', startTime: '08:30', endTime: '09:15', type: 'lesson', durationMin: 45 },
  { order: 2, label: 'Tanaffus', startTime: '09:15', endTime: '09:25', type: 'break', durationMin: 10 },
  { order: 3, label: '2-dars', startTime: '09:25', endTime: '10:10', type: 'lesson', durationMin: 45 },
  { order: 4, label: 'Tanaffus', startTime: '10:10', endTime: '10:20', type: 'break', durationMin: 10 },
  { order: 5, label: '3-dars', startTime: '10:20', endTime: '11:05', type: 'lesson', durationMin: 45 },
  { order: 6, label: 'Tanaffus', startTime: '11:05', endTime: '11:15', type: 'break', durationMin: 10 },
  { order: 7, label: '4-dars', startTime: '11:15', endTime: '12:00', type: 'lesson', durationMin: 45 },
  { order: 8, label: 'Tushlik', startTime: '12:00', endTime: '12:30', type: 'lunch', durationMin: 30 },
  { order: 9, label: '5-dars', startTime: '12:30', endTime: '13:15', type: 'lesson', durationMin: 45 },
  { order: 10, label: 'Tanaffus', startTime: '13:15', endTime: '13:25', type: 'break', durationMin: 10 },
  { order: 11, label: '6-dars', startTime: '13:25', endTime: '14:10', type: 'lesson', durationMin: 45 },
];

// ── API helpers ──────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...options });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

// ── Context ──────────────────────────────────────────────────

const SchoolDataContext = React.createContext<SchoolDataState | null>(null);

export function SchoolDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const [schoolName, setSchoolName] = React.useState('');
  const [teachers, setTeachers] = React.useState<Teacher[]>([]);
  const [subjects, setSubjects] = React.useState<Subject[]>([]);
  const [classes, setClasses] = React.useState<SchoolClass[]>([]);
  const [rooms, setRooms] = React.useState<Room[]>([]);
  const [bellSchedule, setBellScheduleState] = React.useState<BellPeriod[]>([]);
  const [_hasData, setHasData] = React.useState(false);
  const [_isLoading, setIsLoading] = React.useState(false);

  const refreshData = React.useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const [t, s, c, r, b] = await Promise.all([
        apiFetch<Teacher[]>('/api/teachers'),
        apiFetch<Subject[]>('/api/subjects'),
        apiFetch<SchoolClass[]>('/api/classes'),
        apiFetch<Room[]>('/api/rooms'),
        apiFetch<BellPeriod[]>('/api/bell-schedule'),
      ]);
      setTeachers(t);
      setSubjects(s);
      setClasses(c);
      setRooms(r);
      setBellScheduleState(b);
      setHasData(t.length > 0 || s.length > 0 || c.length > 0 || r.length > 0 || b.length > 0);
    } catch (err) {
      console.error('Failed to load school data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    if (user) {
      setSchoolName(user.schoolName || '');
      refreshData();
    } else {
      setTeachers([]);
      setSubjects([]);
      setClasses([]);
      setRooms([]);
      setBellScheduleState([]);
      setHasData(false);
    }
  }, [user, refreshData]);

  // ── Teacher CRUD ──
  const addTeacher = React.useCallback(async (t: Teacher) => {
    setTeachers((prev) => [...prev, t]); // optimistic
    try {
      const created = await apiFetch<Teacher>('/api/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(t),
      });
      setTeachers((prev) => prev.map((x) => (x.id === t.id ? created : x)));
      setHasData(true);
    } catch {
      setTeachers((prev) => prev.filter((x) => x.id !== t.id)); // rollback
    }
  }, []);

  const updateTeacher = React.useCallback(async (id: string, data: Partial<Teacher>) => {
    setTeachers((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
    try {
      const updated = await apiFetch<Teacher>(`/api/teachers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      setTeachers((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } catch {
      void refreshData(); // not saved: show what is really stored
    }
  }, [refreshData]);

  const deleteTeacher = React.useCallback(async (id: string) => {
    const backup = teachers;
    setTeachers((prev) => prev.filter((x) => x.id !== id));
    try {
      await apiFetch(`/api/teachers/${id}`, { method: 'DELETE' });
    } catch {
      setTeachers(backup);
    }
  }, [teachers]);

  // ── Subject CRUD ──
  const addSubject = React.useCallback(async (s: Subject) => {
    setSubjects((prev) => [...prev, s]);
    try {
      const created = await apiFetch<Subject>('/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s),
      });
      setSubjects((prev) => prev.map((x) => (x.id === s.id ? created : x)));
      setHasData(true);
    } catch {
      setSubjects((prev) => prev.filter((x) => x.id !== s.id));
    }
  }, []);

  const updateSubject = React.useCallback(async (id: string, data: Partial<Subject>) => {
    setSubjects((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
    try {
      const updated = await apiFetch<Subject>(`/api/subjects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      setSubjects((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } catch {
      void refreshData(); // not saved: show what is really stored
    }
  }, [refreshData]);

  const deleteSubject = React.useCallback(async (id: string) => {
    const backup = subjects;
    setSubjects((prev) => prev.filter((x) => x.id !== id));
    try {
      await apiFetch(`/api/subjects/${id}`, { method: 'DELETE' });
    } catch {
      setSubjects(backup);
    }
  }, [subjects]);

  // ── Class CRUD ──
  const addClass = React.useCallback(async (c: SchoolClass) => {
    setClasses((prev) => [...prev, c]);
    try {
      const created = await apiFetch<SchoolClass>('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(c),
      });
      setClasses((prev) => prev.map((x) => (x.id === c.id ? created : x)));
      setHasData(true);
    } catch {
      setClasses((prev) => prev.filter((x) => x.id !== c.id));
    }
  }, []);

  const updateClass = React.useCallback(async (id: string, data: Partial<SchoolClass>) => {
    setClasses((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
    try {
      const updated = await apiFetch<SchoolClass>(`/api/classes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      setClasses((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } catch {
      void refreshData(); // not saved: show what is really stored
    }
  }, [refreshData]);

  const deleteClass = React.useCallback(async (id: string) => {
    const backup = classes;
    setClasses((prev) => prev.filter((x) => x.id !== id));
    try {
      await apiFetch(`/api/classes/${id}`, { method: 'DELETE' });
    } catch {
      setClasses(backup);
    }
  }, [classes]);

  // ── Room CRUD ──
  const addRoom = React.useCallback(async (r: Room) => {
    setRooms((prev) => [...prev, r]);
    try {
      const created = await apiFetch<Room>('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(r),
      });
      setRooms((prev) => prev.map((x) => (x.id === r.id ? created : x)));
      setHasData(true);
    } catch {
      setRooms((prev) => prev.filter((x) => x.id !== r.id));
    }
  }, []);

  const updateRoom = React.useCallback(async (id: string, data: Partial<Room>) => {
    setRooms((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
    try {
      const updated = await apiFetch<Room>(`/api/rooms/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      setRooms((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } catch {
      void refreshData(); // not saved: show what is really stored
    }
  }, [refreshData]);

  const deleteRoom = React.useCallback(async (id: string) => {
    const backup = rooms;
    setRooms((prev) => prev.filter((x) => x.id !== id));
    try {
      await apiFetch(`/api/rooms/${id}`, { method: 'DELETE' });
    } catch {
      setRooms(backup);
    }
  }, [rooms]);

  // ── Bell Schedule ──
  const setBellSchedule = React.useCallback(async (b: BellPeriod[]) => {
    setBellScheduleState(b);
    try {
      const updated = await apiFetch<BellPeriod[]>('/api/bell-schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(b),
      });
      setBellScheduleState(updated);
      setHasData(true);
    } catch {
      void refreshData(); // not saved: show what is really stored
    }
  }, [refreshData]);

  // ── Import Demo ──
  const importDemoData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      // Create subjects first, then teachers with subject references
      const createdSubjects: Subject[] = [];
      for (const s of DEMO_SUBJECTS) {
        const created = await apiFetch<Subject>('/api/subjects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(s),
        });
        createdSubjects.push(created);
      }

      // Map demo teacher subjects by index
      const subjectMapping: Record<number, string[]> = {
        0: [createdSubjects[0]?.id, createdSubjects[1]?.id].filter(Boolean) as string[],
        1: [createdSubjects[0]?.id].filter(Boolean) as string[],
        2: [createdSubjects[2]?.id].filter(Boolean) as string[],
        3: [createdSubjects[4]?.id].filter(Boolean) as string[],
        4: [createdSubjects[5]?.id].filter(Boolean) as string[],
        5: [createdSubjects[6]?.id].filter(Boolean) as string[],
        6: [createdSubjects[7]?.id].filter(Boolean) as string[],
        7: [createdSubjects[8]?.id].filter(Boolean) as string[],
        8: [createdSubjects[9]?.id, createdSubjects[3]?.id].filter(Boolean) as string[],
        9: [createdSubjects[4]?.id, createdSubjects[6]?.id].filter(Boolean) as string[],
      };

      const post = <T,>(url: string, body: unknown) =>
        apiFetch<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

      const createdTeachers: Teacher[] = [];
      for (let i = 0; i < DEMO_TEACHERS.length; i++) {
        createdTeachers.push(await post<Teacher>('/api/teachers', { ...DEMO_TEACHERS[i], subjects: subjectMapping[i] || [] }));
      }

      const createdClasses: SchoolClass[] = [];
      for (const c of DEMO_CLASSES) createdClasses.push(await post<SchoolClass>('/api/classes', c));

      for (const r of DEMO_ROOMS) await post('/api/rooms', r);

      // A small curriculum, so the timetable can be generated straight away.
      const S = (name: string) => createdSubjects.find((x) => x.name === name)?.id ?? '';
      const T = (i: number) => createdTeachers[i]?.id ?? '';
      const C = (name: string) => createdClasses.find((x) => x.name === name)?.id ?? '';
      const activity = (subject: string, classNames: string[], teacherIdx: number[], perWeek: number, extra: Record<string, unknown> = {}) =>
        post('/api/activities', {
          subjectId: S(subject), classIds: classNames.map(C), teacherIds: teacherIdx.map(T), perWeek, duration: 1, ...extra,
        });
      const primary = ['1A', '2A', '3A'];
      const upper = ['5A', '5B', '7A', '9A', '11A'];
      for (const c of primary) await activity('Matematika', [c], [1], 5);
      for (const c of ['5A', '5B']) await activity('Matematika', [c], [0], 5);
      for (const c of ['7A', '9A']) await activity('Algebra', [c], [0], 4);
      await activity('Algebra', ['11A'], [0], 3, { durations: [2, 1, 1] }); // one double lesson and two single ones
      for (const c of [...primary, ...upper]) await activity('Ona tili', [c], [2], 3);
      for (const c of primary) await activity("O'qish", [c], [8], 3);
      for (const c of ['1A', '2A', '3A', '5A', '5B']) await activity('Ingliz tili', [c], [3], 3);
      for (const c of ['7A', '9A', '11A']) await activity('Ingliz tili', [c], [9], 3);
      for (const c of upper) await activity('Tarix', [c], [4], 2);
      for (const c of upper) await activity('Geografiya', [c], [8], 2);
      for (const c of [...primary, '7A', '9A', '11A']) await activity('Jismoniy tarbiya', [c], [5], 2, { roomType: 'gym' });
      await activity('Jismoniy tarbiya', ['5A', '5B'], [5, 9], 2, { roomType: 'gym' }); // two classes, two teachers
      for (const c of upper) await activity('Informatika', [c], [6], c === '9A' || c === '11A' ? 2 : 1, { roomType: 'it-lab' });
      for (const c of ['1A', '2A', '3A', '5A', '5B']) await activity('Musiqa', [c], [7], 1);

      await apiFetch('/api/bell-schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(DEMO_BELL_SCHEDULE),
      });

      await refreshData();
    } catch (err) {
      console.error('Failed to import demo data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [refreshData]);

  const resetData = React.useCallback(() => {
    setTeachers([]);
    setSubjects([]);
    setClasses([]);
    setRooms([]);
    setBellScheduleState([]);
    setHasData(false);
  }, []);

  const value: SchoolDataState = React.useMemo(
    () => ({
      schoolName,
      teachers,
      subjects,
      classes,
      rooms,
      bellSchedule,
      _hasData,
      _isLoading,
      setSchoolName,
      setTeachers,
      addTeacher,
      updateTeacher,
      deleteTeacher,
      setSubjects,
      addSubject,
      updateSubject,
      deleteSubject,
      setClasses,
      addClass,
      updateClass,
      deleteClass,
      setRooms,
      addRoom,
      updateRoom,
      deleteRoom,
      setBellSchedule,
      importDemoData,
      resetData,
      refreshData,
    }),
    [
      schoolName, teachers, subjects, classes, rooms, bellSchedule, _hasData, _isLoading,
      addTeacher, updateTeacher, deleteTeacher,
      addSubject, updateSubject, deleteSubject,
      addClass, updateClass, deleteClass,
      addRoom, updateRoom, deleteRoom,
      setBellSchedule, importDemoData, resetData, refreshData,
    ]
  );

  return (
    <SchoolDataContext.Provider value={value}>
      {children}
    </SchoolDataContext.Provider>
  );
}

/**
 * Hook to access the per-user school data.
 */
export function useSchoolData(): SchoolDataState;
export function useSchoolData<T>(selector: (state: SchoolDataState) => T): T;
export function useSchoolData<T>(selector?: (state: SchoolDataState) => T) {
  const state = React.useContext(SchoolDataContext);
  if (!state) {
    throw new Error('useSchoolData must be used within SchoolDataProvider');
  }
  if (selector) return selector(state);
  return state;
}

// Re-export helpers for compatibility
export function findSubject(subjects: Subject[], id: string): Subject | undefined {
  return subjects.find((s) => s.id === id);
}

export function findTeacher(teachers: Teacher[], id: string): Teacher | undefined {
  return teachers.find((t) => t.id === id);
}

export function findRoom(rooms: Room[], id: string): Room | undefined {
  return rooms.find((r) => r.id === id);
}
