'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  ClipboardCheck, Check, X, Clock, Info, Users, CalendarDays,
  CheckCircle2, Save, BarChart3, Eraser,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useSchoolData } from '@/contexts/SchoolDataContext';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

interface StudentAttendance {
  id: string;
  name: string;
  status: AttendanceStatus | null;
}

// Start with empty students — no mock data

const WEEKLY_DATA: { day: string; present: number; total: number }[] = [];

const STATUS_CONFIG: Record<AttendanceStatus, { icon: typeof Check; color: string; bg: string; activeBg: string; ring: string }> = {
  present: { icon: Check, color: 'text-emerald-600', bg: 'bg-emerald-50', activeBg: 'bg-emerald-500', ring: 'ring-emerald-300' },
  absent: { icon: X, color: 'text-red-600', bg: 'bg-red-50', activeBg: 'bg-red-500', ring: 'ring-red-300' },
  late: { icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50', activeBg: 'bg-orange-500', ring: 'ring-orange-300' },
  excused: { icon: Info, color: 'text-blue-600', bg: 'bg-blue-50', activeBg: 'bg-blue-500', ring: 'ring-blue-300' },
};

function getTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

export default function AttendancePage() {
  const t = useTranslations('attendance');

  const classesList = useSchoolData((s) => s.classes);

  const [students, setStudents] = React.useState<StudentAttendance[]>([]);
  const [selectedDate, setSelectedDate] = React.useState(getTodayString());
  const [selectedClass, setSelectedClass] = React.useState('1A uz');
  const [selectedPeriod, setSelectedPeriod] = React.useState('1');
  const [saved, setSaved] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('attendance');

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status: s.status === status ? null : status } : s))
    );
    setSaved(false);
  };

  const markAllPresent = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'present' as AttendanceStatus })));
    setSaved(false);
  };

  const clearAll = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: null })));
    setSaved(false);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Stats
  const presentCount = students.filter((s) => s.status === 'present').length;
  const absentCount = students.filter((s) => s.status === 'absent').length;
  const lateCount = students.filter((s) => s.status === 'late').length;
  const excusedCount = students.filter((s) => s.status === 'excused').length;
  const markedCount = students.filter((s) => s.status !== null).length;
  const percentage = markedCount > 0 ? Math.round((presentCount / markedCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">{t('takeAttendance')}</p>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-muted-foreground" />
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-[180px]"
          />
        </div>
        <Select value={selectedClass} onValueChange={(v) => v && setSelectedClass(v)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder={t('selectClass')}>{selectedClass}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {classesList.map((cls) => (
              <SelectItem key={cls.id} value={cls.name}>{cls.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedPeriod} onValueChange={(v) => v && setSelectedPeriod(v)}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder={t('selectPeriod')}>
              {{ '1': '1-dars — Matematika', '2': '2-dars — Ona tili', '3': "3-dars — O'qish", '4': '4-dars — Ingliz tili', '5': '5-dars — Science', '6': '6-dars — Tarbiya' }[selectedPeriod] ?? selectedPeriod}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1-dars — Matematika</SelectItem>
            <SelectItem value="2">2-dars — Ona tili</SelectItem>
            <SelectItem value="3">3-dars — O&apos;qish</SelectItem>
            <SelectItem value="4">4-dars — Ingliz tili</SelectItem>
            <SelectItem value="5">5-dars — Science</SelectItem>
            <SelectItem value="6">6-dars — Tarbiya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="attendance">
            <ClipboardCheck className="size-4 mr-1" />
            {t('takeAttendance')}
          </TabsTrigger>
          <TabsTrigger value="stats">
            <BarChart3 className="size-4 mr-1" />
            {t('stats')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="attendance" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Table */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Users className="size-5" />
                      {selectedClass} — {t('studentName')}
                    </CardTitle>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={markAllPresent}>
                        <CheckCircle2 className="size-4 mr-1" />
                        {t('markAllPresent')}
                      </Button>
                      <Button variant="outline" size="sm" onClick={clearAll}>
                        <Eraser className="size-4 mr-1" />
                        {t('clearAll')}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {/* Desktop table */}
                  <div className="hidden sm:block">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="p-3 text-left text-sm font-medium w-12">#</th>
                          <th className="p-3 text-left text-sm font-medium">{t('studentName')}</th>
                          <th className="p-3 text-center text-sm font-medium w-64">{t('title')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student, idx) => (
                          <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                            <td className="p-3 text-sm text-muted-foreground tabular-nums">{idx + 1}</td>
                            <td className="p-3 text-sm font-medium">{student.name}</td>
                            <td className="p-3">
                              <div className="flex items-center justify-center gap-1.5">
                                {(Object.keys(STATUS_CONFIG) as AttendanceStatus[]).map((status) => {
                                  const config = STATUS_CONFIG[status];
                                  const Icon = config.icon;
                                  const isActive = student.status === status;
                                  return (
                                    <button
                                      key={status}
                                      onClick={() => setStatus(student.id, status)}
                                      className={`
                                        inline-flex items-center justify-center rounded-full transition-all duration-150
                                        size-9
                                        ${isActive
                                          ? config.activeBg + ' text-white shadow-sm ring-2 ' + config.ring + ' scale-110'
                                          : config.bg + ' ' + config.color + ' hover:' + config.activeBg + ' hover:text-white'
                                        }
                                      `}
                                      title={t(status)}
                                    >
                                      <Icon className="size-4" />
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="sm:hidden divide-y">
                    {students.map((student, idx) => (
                      <div key={student.id} className="p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">
                            <span className="text-muted-foreground mr-2">{idx + 1}.</span>
                            {student.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {(Object.keys(STATUS_CONFIG) as AttendanceStatus[]).map((status) => {
                            const config = STATUS_CONFIG[status];
                            const Icon = config.icon;
                            const isActive = student.status === status;
                            return (
                              <button
                                key={status}
                                onClick={() => setStatus(student.id, status)}
                                className={`
                                  inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all
                                  ${isActive
                                    ? config.activeBg + ' text-white shadow-sm'
                                    : config.bg + ' ' + config.color
                                  }
                                `}
                              >
                                <Icon className="size-3.5" />
                                {t(status)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Save Button */}
              <div className="flex items-center gap-3 mt-4">
                <Button size="lg" onClick={handleSave} disabled={markedCount === 0}>
                  <Save className="size-4 mr-2" />
                  {t('saveAttendance')}
                </Button>
                {saved && (
                  <Badge variant="default" className="bg-emerald-500 animate-in fade-in">
                    <Check className="size-3 mr-1" />
                    {t('saved')}
                  </Badge>
                )}
              </div>
            </div>

            {/* Right Sidebar — Stats Summary */}
            <div className="space-y-4">
              {/* Pie-style display */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">{t('todaySummary')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Circular progress indicator */}
                  <div className="flex justify-center">
                    <div className="relative size-32">
                      <svg className="size-32 -rotate-90" viewBox="0 0 128 128">
                        <circle cx="64" cy="64" r="56" fill="none" stroke="currentColor" className="text-muted/20" strokeWidth="12" />
                        {markedCount > 0 && (
                          <>
                            {/* Present arc */}
                            <circle
                              cx="64" cy="64" r="56" fill="none" stroke="#10b981" strokeWidth="12"
                              strokeDasharray={`${(presentCount / markedCount) * 351.86} 351.86`}
                              strokeLinecap="round"
                            />
                            {/* Late arc */}
                            <circle
                              cx="64" cy="64" r="56" fill="none" stroke="#f97316" strokeWidth="12"
                              strokeDasharray={`${(lateCount / markedCount) * 351.86} 351.86`}
                              strokeDashoffset={`${-(presentCount / markedCount) * 351.86}`}
                              strokeLinecap="round"
                            />
                            {/* Absent arc */}
                            <circle
                              cx="64" cy="64" r="56" fill="none" stroke="#ef4444" strokeWidth="12"
                              strokeDasharray={`${(absentCount / markedCount) * 351.86} 351.86`}
                              strokeDashoffset={`${-((presentCount + lateCount) / markedCount) * 351.86}`}
                              strokeLinecap="round"
                            />
                          </>
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold">{percentage}%</span>
                        <span className="text-xs text-muted-foreground">{t('percentage')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Summary counts */}
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2">
                      <div className="size-3 rounded-full bg-emerald-500" />
                      <div>
                        <div className="font-medium text-emerald-700">{presentCount}</div>
                        <div className="text-xs text-emerald-600">{t('totalPresent')}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-red-50 p-2">
                      <div className="size-3 rounded-full bg-red-500" />
                      <div>
                        <div className="font-medium text-red-700">{absentCount}</div>
                        <div className="text-xs text-red-600">{t('totalAbsent')}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-orange-50 p-2">
                      <div className="size-3 rounded-full bg-orange-500" />
                      <div>
                        <div className="font-medium text-orange-700">{lateCount}</div>
                        <div className="text-xs text-orange-600">{t('totalLate')}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-blue-50 p-2">
                      <div className="size-3 rounded-full bg-blue-500" />
                      <div>
                        <div className="font-medium text-blue-700">{excusedCount}</div>
                        <div className="text-xs text-blue-600">{t('excused')}</div>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <p className="text-sm text-center text-muted-foreground">
                    {presentCount} {t('present').toLowerCase()}, {absentCount} {t('absent').toLowerCase()}, {lateCount} {t('late').toLowerCase()}
                  </p>
                </CardContent>
              </Card>

              {/* Weekly Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">{t('weeklyTrend')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between gap-2 h-24">
                    {WEEKLY_DATA.map((day) => {
                      const pct = Math.round((day.present / day.total) * 100);
                      return (
                        <div key={day.day} className="flex flex-col items-center gap-1 flex-1">
                          <span className="text-xs font-medium tabular-nums">{pct}%</span>
                          <div className="w-full bg-muted rounded-t-sm relative" style={{ height: '64px' }}>
                            <div
                              className="absolute bottom-0 left-0 right-0 bg-indigo-500 rounded-t-sm transition-all"
                              style={{ height: `${pct * 0.64}px` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground">{day.day}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t('byClass')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-center text-muted-foreground">{t('noData') ?? 'Ma\'lumot yo\'q'}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t('bySubject')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-center text-muted-foreground">{t('noData') ?? 'Ma\'lumot yo\'q'}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t('byStudent')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p className="text-muted-foreground mb-3">{t('monthly')} — {selectedClass}</p>
                  <p className="text-sm text-center text-muted-foreground">{t('noData') ?? 'Ma\'lumot yo\'q'}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
