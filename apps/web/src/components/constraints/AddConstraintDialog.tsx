'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from 'cn';
import type { ConstraintCategory, TargetType } from './ConstraintCard';

// --- Category → types mapping ---

const CATEGORY_TYPES: Record<ConstraintCategory, string[]> = {
  availability: ['teacher_unavailable', 'room_unavailable', 'class_unavailable'],
  time: [
    'max_consecutive_lessons',
    'max_gaps_per_day',
    'teacher_max_gaps',
    'preferred_time',
    'forbidden_time',
    'mandatory_time',
  ],
  subject: ['subject_max_per_day', 'subject_min_gap', 'lesson_order', 'same_day_requirement', 'different_day_requirement'],
  room: ['room_requirement'],
  general: ['max_consecutive_lessons', 'max_gaps_per_day'],
};

// Which target types are relevant per constraint type
const TYPE_TARGETS: Record<string, TargetType[]> = {
  teacher_unavailable: ['teacher'],
  room_unavailable: ['room'],
  class_unavailable: ['class'],
  subject_max_per_day: ['subject'],
  subject_min_gap: ['subject'],
  max_consecutive_lessons: ['teacher', 'class', 'global'],
  max_gaps_per_day: ['teacher', 'class', 'global'],
  teacher_max_gaps: ['teacher'],
  preferred_time: ['teacher', 'class', 'subject'],
  forbidden_time: ['teacher', 'class', 'subject'],
  mandatory_time: ['teacher', 'class', 'subject'],
  room_requirement: ['subject'],
  lesson_order: ['class'],
  same_day_requirement: ['subject'],
  different_day_requirement: ['subject'],
};

const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'] as const;
const PERIODS = [1, 2, 3, 4, 5, 6] as const;
const WEIGHT_PRESETS = [100, 90, 75, 50, 25] as const;

// --- Types for form ---

interface ConstraintFormData {
  constraintType: string;
  category: ConstraintCategory;
  targetType: TargetType;
  targetName: string;
  weight: number;
  description: string;
  days: boolean[];
  periods: boolean[];
  maxValue: number;
  minValue: number;
  roomType: string;
}

const defaultForm: ConstraintFormData = {
  constraintType: '',
  category: 'availability',
  targetType: 'teacher',
  targetName: '',
  weight: 100,
  description: '',
  days: Array(6).fill(false) as boolean[],
  periods: Array(6).fill(false) as boolean[],
  maxValue: 1,
  minValue: 1,
  roomType: '',
};

// --- Component ---

interface AddConstraintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: ConstraintFormData) => void;
}

