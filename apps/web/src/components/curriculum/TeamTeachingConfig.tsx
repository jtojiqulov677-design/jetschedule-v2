'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Users, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { findSubject, findTeacher } from '@/contexts/SchoolDataContext';

// ── Types ──────────────────────────────────────────────────
export interface TeamTeachingRule {
  id: string;
  subjectId: string;
  teacherIds: string[];
  gradeMin: number;
  gradeMax: number;
  enabled: boolean;
  description: string;
}

// ── Default rules based on current curriculum ──────────────
const DEFAULT_RULES: TeamTeachingRule[] = [
  {
    id: 'ttr1',
    subjectId: 'zs5', // Jismoniy tarbiya
    teacherIds: ['zt16', 'zt17'], // A.Rahmatov + R.Abdullayeva
    gradeMin: 5,
    gradeMax: 11,
    enabled: true,
    description: 'Jismoniy tarbiya — yuqori sinflar (5-11)',
  },
  {
    id: 'ttr2',
    subjectId: 'zs5', // Fizra
    teacherIds: ['zt15', 'zt17'], // F.Otamurodov + R.Abdullayeva
    gradeMin: 0,
    gradeMax: 4,
    enabled: true,
    description: "Jismoniy tarbiya — boshlang'ich sinflar (0-4)",
  },
  {
    id: 'ttr3',
    subjectId: 'zs4', // Ingliz tili / IELTS
    teacherIds: ['zt11', 'zt12'], // M.Shonazarova + A.Ahmadshayeva
    gradeMin: 5,
    gradeMax: 7,
    enabled: true,
    description: 'Ingliz tili — 5-7 sinf uz (guruhlar)',
  },
  {
    id: 'ttr4',
    subjectId: 'zs4', // Ingliz tili / IELTS
    teacherIds: ['zt13', 'zt14'], // D.Normamatov + S.Djalilova
    gradeMin: 8,
    gradeMax: 11,
    enabled: true,
    description: 'Ingliz tili — 8-11 sinf (guruhlar)',
  },
];

// ── Component ──────────────────────────────────────────────
export function TeamTeachingConfig() {
  const t = useTranslations('curriculum');

  const [rules, setRules] = React.useState<TeamTeachingRule[]>([]);
  const [expanded, setExpanded] = React.useState(true);

  const storeSubjects = useSchoolData((s) => s.subjects);
  const storeTeachers = useSchoolData((s) => s.teachers);

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const removeRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const addRule = () => {
    const newRule: TeamTeachingRule = {
      id: `ttr_${Date.now()}`,
      subjectId: storeSubjects[0]?.id ?? '',
      teacherIds: [],
      gradeMin: 1,
      gradeMax: 11,
      enabled: true,
      description: '',
    };
    setRules((prev) => [...prev, newRule]);
  };

  const enabledCount = rules.filter((r) => r.enabled).length;

  return (
    <Card>
      <CardHeader
        className="cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-indigo-600" />
            <CardTitle className="text-lg">{t('teamTeachingSettings')}</CardTitle>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="text-xs">
              {enabledCount} / {rules.length} {t('enabled').toLowerCase()}
            </Badge>
            {expanded ? (
              <ChevronUp className="size-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="size-4 text-muted-foreground" />
            )}
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {t('teamTeachingDesc')}
        </p>
      </CardHeader>

      {expanded && (
        <CardContent>
          <div className="space-y-3">
            {rules.map((rule) => {
              const subject = findSubject(storeSubjects, rule.subjectId);
              const teachers = rule.teacherIds
                .map((tid) => findTeacher(storeTeachers, tid))
                .filter(Boolean);

              return (
                <div
                  key={rule.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                    rule.enabled
                      ? 'bg-background border-border'
                      : 'bg-muted/30 border-muted opacity-60'
                  }`}
                >
                  <Button
                    variant={rule.enabled ? 'default' : 'outline'}
                    size="icon-sm"
                    className="shrink-0 size-6 rounded-full text-xs"
                    onClick={() => toggleRule(rule.id)}
                  >
                    {rule.enabled ? '✓' : '○'}
                  </Button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: subject?.color ?? '#94a3b8' }}
                      />
                      <span className="font-medium text-sm">
                        {subject?.name ?? '—'}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {rule.gradeMin === rule.gradeMax
                          ? `${rule.gradeMin}-sinf`
                          : `${rule.gradeMin}-${rule.gradeMax} sinf`}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {teachers.map((teacher, idx) => (
                        <Badge
                          key={teacher!.id}
                          variant={idx === 0 ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {idx === 0 && (
                            <span className="mr-1 opacity-70">●</span>
                          )}
                          {teacher!.name}
                        </Badge>
                      ))}
                    </div>

                    {rule.description && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {rule.description}
                      </p>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeRule(rule.id)}
                  >
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              );
            })}
          </div>

          <Button
            variant="outline"
            className="mt-3 w-full"
            onClick={addRule}
          >
            <Plus className="size-4 mr-1" />
            {t('addRule')}
          </Button>
        </CardContent>
      )}
    </Card>
  );
}
