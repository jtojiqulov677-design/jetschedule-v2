'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronUp, AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from 'cn';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { type TimetableLesson } from './timetable-data';
import { computeDiagnostics, type DiagnosticItem } from './compute-diagnostics';

type FilterMode = 'all' | 'hard' | 'soft';

interface DiagnosticsPanelProps {
  lessons: TimetableLesson[];
}

export function DiagnosticsPanel({ lessons }: DiagnosticsPanelProps) {
  const t = useTranslations('timetable');

  const [expanded, setExpanded] = React.useState(false);
  const [filter, setFilter] = React.useState<FilterMode>('all');

  const items = React.useMemo(() => computeDiagnostics(lessons), [lessons]);

  const filtered = React.useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((d) => d.type === filter);
  }, [items, filter]);

  const hardCount = items.filter((d) => d.type === 'hard').length;
  const softCount = items.filter((d) => d.type === 'soft').length;

  return (
    <div className="rounded-lg border bg-card">
      {/* Header – click to expand */}
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="flex w-full items-center justify-between gap-2 p-3 text-sm font-semibold hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span>{t('diagnostics')}</span>
          {hardCount > 0 && (
            <Badge variant="destructive">{hardCount}</Badge>
          )}
          {softCount > 0 && (
            <Badge variant="secondary">{softCount}</Badge>
          )}
          {items.length === 0 && (
            <CheckCircle2 className="size-4 text-emerald-600" />
          )}
        </div>
        {expanded ? (
          <ChevronUp className="size-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="size-4 text-muted-foreground" />
        )}
      </button>

      {/* Expandable content */}
      {expanded && (
        <div className="border-t px-3 pb-3 pt-2 space-y-2">
          {items.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-4 text-sm text-emerald-600">
              <CheckCircle2 className="size-4" />
              {t('noViolations')}
            </div>
          ) : (
            <>
              {/* Filters */}
              <div className="flex gap-1">
                {(['all', 'hard', 'soft'] as FilterMode[]).map((f) => (
                  <Button
                    key={f}
                    variant={filter === f ? 'default' : 'ghost'}
                    size="xs"
                    onClick={() => setFilter(f)}
                  >
                    {f === 'all'
                      ? `${t('violations')} (${items.length})`
                      : f === 'hard'
                        ? `${t('hardConflicts')} (${hardCount})`
                        : `${t('softWarnings')} (${softCount})`}
                  </Button>
                ))}
              </div>

              {/* Items */}
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {filtered.length === 0 ? (
                  <div className="py-4 text-center text-xs text-muted-foreground">
                    {t('noConflicts')}
                  </div>
                ) : (
                  filtered.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        'flex items-start gap-2 rounded-md border p-2 text-xs',
                        item.type === 'hard'
                          ? 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30'
                          : 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30'
                      )}
                    >
                      {item.type === 'hard' ? (
                        <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
                      )}
                      <div className="min-w-0">
                        <div className="font-medium">{item.message}</div>
                        <div className="text-muted-foreground">{item.entity}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
