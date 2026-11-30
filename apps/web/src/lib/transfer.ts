// Moving a school's data between accounts or servers (for example from a
// local installation to the online one): everything one account owns is
// written into a single JSON file, and read back into another account.
//
// Every record gets a new id on import. Ids are random and unique, so any
// string in the file that equals an old id is a reference to that record —
// in plain fields (activity.subjectId), in lists (teacher.subjects) and inside
// saved timetable versions (lessons, snapshots) alike — and is replaced.

import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';

export const EXPORT_FORMAT = 'jetschedule-export';
export const EXPORT_VERSION = 1;

type Row = Record<string, unknown>;

export interface ExportFile {
  format: typeof EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  schoolName: string;
  data: {
    subjects: Row[];
    teachers: Row[];
    classes: Row[];
    rooms: Row[];
    bellPeriods: Row[];
    constraints: Row[];
    activities: Row[];
    timetables: Row[];
    profile: Row | null;
  };
}

const strip = <T extends Row>(row: T): Row => {
  const { userId: _u, user: _x, ...rest } = row;
  void _u;
  void _x;
  return rest;
};

export async function exportAccount(userId: string, schoolName: string): Promise<ExportFile> {
  const where = { userId };
  const [subjects, teachers, classes, rooms, bellPeriods, constraints, activities, timetables, profile] = await Promise.all([
    prisma.subject.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.teacher.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.schoolClass.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.room.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.bellPeriod.findMany({ where, orderBy: { order: 'asc' } }),
    prisma.constraint.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.activity.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.timetable.findMany({ where, orderBy: { version: 'asc' } }),
    prisma.schoolProfile.findUnique({ where }),
  ]);
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    schoolName,
    data: {
      subjects: subjects.map(strip),
      teachers: teachers.map(strip),
      classes: classes.map(strip),
      rooms: rooms.map(strip),
      bellPeriods: bellPeriods.map(strip),
      constraints: constraints.map(strip),
      activities: activities.map(strip),
      timetables: timetables.map(strip),
      profile: profile ? strip(profile) : null,
    },
  };
}

/** Does the account already hold school data? Import only goes into an empty account. */
export async function accountHasData(userId: string): Promise<boolean> {
  const where = { userId };
  const counts = await Promise.all([
    prisma.subject.count({ where }),
    prisma.teacher.count({ where }),
    prisma.schoolClass.count({ where }),
    prisma.room.count({ where }),
    prisma.activity.count({ where }),
    prisma.timetable.count({ where }),
  ]);
  return counts.some((n) => n > 0);
}

const newId = () => 'c' + randomBytes(12).toString('hex');

function remap<T>(value: T, ids: Map<string, string>): T {
  if (typeof value === 'string') return (ids.get(value) ?? value) as T;
  if (Array.isArray(value)) return value.map((v) => remap(v, ids)) as T;
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Row = {};
    for (const [k, v] of Object.entries(value as Row)) out[k] = remap(v, ids);
    return out as T;
  }
  return value;
}

const list = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x): x is Row => !!x && typeof x === 'object') : []);
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const date = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v) : undefined);
const json = (v: unknown, fallback: unknown) => (v === undefined || v === null ? fallback : v) as never;
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function parseExport(body: unknown): ExportFile | null {
  const file = body as Partial<ExportFile> | null;
  if (!file || file.format !== EXPORT_FORMAT || typeof file.data !== 'object' || !file.data) return null;
  return file as ExportFile;
}

