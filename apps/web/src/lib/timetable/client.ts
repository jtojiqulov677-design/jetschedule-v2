'use client';

import * as React from 'react';
import { DEFAULT_SOLVER, type Activity, type Availability, type Lesson, type Limits, type SolverSettings, type TargetType } from './types';

// ── Fetch helper ─────────────────────────────────────────────
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── School profile & print format ────────────────────────────
export interface PrintSettings {
  paper: 'A4' | 'A3';
  orientation: 'landscape' | 'portrait';
  title: string;
  showLogo: boolean;
  showSchoolInfo: boolean;
  showTime: boolean;
  showTeacher: boolean;
  showRoom: boolean;
  colored: boolean;
  fontSize: 'sm' | 'md' | 'lg';
  approvalBlock: boolean;
  footerText: string;
}

export const DEFAULT_PRINT: PrintSettings = {
  paper: 'A4',
  orientation: 'landscape',
  title: '',
  showLogo: true,
  showSchoolInfo: true,
  showTime: true,
  showTeacher: true,
  showRoom: true,
  colored: true,
  fontSize: 'md',
  approvalBlock: false,
  footerText: '',
};

export interface SchoolProfile {
  schoolName: string;
  fullName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  directorName: string;
  academicYear: string;
  logo: string | null;
  weekDays: number;
  printSettings: Partial<PrintSettings>;
  solverSettings: Partial<SolverSettings>;
}

export const EMPTY_PROFILE: SchoolProfile = {
  schoolName: '', fullName: '', address: '', phone: '', email: '', website: '',
  directorName: '', academicYear: '', logo: null, weekDays: 5, printSettings: {}, solverSettings: {},
};

export function printSettingsOf(profile: SchoolProfile | null | undefined): PrintSettings {
  return { ...DEFAULT_PRINT, ...(profile?.printSettings ?? {}) };
}

export function solverSettingsOf(profile: SchoolProfile | null | undefined): SolverSettings {
  return { ...DEFAULT_SOLVER, ...(profile?.solverSettings ?? {}) };
}

// ── Grid (days × lesson periods) ─────────────────────────────
export interface GridPeriod {
  label: string;
  start: string;
  end: string;
}

export interface Grid {
  days: number;
  periods: GridPeriod[];
  /** block id per period; a lunch break starts a new block */
  blocks: number[];
}

export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

interface BellLike {
  order: number;
  label: string;
  startTime: string;
  endTime: string;
  type: string;
}

export function buildGrid(bell: BellLike[], weekDays: number): Grid {
  const sorted = [...bell].sort((a, b) => a.order - b.order);
  const periods: GridPeriod[] = [];
  const blocks: number[] = [];
  let block = 0;
  for (const b of sorted) {
    if (b.type === 'lesson') {
      periods.push({ label: b.label, start: b.startTime, end: b.endTime });
      blocks.push(block);
    } else if (b.type === 'lunch' && periods.length > 0) {
      block++;
    }
  }
  return { days: weekDays === 6 ? 6 : 5, periods, blocks };
}

// ── Names & colours ──────────────────────────────────────────
export interface Named {
  id: string;
  name: string;
  shortName?: string;
  color?: string;
  /** rooms only */
  type?: string;
}

export interface Lookups {
  subjects: Map<string, Named>;
  teachers: Map<string, Named>;
  classes: Map<string, Named>;
  rooms: Map<string, Named>;
}

export function makeLookups(
  live: { subjects: Named[]; teachers: Named[]; classes: Named[]; rooms: Named[] },
  snapshot?: Partial<{ subjects: Named[]; teachers: Named[]; classes: Named[]; rooms: Named[] }>
): Lookups {
  const build = (a: Named[] | undefined, b: Named[]) => {
    const m = new Map<string, Named>();
    for (const x of a ?? []) m.set(x.id, x); // saved copy first …
    for (const x of b) m.set(x.id, x); // … current data wins
    return m;
  };
  return {
    subjects: build(snapshot?.subjects, live.subjects),
    teachers: build(snapshot?.teachers, live.teachers),
    classes: build(snapshot?.classes, live.classes),
    rooms: build(snapshot?.rooms, live.rooms),
  };
}

/** Black or white text, whichever reads better on the given background. */
export function textOn(hex: string | undefined): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
  if (!m) return '#111827';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#111827' : '#ffffff';
}

export function lessonsOf(lessons: Lesson[], mode: TargetType, id: string): Lesson[] {
  if (mode === 'class') return lessons.filter((l) => l.classIds.includes(id));
  if (mode === 'teacher') return lessons.filter((l) => l.teacherIds.includes(id));
  return lessons.filter((l) => l.roomId === id);
}

export { syncLessons } from './activity';

// ── Activities + constraints + profile, loaded once per page ──
export function useJetData() {
  const [activities, setActivities] = React.useState<Activity[]>([]);
  const [availability, setAvailability] = React.useState<Availability[]>([]);
  const [limits, setLimits] = React.useState<Limits[]>([]);
  const [profile, setProfile] = React.useState<SchoolProfile>(EMPTY_PROFILE);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const reload = React.useCallback(
    () =>
      Promise.all([
        api<Activity[]>('/api/activities'),
        api<Availability[]>('/api/availability'),
        api<Limits[]>('/api/limits'),
        api<SchoolProfile>('/api/school-profile'),
      ])
        .then(([a, v, l, p]) => {
          setActivities(a);
          setAvailability(v);
          setLimits(l);
          setProfile(p);
          setError('');
        })
        .catch((e: unknown) => setError(e instanceof Error ? e.message : 'error'))
        .finally(() => setLoading(false)),
    []
  );

  React.useEffect(() => {
    void reload();
  }, [reload]);

  return {
    activities, setActivities, availability, setAvailability, limits, setLimits,
    profile, setProfile, loading, error, reload,
  };
}
