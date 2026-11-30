'use client';

// Real-data panels of the dashboard: setup progress, timetable status, recent history.

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, Calendar, CheckCircle2, Circle, Clock, Eye, ListChecks } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { api, useJetData } from '@/lib/timetable/client';
import { totalPeriods } from '@/lib/timetable/activity';
import { HistoryList, type HistoryEntry } from './HistoryList';
import { formatDate } from '@/lib/format';

interface VersionMeta {
  id: string;
  version: number;
  name: string;
  source: string;
  placed: number;
  unplaced: number;
  createdAt: string;
}

export function DashboardPanels({ locale }: { locale: string }) {
  const tj = useTranslations('jet');
  const tn = useTranslations('nav');
  const td = useTranslations('dashboard');

  const teachers = useSchoolData((s) => s.teachers);
  const subjects = useSchoolData((s) => s.subjects);
  const classes = useSchoolData((s) => s.classes);
  const rooms = useSchoolData((s) => s.rooms);
  const bell = useSchoolData((s) => s.bellSchedule);
  const { activities, availability, limits, loading } = useJetData();

  const [versions, setVersions] = React.useState<VersionMeta[] | null>(null);
  const [history, setHistory] = React.useState<HistoryEntry[] | null>(null);
  React.useEffect(() => {
    api<VersionMeta[]>('/api/timetables').then(setVersions).catch(() => setVersions([]));
    api<HistoryEntry[]>('/api/history?limit=8').then(setHistory).catch(() => setHistory([]));
  }, []);

  const lessonPeriods = bell.filter((b) => b.type === 'lesson').length;
  const hours = activities.reduce((s, a) => s + totalPeriods(a), 0);
  const latest = versions?.[0];

  const steps = [
    { key: 'subjects', href: '/subjects', done: subjects.length > 0, info: String(subjects.length) },
    { key: 'classes', href: '/classes', done: classes.length > 0, info: String(classes.length) },
    { key: 'teachers', href: '/teachers', done: teachers.length > 0, info: String(teachers.length) },
    { key: 'rooms', href: '/rooms', done: rooms.length > 0, info: String(rooms.length), optional: true },
    { key: 'bell', href: '/settings', done: lessonPeriods > 0, info: tj('periodsN', { n: lessonPeriods }) },
    { key: 'curriculum', href: '/curriculum', done: activities.length > 0, info: loading ? '…' : tj('hoursN', { n: hours }) },
    { key: 'constraints', href: '/constraints', done: availability.length + limits.length > 0, info: loading ? '…' : String(availability.length + limits.length), optional: true },
    { key: 'timetable', href: '/timetable', done: !!latest, info: latest ? `v${latest.version}` : '—' },
  ];
  const next = steps.find((s) => !s.done && !s.optional);
  const label = (key: string) => (key === 'bell' ? tj('stepBell') : tn(key));
  const total = latest ? latest.placed + latest.unplaced : 0;
  const pct = total > 0 ? Math.round((latest!.placed / total) * 100) : 0;

  return (
    <>
      {/* Setup progress */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-muted-foreground" />
            <CardTitle>{tj('setupTitle')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Link
                key={s.key}
                href={`/${locale}${s.href}`}
                className={`flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 ${next?.key === s.key ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30' : ''}`}
              >
                {s.done ? (
                  <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="size-5 shrink-0 text-muted-foreground" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    {i + 1}. {label(s.key)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {s.info}
                    {s.optional && !s.done ? ` · ${tj('optional')}` : ''}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {next && <p className="mt-3 text-sm text-muted-foreground">{tj('setupNext', { step: label(next.key) })}</p>}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Timetable status */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <CardTitle>{td('timetableStatus')}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {versions === null ? (
              <p className="text-sm text-muted-foreground">…</p>
            ) : !latest ? (
              <p className="text-sm text-muted-foreground">{tj('noVersions')}</p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    v{latest.version}
                    {latest.name !== `v${latest.version}` ? ` · ${latest.name}` : ''}
                  </span>
                  <Badge variant={latest.unplaced === 0 ? 'secondary' : 'destructive'}>
                    {latest.unplaced === 0 ? tj('statusComplete') : tj('statusMissing', { n: latest.unplaced })}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{tj('placedOf', { placed: latest.placed, total })}</span>
                    <span className="font-semibold">{pct}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${pct === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatDate(latest.createdAt, locale, 'datetime')} · {tj('versionsN', { n: versions.length })}
                </div>
              </>
            )}
            <Link href={`/${locale}/timetable`}>
              <Button variant="outline" className="group w-full">
                <Eye className="mr-2 h-4 w-4" />
                {td('viewTimetable')}
                <ArrowRight className="ml-auto h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Recent history */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <CardTitle>{td('recentActivity')}</CardTitle>
              </div>
              <Link href={`/${locale}/history`} className="text-sm text-indigo-600 hover:underline">
                {tj('historyAllLink')}
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {history === null ? (
              <p className="text-sm text-muted-foreground">…</p>
            ) : history.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tj('historyEmpty')}</p>
            ) : (
              <HistoryList entries={history} locale={locale} />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
