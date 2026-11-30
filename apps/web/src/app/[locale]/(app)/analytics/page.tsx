'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { BarChart3 } from 'lucide-react';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { api, buildGrid, syncLessons, useJetData } from '@/lib/timetable/client';
import { blockedSlots, countGaps } from '@/lib/timetable/solver';
import { normalizeActivity, totalPeriods } from '@/lib/timetable/activity';
import type { Lesson } from '@/lib/timetable/types';

interface Row {
  id: string;
  name: string;
  planned: number;
  placed: number;
  days: number;
  maxDay: number;
  gaps: number;
  free: number;
}

function Bar({ value, max, tone = 'bg-indigo-500' }: { value: number; max: number; tone?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
        <div className={`h-full ${pct >= 100 ? 'bg-red-500' : tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-9 text-right text-xs text-muted-foreground">{pct}%</span>
    </div>
  );
}

export default function AnalyticsPage() {
  const tn = useTranslations('nav');
  const tc = useTranslations('common');
  const tj = useTranslations('jet');

  const teachers = useSchoolData((s) => s.teachers);
  const classes = useSchoolData((s) => s.classes);
  const rooms = useSchoolData((s) => s.rooms);
  const bell = useSchoolData((s) => s.bellSchedule);
  const { activities, availability, profile, loading } = useJetData();
  const grid = React.useMemo(() => buildGrid(bell, profile.weekDays), [bell, profile.weekDays]);

  const [saved, setSaved] = React.useState<{ version: number; lessons: Lesson[]; snapshot?: { activities?: unknown } } | null>(null);
  React.useEffect(() => {
    api<{ version: number; lessons: Lesson[]; snapshot?: { activities?: unknown } }>('/api/timetables/latest')
      .then(setSaved)
      .catch(() => setSaved(null));
  }, []);

  const data = React.useMemo(() => {
    const D = grid.days;
    const P = grid.periods.length;
    const before = Array.isArray(saved?.snapshot?.activities)
      ? saved.snapshot.activities.filter((a): a is object => !!a && typeof a === 'object').map(normalizeActivity)
      : [];
    const lessons = loading || !saved ? [] : syncLessons(saved.lessons, activities, before).lessons;
    const off = blockedSlots(availability, D, P);
    const gaps = countGaps(lessons, D, P, availability).perTarget;

    const build = (kind: 'c' | 't' | 'r', list: { id: string; name: string }[], uses: (id: string) => { planned: number; mine: Lesson[] }): Row[] =>
      list.map((e) => {
        const { planned, mine } = uses(e.id);
        const perDay = new Array<number>(D).fill(0);
        for (const l of mine) if (l.day < D) perDay[l.day] += l.duration;
        return {
          id: e.id,
          name: e.name,
          planned,
          placed: mine.reduce((s, l) => s + l.duration, 0),
          days: perDay.filter((n) => n > 0).length,
          maxDay: Math.max(0, ...perDay),
          gaps: gaps.get(`${kind}:${e.id}`) ?? 0,
          free: D * P - (off.get(`${kind}:${e.id}`)?.size ?? 0),
        };
      });

    const sum = (pred: (a: (typeof activities)[number]) => boolean) =>
      activities.filter(pred).reduce((s, a) => s + totalPeriods(a), 0);

    const teacherRows = build('t', teachers, (id) => ({
      planned: sum((a) => a.teacherIds.includes(id)),
      mine: lessons.filter((l) => l.teacherIds.includes(id)),
    }));
    const classRows = build('c', classes, (id) => ({
      planned: sum((a) => a.classIds.includes(id)),
      mine: lessons.filter((l) => l.classIds.includes(id)),
    }));
    const roomRows = build('r', rooms, (id) => {
      const mine = lessons.filter((l) => l.roomId === id);
      return { planned: Math.max(sum((a) => a.roomId === id), mine.reduce((s, l) => s + l.duration, 0)), mine };
    });

    const totalLessons = activities.reduce((s, a) => s + a.durations.length, 0);
    return {
      teacherRows, classRows, roomRows, totalLessons,
      totalHours: activities.reduce((s, a) => s + totalPeriods(a), 0),
      placedLessons: lessons.length,
      classGaps: classRows.reduce((s, r) => s + r.gaps, 0),
      teacherGaps: teacherRows.reduce((s, r) => s + r.gaps, 0),
    };
  }, [grid, saved, activities, availability, teachers, classes, rooms, loading]);

  const card = (label: string, value: string, hint?: string) => (
    <div className="rounded-xl border bg-card p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  );

  const table = (title: string, rows: Row[], kind: 'teacher' | 'class' | 'room') => (
    <section className="rounded-lg border bg-card">
      <h2 className="border-b px-3 py-2 text-sm font-semibold">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs">
            <tr>
              <th className="px-3 py-2" />
              <th className="px-3 py-2 text-center">{tj('colPlanned')}</th>
              <th className="px-3 py-2">{tj('colLoad')}</th>
              <th className="px-3 py-2 text-center">{tj('colPlaced')}</th>
              {kind !== 'room' && <th className="px-3 py-2 text-center">{tj('colDays')}</th>}
              {kind !== 'room' && <th className="px-3 py-2 text-center">{tj('colMaxDay')}</th>}
              {kind !== 'room' && <th className="px-3 py-2 text-center">{tj('colGaps')}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">
                  {loading ? tc('loading') : tc('noData')}
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-3 py-1.5 font-medium">{r.name}</td>
                <td className={`px-3 py-1.5 text-center ${r.planned > r.free ? 'font-semibold text-red-600' : ''}`}>
                  {r.planned}
                  <span className="text-muted-foreground"> / {r.free}</span>
                </td>
                <td className="px-3 py-1.5">
                  <Bar value={r.planned} max={r.free} />
                </td>
                <td className={`px-3 py-1.5 text-center ${r.placed < r.planned ? 'text-amber-600' : ''}`}>{r.placed}</td>
                {kind !== 'room' && <td className="px-3 py-1.5 text-center">{r.days}</td>}
                {kind !== 'room' && <td className="px-3 py-1.5 text-center">{r.maxDay}</td>}
                {kind !== 'room' && <td className={`px-3 py-1.5 text-center ${r.gaps > 0 ? 'text-amber-600' : ''}`}>{r.gaps}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BarChart3 className="size-8 text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold">{tn('analytics')}</h1>
          <p className="text-sm text-muted-foreground">
            {saved ? tj('analyticsHint', { v: saved.version }) : tj('analyticsNoTimetable')}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {card(tj('statLessons'), String(data.totalLessons), tj('hoursN', { n: data.totalHours }))}
        {card(tj('statPlaced'), data.totalLessons > 0 ? `${Math.round((data.placedLessons / data.totalLessons) * 100)}%` : '—', `${data.placedLessons} / ${data.totalLessons}`)}
        {card(tj('statClassGaps'), String(data.classGaps))}
        {card(tj('statTeacherGaps'), String(data.teacherGaps))}
      </div>

      {table(tj('teachers'), data.teacherRows, 'teacher')}
      {table(tj('classes'), data.classRows, 'class')}
      {table(tj('rooms'), data.roomRows, 'room')}
      <p className="text-xs text-muted-foreground">{tj('analyticsLegend')}</p>
    </div>
  );
}
