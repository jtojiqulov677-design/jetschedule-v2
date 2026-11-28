'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  BarChart3,
  Users,
  DoorOpen,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Lightbulb,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

// --- Mock data ---

const TEACHERS = [
  { name: 'Karimov', hours: 24, max: 30 },
  { name: 'Rahimova', hours: 18, max: 30 },
  { name: 'Toshmatov', hours: 22, max: 30 },
  { name: 'Nazarova', hours: 20, max: 30 },
  { name: 'Jurayev', hours: 16, max: 30 },
];

const ROOMS = [
  { name: '101-xona', usage: 85 },
  { name: 'Fizika lab', usage: 45 },
  { name: 'Kompyuter xona', usage: 60 },
  { name: 'Sport zal', usage: 40 },
  { name: '202-xona', usage: 72 },
  { name: '103-xona', usage: 68 },
  { name: 'Kimyo lab', usage: 35 },
  { name: '301-xona', usage: 78 },
];

const CONSTRAINTS = [
  { name: "O'qituvchi bandligi", score: 100, type: 'hard' as const },
  { name: 'Xona bandligi', score: 100, type: 'hard' as const },
  { name: 'Sinf bandligi', score: 100, type: 'hard' as const },
  { name: 'Xona talablari', score: 100, type: 'hard' as const },
  { name: 'Ketma-ket max darslar', score: 92, type: 'soft' as const },
  { name: 'Kuniga max fan soni', score: 88, type: 'soft' as const },
  { name: "Bo'sh soatlar limiti", score: 85, type: 'soft' as const },
  { name: 'Afzal vaqtlar', score: 91, type: 'soft' as const },
];

const SUGGESTIONS = [
  "Karimov o'qituvchining Dushanba kunidagi ketma-ket darslarini kamaytiring",
  "7B sinfning Seshanba kunidagi takroriy Matematika darsini boshqa kunga ko'chiring",
  "Rahimovaning Juma kunidagi bo'sh soatini (oyna) yo'qotish uchun darslarni qayta tartiblang",
  "Fizika laboratoriyasi bandligini oshirish uchun amaliy darslarni u yerga ko'chiring",
];

function getWorkloadColor(hours: number, max: number): string {
  const pct = hours / max;
  if (pct >= 0.85) return 'bg-red-500';
  if (pct >= 0.7) return 'bg-orange-500';
  return 'bg-emerald-500';
}

function getWorkloadStatus(hours: number, max: number, t: (key: string) => string): { label: string; color: string } {
  const pct = hours / max;
  if (pct >= 0.85) return { label: t('overloaded'), color: 'text-red-600 dark:text-red-400' };
  if (pct >= 0.7) return { label: t('balanced'), color: 'text-orange-600 dark:text-orange-400' };
  return { label: t('balanced'), color: 'text-emerald-600 dark:text-emerald-400' };
}

function getRoomColor(usage: number): string {
  if (usage >= 75) return 'bg-emerald-500';
  if (usage >= 50) return 'bg-blue-500';
  if (usage >= 30) return 'bg-amber-500';
  return 'bg-gray-400';
}

