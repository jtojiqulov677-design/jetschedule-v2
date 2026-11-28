'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Zap,
  Clock,
  TrendingUp,
  Layers,
  Moon,
  Play,
  Square,
  CheckCircle2,
  Loader2,
  Share2,
  AlertCircle,
  Hand,
  X,
} from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { type TimetableLesson, DAYS, PERIODS, getSubject, getTeacher, CLASSES } from './timetable-data';
import { getRemainingGenerations, incrementUsage, DAILY_LIMIT } from '@/lib/usage';

type Strategy = 'A' | 'B' | 'C' | 'D' | 'E';

export interface UnplacedLesson {
  subjectId: string;
  classId: string;
  teacherIds: string[];
  roomId: string;
  reason: string;
}

interface GeneratorPanelProps {
  onGenerate?: () => void;
  onGenerationComplete?: (strategy: string) => void;
  unplacedLessons?: UnplacedLesson[];
  onManualPlace?: (lesson: UnplacedLesson, day: number, period: number) => void;
}

const STRATEGY_META: Record<
  Strategy,
  { icon: React.ElementType; duration: string; descKey: string }
> = {
  A: { icon: Zap, duration: '1-2 daq', descKey: 'strategyA' },
  B: { icon: Clock, duration: '5-10 daq', descKey: 'strategyB' },
  C: { icon: TrendingUp, duration: '', descKey: 'strategyC' },
  D: { icon: Layers, duration: '', descKey: 'strategyD' },
  E: { icon: Moon, duration: '', descKey: 'strategyE' },
};

type Phase = 'idle' | 'generating' | 'done';

