'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import {
  Clock,
  BookOpen,
  DoorOpen,
  Globe,
  CalendarOff,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

// --- Types ---

export type ConstraintCategory = 'availability' | 'time' | 'subject' | 'room' | 'general';
export type TargetType = 'teacher' | 'class' | 'room' | 'subject' | 'global';

export interface Constraint {
  id: string;
  constraintType: string;
  category: ConstraintCategory;
  targetType: TargetType;
  targetName: string;
  weight: number;
  active: boolean;
  description: string;
  parameters?: Record<string, unknown>;
}

// --- Category config ---

const categoryConfig: Record<
  ConstraintCategory,
  { icon: typeof Clock; color: string; bg: string }
> = {
  availability: {
    icon: CalendarOff,
    color: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-100 dark:bg-red-900/30',
  },
  time: {
    icon: Clock,
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-100 dark:bg-blue-900/30',
  },
  subject: {
    icon: BookOpen,
    color: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-100 dark:bg-purple-900/30',
  },
  room: {
    icon: DoorOpen,
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-100 dark:bg-amber-900/30',
  },
  general: {
    icon: Globe,
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
  },
};

// --- Weight badge helper ---

function getWeightStyle(weight: number) {
  if (weight >= 100)
    return { label: 'Qattiq', className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' };
  if (weight >= 75)
    return { label: `${weight}%`, className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' };
  if (weight >= 50)
    return { label: `${weight}%`, className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300' };
  return { label: 'Yumshoq', className: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' };
}

// --- Component ---

interface ConstraintCardProps {
  constraint: Constraint;
  onEdit: (c: Constraint) => void;
  onDelete: (c: Constraint) => void;
  onToggle: (c: Constraint) => void;
}

export function ConstraintCard({
  constraint,
  onEdit,
  onDelete,
  onToggle,
}: ConstraintCardProps) {
  const t = useTranslations('constraints');
  const cat = categoryConfig[constraint.category];
  const Icon = cat.icon;
  const ws = getWeightStyle(constraint.weight);

  return (
    <Card
      className={cn(
        'transition-opacity',
        !constraint.active && 'opacity-60'
      )}
    >
      <CardContent className="flex items-start gap-3">
        {/* Category icon */}
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-lg',
            cat.bg,
            cat.color
          )}
        >
          <Icon className="size-5" />
        </div>

        {/* Body */}
        <div className="min-w-0 flex-1 space-y-1">
          {/* Top row: type name + weight */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium leading-tight">
              {t(`types.${constraint.constraintType}`)}
            </span>
            <span
              className={cn(
                'inline-flex h-5 items-center rounded-full px-2 text-xs font-medium',
                ws.className
              )}
            >
              {ws.label}
            </span>
          </div>

          {/* Target */}
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Badge variant="outline" className="text-xs">
              {t(`targets.${constraint.targetType}`)}
            </Badge>
            <span>{constraint.targetName}</span>
          </div>

          {/* Description */}
          {constraint.description && (
            <p className="text-sm text-muted-foreground">
              {constraint.description}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1">
          {/* Active toggle */}
          <button
            type="button"
            onClick={() => onToggle(constraint)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors',
              constraint.active
                ? 'bg-primary'
                : 'bg-muted'
            )}
          >
            <span
              className={cn(
                'pointer-events-none block size-4 rounded-full bg-white shadow-sm transition-transform',
                constraint.active ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onEdit(constraint)}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onDelete(constraint)}
          >
            <Trash2 className="size-3.5 text-destructive" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export { categoryConfig };
