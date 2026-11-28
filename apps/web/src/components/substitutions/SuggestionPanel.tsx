'use client';

import { useTranslations } from 'next-intl';
import { X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface Suggestion {
  teacherId: string;
  teacherName: string;
  initials: string;
  score: number;
  reasons: Array<'sameSubject' | 'freeAtTime' | 'lowWorkload'>;
}

export interface AffectedLesson {
  id: string;
  period: number;
  className: string;
  subjectName: string;
  subjectColor: string;
  suggestions: Suggestion[];
}

interface SuggestionPanelProps {
  lessons: AffectedLesson[];
  onSelect: (lessonId: string, teacherId: string) => void;
  onClose: () => void;
}

const reasonColors: Record<string, string> = {
  sameSubject: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  freeAtTime: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  lowWorkload: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
};

export function SuggestionPanel({ lessons, onSelect, onClose }: SuggestionPanelProps) {
  const t = useTranslations('substitutions');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-amber-500" />
          <h3 className="font-semibold text-base">{t('suggestSubstitute')}</h3>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>

      {lessons.map((lesson) => (
        <Card key={lesson.id} size="sm">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <span
                className="size-2.5 rounded-full shrink-0"
                style={{ backgroundColor: lesson.subjectColor }}
              />
              {lesson.period}-{t('period')} · {lesson.className} · {lesson.subjectName}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lesson.suggestions.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('noSubstitute')}</p>
            ) : (
              lesson.suggestions.map((s) => (
                <div
                  key={s.teacherId}
                  className="flex items-center gap-3 rounded-lg border p-2.5 hover:bg-muted/50 transition-colors"
                >
                  <Avatar size="sm">
                    <AvatarFallback>{s.initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{s.teacherName}</span>
                      <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        {s.score}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {s.reasons.map((reason) => (
                        <span
                          key={reason}
                          className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ${reasonColors[reason] ?? ''}`}
                        >
                          {t(reason)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Button size="xs" onClick={() => onSelect(lesson.id, s.teacherId)}>
                    {t('select')}
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
