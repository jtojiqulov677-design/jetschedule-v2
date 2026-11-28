'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ShieldAlert, Plus } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  ConstraintCard,
  type Constraint,
  type ConstraintCategory,
} from '@/components/constraints/ConstraintCard';
import {
  AddConstraintDialog,
  type ConstraintFormData,
} from '@/components/constraints/AddConstraintDialog';
import { AvailabilityGrid } from '@/components/constraints/AvailabilityGrid';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

// --- ZAMIN constraints data ---

const ZAMIN_CONSTRAINTS: Constraint[] = [
  {
    id: '1',
    constraintType: 'teacher_unavailable',
    category: 'availability',
    targetType: 'teacher',
    targetName: 'Z.Zaripova — Dushanba band',
    weight: 100,
    active: true,
    description: "Z.Zaripova (zt1) dushanba kuni dars o'tmaydi",
    parameters: { days: [0], periods: [] },
  },
  {
    id: '2',
    constraintType: 'room_unavailable',
    category: 'availability',
    targetType: 'room',
    targetName: 'Sport zal — Juma band',
    weight: 100,
    active: true,
    description: "Sport zal (zr6) juma kuni band",
    parameters: { days: [4], periods: [] },
  },
  {
    id: '3',
    constraintType: 'subject_max_per_day',
    category: 'subject',
    targetType: 'subject',
    targetName: 'Matematika — kuniga max 2',
    weight: 90,
    active: true,
    description: 'Matematika/SAT (zs1) kuniga 2 martadan oshmasin',
    parameters: { maxValue: 2 },
  },
  {
    id: '4',
    constraintType: 'max_consecutive_lessons',
    category: 'general',
    targetType: 'global',
    targetName: 'Ketma-ket max 4 dars',
    weight: 100,
    active: true,
    description: 'Ketma-ket 4 darsdan oshmasin',
    parameters: { maxValue: 4 },
  },
  {
    id: '5',
    constraintType: 'max_gaps_per_day',
    category: 'general',
    targetType: 'global',
    targetName: "Umumiy — max 1 bo'sh soat",
    weight: 75,
    active: true,
    description: "Kuniga 1 dan ortiq bo'sh soat bo'lmasin",
    parameters: { maxValue: 1 },
  },
  {
    id: '6',
    constraintType: 'room_requirement',
    category: 'room',
    targetType: 'subject',
    targetName: 'Jismoniy tarbiya → Sport zal',
    weight: 100,
    active: true,
    description: "Jismoniy tarbiya (zs5) faqat Sport zal (zr6) da o'tiladi",
    parameters: { roomType: 'Sport zal' },
  },
  {
    id: '7',
    constraintType: 'room_requirement',
    category: 'room',
    targetType: 'subject',
    targetName: 'C++ → IT xona 202',
    weight: 100,
    active: true,
    description: "C++ (zs18) faqat 202-xona IT (zr5) da o'tiladi",
    parameters: { roomType: '202-xona (IT)' },
  },
  {
    id: '8',
    constraintType: 'teacher_unavailable',
    category: 'availability',
    targetType: 'teacher',
    targetName: 'F.Otamurodov — Seshanba 7-8',
    weight: 100,
    active: true,
    description: 'F.Otamurodov (zt15) seshanba kuni 7-8 darsda band',
    parameters: { days: [1], periods: [6, 7] },
  },
];

const CATEGORY_FILTERS: Array<{ key: ConstraintCategory | 'all'; labelKey: string }> = [
  { key: 'all', labelKey: 'all' },
  { key: 'availability', labelKey: 'categories.availability' },
  { key: 'time', labelKey: 'categories.time' },
  { key: 'subject', labelKey: 'categories.subject' },
  { key: 'room', labelKey: 'categories.room' },
  { key: 'general', labelKey: 'categories.general' },
];

// --- Page ---

export default function ConstraintsPage() {
  const t = useTranslations('constraints');
  const tc = useTranslations('common');

  const [constraints, setConstraints] = React.useState<Constraint[]>(ZAMIN_CONSTRAINTS);
  const [categoryFilter, setCategoryFilter] = React.useState<ConstraintCategory | 'all'>('all');
  const [addOpen, setAddOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const filtered =
    categoryFilter === 'all'
      ? constraints
      : constraints.filter((c) => c.category === categoryFilter);

  const handleToggle = (c: Constraint) => {
    setConstraints((prev) =>
      prev.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x))
    );
  };

  const handleDelete = () => {
    if (deletingId) {
      setConstraints((prev) => prev.filter((x) => x.id !== deletingId));
      setDeletingId(null);
    }
  };

  const handleAdd = (data: ConstraintFormData) => {
    const newConstraint: Constraint = {
      id: crypto.randomUUID(),
      constraintType: data.constraintType,
      category: data.category,
      targetType: data.targetType,
      targetName: data.targetName || (data.targetType === 'global' ? 'Umumiy' : ''),
      weight: data.weight,
      active: true,
      description: data.description,
    };
    setConstraints((prev) => [...prev, newConstraint]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldAlert className="size-8 text-indigo-600" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{t('title')}</h1>
              <Badge variant="secondary">{constraints.length}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {t('total')}: {constraints.length}
            </p>
          </div>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="size-4 mr-1" />
          {t('addConstraint')}
        </Button>
      </div>

      {/* Main tabs: List vs AvailabilityGrid */}
      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list">Ro&apos;yxat</TabsTrigger>
          <TabsTrigger value="grid">Bandlik jadvali</TabsTrigger>
        </TabsList>

        {/* List view */}
        <TabsContent value="list">
          <div className="space-y-4">
            {/* Category filter buttons */}
            <div className="flex flex-wrap gap-2">
              {CATEGORY_FILTERS.map(({ key, labelKey }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryFilter(key)}
                  className={cn(
                    'rounded-lg border px-3 py-1 text-sm font-medium transition-colors',
                    categoryFilter === key
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border hover:bg-accent'
                  )}
                >
                  {t(labelKey)}
                </button>
              ))}
            </div>

            {/* Constraint cards */}
            <div className="grid gap-3">
              {filtered.length === 0 ? (
                <div className="flex items-center justify-center rounded-lg border border-dashed p-12 text-muted-foreground">
                  {tc('noData')}
                </div>
              ) : (
                filtered.map((c) => (
                  <ConstraintCard
                    key={c.id}
                    constraint={c}
                    onEdit={() => {
                      // Edit functionality - placeholder
                    }}
                    onDelete={(constraint) => {
                      setDeletingId(constraint.id);
                      setDeleteOpen(true);
                    }}
                    onToggle={handleToggle}
                  />
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* Grid view */}
        <TabsContent value="grid">
          <AvailabilityGrid />
        </TabsContent>
      </Tabs>

      {/* Add dialog */}
      <AddConstraintDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSave={handleAdd}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={tc('delete')}
        description={t('deleteConfirm')}
        onConfirm={handleDelete}
      />
    </div>
  );
}
