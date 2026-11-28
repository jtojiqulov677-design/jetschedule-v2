'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  GitCompareArrows,
  Check,
  Trophy,
  Clock,
  Minus,
  ArrowLeft,
} from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import Link from 'next/link';

interface Variant {
  id: string;
  label: string;
  score: number;
  gaps: number;
  maxConsecutive: number;
  hardConflicts: number;
  softWarnings: number;
  highlights: string[];
}

const variants: Variant[] = [
  {
    id: 'A',
    label: 'A',
    score: 94.5,
    gaps: 3,
    maxConsecutive: 4,
    hardConflicts: 0,
    softWarnings: 2,
    highlights: [
      'O\'qituvchi yuklanmasi muvozanatli',
      'Lab xonalar optimal taqsimlangan',
    ],
  },
  {
    id: 'B',
    label: 'B',
    score: 92.1,
    gaps: 0,
    maxConsecutive: 5,
    hardConflicts: 0,
    softWarnings: 4,
    highlights: [
      'Bo\'sh soat yo\'q — ixcham jadval',
      'Ketma-ket darslar ko\'p',
    ],
  },
  {
    id: 'C',
    label: 'C',
    score: 96.2,
    gaps: 2,
    maxConsecutive: 3,
    hardConflicts: 0,
    softWarnings: 1,
    highlights: [
      'Eng yuqori ball — optimal variant',
      'Ketma-ket darslar kam',
    ],
  },
];

function scoreColor(score: number) {
  if (score >= 95) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 90) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

function scoreBg(score: number) {
  if (score >= 95) return 'bg-emerald-100 dark:bg-emerald-900/30';
  if (score >= 90) return 'bg-amber-100 dark:bg-amber-900/30';
  return 'bg-red-100 dark:bg-red-900/30';
}

/** Mini bar chart row for a stat */
function StatRow({
  label,
  value,
  max,
  unit,
}: {
  label: string;
  value: number;
  max: number;
  unit?: string;
}) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">
          {value}
          {unit}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-indigo-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function ComparePage() {
  const t = useTranslations('suggestions');
  const tc = useTranslations('common');
  const [selected, setSelected] = React.useState<string | null>(null);
  const [confirmed, setConfirmed] = React.useState(false);

  const handleConfirm = () => {
    if (!selected) return;
    setConfirmed(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/timetable">
          <Button variant="ghost" size="icon" className="size-8">
            <ArrowLeft className="size-4" />
          </Button>
        </Link>
        <GitCompareArrows className="size-7 text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold">{t('compareVariants')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('selectBest')}
          </p>
        </div>
      </div>

      {/* Confirmed banner */}
      {confirmed && (
        <div className="rounded-lg border-2 border-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 p-4 flex items-center gap-3">
          <Check className="h-6 w-6 text-emerald-600" />
          <div>
            <div className="font-semibold text-emerald-700 dark:text-emerald-400">
              {t('variant')} {selected} — {tc('confirm')}!
            </div>
            <p className="text-sm text-muted-foreground">
              {t('score')}: {variants.find((v) => v.id === selected)?.score}%
            </p>
          </div>
        </div>
      )}

      {/* Variant Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {variants.map((v) => {
          const isSelected = selected === v.id;
          const isBest = v.score === Math.max(...variants.map((x) => x.score));

          return (
            <Card
              key={v.id}
              className={cn(
                'relative cursor-pointer transition-all duration-200 hover:shadow-md',
                isSelected
                  ? 'border-2 border-indigo-500 ring-2 ring-indigo-200 dark:ring-indigo-900'
                  : 'border hover:border-indigo-300'
              )}
              onClick={() => !confirmed && setSelected(v.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {t('variant')} {v.label}
                    {isBest && (
                      <Trophy className="h-4 w-4 text-amber-500" />
                    )}
                  </CardTitle>
                  {isSelected && (
                    <div className="size-6 rounded-full bg-indigo-600 flex items-center justify-center">
                      <Check className="h-3.5 w-3.5 text-white" />
                    </div>
                  )}
                </div>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <Badge className={cn('text-sm font-bold', scoreBg(v.score), scoreColor(v.score))}>
                    {v.score}%
                  </Badge>
                  {isBest && (
                    <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">
                      Best
                    </Badge>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Stats */}
                <div className="space-y-2">
                  <StatRow label={t('gaps')} value={v.gaps} max={6} />
                  <StatRow label={t('maxConsecutive')} value={v.maxConsecutive} max={7} />
                </div>

                {/* Conflicts info */}
                <div className="flex gap-2 text-xs">
                  <span className="flex items-center gap-1 text-emerald-600">
                    <Check className="h-3 w-3" />
                    {v.hardConflicts} hard
                  </span>
                  <span className="flex items-center gap-1 text-amber-600">
                    <Minus className="h-3 w-3" />
                    {v.softWarnings} soft
                  </span>
                </div>

                {/* Mini preview — simple day distribution */}
                <div className="rounded-md border bg-muted/30 p-2">
                  <div className="text-[10px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wide">
                    Preview
                  </div>
                  <div className="grid grid-cols-6 gap-0.5">
                    {Array.from({ length: 30 }).map((_, i) => {
                      // Deterministic "filled" cells based on variant
                      const filled =
                        (i + v.id.charCodeAt(0)) % 3 !== 0 &&
                        (i + v.gaps) % 7 !== 0;
                      return (
                        <div
                          key={i}
                          className={cn(
                            'h-2 rounded-sm',
                            filled
                              ? 'bg-indigo-400/60 dark:bg-indigo-500/40'
                              : 'bg-muted'
                          )}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Highlights */}
                <ul className="space-y-1">
                  {v.highlights.map((h, i) => (
                    <li
                      key={i}
                      className="text-xs text-muted-foreground flex items-start gap-1.5"
                    >
                      <span className="mt-0.5 size-1 rounded-full bg-indigo-400 shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>

                {/* Select button */}
                <Button
                  className={cn(
                    'w-full',
                    isSelected
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      : ''
                  )}
                  variant={isSelected ? 'default' : 'outline'}
                  disabled={confirmed}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!confirmed) setSelected(v.id);
                  }}
                >
                  {isSelected ? (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Selected
                    </>
                  ) : (
                    'Select'
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Confirm button */}
      <div className="flex justify-center">
        <Button
          size="lg"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-8"
          disabled={!selected || confirmed}
          onClick={handleConfirm}
        >
          <Check className="mr-2 h-4 w-4" />
          {tc('confirm')} — {t('variant')} {selected || '…'}
        </Button>
      </div>
    </div>
  );
}