export function GeneratorPanel({
  onGenerate,
  onGenerationComplete,
  unplacedLessons = [],
  onManualPlace,
}: GeneratorPanelProps) {
  const t = useTranslations('timetable');

  const [strategy, setStrategy] = React.useState<Strategy>('B');
  const [phase, setPhase] = React.useState<Phase>('idle');
  const [progress, setProgress] = React.useState(0);
  const [placed, setPlaced] = React.useState(0);
  const [elapsed, setElapsed] = React.useState(0);
  const [slotPickerFor, setSlotPickerFor] = React.useState<UnplacedLesson | null>(null);
  const [remaining, setRemaining] = React.useState(DAILY_LIMIT);
  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  React.useEffect(() => {
    setRemaining(getRemainingGenerations());
  }, []);

  const totalActivities = 17;
  const violations = 3;
  const limitReached = remaining <= 0;

  const startGeneration = () => {
    if (!incrementUsage()) return;
    setRemaining(getRemainingGenerations());
    setPhase('generating');
    setProgress(0);
    setPlaced(0);
    setElapsed(0);

    let p = 0;
    let pl = 0;
    timerRef.current = setInterval(() => {
      p += Math.random() * 8 + 2;
      pl = Math.min(Math.round((p / 100) * totalActivities), totalActivities);
      if (p >= 100) {
        p = 100;
        pl = totalActivities;
        if (timerRef.current) clearInterval(timerRef.current);
        setPhase('done');
        onGenerate?.();
        onGenerationComplete?.(strategy);
      }
      setProgress(Math.min(p, 100));
      setPlaced(pl);
      setElapsed((prev) => prev + 1);
    }, 300);
  };

  const stopGeneration = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase('idle');
    setProgress(0);
  };

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSlotSelect = (day: number, period: number) => {
    if (slotPickerFor && onManualPlace) {
      onManualPlace(slotPickerFor, day, period);
      setSlotPickerFor(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Strategy selector */}
      <div>
        <h3 className="text-sm font-semibold mb-2">{t('selectStrategy')}</h3>
        <div className="grid grid-cols-1 gap-2">
          {(Object.keys(STRATEGY_META) as Strategy[]).map((key) => {
            const meta = STRATEGY_META[key];
            const Icon = meta.icon;
            const isActive = strategy === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => phase === 'idle' && setStrategy(key)}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg border p-2.5 text-left text-sm transition-all',
                  isActive
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 ring-1 ring-indigo-500/30'
                    : 'border-muted hover:border-foreground/20 hover:bg-muted/50',
                  phase !== 'idle' && 'opacity-50 pointer-events-none'
                )}
              >
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    isActive ? 'text-indigo-600' : 'text-muted-foreground'
                  )}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium">{key}</span>
                    <span className="text-xs text-muted-foreground truncate">
                      {t(meta.descKey as Parameters<typeof t>[0])}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Usage counter & Action button */}
      {phase === 'idle' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{t('remaining')}:</span>
            <Badge variant={limitReached ? 'destructive' : 'secondary'}>
              {remaining}/{DAILY_LIMIT}
            </Badge>
          </div>
          {limitReached && (
            <div className="rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-2.5 text-xs text-amber-700 dark:text-amber-400">
              ⚠️ Kunlik limit tugadi. Ertaga qaytadan urinib ko&apos;ring yoki Premium rejaga o&apos;ting.
            </div>
          )}
          <Button
            className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={startGeneration}
            disabled={limitReached}
          >
            <Play className="size-4 mr-1.5" />
            {t('startGeneration')}
          </Button>
        </div>
      )}

      {/* Progress section */}
      {phase === 'generating' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Loader2 className="size-3 animate-spin" />
                {t('generating')}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-muted/50 p-2">
              <div className="text-sm font-semibold">{placed}/{totalActivities}</div>
              <div className="text-[10px] text-muted-foreground">{t('placed')}</div>
            </div>
            <div className="rounded-md bg-muted/50 p-2">
              <div className="text-sm font-semibold">{totalActivities - placed}</div>
              <div className="text-[10px] text-muted-foreground">{t('remaining')}</div>
            </div>
            <div className="rounded-md bg-muted/50 p-2">
              <div className="text-sm font-semibold">{formatTime(elapsed)}</div>
              <div className="text-[10px] text-muted-foreground">{t('time')}</div>
            </div>
          </div>

          <Button
            variant="destructive"
            className="w-full"
            onClick={stopGeneration}
          >
            <Square className="size-3.5 mr-1.5" />
            {t('stopGeneration')}
          </Button>
        </div>
      )}

      {/* Results section */}
      {phase === 'done' && (
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-950/30">
            <CheckCircle2 className="size-5 text-emerald-600" />
            <div>
              <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                94.5%
              </div>
              <div className="text-xs text-muted-foreground">{t('score')}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center justify-between rounded-md bg-muted/50 px-2.5 py-1.5">
              <span className="text-muted-foreground">{t('time')}</span>
              <span className="font-medium">{formatTime(elapsed)}</span>
            </div>
            <div className="flex items-center justify-between rounded-md bg-muted/50 px-2.5 py-1.5">
              <span className="text-muted-foreground">{t('violations')}</span>
              <Badge variant="destructive">{violations}</Badge>
            </div>
          </div>

          <Link href="timetable/publish">
            <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              <Share2 className="size-4 mr-1.5" />
              {t('publish')}
            </Button>
          </Link>

          <Button
            variant="outline"
            className="w-full"
            onClick={() => setPhase('idle')}
          >
            {t('generate')}
          </Button>

          {/* Unplaced lessons from actual data */}
          {unplacedLessons.length > 0 && (
            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
                <AlertCircle className="size-4" />
                {t('unplacedLessons')} ({unplacedLessons.length})
              </div>
              <div className="space-y-2">
                {unplacedLessons.map((lesson, idx) => {
                  const cls = CLASSES.find((c) => c.id === lesson.classId);
                  const subject = getSubject(lesson.subjectId);
                  const teacherName = lesson.teacherIds
                    .map((id) => getTeacher(id)?.short ?? id)
                    .join(', ');
                  return (
                    <div key={`unplaced-${idx}`} className="rounded-md bg-background p-2 text-xs space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="size-2 rounded-full shrink-0"
                          style={{ backgroundColor: subject?.color ?? '#94a3b8' }}
                        />
                        <span className="font-semibold">
                          {cls?.name} {subject?.name}
                        </span>
                        <span className="text-muted-foreground">({teacherName})</span>
                      </div>
                      <div className="text-muted-foreground">
                        {t('reason')}: {lesson.reason}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-7 text-xs mt-1"
                        onClick={() => setSlotPickerFor(lesson)}
                      >
                        <Hand className="size-3 mr-1" />
                        {t('manualPlace')}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Slot picker dialog */}
      {slotPickerFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-80 rounded-lg border bg-card p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">{t('selectSlot')}</h4>
              <button
                type="button"
                onClick={() => setSlotPickerFor(null)}
                className="rounded-md p-1 hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="text-xs text-muted-foreground">
              {CLASSES.find((c) => c.id === slotPickerFor.classId)?.name}{' '}
              {getSubject(slotPickerFor.subjectId)?.name}
            </div>
            <div className="max-h-60 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    <th className="p-1 text-left text-muted-foreground" />
                    {DAYS.map((day, di) => (
                      <th key={di} className="p-1 text-center text-muted-foreground font-medium">
                        {day.slice(0, 3)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIODS.slice(0, 8).map((period, pi) => (
                    <tr key={pi}>
                      <td className="p-1 text-muted-foreground whitespace-nowrap">{pi + 1}</td>
                      {DAYS.map((_, di) => (
                        <td key={di} className="p-0.5">
                          <button
                            type="button"
                            onClick={() => handleSlotSelect(di, pi)}
                            className="w-full rounded px-1.5 py-1 text-center hover:bg-indigo-100 hover:text-indigo-700 dark:hover:bg-indigo-950 dark:hover:text-indigo-300 transition-colors border border-transparent hover:border-indigo-300"
                          >
                            +
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
