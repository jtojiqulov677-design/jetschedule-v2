'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { AlertTriangle, ArrowRight, CircleAlert, Lightbulb } from 'lucide-react';
import type { Issue } from '@/lib/timetable/diagnose';
import type { Activity } from '@/lib/timetable/types';
import type { Grid, Lookups } from '@/lib/timetable/client';

interface Props {
  issues: Issue[];
  activities: Activity[];
  lookups: Lookups;
  grid: Grid;
  dayLabels: string[];
  locale: string;
  /** show at most this many until "show all" is pressed */
  initial?: number;
}

/** What is in the way of a complete timetable, and how to fix each thing. */
export function IssueList({ issues, activities, lookups, grid, dayLabels, locale, initial = 6 }: Props) {
  const tj = useTranslations('jet');
  const [all, setAll] = React.useState(false);

  const activityName = (id: string | undefined) => {
    const a = activities.find((x) => x.id === id);
    if (!a) return '?';
    return `${lookups.subjects.get(a.subjectId)?.name ?? '?'} · ${a.classIds.map((c) => lookups.classes.get(c)?.name ?? '?').join(', ')}`;
  };

  const shown = all ? issues : issues.slice(0, initial);

  return (
    <ul className="space-y-2">
      {shown.map((issue, i) => {
        const cls = issue.classId ? lookups.classes.get(issue.classId)?.name ?? '?' : '';
        const teacher = issue.teacherId ? lookups.teachers.get(issue.teacherId)?.name ?? '?' : '';
        const room = issue.roomId ? lookups.rooms.get(issue.roomId)?.name ?? '?' : '';
        const values = {
          activity: activityName(issue.activityId),
          other: activityName(issue.otherActivityId),
          class: cls,
          teacher,
          room,
          target: cls || teacher || room,
          need: issue.need ?? 0,
          have: issue.have ?? 0,
          day: issue.day !== undefined ? dayLabels[issue.day] ?? String(issue.day + 1) : '',
          period: issue.period !== undefined ? grid.periods[issue.period]?.label ?? String(issue.period + 1) : '',
          text: issue.text ?? '',
        };
        const error = issue.severity === 'error';
        return (
          <li
            key={i}
            className={`rounded-lg border p-2.5 text-sm ${
              error
                ? 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30'
                : 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30'
            }`}
          >
            <div className="flex items-start gap-2">
              {error ? (
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
              ) : (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{tj(`diag_${issue.code}`, values)}</p>
                <p className="mt-1 flex items-start gap-1.5 text-muted-foreground">
                  <Lightbulb className="mt-0.5 size-3.5 shrink-0" />
                  <span>{tj(`fix_${issue.code}`, values)}</span>
                </p>
              </div>
              <Link
                href={`/${locale}/${issue.page}`}
                className="flex shrink-0 items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs font-medium hover:bg-muted"
              >
                {tj(`page_${issue.page}`)}
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </li>
        );
      })}
      {issues.length > initial && (
        <li>
          <button type="button" className="text-sm text-indigo-600 hover:underline" onClick={() => setAll(!all)}>
            {all ? tj('showLess') : tj('showAll', { n: issues.length })}
          </button>
        </li>
      )}
    </ul>
  );
}
