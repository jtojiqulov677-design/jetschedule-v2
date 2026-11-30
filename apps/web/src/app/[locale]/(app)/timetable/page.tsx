'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import {
  AlertTriangle, Calendar, CheckCircle2, Eye, History, LayoutGrid, Lock, Pencil, Play, Printer, Redo2,
  RotateCcw, Save, Square, Stethoscope, Trash2, Undo2, Unlock, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { TimetableTable } from '@/components/jet/TimetableTable';
import { OverviewTable } from '@/components/jet/OverviewTable';
import { IssueList } from '@/components/jet/IssueList';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { useUndoRedo } from '@/hooks/useUndoRedo';
import {
  api, buildGrid, DAY_KEYS, makeLookups, printSettingsOf, solverSettingsOf, syncLessons, useJetData,
} from '@/lib/timetable/client';
import { findConflicts, solve } from '@/lib/timetable/solver';
import { diagnose } from '@/lib/timetable/diagnose';
import { missingLessons, normalizeActivity } from '@/lib/timetable/activity';
import type { Activity, Lesson, SolverProgress, SolverResult, TargetType } from '@/lib/timetable/types';
import { formatDate } from '@/lib/format';

interface VersionMeta {
  id: string;
  version: number;
  name: string;
  note: string | null;
  source: string;
  score: number | null;
  placed: number;
  unplaced: number;
  createdAt: string;
}
interface VersionFull extends VersionMeta {
  lessons: Lesson[];
  snapshot: Record<string, unknown>;
}

const selectCls =
  'h-8 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50';
const SPEEDS = [
  { key: 'fast', ms: 10_000, improve: 1_500, attempts: 4 },
  { key: 'normal', ms: 30_000, improve: 4_000, attempts: 8 },
  { key: 'deep', ms: 120_000, improve: 12_000, attempts: 20 },
] as const;

