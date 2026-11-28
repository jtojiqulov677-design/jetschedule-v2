'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  UserCheck,
  Plus,
  Calendar as CalendarIcon,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  SuggestionPanel,
  type AffectedLesson,
} from '@/components/substitutions/SuggestionPanel';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { findSubject, findTeacher } from '@/stores/useSchoolStore';

// ─── Helpers ──────────────────────────────────────────

function getInitials(name: string): string {
  return name.split(/[\s.]+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

type ReasonType = 'sick' | 'personal' | 'training' | 'other';
type StatusType = 'pending' | 'approved' | 'rejected' | 'completed';

interface Absence {
  id: string;
  teacherId: string;
  date: string;
  reason: ReasonType;
  fullDay: boolean;
  periodsFrom?: number;
  periodsTo?: number;
  notes: string;
}

interface Substitution {
  id: string;
  absenceId: string;
  period: number;
  className: string;
  subjectId: string;
  originalTeacherId: string;
  substituteTeacherId: string | null;
  status: StatusType;
}

const today = new Date().toISOString().slice(0, 10);

// Z.Zaripova (zt1) kasal — affected lessons for 1A uz
const INITIAL_ABSENCES: Absence[] = [
  {
    id: 'a1',
    teacherId: 'zt1',
    date: today,
    reason: 'sick',
    fullDay: true,
    notes: 'Gripp',
  },
];

const INITIAL_SUBSTITUTIONS: Substitution[] = [
  { id: 'sub1', absenceId: 'a1', period: 1, className: '1A uz', subjectId: 'zs1', originalTeacherId: 'zt1', substituteTeacherId: null, status: 'pending' },
  { id: 'sub2', absenceId: 'a1', period: 2, className: '1A uz', subjectId: 'zs2', originalTeacherId: 'zt1', substituteTeacherId: null, status: 'pending' },
  { id: 'sub3', absenceId: 'a1', period: 3, className: '1A uz', subjectId: 'zs3', originalTeacherId: 'zt1', substituteTeacherId: null, status: 'pending' },
  { id: 'sub4', absenceId: 'a1', period: 5, className: '1A uz', subjectId: 'zs6', originalTeacherId: 'zt1', substituteTeacherId: null, status: 'pending' },
  // Yesterday – already resolved
  { id: 'sub5', absenceId: 'prev', period: 2, className: '5A uz', subjectId: 'zs1', originalTeacherId: 'zt26', substituteTeacherId: 'zt25', status: 'completed' },
  { id: 'sub6', absenceId: 'prev', period: 3, className: '5A uz', subjectId: 'zs4', originalTeacherId: 'zt11', substituteTeacherId: 'zt12', status: 'completed' },
];

const SUGGESTIONS_MAP: Record<string, AffectedLesson> = {
  sub1: {
    id: 'sub1', period: 1, className: '1A uz', subjectName: 'Matematika/SAT', subjectColor: '#3B82F6',
    suggestions: [
      { teacherId: 'zt2', teacherName: 'G.Nurjanovona', initials: 'GN', score: 85, reasons: ['sameSubject', 'freeAtTime'] },
      { teacherId: 'zt5', teacherName: 'X.Abdulxayeva', initials: 'XA', score: 60, reasons: ['freeAtTime'] },
      { teacherId: 'zt4', teacherName: 'M.Ibragimova', initials: 'MI', score: 45, reasons: ['lowWorkload'] },
    ],
  },
  sub2: {
    id: 'sub2', period: 2, className: '1A uz', subjectName: 'Ona tili', subjectColor: '#22C55E',
    suggestions: [
      { teacherId: 'zt2', teacherName: 'G.Nurjanovona', initials: 'GN', score: 85, reasons: ['sameSubject', 'freeAtTime'] },
      { teacherId: 'zt7', teacherName: 'N.Raxmonova', initials: 'NR', score: 60, reasons: ['freeAtTime'] },
    ],
  },
  sub3: {
    id: 'sub3', period: 3, className: '1A uz', subjectName: "O'qish savodxonligi", subjectColor: '#10B981',
    suggestions: [
      { teacherId: 'zt2', teacherName: 'G.Nurjanovona', initials: 'GN', score: 80, reasons: ['sameSubject', 'freeAtTime'] },
      { teacherId: 'zt3', teacherName: 'Kim Margarita', initials: 'KM', score: 55, reasons: ['freeAtTime'] },
    ],
  },
  sub4: {
    id: 'sub4', period: 5, className: '1A uz', subjectName: 'Science', subjectColor: '#06B6D4',
    suggestions: [
      { teacherId: 'zt29', teacherName: 'A.Chatchenko', initials: 'AC', score: 72, reasons: ['sameSubject', 'freeAtTime'] },
      { teacherId: 'zt2', teacherName: 'G.Nurjanovona', initials: 'GN', score: 50, reasons: ['freeAtTime'] },
    ],
  },
};

// ─── Style configs ──────────────────────────────────────────

const reasonVariant: Record<ReasonType, string> = {
  sick: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  personal: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  training: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  other: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
};

const statusConfig: Record<StatusType, { icon: React.ElementType; className: string }> = {
  pending: { icon: Clock, className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  approved: { icon: CheckCircle2, className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  rejected: { icon: XCircle, className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  completed: { icon: CheckCircle2, className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
};

// ─── Page Component ──────────────────────────────────────

export default function SubstitutionsPage() {
  const t = useTranslations('substitutions');
  const tc = useTranslations('common');

  const storeTeachers = useSchoolData((s) => s.teachers);
  const storeSubjects = useSchoolData((s) => s.subjects);
  const teachersList = storeTeachers;

  const [dateFilter, setDateFilter] = React.useState<'today' | 'tomorrow' | 'custom'>('today');
  const [absences, setAbsences] = React.useState<Absence[]>(INITIAL_ABSENCES);
  const [substitutions, setSubstitutions] = React.useState<Substitution[]>(INITIAL_SUBSTITUTIONS);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [suggestionOpen, setSuggestionOpen] = React.useState(false);
  const [selectedAbsenceId, setSelectedAbsenceId] = React.useState<string | null>(null);

  // Form state
  const [form, setForm] = React.useState({
    teacherId: '',
    date: today,
    reason: 'sick' as ReasonType,
    fullDay: true,
    periodsFrom: 1,
    periodsTo: 6,
    notes: '',
  });

  // Current date for filtering
  const currentDate = dateFilter === 'today' ? today : dateFilter === 'tomorrow'
    ? new Date(Date.now() + 86400000).toISOString().slice(0, 10) : today;

  // Filter substitutions for display
  const todaySubs = substitutions.filter((s) => {
    const absence = absences.find((a) => a.id === s.absenceId);
    return absence?.date === currentDate || (dateFilter === 'today' && s.absenceId === 'prev' && false);
  });

  const yesterdaySubs = substitutions.filter((s) => s.absenceId === 'prev');

  const displaySubs = dateFilter === 'today' ? [...todaySubs, ...yesterdaySubs] : todaySubs;

  // Open add absence dialog
  const openAddAbsence = () => {
    setForm({
      teacherId: '',
      date: today,
      reason: 'sick',
      fullDay: true,
      periodsFrom: 1,
      periodsTo: 6,
      notes: '',
    });
    setDialogOpen(true);
  };

  // Save absence
  const handleSaveAbsence = () => {
    const newAbsence: Absence = {
      id: `a-${Date.now()}`,
      teacherId: form.teacherId,
      date: form.date,
      reason: form.reason,
      fullDay: form.fullDay,
      periodsFrom: form.fullDay ? undefined : form.periodsFrom,
      periodsTo: form.fullDay ? undefined : form.periodsTo,
      notes: form.notes,
    };
    setAbsences((prev) => [...prev, newAbsence]);
    setDialogOpen(false);
  };

  // Open suggestions for an absence
  const openSuggestions = (absenceId: string) => {
    setSelectedAbsenceId(absenceId);
    setSuggestionOpen(true);
  };

  // Get affected lessons for suggestion panel
  const getSuggestionLessons = (): AffectedLesson[] => {
    if (!selectedAbsenceId) return [];
    const related = substitutions.filter((s) => s.absenceId === selectedAbsenceId && s.status === 'pending');
    return related.map((s) => {
      const suggestion = SUGGESTIONS_MAP[s.id];
      if (suggestion) return suggestion;
      const subject = findSubject(storeSubjects, s.subjectId);
      return {
        id: s.id,
        period: s.period,
        className: s.className,
        subjectName: subject?.name ?? '',
        subjectColor: subject?.color ?? '#888',
        suggestions: [],
      };
    });
  };

  // Handle selecting a substitute
  const handleSelectSubstitute = (lessonId: string, teacherId: string) => {
    setSubstitutions((prev) =>
      prev.map((s) =>
        s.id === lessonId ? { ...s, substituteTeacherId: teacherId, status: 'approved' as StatusType } : s
      )
    );
  };

  // Approve / Reject
  const handleApprove = (subId: string) => {
    setSubstitutions((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, status: 'approved' as StatusType } : s))
    );
  };

  const handleReject = (subId: string) => {
    setSubstitutions((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, status: 'rejected' as StatusType } : s))
    );
  };

  const todayAbsences = absences.filter((a) => a.date === currentDate);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <UserCheck className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">
              {t('totalAbsences')}: {todayAbsences.length} · {t('totalSubstitutions')}: {todaySubs.length}
            </p>
          </div>
        </div>

        {/* Date filter */}
        <div className="flex items-center gap-2">
          {(['today', 'tomorrow'] as const).map((d) => (
            <Button
              key={d}
              variant={dateFilter === d ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDateFilter(d)}
            >
              <CalendarIcon className="size-3.5 mr-1" />
              {t(d)}
            </Button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card size="sm">
          <CardContent className="flex items-center gap-3 pt-3">
            <div className="rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
              <AlertCircle className="size-4 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{todayAbsences.length}</p>
              <p className="text-xs text-muted-foreground">{t('totalAbsences')}</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex items-center gap-3 pt-3">
            <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900/30">
              <Clock className="size-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{todaySubs.filter((s) => s.status === 'pending').length}</p>
              <p className="text-xs text-muted-foreground">{t('pending')}</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex items-center gap-3 pt-3">
            <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-900/30">
              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{todaySubs.filter((s) => s.status === 'approved').length}</p>
              <p className="text-xs text-muted-foreground">{t('approved')}</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex items-center gap-3 pt-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/30">
              <UserCheck className="size-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{substitutions.filter((s) => s.status === 'completed').length}</p>
              <p className="text-xs text-muted-foreground">{t('completed')}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ─── Absences Column ─── */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{t('absences')}</h2>
            <Button size="sm" onClick={openAddAbsence}>
              <Plus className="size-3.5 mr-1" />
              {t('addAbsence')}
            </Button>
          </div>

          {todayAbsences.length === 0 ? (
            <Card size="sm">
              <CardContent className="py-8 text-center text-muted-foreground">
                {tc('noData')}
              </CardContent>
            </Card>
          ) : (
            todayAbsences.map((absence) => {
              const teacher = findTeacher(storeTeachers, absence.teacherId);
              const relatedSubs = substitutions.filter(
                (s) => s.absenceId === absence.id
              );
              const pendingCount = relatedSubs.filter(
                (s) => s.status === 'pending'
              ).length;

              return (
                <Card key={absence.id} size="sm">
                  <CardContent className="pt-3 space-y-3">
                    <div className="flex items-start gap-3">
                      <Avatar>
                        <AvatarFallback>{teacher ? getInitials(teacher.name) : '??'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{teacher?.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${reasonVariant[absence.reason]}`}
                          >
                            {t(absence.reason)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {absence.fullDay ? t('fullDay') : `${absence.periodsFrom}-${absence.periodsTo} ${t('period')}`}
                          </span>
                        </div>
                        {absence.notes && (
                          <p className="text-xs text-muted-foreground mt-1">{absence.notes}</p>
                        )}
                      </div>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {relatedSubs.length} {t('periods').toLowerCase()} · {pendingCount} {t('pending').toLowerCase()}
                      </span>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => openSuggestions(absence.id)}
                        disabled={pendingCount === 0}
                      >
                        <Sparkles className="size-3 mr-1" />
                        {t('autoSubstitute')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* ─── Substitutions Column ─── */}
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <h2 className="text-lg font-semibold">{t('substitutionsList')}</h2>

          {/* Today's substitutions */}
          {todaySubs.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t('today')}</p>
              <div className="overflow-x-auto">
              <div className="rounded-xl border overflow-hidden min-w-[600px]">
                {/* Desktop table header */}
                <div className="hidden md:grid md:grid-cols-[50px_60px_1fr_1fr_1fr_100px_auto] gap-2 px-4 py-2 bg-muted/50 text-xs font-medium text-muted-foreground">
                  <span>#</span>
                  <span>{t('class')}</span>
                  <span>{t('subject')}</span>
                  <span>{t('original')}</span>
                  <span>{t('substitute')}</span>
                  <span>{t('status')}</span>
                  <span />
                </div>
                {todaySubs.map((sub) => {
                  const subject = findSubject(storeSubjects, sub.subjectId);
                  const original = findTeacher(storeTeachers, sub.originalTeacherId);
                  const substitute = sub.substituteTeacherId ? findTeacher(storeTeachers, sub.substituteTeacherId) : null;
                  const statusCfg = statusConfig[sub.status];
                  const StatusIcon = statusCfg.icon;

                  return (
                    <div
                      key={sub.id}
                      className="border-t first:border-t-0 px-4 py-3 md:grid md:grid-cols-[50px_60px_1fr_1fr_1fr_100px_auto] md:items-center gap-2"
                    >
                      {/* Period */}
                      <span className="text-sm font-semibold tabular-nums">
                        {sub.period}-{t('period')}
                      </span>

                      {/* Class */}
                      <span className="text-sm font-medium">{sub.className}</span>

                      {/* Subject */}
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subject?.color }}
                        />
                        <span className="text-sm truncate">{subject?.name}</span>
                      </div>

                      {/* Original teacher */}
                      <span className="text-sm text-muted-foreground line-through truncate">
                        {original?.name}
                      </span>

                      {/* Substitute */}
                      <span className={`text-sm font-medium truncate ${substitute ? '' : 'text-muted-foreground italic'}`}>
                        {substitute?.name ?? t('notFound')}
                      </span>

                      {/* Status */}
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap ${statusCfg.className}`}>
                        <StatusIcon className="size-3" />
                        {t(sub.status)}
                      </span>

                      {/* Actions */}
                      {sub.status === 'pending' && (
                        <div className="flex items-center gap-1 mt-2 md:mt-0 shrink-0">
                          <Button size="xs" onClick={() => handleApprove(sub.id)}>
                            {t('approve')}
                          </Button>
                          <Button size="xs" variant="destructive" onClick={() => handleReject(sub.id)}>
                            {t('reject')}
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}{/* end map */}
              </div>{/* end border */}
              </div>{/* end overflow-x-auto */}
            </div>
          )}

          {/* Yesterday resolved */}
          {dateFilter === 'today' && yesterdaySubs.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t('yesterday')}</p>
              <div className="rounded-xl border overflow-hidden opacity-70">
                {yesterdaySubs.map((sub) => {
                  const subject = findSubject(storeSubjects, sub.subjectId);
                  const original = findTeacher(storeTeachers, sub.originalTeacherId);
                  const substitute = sub.substituteTeacherId ? findTeacher(storeTeachers, sub.substituteTeacherId) : null;
                  const statusCfg = statusConfig[sub.status];
                  const StatusIcon = statusCfg.icon;

                  return (
                    <div
                      key={sub.id}
                      className="border-t first:border-t-0 px-4 py-3 md:grid md:grid-cols-[50px_60px_1fr_1fr_1fr_100px_auto] md:items-center gap-2"
                    >
                      <span className="text-sm font-semibold tabular-nums">
                        {sub.period}-{t('period')}
                      </span>
                      <span className="text-sm font-medium">{sub.className}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subject?.color }}
                        />
                        <span className="text-sm">{subject?.name}</span>
                      </div>
                      <span className="text-sm text-muted-foreground line-through">
                        {original?.name}
                      </span>
                      <span className="text-sm font-medium">
                        {substitute?.name ?? t('notFound')}
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium w-fit ${statusCfg.className}`}>
                        <StatusIcon className="size-3" />
                        {t(sub.status)}
                      </span>
                      <span />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {todaySubs.length === 0 && (dateFilter !== 'today' || yesterdaySubs.length === 0) && (
            <Card size="sm">
              <CardContent className="py-12 text-center text-muted-foreground">
                {tc('noData')}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ─── Add Absence Dialog ─── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('addAbsence')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {/* Teacher */}
            <div className="space-y-1.5">
              <Label>{t('selectTeacher')}</Label>
              <Select
                value={form.teacherId}
                onValueChange={(val) => setForm({ ...form, teacherId: val ?? '' })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('selectTeacher')}>
                    {teachersList.find((te) => te.id === form.teacherId)?.name ?? ''}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {teachersList.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <Label>{t('date')}</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>

            {/* Reason */}
            <div className="space-y-1.5">
              <Label>{t('reason')}</Label>
              <Select
                value={form.reason}
                onValueChange={(val) => setForm({ ...form, reason: val as ReasonType })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{t(form.reason)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(['sick', 'personal', 'training', 'other'] as const).map((r) => (
                    <SelectItem key={r} value={r}>
                      {t(r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Full day toggle */}
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.fullDay}
                  onChange={(e) => setForm({ ...form, fullDay: e.target.checked })}
                  className="size-4 rounded border-input accent-indigo-600"
                />
                <span className="text-sm font-medium">{t('fullDay')}</span>
              </label>
            </div>

            {/* Period range (if not full day) */}
            {!form.fullDay && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t('periods')} ({tc('add').toLowerCase()})</Label>
                  <Input
                    type="number"
                    min={1}
                    max={8}
                    value={form.periodsFrom}
                    onChange={(e) => setForm({ ...form, periodsFrom: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('periods')} ({tc('next').toLowerCase()})</Label>
                  <Input
                    type="number"
                    min={1}
                    max={8}
                    value={form.periodsTo}
                    onChange={(e) => setForm({ ...form, periodsTo: Number(e.target.value) })}
                  />
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="space-y-1.5">
              <Label>{t('notes')}</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {tc('cancel')}
            </Button>
            <Button onClick={handleSaveAbsence} disabled={!form.teacherId}>
              {tc('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Suggestion Sheet ─── */}
      <Sheet open={suggestionOpen} onOpenChange={setSuggestionOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto p-4">
          <SheetHeader>
            <SheetTitle>{t('autoSubstitute')}</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <SuggestionPanel
              lessons={getSuggestionLessons()}
              onSelect={(lessonId, teacherId) => {
                handleSelectSubstitute(lessonId, teacherId);
              }}
              onClose={() => setSuggestionOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