export function AddConstraintDialog({
  open,
  onOpenChange,
  onSave,
}: AddConstraintDialogProps) {
  const t = useTranslations('constraints');
  const tc = useTranslations('common');

  const [step, setStep] = React.useState(0);
  const [form, setForm] = React.useState<ConstraintFormData>(defaultForm);

  const reset = () => {
    setStep(0);
    setForm(defaultForm);
  };

  const handleOpenChange = (val: boolean) => {
    if (!val) reset();
    onOpenChange(val);
  };

  const handleCategorySelect = (cat: ConstraintCategory) => {
    setForm({ ...defaultForm, category: cat });
    setStep(1);
  };

  const handleTypeSelect = (type: string) => {
    const targets = TYPE_TARGETS[type] ?? ['global'];
    setForm((f) => ({
      ...f,
      constraintType: type,
      targetType: targets[0],
    }));
    setStep(2);
  };

  const handleSave = () => {
    onSave(form);
    handleOpenChange(false);
  };

  const isUnavailableType = ['teacher_unavailable', 'room_unavailable', 'class_unavailable'].includes(
    form.constraintType
  );
  const isMaxMinType = [
    'subject_max_per_day',
    'subject_min_gap',
    'max_consecutive_lessons',
    'max_gaps_per_day',
    'teacher_max_gaps',
  ].includes(form.constraintType);
  const isRoomRequirement = form.constraintType === 'room_requirement';

  const categories = Object.keys(CATEGORY_TYPES) as ConstraintCategory[];
  const typesForCategory = CATEGORY_TYPES[form.category] ?? [];
  const targetsForType = TYPE_TARGETS[form.constraintType] ?? ['global'];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('addConstraint')}</DialogTitle>
          <DialogDescription>
            {step === 0 && t('type')}
            {step === 1 && t(`categories.${form.category}`)}
            {step === 2 && t(`types.${form.constraintType}`)}
          </DialogDescription>
        </DialogHeader>

        {/* Step 0 — Select category */}
        {step === 0 && (
          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategorySelect(cat)}
                className="flex flex-col items-center gap-2 rounded-lg border border-border p-4 text-sm font-medium transition-colors hover:bg-accent"
              >
                {t(`categories.${cat}`)}
              </button>
            ))}
          </div>
        )}

        {/* Step 1 — Select type */}
        {step === 1 && (
          <div className="space-y-2">
            {typesForCategory.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleTypeSelect(type)}
                className="flex w-full items-center rounded-lg border border-border p-3 text-sm font-medium transition-colors hover:bg-accent"
              >
                {t(`types.${type}`)}
              </button>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setStep(0)}>
              {tc('back')}
            </Button>
          </div>
        )}

        {/* Step 2 — Configure */}
        {step === 2 && (
          <div className="space-y-4">
            {/* Target type selector */}
            {targetsForType.length > 1 && (
              <div className="space-y-1.5">
                <Label>{t('targetType')}</Label>
                <Select
                  value={form.targetType}
                  onValueChange={(val) =>
                    setForm((f) => ({ ...f, targetType: val as TargetType }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{t(`targets.${form.targetType}`)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {targetsForType.map((tgt) => (
                      <SelectItem key={tgt} value={tgt}>
                        {t(`targets.${tgt}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Target name */}
            {form.targetType !== 'global' && (
              <div className="space-y-1.5">
                <Label>{t('target')}</Label>
                <Input
                  value={form.targetName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, targetName: e.target.value }))
                  }
                  placeholder={t(`select${form.targetType.charAt(0).toUpperCase() + form.targetType.slice(1)}` as 'selectTeacher')}
                />
              </div>
            )}

            {/* Unavailable types: day + period checkboxes */}
            {isUnavailableType && (
              <>
                <div className="space-y-1.5">
                  <Label>{t('dayOfWeek')}</Label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map((day, i) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          const days = [...form.days];
                          days[i] = !days[i];
                          setForm((f) => ({ ...f, days }));
                        }}
                        className={cn(
                          'rounded-md border px-3 py-1 text-xs font-medium transition-colors',
                          form.days[i]
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border hover:bg-accent'
                        )}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('period')}</Label>
                  <div className="flex flex-wrap gap-2">
                    {PERIODS.map((p, i) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          const periods = [...form.periods];
                          periods[i] = !periods[i];
                          setForm((f) => ({ ...f, periods }));
                        }}
                        className={cn(
                          'flex size-8 items-center justify-center rounded-md border text-xs font-medium transition-colors',
                          form.periods[i]
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border hover:bg-accent'
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Max/min types: number input */}
            {isMaxMinType && (
              <div className="space-y-1.5">
                <Label>{t('maxValue')}</Label>
                <Input
                  type="number"
                  min={0}
                  max={20}
                  value={form.maxValue}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, maxValue: Number(e.target.value) }))
                  }
                />
              </div>
            )}

            {/* Room requirement: subject + room type */}
            {isRoomRequirement && (
              <>
                <div className="space-y-1.5">
                  <Label>{t('selectSubject')}</Label>
                  <Input
                    value={form.targetName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, targetName: e.target.value }))
                    }
                    placeholder={t('selectSubject')}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('selectRoom')}</Label>
                  <Input
                    value={form.roomType}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, roomType: e.target.value }))
                    }
                    placeholder={t('selectRoom')}
                  />
                </div>
              </>
            )}

            {/* Weight slider */}
            <div className="space-y-1.5">
              <Label>
                {t('weight')}: {form.weight}%
              </Label>
              <input
                type="range"
                min={0}
                max={100}
                value={form.weight}
                onChange={(e) =>
                  setForm((f) => ({ ...f, weight: Number(e.target.value) }))
                }
                className="w-full accent-primary"
              />
              <div className="flex gap-1">
                {WEIGHT_PRESETS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, weight: w }))}
                    className={cn(
                      'rounded border px-2 py-0.5 text-xs transition-colors',
                      form.weight === w
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border hover:bg-accent'
                    )}
                  >
                    {w}%
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label>{t('description')}</Label>
              <Input
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
          </div>
        )}

        {/* Footer */}
        {step === 2 && (
          <DialogFooter>
            <Button variant="outline" onClick={() => setStep(1)}>
              {tc('back')}
            </Button>
            <Button onClick={handleSave}>{tc('save')}</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export type { ConstraintFormData };