/** Writes an export file into the (empty) account. Returns how many records of each kind were added. */
export async function importAccount(userId: string, file: ExportFile) {
  const d = file.data;
  const source = {
    subjects: list(d.subjects), teachers: list(d.teachers), classes: list(d.classes), rooms: list(d.rooms),
    bellPeriods: list(d.bellPeriods), constraints: list(d.constraints), activities: list(d.activities), timetables: list(d.timetables),
  };
  const ids = new Map<string, string>();
  for (const rows of Object.values(source)) for (const r of rows) if (typeof r.id === 'string') ids.set(r.id, newId());
  const m = <T>(v: T) => remap(v, ids);
  const id = (r: Row) => ids.get(str(r.id)) ?? newId();

  await prisma.$transaction([
    prisma.subject.createMany({
      data: source.subjects.map((r) => ({ id: id(r), userId, name: str(r.name), shortName: str(r.shortName), color: str(r.color, '#3B82F6'), createdAt: date(r.createdAt) })),
    }),
    prisma.teacher.createMany({
      data: source.teachers.map((r) => ({ id: id(r), userId, name: str(r.name), shortName: str(r.shortName), subjects: m(strings(r.subjects)), createdAt: date(r.createdAt) })),
    }),
    prisma.schoolClass.createMany({
      data: source.classes.map((r) => ({
        id: id(r), userId, name: str(r.name), gradeLevel: num(r.gradeLevel, 1), language: str(r.language, 'uz'),
        capacity: num(r.capacity, 25), teacherId: typeof r.teacherId === 'string' ? m(r.teacherId) : null, createdAt: date(r.createdAt),
      })),
    }),
    prisma.room.createMany({
      data: source.rooms.map((r) => ({ id: id(r), userId, name: str(r.name), shortName: str(r.shortName), type: str(r.type, 'classroom'), capacity: num(r.capacity, 30), createdAt: date(r.createdAt) })),
    }),
    prisma.bellPeriod.createMany({
      data: source.bellPeriods.map((r) => ({
        id: id(r), userId, order: num(r.order, 0), label: str(r.label), startTime: str(r.startTime), endTime: str(r.endTime),
        type: str(r.type, 'lesson'), durationMin: num(r.durationMin, 45),
      })),
    }),
    prisma.constraint.createMany({
      data: source.constraints.map((r) => ({
        id: id(r), userId, type: str(r.type), targetType: str(r.targetType), targetId: m(str(r.targetId)), priority: str(r.priority, 'hard'),
        parameters: m(json(r.parameters, {})), description: typeof r.description === 'string' ? r.description : null,
        enabled: r.enabled !== false, createdAt: date(r.createdAt),
      })),
    }),
    prisma.activity.createMany({
      data: source.activities.map((r) => ({
        id: id(r), userId, subjectId: m(str(r.subjectId)), classIds: m(strings(r.classIds)), teacherIds: m(strings(r.teacherIds)),
        roomId: typeof r.roomId === 'string' ? m(r.roomId) : null, roomType: typeof r.roomType === 'string' ? r.roomType : null,
        durations: Array.isArray(r.durations) ? r.durations.filter((x): x is number => typeof x === 'number') : [],
        perWeek: num(r.perWeek, 1), duration: num(r.duration, 1), fixedSlots: m(json(r.fixedSlots, [])),
        note: typeof r.note === 'string' ? r.note : null, createdAt: date(r.createdAt),
      })),
    }),
    prisma.timetable.createMany({
      data: source.timetables.map((r) => ({
        id: id(r), userId, version: num(r.version, 1), name: str(r.name, 'Jadval'), note: typeof r.note === 'string' ? r.note : null,
        source: str(r.source, 'manual'), status: str(r.status, 'draft'), score: typeof r.score === 'number' ? r.score : null,
        placed: num(r.placed, 0), unplaced: num(r.unplaced, 0), lessons: m(json(r.lessons, [])), snapshot: m(json(r.snapshot, {})),
        createdAt: date(r.createdAt),
      })),
    }),
  ]);

  if (d.profile && typeof d.profile === 'object') {
    const p = d.profile as Row;
    const fields = {
      fullName: str(p.fullName), address: str(p.address), phone: str(p.phone), email: str(p.email), website: str(p.website),
      directorName: str(p.directorName), academicYear: str(p.academicYear), logo: typeof p.logo === 'string' ? p.logo : null,
      weekDays: num(p.weekDays, 5), printSettings: json(p.printSettings, {}), solverSettings: json(p.solverSettings, {}),
    };
    await prisma.schoolProfile.upsert({ where: { userId }, create: { userId, ...fields }, update: fields });
  }

  return Object.fromEntries(Object.entries(source).map(([k, v]) => [k, v.length]));
}
