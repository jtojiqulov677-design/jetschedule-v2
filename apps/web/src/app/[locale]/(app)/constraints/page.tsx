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

// Start with empty constraints — users add their own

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

  const [constraints, setConstraints] = React.useState<Constraint[]>([]);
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