export default function AnalyticsPage() {
  const t = useTranslations('analytics');

  const avgLoad = Math.round(TEACHERS.reduce((s, t) => s + t.hours, 0) / TEACHERS.length);
  const maxTeacher = TEACHERS.reduce((a, b) => (a.hours > b.hours ? a : b));
  const minTeacher = TEACHERS.reduce((a, b) => (a.hours < b.hours ? a : b));
  const hardScore = CONSTRAINTS.filter((c) => c.type === 'hard').reduce((s, c) => s + c.score, 0) / CONSTRAINTS.filter((c) => c.type === 'hard').length;
  const softScore = CONSTRAINTS.filter((c) => c.type === 'soft').reduce((s, c) => s + c.score, 0) / CONSTRAINTS.filter((c) => c.type === 'soft').length;
  const overallScore = ((hardScore * CONSTRAINTS.filter((c) => c.type === 'hard').length + softScore * CONSTRAINTS.filter((c) => c.type === 'soft').length) / CONSTRAINTS.length).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <BarChart3 className="h-8 w-8 text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground">{t('overview')}</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />
            {t('teacherWorkload')}
          </div>
          <p className="mt-1 text-2xl font-bold">{avgLoad}h<span className="text-base font-normal text-muted-foreground">/30h</span></p>
          <p className="text-xs text-muted-foreground">{t('averageScore')}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <DoorOpen className="h-4 w-4" />
            {t('roomUtilization')}
          </div>
          <p className="mt-1 text-2xl font-bold">{Math.round(ROOMS.reduce((s, r) => s + r.usage, 0) / ROOMS.length)}%</p>
          <p className="text-xs text-muted-foreground">{t('utilizationPercent')}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4" />
            {t('timetableQuality')}
          </div>
          <p className="mt-1 text-2xl font-bold">{overallScore}%</p>
          <p className="text-xs text-muted-foreground">{t('constraintScore')}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
            {t('maxLoad')}
          </div>
          <p className="mt-1 text-2xl font-bold">{maxTeacher.hours}h</p>
          <p className="text-xs text-muted-foreground">{maxTeacher.name}</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="workload">
        <TabsList>
          <TabsTrigger value="workload">{t('teacherWorkload')}</TabsTrigger>
          <TabsTrigger value="rooms">{t('roomUtilization')}</TabsTrigger>
          <TabsTrigger value="quality">{t('timetableQuality')}</TabsTrigger>
        </TabsList>

        {/* Teacher Workload Tab */}
        <TabsContent value="workload">
          <div className="space-y-6">
            {/* Bar chart */}
            <div className="rounded-xl border bg-card p-6">
              <h3 className="mb-4 text-sm font-medium text-muted-foreground">{t('hoursPerWeek')}</h3>
              <div className="space-y-4">
                {TEACHERS.map((teacher) => {
                  const pct = (teacher.hours / teacher.max) * 100;
                  return (
                    <div key={teacher.name} className="flex items-center gap-4">
                      <span className="w-24 text-sm font-medium">{teacher.name}</span>
                      <div className="relative flex-1">
                        {/* Max line */}
                        <div className="h-8 w-full rounded-lg bg-muted">
                          <div
                            className={`h-8 rounded-lg ${getWorkloadColor(teacher.hours, teacher.max)} transition-all`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {/* 30h max marker */}
                        <div className="absolute right-0 top-0 h-8 w-px border-r-2 border-dashed border-red-400" />
                      </div>
                      <span className="w-16 text-right text-sm font-semibold">{teacher.hours}h</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-end gap-1 text-xs text-red-500">
                <div className="h-px w-4 border-t-2 border-dashed border-red-400" />
                Max 30h/{t('hoursPerWeek').toLowerCase()}
              </div>
            </div>

            {/* Detail table */}
            <div className="rounded-xl border bg-card">
              <div className="p-4">
                <h3 className="text-sm font-medium text-muted-foreground">{t('details')}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-t text-left text-muted-foreground">
                      <th className="px-4 py-3 font-medium">O&apos;qituvchi</th>
                      <th className="px-4 py-3 font-medium">{t('hoursPerWeek')}</th>
                      <th className="px-4 py-3 font-medium">{t('maxLoad')}</th>
                      <th className="px-4 py-3 font-medium">%</th>
                      <th className="px-4 py-3 font-medium">Holat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TEACHERS.map((teacher) => {
                      const status = getWorkloadStatus(teacher.hours, teacher.max, t);
                      const pct = Math.round((teacher.hours / teacher.max) * 100);
                      return (
                        <tr key={teacher.name} className="border-t">
                          <td className="px-4 py-3 font-medium">{teacher.name}</td>
                          <td className="px-4 py-3">{teacher.hours}h</td>
                          <td className="px-4 py-3">{teacher.max}h</td>
                          <td className="px-4 py-3">{pct}%</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium ${status.color}`}>
                              {pct >= 85 ? (
                                <span className="inline-flex items-center gap-1"><ArrowUp className="h-3 w-3" />{status.label}</span>
                              ) : pct <= 55 ? (
                                <span className="inline-flex items-center gap-1"><ArrowDown className="h-3 w-3" />{t('underutilized')}</span>
                              ) : (
                                status.label
                              )}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Room Utilization Tab */}
        <TabsContent value="rooms">
          <div className="rounded-xl border bg-card p-6">
            <h3 className="mb-6 text-sm font-medium text-muted-foreground">{t('utilizationPercent')}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {ROOMS.map((room) => (
                <div key={room.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{room.name}</span>
                    <span className={`text-sm font-semibold ${room.usage >= 75 ? 'text-emerald-600' : room.usage >= 50 ? 'text-blue-600' : 'text-muted-foreground'}`}>
                      {room.usage}%
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-3 rounded-full ${getRoomColor(room.usage)} transition-all`}
                      style={{ width: `${room.usage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Yuqori (75%+)
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                O&apos;rta (50-74%)
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Past (30-49%)
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-gray-400" />
                Juda past (&lt;30%)
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Timetable Quality Tab */}
        <TabsContent value="quality">
          <div className="space-y-6">
            {/* Overall score badge */}
            <div className="flex flex-col items-center rounded-xl border bg-card py-8">
              <p className="mb-2 text-sm text-muted-foreground">{t('timetableQuality')}</p>
              <div className="flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-950 dark:to-emerald-900">
                <span className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">{overallScore}%</span>
              </div>
              <div className="mt-4 flex gap-6">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Qattiq cheklovlar</p>
                  <p className="text-lg font-bold text-emerald-600">{hardScore}%</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Yumshoq cheklovlar</p>
                  <p className="text-lg font-bold text-amber-600">{softScore.toFixed(0)}%</p>
                </div>
              </div>
            </div>

            {/* Per-constraint bars */}
            <div className="rounded-xl border bg-card p-6">
              <h3 className="mb-4 text-sm font-medium text-muted-foreground">{t('constraintScore')}</h3>
              <div className="space-y-3">
                {CONSTRAINTS.map((c) => (
                  <div key={c.name} className="flex items-center gap-3">
                    <span className="w-48 text-sm">{c.name}</span>
                    <div className="flex-1">
                      <div className="h-6 w-full overflow-hidden rounded-lg bg-muted">
                        <div
                          className={`h-6 rounded-lg transition-all ${
                            c.score === 100
                              ? 'bg-emerald-500'
                              : c.score >= 90
                                ? 'bg-blue-500'
                                : c.score >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                          }`}
                          style={{ width: `${c.score}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex w-20 items-center justify-end gap-1.5">
                      <span className="text-sm font-semibold">{c.score}%</span>
                      <Badge variant={c.type === 'hard' ? 'default' : 'secondary'} className="text-[10px]">
                        {c.type === 'hard' ? 'Qattiq' : 'Yumshoq'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Improvement suggestions */}
            <div className="rounded-xl border bg-card p-6">
              <div className="mb-4 flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-medium">Yaxshilash takliflari</h3>
              </div>
              <ul className="space-y-3">
                {SUGGESTIONS.map((suggestion, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