export default function TimetablePage() {
  const tn = useTranslations('nav');
  const tc = useTranslations('common');
  const tj = useTranslations('jet');
  const td = useTranslations('days');
  const locale = useParams().locale as string;

  const subjects = useSchoolData((s) => s.subjects);
  const teachers = useSchoolData((s) => s.teachers);
  const classes = useSchoolData((s) => s.classes);
  const rooms = useSchoolData((s) => s.rooms);
  const bell = useSchoolData((s) => s.bellSchedule);
  const schoolLoading = useSchoolData((s) => s._isLoading);
  const { activities, availability, limits, profile, loading: jetLoading } = useJetData();
  const loading = jetLoading || schoolLoading;

  const grid = React.useMemo(() => buildGrid(bell, profile.weekDays), [bell, profile.weekDays]);
  const dayLabels = React.useMemo(() => DAY_KEYS.map((k) => td(k)), [td]);
  const ps = printSettingsOf(profile);
  const settings = React.useMemo(() => solverSettingsOf(profile), [profile]);
  const roomInfo = React.useMemo(() => rooms.map((r) => ({ id: r.id, type: r.type })), [rooms]);

  // ── Working timetable (with undo / redo) ──
  const { state: stored, push, undo, redo, canUndo, canRedo, reset } = useUndoRedo<Lesson[]>([]);
  const [base, setBase] = React.useState<VersionFull | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [versions, setVersions] = React.useState<VersionMeta[]>([]);
  const [message, setMessage] = React.useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [armed, setArmed] = React.useState<{ activity: Activity; duration: number } | null>(null);
  const [lastRun, setLastRun] = React.useState<SolverResult | null>(null);

  // Lessons always follow the current curriculum: if an activity was edited or
  // deleted after the timetable was made, the placed lessons are brought in line.
  // The activities as they were when the opened versions were saved: with them, lessons
  // of rows that were merged since then find the row they belong to now (also after undo).
  const [savedActivities, setSavedActivities] = React.useState<Activity[]>([]);
  const remember = React.useCallback((snapshot: unknown) => {
    const list = (snapshot as { activities?: unknown } | null | undefined)?.activities;
    if (!Array.isArray(list)) return;
    const found = list.filter((a): a is object => !!a && typeof a === 'object').map(normalizeActivity);
    setSavedActivities((prev) => {
      const ids = new Set(prev.map((a) => a.id));
      const fresh = found.filter((a) => !ids.has(a.id));
      return fresh.length > 0 ? [...prev, ...fresh] : prev;
    });
  }, []);
  const synced = React.useMemo(
    () => (loading ? { lessons: stored, updated: 0, dropped: 0 } : syncLessons(stored, activities, savedActivities)),
    [stored, activities, savedActivities, loading]
  );
  const lessons = synced.lessons;
  const outOfSync = synced.updated + synced.dropped;

  const lookups = React.useMemo(
    () => makeLookups({ subjects, teachers, classes, rooms }, base?.snapshot as Parameters<typeof makeLookups>[1]),
    [subjects, teachers, classes, rooms, base]
  );

  const loadVersions = React.useCallback(
    () =>
      api<VersionMeta[]>('/api/timetables')
        .then(setVersions)
        .catch(() => {
          /* the list stays as it was */
        }),
    []
  );

  const openVersion = React.useCallback(
    (id: string) =>
      api<VersionFull>(`/api/timetables/${id}`)
        .then((v) => {
          remember(v.snapshot);
          reset(Array.isArray(v.lessons) ? v.lessons : []);
          setBase(v);
          setDirty(false);
          setSelectedId(null);
          setLastRun(null);
        })
        .catch(() => {
          /* "latest" answers 404 until the first version is saved */
        }),
    [reset, remember]
  );

  React.useEffect(() => {
    void loadVersions();
    void openVersion('latest');
  }, [loadVersions, openVersion]);

  // ── View ──
  const [mode, setMode] = React.useState<TargetType>('class');
  const [entity, setEntity] = React.useState('');
  const [overview, setOverview] = React.useState(false);
  const sortedClasses = React.useMemo(
    () => [...classes].sort((a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name)),
    [classes]
  );
  const list = mode === 'class' ? sortedClasses : mode === 'teacher' ? teachers : rooms;
  const entityId = list.some((x) => x.id === entity) ? entity : list[0]?.id ?? '';
  const blocked = React.useMemo(
    () => new Set(availability.find((a) => a.targetType === mode && a.targetId === entityId)?.slots ?? []),
    [availability, mode, entityId]
  );

  // ── Checks ──
  const issues = React.useMemo(
    () =>
      loading
        ? []
        : diagnose({
            activities,
            days: grid.days,
            periods: grid.periods.length,
            blocks: grid.blocks,
            availability,
            rooms: roomInfo,
            limits,
            settings,
            known: {
              subjects: new Set(subjects.map((s) => s.id)),
              classes: new Set(classes.map((c) => c.id)),
              teachers: new Set(teachers.map((t) => t.id)),
              rooms: new Set(rooms.map((r) => r.id)),
            },
          }),
    [loading, activities, grid, availability, roomInfo, limits, settings, subjects, classes, teachers, rooms]
  );
  const errorCount = issues.filter((i) => i.severity === 'error').length;

  const conflicts = React.useMemo(
    () => findConflicts(lessons, availability, { limits, settings }),
    [lessons, availability, limits, settings]
  );
  const conflictIds = React.useMemo(() => new Set(conflicts.flatMap((c) => c.lessonIds)), [conflicts]);
  const unplaced = React.useMemo(() => missingLessons(activities, lessons), [activities, lessons]);
  const unplacedTotal = unplaced.reduce((s, x) => s + x.missing, 0);
  const totalLessons = activities.reduce((s, a) => s + a.durations.length, 0);

  // ── Manual editing ──
  const selected = lessons.find((l) => l.id === selectedId) ?? null;
  const change = (next: Lesson[]) => {
    push(next);
    setDirty(true);
    setMessage(null);
  };
  const moveLesson = (id: string, day: number, period: number) => {
    const l = lessons.find((x) => x.id === id);
    if (!l || l.locked || period + l.duration > grid.periods.length) return;
    change(lessons.map((x) => (x.id === id ? { ...x, day, period } : x)));
  };
  const placeArmed = (day: number, period: number) => {
    if (!armed || period + armed.duration > grid.periods.length) return;
    change([
      ...lessons,
      {
        id: `${armed.activity.id}:m${Date.now().toString(36)}`,
        activityId: armed.activity.id,
        subjectId: armed.activity.subjectId,
        classIds: armed.activity.classIds,
        teacherIds: armed.activity.teacherIds,
        roomId: armed.activity.roomId,
        day,
        period,
        duration: armed.duration,
      },
    ]);
    setArmed(null);
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        setDirty(true);
      } else if (e.key === 'y') {
        e.preventDefault();
        redo();
        setDirty(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  // ── Generation ──
  const [speed, setSpeed] = React.useState<(typeof SPEEDS)[number]['key']>('normal');
  const [keepLocked, setKeepLocked] = React.useState(true);
  const [progress, setProgress] = React.useState<SolverProgress | null>(null);
  const stopRef = React.useRef(false);
  const running = progress !== null;

  const snapshot = React.useCallback(
    () => ({
      subjects: subjects.map((s) => ({ id: s.id, name: s.name, shortName: s.shortName, color: s.color })),
      teachers: teachers.map((t) => ({ id: t.id, name: t.name, shortName: t.shortName })),
      classes: sortedClasses.map((c) => ({ id: c.id, name: c.name })),
      rooms: rooms.map((r) => ({ id: r.id, name: r.name, shortName: r.shortName, type: r.type })),
      grid,
      activities,
      availability,
      limits,
      settings,
    }),
    [subjects, teachers, sortedClasses, rooms, grid, activities, availability, limits, settings]
  );

  const saveVersion = React.useCallback(
    async (data: Lesson[], source: 'generated' | 'manual' | 'restored', name: string, score: number | null, missing: number) => {
      const meta = await api<VersionMeta>('/api/timetables', {
        method: 'POST',
        body: JSON.stringify({ lessons: data, snapshot: snapshot(), source, name, score, unplaced: missing }),
      });
      setBase({ ...meta, lessons: data, snapshot: snapshot() });
      setDirty(false);
      await loadVersions();
      return meta;
    },
    [snapshot, loadVersions]
  );

  const generate = async () => {
    stopRef.current = false;
    setMessage(null);
    setSelectedId(null);
    setArmed(null);
    setProgress({ placed: 0, total: totalLessons, iterations: 0, phase: 'placing' });
    try {
      const sp = SPEEDS.find((s) => s.key === speed)!;
      const result = await solve(
        {
          activities,
          days: grid.days,
          periods: grid.periods.length,
          blocks: grid.blocks,
          availability,
          rooms: roomInfo,
          limits,
          settings,
          keep: keepLocked ? lessons.filter((l) => l.locked) : [],
        },
        { timeLimitMs: sp.ms, improveMs: sp.improve, attempts: sp.attempts, onProgress: setProgress, shouldStop: () => stopRef.current }
      );
      setLastRun(result);
      if (result.lessons.length === 0) {
        // nothing could be placed: the timetable on screen stays as it is and no empty version is saved
        setMessage({ kind: 'error', text: tj('generatedNothing') });
        return;
      }
      push(result.lessons);
      setDirty(true);
      try {
        const meta = await saveVersion(result.lessons, 'generated', '', result.score, result.unplaced.length);
        setMessage({
          kind: result.unplaced.length === 0 ? 'ok' : 'error',
          text:
            result.unplaced.length === 0
              ? tj('generatedSaved', { v: meta.version })
              : tj('generatedPartial', { v: meta.version, n: result.unplaced.length }),
        });
      } catch {
        setMessage({ kind: 'error', text: tj('generatedNotSaved') });
      }
    } finally {
      setProgress(null);
    }
  };

  // Why the generator could not place some lessons (grouped per activity).
  const explanations = React.useMemo(() => {
    if (!lastRun || lastRun.unplaced.length === 0) return [];
    const stillMissing = new Set(unplaced.map((u) => u.activity.id));
    const byActivity = new Map<string, { count: number; first: SolverResult['unplaced'][number] }>();
    for (const u of lastRun.unplaced) {
      if (!stillMissing.has(u.activityId)) continue;
      const entry = byActivity.get(u.activityId);
      if (entry) entry.count++;
      else byActivity.set(u.activityId, { count: 1, first: u });
    }
    return [...byActivity].map(([activityId, v]) => ({ activityId, ...v }));
  }, [lastRun, unplaced]);

  // ── Versions ──
  const [versionName, setVersionName] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);

  const saveManual = async () => {
    setSaving(true);
    try {
      const meta = await saveVersion(lessons, 'manual', versionName, null, unplacedTotal);
      // what was saved is what is on screen now: lessons brought in line with the curriculum stay that way
      if (lessons !== stored) push(lessons);
      setVersionName('');
      setMessage({ kind: 'ok', text: tj('versionSaved', { v: meta.version }) });
    } catch {
      setMessage({ kind: 'error', text: tj('saveFailed') });
    } finally {
      setSaving(false);
    }
  };
  const renameVersion = async (v: VersionMeta) => {
    const name = window.prompt(tj('versionName'), v.name);
    if (!name || !name.trim() || name === v.name) return;
    try {
      await api(`/api/timetables/${v.id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
      await loadVersions();
    } catch {
      setMessage({ kind: 'error', text: tj('saveFailed') });
    }
  };
  const deleteVersion = async () => {
    if (!deleteId) return;
    const id = deleteId;
    setDeleteId(null);
    try {
      await api(`/api/timetables/${id}`, { method: 'DELETE' });
      if (base?.id === id) setBase(null);
      await loadVersions();
    } catch {
      setMessage({ kind: 'error', text: tj('saveFailed') });
    }
  };

  const nameOf = (type: string, id: string) =>
    (type === 'class' ? lookups.classes : type === 'room' ? lookups.rooms : lookups.teachers).get(id)?.name ?? '?';
  const describe = (a: Activity) =>
    `${lookups.subjects.get(a.subjectId)?.name ?? '?'} · ${a.classIds.map((id) => lookups.classes.get(id)?.name ?? '?').join(', ')}`;

  /** the activity's name, with the lesson length when that is not obvious ("Matematika · 9A · 2 soat") */
  const describeLesson = (a: Activity, duration: number) =>
    duration > 1 || a.durations.some((d) => d !== duration) ? `${describe(a)} · ${tj('periodsN', { n: duration })}` : describe(a);

  const ready = grid.periods.length > 0 && totalLessons > 0;
  const needsSave = dirty || outOfSync > 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Calendar className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{tn('timetable')}</h1>
            <p className="text-sm text-muted-foreground">
              {tj('placedOf', { placed: lessons.length, total: totalLessons })}
              {base && ` · v${base.version} ${base.name !== `v${base.version}` ? base.name : ''}`}
              {needsSave && <span className="ml-1 text-amber-600">· {tj('unsaved')}</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" disabled={!canUndo || running} title={tj('undo')} onClick={() => { undo(); setDirty(true); }}>
            <Undo2 className="size-4" />
          </Button>
          <Button variant="outline" size="icon" disabled={!canRedo || running} title={tj('redo')} onClick={() => { redo(); setDirty(true); }}>
            <Redo2 className="size-4" />
          </Button>
          <Input
            className="h-8 w-44"
            placeholder={tj('versionName')}
            value={versionName}
            onChange={(e) => setVersionName(e.target.value)}
          />
          <Button variant="outline" onClick={saveManual} disabled={saving || running || lessons.length === 0 || (!needsSave && !versionName)}>
            <Save className="mr-1 size-4" />
            {tj('saveVersion')}
          </Button>
          {base && !needsSave ? (
            <a href={`/${locale}/print?v=${base.id}&mode=${mode}${overview ? '&view=all' : ''}`} target="_blank" rel="noreferrer">
              <Button variant="outline">
                <Printer className="mr-1 size-4" />
                {tj('printPdf')}
              </Button>
            </a>
          ) : (
            <Button variant="outline" disabled title={tj('saveFirst')}>
              <Printer className="mr-1 size-4" />
              {tj('printPdf')}
            </Button>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`rounded-lg border p-2.5 text-sm ${
            message.kind === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
              : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
          }`}
        >
          {message.text}
        </div>
      )}
      {!loading && !ready && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {grid.periods.length === 0 ? tj('needBell') : tj('needActivities')}
        </div>
      )}
      {outOfSync > 0 && (
        <div className="rounded-lg border border-indigo-300 bg-indigo-50 p-2.5 text-sm text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-200">
          {tj('syncNotice', { updated: synced.updated, dropped: synced.dropped })}
        </div>
      )}

      {/* What is in the way */}
      {ready && (
        <div className="rounded-lg border bg-card p-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Stethoscope className="size-4 text-indigo-600" />
            {tj('checkTitle')}
            {issues.length === 0 ? (
              <Badge variant="secondary">
                <CheckCircle2 className="mr-1 size-3 text-emerald-600" />
                {tj('checkOk')}
              </Badge>
            ) : (
              <>
                {errorCount > 0 && <Badge variant="destructive">{tj('errorsN', { n: errorCount })}</Badge>}
                {issues.length - errorCount > 0 && <Badge variant="secondary">{tj('warningsN', { n: issues.length - errorCount })}</Badge>}
              </>
            )}
          </h2>
          {issues.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">{tj('checkOkHint')}</p>
          ) : (
            <div className="mt-2">
              {errorCount > 0 && <p className="mb-2 text-sm text-muted-foreground">{tj('checkErrorsHint')}</p>}
              <IssueList issues={issues} activities={activities} lookups={lookups} grid={grid} dayLabels={dayLabels} locale={locale} initial={errorCount > 0 ? Math.max(6, errorCount) : 0} />
            </div>
          )}

          {explanations.length > 0 && (
            <div className="mt-3 border-t pt-3">
              <h3 className="text-sm font-semibold">{tj('whyTitle', { n: explanations.reduce((s, e) => s + e.count, 0) })}</h3>
              <ul className="mt-2 space-y-2">
                {explanations.slice(0, 12).map((e) => {
                  const a = activities.find((x) => x.id === e.activityId);
                  return (
                    <li key={e.activityId} className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-sm dark:border-amber-900 dark:bg-amber-950/30">
                      <p className="font-medium">
                        {a ? describe(a) : '?'} <span className="text-muted-foreground">×{e.count}</span>
                      </p>
                      {e.first.reason === 'noAllowedTime' ? (
                        <p className="text-muted-foreground">{tj('why_noAllowedTime')}</p>
                      ) : (
                        <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                          {e.first.blockers.slice(0, 4).map((b, i) => (
                            <li key={i}>
                              {b.targetType === 'limit'
                                ? tj('why_limit', { busy: b.busy, slots: e.first.slots })
                                : b.targetType === 'roomType'
                                  ? tj('why_roomType', { type: b.targetId, busy: b.busy, slots: e.first.slots })
                                  : tj('why_busy', { name: nameOf(b.targetType, b.targetId), busy: b.busy, slots: e.first.slots })}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-sm text-muted-foreground">{tj('why_fix')}</p>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-4 xl:flex-row">
        {/* Grid */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['class', 'teacher', 'room'] as TargetType[]).map((k) => (
              <Button key={k} size="sm" variant={mode === k ? 'default' : 'outline'} onClick={() => setMode(k)}>
                {tj(k === 'teacher' ? 'teachers' : k === 'class' ? 'classes' : 'rooms')}
              </Button>
            ))}
            {!overview && (
              <select className={`${selectCls} min-w-44`} value={entityId} onChange={(e) => setEntity(e.target.value)}>
                {list.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            )}
            <Button size="sm" variant={overview ? 'default' : 'outline'} onClick={() => setOverview(!overview)}>
              <LayoutGrid className="mr-1 size-3.5" />
              {tj('overview')}
            </Button>
            {selected && !overview && (
              <div className="ml-auto flex items-center gap-1">
                <Button
                  size="sm" variant="outline"
                  onClick={() => change(lessons.map((l) => (l.id === selected.id ? { ...l, locked: !l.locked } : l)))}
                >
                  {selected.locked ? <Unlock className="mr-1 size-3.5" /> : <Lock className="mr-1 size-3.5" />}
                  {selected.locked ? tj('unlock') : tj('lock')}
                </Button>
                <Button
                  size="sm" variant="outline"
                  onClick={() => {
                    change(lessons.filter((l) => l.id !== selected.id));
                    setSelectedId(null);
                  }}
                >
                  <X className="mr-1 size-3.5" />
                  {tj('unplace')}
                </Button>
              </div>
            )}
          </div>

          {armed && (
            <div className="flex items-center justify-between rounded-lg border border-indigo-300 bg-indigo-50 p-2 text-sm text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-200">
              <span>{tj('pickCell', { name: describeLesson(armed.activity, armed.duration) })}</span>
              <Button size="xs" variant="ghost" onClick={() => setArmed(null)}>
                {tc('cancel')}
              </Button>
            </div>
          )}

          {grid.periods.length === 0 || list.length === 0 ? (
            <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
              {loading ? tc('loading') : tc('noData')}
            </div>
          ) : overview ? (
            <div className="overflow-x-auto rounded-lg border bg-card p-2">
              <OverviewTable
                lessons={lessons}
                mode={mode}
                entities={list}
                grid={grid}
                dayLabels={dayLabels}
                lookups={lookups}
                colored={ps.colored}
                conflictIds={conflictIds}
                onPick={(id) => {
                  setEntity(id);
                  setOverview(false);
                }}
              />
              <p className="mt-2 text-xs text-muted-foreground">{tj('overviewHint')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border bg-card p-2">
              <TimetableTable
                lessons={lessons}
                mode={mode}
                entityId={entityId}
                grid={grid}
                dayLabels={dayLabels}
                lookups={lookups}
                options={{ showTime: true, showTeacher: true, showRoom: true, colored: ps.colored }}
                blocked={blocked}
                selectedId={selectedId}
                conflictIds={conflictIds}
                onLessonClick={(l) => setSelectedId(l.id === selectedId ? null : l.id)}
                onCellClick={armed ? placeArmed : undefined}
                onLessonDrop={moveLesson}
              />
              <p className="mt-2 text-xs text-muted-foreground">{tj('editHint')}</p>
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="w-full space-y-4 xl:w-80 xl:shrink-0">
          {/* Generator */}
          <div className="space-y-3 rounded-lg border bg-card p-3">
            <h2 className="text-sm font-semibold">{tj('generator')}</h2>
            <div className="flex gap-1">
              {SPEEDS.map((s) => (
                <Button key={s.key} size="sm" className="flex-1" variant={speed === s.key ? 'default' : 'outline'} disabled={running} onClick={() => setSpeed(s.key)}>
                  {tj(`speed_${s.key}`)}
                </Button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-indigo-600" checked={keepLocked} disabled={running} onChange={(e) => setKeepLocked(e.target.checked)} />
              {tj('keepLocked')}
            </label>
            {running ? (
              <>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-indigo-600 transition-all"
                    style={{ width: `${progress.total ? Math.round((progress.placed / progress.total) * 100) : 0}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {tj(progress.phase === 'placing' ? 'phasePlacing' : 'phaseImproving')} · {progress.placed}/{progress.total}
                </p>
                <Button variant="outline" className="w-full" onClick={() => (stopRef.current = true)}>
                  <Square className="mr-1 size-4" />
                  {tj('stop')}
                </Button>
              </>
            ) : (
              <>
                <Button className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={!ready || loading} onClick={generate}>
                  <Play className="mr-1 size-4" />
                  {tj('generate')}
                </Button>
                {errorCount > 0 && <p className="text-xs text-amber-700 dark:text-amber-400">{tj('generateWithErrors', { n: errorCount })}</p>}
              </>
            )}
            {lastRun && !running && (
              <p className="text-xs text-muted-foreground">
                {tj('runStats', {
                  placed: lastRun.lessons.length,
                  total: lastRun.total,
                  sec: (lastRun.elapsedMs / 1000).toFixed(1),
                  classGaps: lastRun.classGaps,
                  teacherGaps: lastRun.teacherGaps,
                })}
              </p>
            )}
          </div>

          {/* Conflicts */}
          <div className="space-y-2 rounded-lg border bg-card p-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              {conflicts.length === 0 ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="size-4 text-red-600" />
              )}
              {tj('conflicts')}
              <Badge variant={conflicts.length === 0 ? 'secondary' : 'destructive'}>{conflicts.length}</Badge>
            </h2>
            <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
              {conflicts.slice(0, 30).map((c, i) => (
                <li key={i} className="text-red-700 dark:text-red-400">
                  {tj(c.kind === 'unavailable' ? 'conflictUnavailable' : c.kind === 'limit' ? 'conflictLimit' : 'conflictDouble')}:{' '}
                  {nameOf(c.targetType, c.targetId)} — {dayLabels[c.day]}
                  {c.kind !== 'limit' ? `, ${grid.periods[c.period]?.label ?? c.period + 1}` : ''}
                </li>
              ))}
            </ul>
          </div>

          {/* Unplaced */}
          <div className="space-y-2 rounded-lg border bg-card p-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              {tj('unplaced')}
              <Badge variant={unplacedTotal === 0 ? 'secondary' : 'destructive'}>{unplacedTotal}</Badge>
            </h2>
            {unplacedTotal > 0 && <p className="text-xs text-muted-foreground">{tj('unplacedHint')}</p>}
            <ul className="max-h-48 space-y-1 overflow-y-auto">
              {unplaced.map(({ activity, duration, missing }) => {
                const isArmed = armed?.activity.id === activity.id && armed.duration === duration;
                return (
                  <li key={`${activity.id}:${duration}`}>
                    <button
                      type="button"
                      className={`w-full rounded border px-2 py-1 text-left text-xs hover:bg-muted ${isArmed ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30' : ''}`}
                      onClick={() => {
                        setArmed(isArmed ? null : { activity, duration });
                        setOverview(false);
                        if (activity.classIds[0]) {
                          setMode('class');
                          setEntity(activity.classIds[0]);
                        }
                      }}
                    >
                      {describeLesson(activity, duration)} <span className="text-muted-foreground">×{missing}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Versions */}
          <div className="space-y-2 rounded-lg border bg-card p-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <History className="size-4 text-indigo-600" />
              {tj('versions')}
              <Badge variant="secondary">{versions.length}</Badge>
            </h2>
            <p className="text-xs text-muted-foreground">{versions.length === 0 ? tj('noVersions') : tj('versionsHint')}</p>
            <ul className="max-h-80 space-y-1.5 overflow-y-auto">
              {versions.map((v) => (
                <li
                  key={v.id}
                  className={`rounded-md border p-2 text-xs ${base?.id === v.id ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      v{v.version}
                      {v.name !== `v${v.version}` ? ` · ${v.name}` : ''}
                    </span>
                    <div className="flex shrink-0">
                      <a href={`/${locale}/print?v=${v.id}`} target="_blank" rel="noreferrer" title={tj('viewVersion')}>
                        <Button variant="ghost" size="icon-xs"><Eye /></Button>
                      </a>
                      <Button variant="ghost" size="icon-xs" title={tj('restoreVersion')} disabled={running} onClick={() => openVersion(v.id)}>
                        <RotateCcw />
                      </Button>
                      <Button variant="ghost" size="icon-xs" title={tc('edit')} onClick={() => renameVersion(v)}><Pencil /></Button>
                      <Button variant="ghost" size="icon-xs" title={tc('delete')} onClick={() => setDeleteId(v.id)}>
                        <Trash2 className="text-red-600" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-0.5 text-muted-foreground">
                    {formatDate(v.createdAt, locale, 'datetime')} · {tj(`source_${v.source}`)} · {v.placed}
                    {v.unplaced > 0 ? ` (−${v.unplaced})` : ''}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title={tc('delete')}
        description={tj('deleteVersionConfirm')}
        onConfirm={deleteVersion}
      />
    </div>
  );
}
