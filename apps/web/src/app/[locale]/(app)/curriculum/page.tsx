'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { BookOpenCheck, Combine, Pencil, Plus, Trash2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { api, buildGrid, DAY_KEYS, textOn, useJetData } from '@/lib/timetable/client';
import { fixedLessons, MAX_LENGTH, MAX_LESSONS, planMerge, splitLabel, totalPeriods } from '@/lib/timetable/activity';
import type { Activity } from '@/lib/timetable/types';

type Form = Omit<Activity, 'id'>;

const EMPTY: Form = {
  subjectId: '', classIds: [], teacherIds: [], roomId: null, roomType: null, durations: [1], fixedSlots: [], note: null,
};
const LENGTHS = Array.from({ length: MAX_LENGTH }, (_, i) => i + 1);

const selectBase =
  'h-8 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50';
const selectCls = `${selectBase} w-full`;

function CheckList({
  items, value, onChange,
}: {
  items: { id: string; name: string }[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="max-h-36 overflow-y-auto rounded-lg border p-2">
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
        {items.map((it) => (
          <label key={it.id} className="flex cursor-pointer items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              className="size-3.5 accent-indigo-600"
              checked={value.includes(it.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, it.id] : value.filter((x) => x !== it.id))}
            />
            <span className="truncate">{it.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default function CurriculumPage() {
  const tn = useTranslations('nav');
  const tc = useTranslations('common');
  const tj = useTranslations('jet');
  const td = useTranslations('days');

  const subjects = useSchoolData((s) => s.subjects);
  const teachers = useSchoolData((s) => s.teachers);
  const classes = useSchoolData((s) => s.classes);
  const rooms = useSchoolData((s) => s.rooms);
  const bell = useSchoolData((s) => s.bellSchedule);
  const { activities, setActivities, profile, loading, error, reload } = useJetData();
  const grid = React.useMemo(() => buildGrid(bell, profile.weekDays), [bell, profile.weekDays]);

  const [classFilter, setClassFilter] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<Form>(EMPTY);
  const [formError, setFormError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [mergeOpen, setMergeOpen] = React.useState(false);
  const [merging, setMerging] = React.useState(false);
  const [notice, setNotice] = React.useState('');

  const name = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? '?';

  const sortedClasses = React.useMemo(
    () => [...classes].sort((a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name)),
    [classes]
  );
  const shown = classFilter ? activities.filter((a) => a.classIds.includes(classFilter)) : activities;
  const roomTypes = React.useMemo(() => [...new Set(rooms.map((r) => r.type))].sort(), [rooms]);
  const hours = (list: Activity[]) => list.reduce((s, a) => s + totalPeriods(a), 0);

  // Rows that are really one subject for the same classes and teachers, entered once per lesson length.
  const mergePlans = React.useMemo(() => planMerge(activities), [activities]);
  const mergeRows = mergePlans.reduce((s, p) => s + p.remove.length + 1, 0);
  const merge = async () => {
    setMergeOpen(false);
    setMerging(true);
    setNotice('');
    try {
      const done = await api<{ merged: number; removed: number }>('/api/activities/merge', { method: 'POST' });
      await reload();
      setNotice(tj('mergeDone', { rows: done.merged + done.removed, groups: done.merged }));
    } catch {
      setNotice(tj('saveFailed'));
    } finally {
      setMerging(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY, classIds: classFilter ? [classFilter] : [] });
    setFormError('');
    setOpen(true);
  };
  const openEdit = (a: Activity) => {
    setEditingId(a.id);
    setForm({ ...a, durations: [...a.durations], fixedSlots: fixedLessons(a) });
    setFormError('');
    setOpen(true);
  };

  const save = async () => {
    if (!form.subjectId) return setFormError(tj('needSubject'));
    if (form.classIds.length === 0) return setFormError(tj('needClass'));
    if (form.durations.length === 0) return setFormError(tj('needLesson'));
    setSaving(true);
    setFormError('');
    try {
      const body = JSON.stringify({ ...form, fixedSlots: fixedLessons(form) });
      if (editingId) {
        const updated = await api<Activity>(`/api/activities/${editingId}`, { method: 'PUT', body });
        setActivities((prev) => prev.map((a) => (a.id === editingId ? updated : a)));
      } else {
        const created = await api<Activity>('/api/activities', { method: 'POST', body });
        setActivities((prev) => [...prev, created]);
      }
      setOpen(false);
    } catch {
      setFormError(tj('saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    const id = deleteId;
    setDeleteId(null);
    try {
      await api(`/api/activities/${id}`, { method: 'DELETE' });
      setActivities((prev) => prev.filter((a) => a.id !== id));
    } catch {
      /* the row stays; nothing was deleted */
    }
  };

  // ── Lessons per week, by length ──
  const countOf = (length: number) => form.durations.filter((d) => d === length).length;
  const setCount = (length: number, value: number) => {
    const others = form.durations.filter((d) => d !== length);
    const n = Math.max(0, Math.min(MAX_LESSONS - others.length, Math.round(value) || 0));
    const durations = [...others, ...new Array<number>(n).fill(length)].sort((a, b) => b - a);
    // fixed times of lessons that no longer exist go away with them
    setForm({ ...form, durations, fixedSlots: fixedLessons({ durations, fixedSlots: form.fixedSlots }) });
  };
  const lengthKinds = [...new Set(form.durations)];
  /** the lesson length this activity has most of — what "one more lesson" adds */
  const usualLength = lengthKinds.reduce((best, d) => (countOf(d) > countOf(best) ? d : best), lengthKinds[0] ?? 1);

  // ── Fixed times ──
  /** lessons of this length that are not pinned yet (the entry `skip` does not count) */
  const spare = (length: number, skip: number) =>
    countOf(length) - form.fixedSlots.filter((f, j) => j !== skip && f.duration === length).length;
  const setFixed = (i: number, value: string) => {
    const next = [...form.fixedSlots];
    if (!value) next.splice(i, 1);
    else {
      const [day, period] = value.split('-').map(Number);
      const duration = next[i]?.duration ?? lengthKinds.find((d) => spare(d, i) > 0) ?? lengthKinds[0];
      next[i] = { day, period, duration };
    }
    setForm({ ...form, fixedSlots: next });
  };
  const setFixedLength = (i: number, duration: number) => {
    const next = [...form.fixedSlots];
    next[i] = { ...next[i], duration };
    setForm({ ...form, fixedSlots: next });
  };

  const missing = subjects.length === 0 || classes.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <BookOpenCheck className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{tn('curriculum')}</h1>
            <p className="text-sm text-muted-foreground">
              {tj('activitiesSummary', { count: shown.length, hours: hours(shown) })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select className={`${selectBase} w-40`} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">{tj('allClasses')}</option>
            {sortedClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Button onClick={openAdd} disabled={missing}>
            <Plus className="mr-1 size-4" />
            {tc('add')}
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{tj('activitiesHint')}</p>
      {missing && !loading && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {tj('needBasics')}
        </div>
      )}
      {error && <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{tj('loadFailed')}</div>}
      {mergePlans.length > 0 && !loading && (
        <div className="flex flex-col gap-2 rounded-lg border border-indigo-300 bg-indigo-50 p-3 text-sm text-indigo-900 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-200">
          <span>{tj('mergeHint', { rows: mergeRows, groups: mergePlans.length })}</span>
          <Button size="sm" className="shrink-0" onClick={() => setMergeOpen(true)} disabled={merging}>
            <Combine className="mr-1 size-4" />
            {merging ? tc('loading') : tj('mergeButton')}
          </Button>
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-2.5 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
          {notice}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-3 py-2">{tj('subject')}</th>
              <th className="px-3 py-2">{tj('classes')}</th>
              <th className="px-3 py-2">{tj('teachers')}</th>
              <th className="px-3 py-2">{tj('room')}</th>
              <th className="px-3 py-2 text-center">{tj('hoursWeek')}</th>
              <th className="px-3 py-2 text-center">{tj('lessonsCol')}</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                  {loading ? tc('loading') : tc('noData')}
                </td>
              </tr>
            )}
            {shown.map((a) => {
              const subject = subjects.find((s) => s.id === a.subjectId);
              return (
                <tr key={a.id} className="border-t">
                  <td className="px-3 py-2">
                    <span
                      className="inline-block rounded px-2 py-0.5 text-xs font-medium"
                      style={{ backgroundColor: subject?.color ?? '#e5e7eb', color: textOn(subject?.color) }}
                    >
                      {subject?.name ?? '?'}
                    </span>
                    {a.fixedSlots.length > 0 && <Lock className="ml-1.5 inline size-3 text-muted-foreground" />}
                  </td>
                  <td className="px-3 py-2">{a.classIds.map((id) => name(classes, id)).join(', ')}</td>
                  <td className="px-3 py-2">
                    {a.teacherIds.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      a.teacherIds.map((id) => name(teachers, id)).join(', ')
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {a.roomId ? name(rooms, a.roomId) : a.roomType ? tj('roomAny', { type: a.roomType }) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-3 py-2 text-center font-medium">{totalPeriods(a)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-center" title={tj('splitTitle', { count: a.durations.length })}>
                    {a.durations.some((d) => d > 1) ? (
                      <Badge variant="secondary">{splitLabel(a.durations)}</Badge>
                    ) : (
                      <span className="text-muted-foreground">{splitLabel(a.durations)}</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <Button variant="ghost" size="icon-xs" onClick={() => openEdit(a)} title={tc('edit')}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon-xs" onClick={() => setDeleteId(a.id)} title={tc('delete')}>
                      <Trash2 className="text-red-600" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        {/* the title and the buttons stay in place; only the form between them scrolls */}
        <DialogContent className="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingId ? tj('editActivity') : tj('addActivity')}</DialogTitle>
          </DialogHeader>
          <div className="-mx-4 space-y-4 overflow-y-auto px-4 pb-1">
            <div className="space-y-1.5">
              <Label>{tj('subject')}</Label>
              <select className={selectCls} value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
                <option value="">—</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>{tj('classes')}</Label>
              <p className="text-xs text-muted-foreground">{tj('classesHint')}</p>
              <CheckList items={sortedClasses} value={form.classIds} onChange={(v) => setForm({ ...form, classIds: v })} />
            </div>
            <div className="space-y-1.5">
              <Label>{tj('teachers')}</Label>
              <p className="text-xs text-muted-foreground">{tj('teachersHint')}</p>
              <CheckList items={teachers} value={form.teacherIds} onChange={(v) => setForm({ ...form, teacherIds: v })} />
            </div>
            <div className="space-y-1.5">
              <Label>{tj('lessonsWeek')}</Label>
              <p className="text-xs text-muted-foreground">{tj('lessonsWeekHint')}</p>
              <div className="grid grid-cols-4 gap-2">
                {LENGTHS.map((length) => (
                  <div key={length} className="space-y-1">
                    <label htmlFor={`len-${length}`} className="block text-xs text-muted-foreground">
                      {tj('lessonsOfLen', { n: length })}
                    </label>
                    <Input
                      id={`len-${length}`} type="number" min={0} max={MAX_LESSONS} value={countOf(length)}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setCount(length, Number(e.target.value))}
                    />
                  </div>
                ))}
              </div>
              <p className="text-sm">
                {form.durations.length === 0 ? (
                  <span className="text-amber-700">{tj('needLesson')}</span>
                ) : (
                  tj('splitTotal', { hours: totalPeriods(form), count: form.durations.length, split: splitLabel(form.durations) })
                )}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>{tj('room')}</Label>
              <select
                className={selectCls}
                value={form.roomId ? `id:${form.roomId}` : form.roomType ? `type:${form.roomType}` : ''}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm({
                    ...form,
                    roomId: v.startsWith('id:') ? v.slice(3) : null,
                    roomType: v.startsWith('type:') ? v.slice(5) : null,
                  });
                }}
              >
                <option value="">{tj('roomNone')}</option>
                <optgroup label={tj('roomAnyOfType')}>
                  {roomTypes.map((type) => (
                    <option key={type} value={`type:${type}`}>
                      {tj('roomAny', { type })}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={tj('roomSpecific')}>
                  {rooms.map((r) => (
                    <option key={r.id} value={`id:${r.id}`}>
                      {r.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>{tj('fixedTime')}</Label>
              <p className="text-xs text-muted-foreground">{tj('fixedTimeHint')}</p>
              {grid.periods.length === 0 ? (
                <p className="text-xs text-amber-700">{tj('needBell')}</p>
              ) : (
                <div className={lengthKinds.length > 1 ? 'grid grid-cols-1 gap-2 sm:grid-cols-2' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'}>
                  {Array.from({ length: Math.min(form.durations.length, form.fixedSlots.length + 1) }, (_, i) => {
                    const f = form.fixedSlots[i];
                    return (
                      <div key={i} className="flex gap-1">
                        <select className={`${selectBase} min-w-0 flex-1`} value={f ? `${f.day}-${f.period}` : ''} onChange={(e) => setFixed(i, e.target.value)}>
                          <option value="">{tj('notFixed')}</option>
                          {Array.from({ length: grid.days }, (_, d) =>
                            grid.periods.map((p, pi) => (
                              <option key={`${d}-${pi}`} value={`${d}-${pi}`}>
                                {td(DAY_KEYS[d])} · {p.label}
                              </option>
                            ))
                          )}
                        </select>
                        {f && lengthKinds.length > 1 && (
                          <select
                            className={`${selectBase} w-24 shrink-0`} value={f.duration} title={tj('duration')}
                            onChange={(e) => setFixedLength(i, Number(e.target.value))}
                          >
                            {lengthKinds.map((d) => (
                              <option key={d} value={d} disabled={d !== f.duration && spare(d, i) <= 0}>
                                {tj('periodsN', { n: d })}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {grid.periods.length > 0 && form.durations.length > 0 && form.fixedSlots.length >= form.durations.length && (
                <p className="text-xs text-muted-foreground">
                  {tj('fixedAllUsed', { n: form.durations.length })}{' '}
                  {form.durations.length < MAX_LESSONS && (
                    <button
                      type="button" className="font-medium text-indigo-600 hover:underline"
                      onClick={() => setCount(usualLength, countOf(usualLength) + 1)}
                    >
                      {tj('fixedAddLesson', { n: usualLength })}
                    </button>
                  )}
                </p>
              )}
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {tc('cancel')}
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? tc('loading') : tc('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={mergeOpen}
        onOpenChange={setMergeOpen}
        title={tj('mergeButton')}
        description={tj('mergeConfirm', { rows: mergeRows, groups: mergePlans.length })}
        onConfirm={merge}
        variant="default"
      />
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title={tc('delete')}
        description={tj('deleteActivityConfirm')}
        onConfirm={remove}
      />
    </div>
  );
}
