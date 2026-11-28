'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  BarChart3,
  Users,
  DoorOpen,
  CheckCircle2,
  TrendingUp,
  Lightbulb,
  AlertTriangle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useSchoolData } from '@/contexts/SchoolDataContext';

// No mock data — analytics derived from store (empty until real data exists)

export default function AnalyticsPage() {
  const t = useTranslations('analytics');

  const storeTeachers = useSchoolData((s) => s.teachers);
  const storeRooms = useSchoolData((s) => s.rooms);

  const hasData = storeTeachers.length > 0;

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

      {/* Summary cards — show zeros */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />
            {t('teacherWorkload')}
          </div>
          <p className="mt-1 text-2xl font-bold">0h<span className="text-base font-normal text-muted-foreground">/30h</span></p>
          <p className="text-xs text-muted-foreground">{t('averageScore')}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <DoorOpen className="h-4 w-4" />
            {t('roomUtilization')}
          </div>
          <p className="mt-1 text-2xl font-bold">0%</p>
          <p className="text-xs text-muted-foreground">{t('utilizationPercent')}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4" />
            {t('timetableQuality')}
          </div>
          <p className="mt-1 text-2xl font-bold">0%</p>
          <p className="text-xs text-muted-foreground">{t('constraintScore')}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
            {t('maxLoad')}
          </div>
          <p className="mt-1 text-2xl font-bold">0h</p>
          <p className="text-xs text-muted-foreground">—</p>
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
          <div className="rounded-xl border bg-card p-6">
            {!hasData ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Users className="h-12 w-12 mb-3 opacity-30" />
                <p className="text-sm">Tahlil uchun ma&apos;lumot yetarli emas</p>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="mb-4 text-sm font-medium text-muted-foreground">{t('hoursPerWeek')}</h3>
                <p className="text-sm text-muted-foreground">Tahlil uchun ma&apos;lumot yetarli emas</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Room Utilization Tab */}
        <TabsContent value="rooms">
          <div className="rounded-xl border bg-card p-6">
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <DoorOpen className="h-12 w-12 mb-3 opacity-30" />
              <p className="text-sm">Tahlil uchun ma&apos;lumot yetarli emas</p>
            </div>
          </div>
        </TabsContent>

        {/* Timetable Quality Tab */}
        <TabsContent value="quality">
          <div className="space-y-6">
            {/* Overall score badge */}
            <div className="flex flex-col items-center rounded-xl border bg-card py-8">
              <p className="mb-2 text-sm text-muted-foreground">{t('timetableQuality')}</p>
              <div className="flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-950 dark:to-gray-900">
                <span className="text-4xl font-bold text-muted-foreground">0%</span>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Tahlil uchun ma&apos;lumot yetarli emas</p>
            </div>

            {/* Improvement suggestions — empty */}
            <div className="rounded-xl border bg-card p-6">
              <div className="mb-4 flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-medium">Yaxshilash takliflari</h3>
              </div>
              <p className="text-sm text-muted-foreground">Tahlil uchun ma&apos;lumot yetarli emas</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
