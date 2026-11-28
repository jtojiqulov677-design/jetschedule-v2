'use client';

import { useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import {
  FlaskConical,
  X,
  ArrowRightLeft,
  Check,
  RotateCcw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface LessonChange {
  id: string;
  subject: string;
  from: string;
  to: string;
}

interface WhatIfState {
  active: boolean;
  originalScore: number;
  currentScore: number;
  changes: LessonChange[];
}

const initialState: WhatIfState = {
  active: false,
  originalScore: 94.5,
  currentScore: 94.5,
  changes: [],
};

// Mock changes that appear when What-If mode is activated and user makes changes
const mockChanges: LessonChange[] = [
  {
    id: '1',
    subject: 'Matematika',
    from: 'Dushanba, 1-dars',
    to: 'Seshanba, 3-dars',
  },
  {
    id: '2',
    subject: 'Fizika',
    from: 'Chorshanba, 4-dars',
    to: 'Payshanba, 2-dars',
  },
];

export function WhatIfPanel({
  onApply,
  onDiscard,
}: {
  onApply?: (changes: LessonChange[]) => void;
  onDiscard?: () => void;
}) {
  const t = useTranslations('timetable');
  const [state, setState] = useState<WhatIfState>(initialState);

  const toggleWhatIf = useCallback(() => {
    setState((prev) => {
      if (prev.active) {
        // Exiting — reset
        return { ...initialState };
      }
      // Entering — activate with mock changes for demo
      return {
        active: true,
        originalScore: 94.5,
        currentScore: 92.1,
        changes: [...mockChanges],
      };
    });
  }, []);

  const handleApply = useCallback(() => {
    onApply?.(state.changes);
    setState({ ...initialState });
  }, [state.changes, onApply]);

  const handleDiscard = useCallback(() => {
    onDiscard?.();
    setState({ ...initialState });
  }, [onDiscard]);

  const scoreDiff = state.currentScore - state.originalScore;

  return (
    <div className="space-y-3">
      {/* Toggle Button */}
      <Button
        variant={state.active ? 'default' : 'outline'}
        onClick={toggleWhatIf}
        className={state.active ? 'bg-amber-500 hover:bg-amber-600 text-white' : ''}
      >
        {state.active ? (
          <X className="mr-2 h-4 w-4" />
        ) : (
          <FlaskConical className="mr-2 h-4 w-4" />
        )}
        {t('whatIf')}{state.active ? ' — ON' : ''}
      </Button>

      {/* What-If Panel */}
      {state.active && (
        <Card className="border-2 border-amber-400 bg-amber-50/50 dark:bg-amber-950/20">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-amber-600" />
              <CardTitle className="text-base">What-If rejimi</CardTitle>
              <Badge className="bg-amber-500/10 text-amber-600 border-amber-300 ml-auto">
                Faol
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Score Comparison */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border bg-background p-3 text-center">
                <div className="text-xs text-muted-foreground mb-1">Original score</div>
                <div className="text-xl font-bold text-emerald-600">
                  {state.originalScore}%
                </div>
              </div>
              <div className="rounded-lg border bg-background p-3 text-center">
                <div className="text-xs text-muted-foreground mb-1">Current score</div>
                <div className={`text-xl font-bold ${scoreDiff >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {state.currentScore}%
                </div>
              </div>
            </div>

            {/* Score diff indicator */}
            <div className="flex items-center justify-center">
              <span
                className={`text-sm font-medium px-2 py-0.5 rounded ${
                  scoreDiff >= 0
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                }`}
              >
                {scoreDiff >= 0 ? '+' : ''}{scoreDiff.toFixed(1)}%
              </span>
            </div>

            {/* Changes List */}
            {state.changes.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium">O&apos;zgarishlar ({state.changes.length})</div>
                {state.changes.map((change) => (
                  <div
                    key={change.id}
                    className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm"
                  >
                    <span className="font-medium shrink-0">{change.subject}</span>
                    <span className="text-muted-foreground truncate">{change.from}</span>
                    <ArrowRightLeft className="h-3 w-3 shrink-0 text-muted-foreground" />
                    <span className="text-muted-foreground truncate">{change.to}</span>
                  </div>
                ))}
              </div>
            )}

            {state.changes.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-2">
                Darslarni suring yoki o&apos;zgartiring
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-1">
              <Button
                onClick={handleApply}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={state.changes.length === 0}
              >
                <Check className="mr-2 h-4 w-4" />
                Qabul qilish
              </Button>
              <Button
                variant="outline"
                onClick={handleDiscard}
                className="flex-1"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Bekor qilish
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
