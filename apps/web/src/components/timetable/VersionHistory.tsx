'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { History, RotateCcw, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from 'cn';

interface Version {
  id: number;
  score: number;
  strategy: string;
  timeAgo: string;
  current: boolean;
}

const MOCK_VERSIONS: Version[] = [
  { id: 5, score: 94.5, strategy: 'Strategiya A', timeAgo: '10 min oldin', current: true },
  { id: 4, score: 92.1, strategy: 'Strategiya B', timeAgo: '1 soat oldin', current: false },
  { id: 3, score: 88.3, strategy: 'Strategiya A', timeAgo: '3 soat oldin', current: false },
  { id: 2, score: 85.7, strategy: 'Strategiya A', timeAgo: 'Kecha', current: false },
  { id: 1, score: 78.2, strategy: 'Strategiya A', timeAgo: '2 kun oldin', current: false },
];

interface VersionHistoryProps {
  onRestore?: (versionId: number) => void;
}

export function VersionHistory({ onRestore }: VersionHistoryProps) {
  const t = useTranslations('timetable');
  const [expanded, setExpanded] = React.useState(false);
  const [versions, setVersions] = React.useState(MOCK_VERSIONS);
  const [confirmId, setConfirmId] = React.useState<number | null>(null);

  const handleRestore = (versionId: number) => {
    if (confirmId === versionId) {
      // Confirmed — do restore
      setVersions((prev) =>
        prev.map((v) => ({ ...v, current: v.id === versionId }))
      );
      setConfirmId(null);
      onRestore?.(versionId);
    } else {
      setConfirmId(versionId);
    }
  };

  return (
    <div className="rounded-lg border bg-card">
      {/* Header — click to toggle */}
      <button
        type="button"
        className="flex w-full items-center justify-between p-3 text-left"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <History className="size-4 text-indigo-600" />
          <h2 className="text-sm font-semibold">{t('versionHistory')}</h2>
          <Badge variant="secondary" className="text-[10px] h-5">
            {versions.length} {t('versions').toLowerCase()}
          </Badge>
        </div>
        {expanded ? (
          <ChevronUp className="size-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="size-4 text-muted-foreground" />
        )}
      </button>

      {/* Version list */}
      {expanded && (
        <div className="border-t px-3 pb-3 pt-2 space-y-2">
          {versions.map((v) => (
            <div
              key={v.id}
              className={cn(
                'flex items-center justify-between rounded-md border p-2.5 text-sm transition-colors',
                v.current
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'border-muted hover:bg-muted/50'
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">v{v.id}</span>
                  {v.current && (
                    <Badge variant="default" className="text-[10px] h-4 bg-indigo-600">
                      {t('currentVersion')}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                  <span className={cn(
                    'font-medium',
                    v.score >= 90 ? 'text-emerald-600' : v.score >= 85 ? 'text-amber-600' : 'text-red-500'
                  )}>
                    {v.score}%
                  </span>
                  <span>{v.strategy}</span>
                  <span>{v.timeAgo}</span>
                </div>
              </div>

              {v.current ? (
                <CheckCircle2 className="size-4 text-indigo-600 shrink-0" />
              ) : (
                <Button
                  variant={confirmId === v.id ? 'default' : 'outline'}
                  size="sm"
                  className={cn(
                    'h-7 text-xs shrink-0',
                    confirmId === v.id && 'bg-amber-600 hover:bg-amber-700'
                  )}
                  onClick={() => handleRestore(v.id)}
                >
                  <RotateCcw className="size-3 mr-1" />
                  {confirmId === v.id ? t('restoreVersion') + '?' : t('restoreVersion')}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
