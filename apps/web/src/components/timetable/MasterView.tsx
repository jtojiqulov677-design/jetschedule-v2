'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { cn } from 'cn';
import { AlertTriangle } from 'lucide-react';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  type TimetableLesson,
  CLASSES,
  DAYS,
  PERIODS,
  getSubject,
  getTeacherNames,
} from './timetable-data';

interface MasterViewProps {
  lessons: TimetableLesson[];
  onSelectClass: (classId: string) => void;
}

export function MasterView({ lessons, onSelectClass }: MasterViewProps) {
  const t = useTranslations('timetable');
  const td = useTranslations('days');

  const dayKeys = DAYS;

  // Group lessons by class
  const classBuckets = React.useMemo(() => {
    const map = new Map<string, Map<string, TimetableLesson>>();
    for (const cls of CLASSES) {
      map.set(cls.id, new Map());
    }
    for (const l of lessons) {
      const bucket = map.get(l.classId);
      if (bucket) {
        bucket.set(`${l.day}-${l.period}`, l);
      }
    }
    return map;
  }, [lessons]);

  // Detect teacher conflicts: same teacher, same day+period, different class
  const teacherConflicts = React.useMemo(() => {
    const slotMap = new Map<string, TimetableLesson[]>();
    for (const l of lessons) {
      for (const tid of l.teacherIds) {
        const key = `${tid}-${l.day}-${l.period}`;
        const arr = slotMap.get(key) ?? [];
        arr.push(l);
        slotMap.set(key, arr);
      }
    }
    const conflicts = new Set<string>();
    for (const [, arr] of slotMap) {
      if (arr.length > 1) {
        for (const l of arr) {
          conflicts.add(l.id);
        }
      }
    }
    return conflicts;
  }, [lessons]);

  return (
    <TooltipProvider delay={200}>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-muted-foreground">
          {t('allClasses')} ({CLASSES.length})
        </h3>
        <ScrollArea className="w-full">
          <div className="min-w-[700px]">
            {/* Header row */}
            <div
              className="grid gap-px bg-muted/40 rounded-t-lg overflow-hidden"
              style={{
                gridTemplateColumns: '64px repeat(6, 1fr)',
              }}
            >
              <div className="bg-background p-1.5 text-[10px] font-medium text-muted-foreground text-center">
                {t('classView')}
              </div>
              {dayKeys.map((dk) => (
                <div
                  key={dk}
                  className="bg-background p-1.5 text-[10px] font-semibold text-center"
                >
                  {td(dk).slice(0, 3)}
                </div>
              ))}
            </div>

            {/* Class rows */}
            {CLASSES.map((cls) => {
              const bucket = classBuckets.get(cls.id)!;
              return (
                <div
                  key={cls.id}
                  className="grid gap-px bg-muted/40 cursor-pointer hover:bg-muted/20 transition-colors"
                  style={{
                    gridTemplateColumns: '64px repeat(6, 1fr)',
                  }}
                  onClick={() => onSelectClass(cls.id)}
                >
                  {/* Class name */}
                  <div className="bg-background flex items-center justify-center p-1.5 text-xs font-bold border-r border-muted/40">
                    {cls.name}
                  </div>

                  {/* Day columns: each containing mini period cells */}
                  {dayKeys.map((_, dIdx) => (
                    <div
                      key={dIdx}
                      className="bg-background p-0.5 flex gap-[1px]"
                    >
                      {PERIODS.map((_, pIdx) => {
                        const lesson = bucket.get(`${dIdx}-${pIdx}`);
                        const subject = lesson
                          ? getSubject(lesson.subjectId)
                          : null;
                        const hasConflict = lesson
                          ? teacherConflicts.has(lesson.id)
                          : false;

                        if (!lesson || !subject) {
                          return (
                            <div
                              key={pIdx}
                              className="flex-1 h-6 rounded-[2px] bg-muted/30"
                            />
                          );
                        }

                        const teacher = getTeacherNames(lesson.teacherIds, true);

                        return (
                          <Tooltip key={pIdx}>
                            <TooltipTrigger>
                              <div
                                className={cn(
                                  'relative flex-1 h-6 rounded-[2px] flex items-center justify-center text-[8px] font-bold text-white',
                                  hasConflict && 'ring-1 ring-red-500'
                                )}
                                style={{
                                  backgroundColor: subject.color,
                                }}
                              >
                                {subject.short.slice(0, 2)}
                                {hasConflict && (
                                  <AlertTriangle className="absolute -top-1 -right-1 size-2.5 text-red-500 fill-red-100" />
                                )}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-xs">
                              <p className="font-semibold">{subject.name}</p>
                              <p className="text-muted-foreground">
                                {teacher} · {PERIODS[pIdx]}
                              </p>
                              {hasConflict && (
                                <p className="text-red-500 font-medium">
                                  ⚠ {t('conflicts')}
                                </p>
                              )}
                            </TooltipContent>
                          </Tooltip>
                        );
                      })}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </TooltipProvider>
  );
}
