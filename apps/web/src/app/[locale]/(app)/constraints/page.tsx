'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Save, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { api, buildGrid, DAY_KEYS, solverSettingsOf, useJetData } from '@/lib/timetable/client';
import type { Availability, Limits, SolverSettings, TargetType } from '@/lib/timetable/types';

const selectCls =
  'h-8 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50';

type Status = 'idle' | 'saving' | 'saved' | 'error';

function StatusText({ status }: { status: Status }) {
  const tc = useTranslations('common');
  const tj = useTranslations('jet');
  if (status === 'saving') return <span className="text-sm text-muted-foreground">{tc('loading')}</span>;
  if (status === 'saved') return <span className="text-sm text-emerald-600">{tj('savedShort')}</span>;
  if (status === 'error') return <span className="text-sm text-red-600">{tj('saveFailed')}</span>;
  return null;
}

/** General rules for the whole school. */
function RulesForm({ initial, onSaved }: { initial: SolverSettings; onSaved: (s: SolverSettings) => void }) {
  const tj = useTranslations('jet');
  const tc = useTranslations('common');
  const [form, setForm] = React.useState(initial);
  const [status, setStatus] = React.useState<Status>('idle');

  const set = <K extends keyof SolverSettings>(key: K, value: SolverSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStatus('idle');
  };
  const save = async () => {
    setStatus('saving');
    try {
      await api('/api/school-profile', { method: 'PUT', body: JSON.stringify({ solverSettings: form }) });
      onSaved(form);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  const number = (key: 'classMaxPerDay' | 'teacherMaxPerDay', label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key} type="number" min={0} max={20} className="w-28" value={form[key]}
        onChange={(e) => set(key, Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
      />
      <p className="text-xs text-muted-foreground">{tj('zeroNoLimit')}</p>
    </div>
  );
  const weight = (key: 'classGapWeight' | 'teacherGapWeight' | 'earlyWeight', label: string) => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <select className={`${selectCls} w-full`} value={form[key]} onChange={(e) => set(key, Number(e.target.value))}>
        {[0, 1, 2, 3].map((n) => (
          <option key={n} value={n}>
            {tj(`weight_${n}`)}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="max-w-3xl space-y-6 rounded-lg border bg-card p-4">
      <div>
        <h2 className="font-semibold">{tj('rulesHard')}</h2>
        <p className="text-sm text-muted-foreground">{tj('rulesHardHint')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {number('classMaxPerDay', tj('classMaxPerDay'))}
        {number('teacherMaxPerDay', tj('teacherMaxPerDay'))}
        <div className="space-y-1.5">
          <Label>{tj('spread')}</Label>
          <select className={`${selectCls} w-full`} value={form.spread} onChange={(e) => set('spread', e.target.value as SolverSettings['spread'])}>
            <option value="off">{tj('spread_off')}</option>
            <option value="soft">{tj('spread_soft')}</option>
            <option value="hard">{tj('spread_hard')}</option>
          </select>
          <p className="text-xs text-muted-foreground">{tj('spreadHint')}</p>
        </div>
      </div>
      <div>
        <h2 className="font-semibold">{tj('rulesSoft')}</h2>
        <p className="text-sm text-muted-foreground">{tj('rulesSoftHint')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {weight('classGapWeight', tj('classGapWeight'))}
        {weight('teacherGapWeight', tj('teacherGapWeight'))}
        {weight('earlyWeight', tj('earlyWeight'))}
      </div>
      <div className="flex items-center justify-end gap-3">
        <StatusText status={status} />
        <Button onClick={save} disabled={status === 'saving'}>
          <Save className="mr-1.5 size-4" />
          {tc('save')}
        </Button>
      </div>
    </div>
  );
}

/** Lessons-per-day and working-days limits of one teacher or class. */
function LimitsForm({
  type, targetId, value, generalPerDay, onSaved,
}: {
  type: 'teacher' | 'class';
  targetId: string;
  value: Limits | undefined;
  generalPerDay: number;
  onSaved: (l: Limits) => void;
}) {
  const tj = useTranslations('jet');
  const tc = useTranslations('common');
  const [maxPerDay, setMaxPerDay] = React.useState(value?.maxPerDay ?? 0);
  const [maxDays, setMaxDays] = React.useState(value?.maxDays ?? 0);
  const [status, setStatus] = React.useState<Status>('idle');

  const save = async () => {
    setStatus('saving');
    try {
      const saved = await api<Limits>('/api/limits', {
        method: 'PUT',
        body: JSON.stringify({ targetType: type, targetId, maxPerDay, maxDays }),
      });
      onSaved(saved);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="max-w-3xl rounded-lg border bg-card p-3">
      <h3 className="text-sm font-semibold">{tj('personalLimits')}</h3>
      <div className="mt-2 flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <Label htmlFor="lpd">{tj('maxPerDay')}</Label>
          <Input
            id="lpd" type="number" min={0} max={20} className="w-28" value={maxPerDay}
            onChange={(e) => {
              setMaxPerDay(Math.max(0, Math.min(20, Number(e.target.value) || 0)));
              setStatus('idle');
            }}
          />
        </div>
        {type === 'teacher' && (
          <div className="space-y-1">
            <Label htmlFor="lmd">{tj('maxDays')}</Label>
            <Input
              id="lmd" type="number" min={0} max={7} className="w-28" value={maxDays}
              onChange={(e) => {
                setMaxDays(Math.max(0, Math.min(7, Number(e.target.value) || 0)));
                setStatus('idle');
              }}
            />
          </div>
        )}
        <Button variant="outline" onClick={save} disabled={status === 'saving'}>
          <Save className="mr-1.5 size-4" />
          {tc('save')}
        </Button>
        <StatusText status={status} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {tj('zeroNoLimit')}
        {generalPerDay > 0 ? ` ${tj('generalLimitIs', { n: generalPerDay })}` : ''}
      </p>
    </div>
  );
}

export default function ConstraintsPage() {
  const tn = useTranslations('nav');
  const tc = useTranslations('common');
  const tj = useTranslations('jet');
  const td = useTranslations('days');

  const teachers = useSchoolData((s) => s.teachers);
  const classes = useSchoolData((s) => s.classes);
  const rooms = useSchoolData((s) => s.rooms);
  const bell = useSchoolData((s) => s.bellSchedule);
  const { availability, setAvailability, limits, setLimits, profile, setProfile, loading } = useJetData();
  const grid = React.useMemo(() => buildGrid(bell, profile.weekDays), [bell, profile.weekDays]);
  const settings = solverSettingsOf(profile);

  const [tab, setTab] = React.useState<'times' | 'rules'>('times');
  const [type, setType] = React.useState<TargetType>('teacher');
  const [targetId, setTargetId] = React.useState('');
  const [status, setStatus] = React.useState<Status>('idle');

  const list = type === 'teacher' ? teachers : type === 'class' ? classes : rooms;
  const activeId = list.some((x) => x.id === targetId) ? targetId : list[0]?.id ?? '';
  const slots = React.useMemo(
    () => new Set(availability.find((a) => a.targetType === type && a.targetId === activeId)?.slots ?? []),
    [availability, type, activeId]
  );

  const write = async (next: Set<string>) => {
    if (!activeId) return;
    const entry: Availability = { targetType: type, targetId: activeId, slots: [...next] };
    const before = availability;
    setAvailability((prev) => [
      ...prev.filter((a) => !(a.targetType === type && a.targetId === activeId)),
      ...(entry.slots.length > 0 ? [entry] : []),
    ]);
    setStatus('saving');
    try {
      await api('/api/availability', { method: 'PUT', body: JSON.stringify(entry) });
      setStatus('saved');
    } catch {
      setAvailability(before); // roll back: nothing was saved
      setStatus('error');
    }
  };

  const toggle = (keys: string[]) => {
    const next = new Set(slots);
    const allOn = keys.every((k) => next.has(k));
    for (const k of keys) {
      if (allOn) next.delete(k);
      else next.add(k);
    }
    void write(next);
  };

  const countFor = (id: string) => availability.find((a) => a.targetType === type && a.targetId === id)?.slots.length ?? 0;
  const dayKeys = (d: number) => grid.periods.map((_, p) => `${d}-${p}`);
  const periodKeys = (p: number) => Array.from({ length: grid.days }, (_, d) => `${d}-${p}`);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ShieldAlert className="size-8 text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold">{tn('constraints')}</h1>
          <p className="text-sm text-muted-foreground">{tj('constraintsHint')}</p>
        </div>
      </div>

      <div className="flex gap-2 border-b pb-2">
        <Button size="sm" variant={tab === 'times' ? 'default' : 'ghost'} onClick={() => setTab('times')}>
          {tj('tabTimes')}
        </Button>
        <Button size="sm" variant={tab === 'rules' ? 'default' : 'ghost'} onClick={() => setTab('rules')}>
          {tj('tabRules')}
        </Button>
      </div>

      {tab === 'rules' ? (
        loading ? (
          <p className="text-muted-foreground">{tc('loading')}</p>
        ) : (
          <RulesForm initial={settings} onSaved={(s) => setProfile((p) => ({ ...p, solverSettings: s }))} />
        )
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{tj('availabilityHint')}</p>
          <div className="flex flex-wrap items-center gap-2">
            {(['teacher', 'class', 'room'] as TargetType[]).map((k) => (
              <Button key={k} size="sm" variant={type === k ? 'default' : 'outline'} onClick={() => setType(k)}>
                {tj(k === 'teacher' ? 'teachers' : k === 'class' ? 'classes' : 'rooms')}
              </Button>
            ))}
            <select className={`${selectCls} min-w-48`} value={activeId} onChange={(e) => setTargetId(e.target.value)}>
              {list.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                  {countFor(x.id) > 0 ? ` (${countFor(x.id)})` : ''}
                </option>
              ))}
            </select>
            <StatusText status={status} />
          </div>

          {grid.periods.length === 0 ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              {tj('needBell')}
            </div>
          ) : !activeId ? (
            <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
              {loading ? tc('loading') : tc('noData')}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="jet-table w-full max-w-3xl table-fixed border-collapse">
                  <thead>
                    <tr>
                      <th className="jet-cell w-[8em]" />
                      {Array.from({ length: grid.days }, (_, d) => (
                        <th key={d} className="jet-cell cursor-pointer font-semibold hover:bg-muted" onClick={() => toggle(dayKeys(d))}>
                          {td(DAY_KEYS[d])}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {grid.periods.map((period, p) => (
                      <tr key={p}>
                        <th className="jet-cell cursor-pointer px-1 font-semibold hover:bg-muted" onClick={() => toggle(periodKeys(p))}>
                          <div>{period.label}</div>
                          <div className="font-normal opacity-70">
                            {period.start}–{period.end}
                          </div>
                        </th>
                        {Array.from({ length: grid.days }, (_, d) => {
                          const off = slots.has(`${d}-${p}`);
                          return (
                            <td
                              key={d}
                              onClick={() => toggle([`${d}-${p}`])}
                              className={`jet-cell cursor-pointer text-center font-semibold ${
                                off
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                                  : 'hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                              }`}
                            >
                              {off ? '-x-' : ''}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-xs text-muted-foreground">{tj('availabilityLegend')}</p>
              </div>

              {type !== 'room' && (
                <LimitsForm
                  key={`${type}:${activeId}`}
                  type={type}
                  targetId={activeId}
                  value={limits.find((l) => l.targetType === type && l.targetId === activeId)}
                  generalPerDay={type === 'teacher' ? settings.teacherMaxPerDay : settings.classMaxPerDay}
                  onSaved={(saved) =>
                    setLimits((prev) => [
                      ...prev.filter((l) => !(l.targetType === saved.targetType && l.targetId === saved.targetId)),
                      ...(saved.maxPerDay > 0 || saved.maxDays > 0 ? [saved] : []),
                    ])
                  }
                />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
