'use client';

import { useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import {
  Lightbulb,
  ArrowRight,
  Check,
  X,
  ArrowRightLeft,
  Sparkles,
} from 'lucide-react';
import { cn } from 'cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type Impact = 'high' | 'medium' | 'low';

interface Suggestion {
  id: string;
  type: 'move' | 'swap';
  description: string;
  currentInfo: string;
  proposedInfo: string;
  benefit: string;
  impact: Impact;
}

const impactStyles: Record<Impact, string> = {
  high: 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-700',
  medium: 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700',
  low: 'bg-gray-100 text-gray-600 border-gray-300 dark:bg-gray-800/50 dark:text-gray-400 dark:border-gray-600',
};

const mockSuggestions: Suggestion[] = [
  {
    id: 's1',
    type: 'move',
    description: '5A: Matematika → Dushanba 1-dars',
    currentInfo: 'Chorshanba, 5-dars',
    proposedInfo: 'Dushanba, 1-dars',
    benefit: 'gapsReduced',
    impact: 'high',
  },
  {
    id: 's2',
    type: 'swap',
    description: '9B: Fizika ↔ Kimyo almashtirish',
    currentInfo: 'Fizika: Seshanba 3-dars, Kimyo: Payshanba 1-dars',
    proposedInfo: 'Fizika: Payshanba 1-dars, Kimyo: Seshanba 3-dars',
    benefit: 'loadBalanced',
    impact: 'high',
  },
  {
    id: 's3',
    type: 'move',
    description: '5B: Ingliz tili → Seshanba 2-dars',
    currentInfo: 'Juma, 6-dars',
    proposedInfo: 'Seshanba, 2-dars',
    benefit: 'gapsReduced',
    impact: 'medium',
  },
  {
    id: 's4',
    type: 'swap',
    description: '9A: Biologiya ↔ Tarix almashtirish',
    currentInfo: 'Biologiya: Dushanba 4-dars, Tarix: Chorshanba 2-dars',
    proposedInfo: 'Biologiya: Chorshanba 2-dars, Tarix: Dushanba 4-dars',
    benefit: 'conflictsResolved',
    impact: 'medium',
  },
  {
    id: 's5',
    type: 'move',
    description: '5A: Tarbiya → Juma 6-dars',
    currentInfo: 'Payshanba, 3-dars',
    proposedInfo: 'Juma, 6-dars',
    benefit: 'loadBalanced',
    impact: 'low',
  },
];

export function SmartSuggestions() {
  const t = useTranslations('suggestions');
  const [suggestions, setSuggestions] = useState<Suggestion[]>(mockSuggestions);
  const [dismissing, setDismissing] = useState<string | null>(null);
  const [applying, setApplying] = useState<string | null>(null);

  const handleApply = useCallback((id: string) => {
    setApplying(id);
    // Animate out then remove
    setTimeout(() => {
      setSuggestions((prev) => prev.filter((s) => s.id !== id));
      setApplying(null);
    }, 400);
  }, []);

  const handleDismiss = useCallback((id: string) => {
    setDismissing(id);
    setTimeout(() => {
      setSuggestions((prev) => prev.filter((s) => s.id !== id));
      setDismissing(null);
    }, 300);
  }, []);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-500" />
          <CardTitle className="text-base">{t('title')}</CardTitle>
          <Badge variant="secondary" className="ml-auto text-xs">
            {suggestions.length} {t('suggestion').toLowerCase()}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          {t('improveSchedule')}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {suggestions.length === 0 && (
          <div className="text-center py-6 text-sm text-muted-foreground">
            <Lightbulb className="h-8 w-8 mx-auto mb-2 opacity-30" />
            {t('improveSchedule')} ✓
          </div>
        )}

        {suggestions.map((s) => {
          const isRemoving = dismissing === s.id || applying === s.id;
          const isApplyAnim = applying === s.id;

          return (
            <div
              key={s.id}
              className={cn(
                'rounded-lg border p-3 space-y-2 transition-all duration-300',
                isRemoving && 'opacity-0 scale-95 -translate-x-4',
                isApplyAnim && 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20',
                !isRemoving && 'opacity-100 scale-100 translate-x-0'
              )}
            >
              {/* Header: type + impact */}
              <div className="flex items-center gap-2">
                {s.type === 'move' ? (
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                ) : (
                  <ArrowRightLeft className="h-3.5 w-3.5 text-muted-foreground" />
                )}
                <span className="text-sm font-medium flex-1">
                  {s.type === 'move' ? t('moveLesson') : t('swapLessons')}
                </span>
                <Badge
                  variant="outline"
                  className={cn('text-[10px] px-1.5 py-0', impactStyles[s.impact])}
                >
                  {t('impact')}: {s.impact}
                </Badge>
              </div>

              {/* Description */}
              <p className="text-sm">{s.description}</p>

              {/* Before / After mini info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-muted/60 px-2 py-1.5">
                  <span className="text-muted-foreground">{t('current')}:</span>
                  <div className="font-medium mt-0.5">{s.currentInfo}</div>
                </div>
                <div className="rounded bg-indigo-50 dark:bg-indigo-950/30 px-2 py-1.5">
                  <span className="text-indigo-600 dark:text-indigo-400">{t('proposed')}:</span>
                  <div className="font-medium mt-0.5">{s.proposedInfo}</div>
                </div>
              </div>

              {/* Benefit */}
              <div className="text-xs text-muted-foreground">
                {t('benefit')}: {t(s.benefit as 'gapsReduced' | 'loadBalanced' | 'conflictsResolved')}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  className="h-7 flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
                  onClick={() => handleApply(s.id)}
                  disabled={isRemoving}
                >
                  <Check className="mr-1 h-3 w-3" />
                  {t('apply')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 flex-1 text-xs"
                  onClick={() => handleDismiss(s.id)}
                  disabled={isRemoving}
                >
                  <X className="mr-1 h-3 w-3" />
                  {t('dismiss')}
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
