'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Layers, Plus, Pencil, Trash2, X, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { findSubject, findTeacher } from '@/stores/useSchoolStore';

// ── Types ──────────────────────────────────────────────────
export interface LevelGroupLevel {
  name: string;
  teacherId: string;
}

export interface LevelGroup {
  id: string;
  subjectId: string;
  classIds: string[];
  hoursPerWeek: number;
  levels: LevelGroupLevel[];
}

// ── Mock data (4 pre-configured groups from ZAMIN PDF) ─────
const DEFAULT_LEVEL_GROUPS: LevelGroup[] = [
  {
    id: 'lg1',
    subjectId: 'zs4', // Ingliz tili/IELTS
    classIds: ['zc11', 'zc13', 'zc14'], // 5A uz + 6A uz + 7A uz
    hoursPerWeek: 4,
    levels: [
      { name: 'Yuqori', teacherId: 'zt11' },       // M.Shonazarova
      { name: "O'rta", teacherId: 'zt12' },         // A.Ahmadshayeva
      { name: "Boshlang'ich", teacherId: 'zt13' },  // D.Normamatov
    ],
  },
  {
    id: 'lg2',
    subjectId: 'zs4', // Ingliz tili/IELTS
    classIds: ['zc16', 'zc17'], // 8A uz + 9A uz
    hoursPerWeek: 4,
    levels: [
      { name: '1-guruh', teacherId: 'zt13' }, // D.Normamatov
      { name: '2-guruh', teacherId: 'zt14' }, // S.Djalilova
    ],
  },
  {
    id: 'lg3',
    subjectId: 'zs4', // Ingliz tili/IELTS
    classIds: ['zc12', 'zc15'], // 5A rus + 7A rus
    hoursPerWeek: 4,
    levels: [
      { name: '1-guruh', teacherId: 'zt11' }, // M.Shonazarova
      { name: '2-guruh', teacherId: 'zt14' }, // S.Djalilova
    ],
  },
  {
    id: 'lg4',
    subjectId: 'zs1', // Matematika/SAT
    classIds: ['zc20', 'zc22'], // 10A rus + 11A rus
    hoursPerWeek: 5,
    levels: [
      { name: 'Birlashtirilgan', teacherId: 'zt25' }, // M.Abidov
    ],
  },
];

// ── Empty form ──────────────────────────────────────────────
interface LevelGroupForm {
  subjectId: string;
  classIds: string[];
  hoursPerWeek: number;
  levels: LevelGroupLevel[];
}

const emptyForm: LevelGroupForm = {
  subjectId: '',
  classIds: [],
  hoursPerWeek: 4,
  levels: [
    { name: '', teacherId: '' },
    { name: '', teacherId: '' },
  ],
};

// ── Component ──────────────────────────────────────────────
export function LevelGroupConfig() {
  const t = useTranslations('curriculum');
  const tc = useTranslations('common');

  const storeSubjects = useSchoolData((s) => s.subjects);
  const storeTeachers = useSchoolData((s) => s.teachers);
  const storeClasses = useSchoolData((s) => s.classes);

  const [groups, setGroups] = React.useState<LevelGroup[]>([]);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LevelGroup | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<LevelGroupForm>(emptyForm);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (group: LevelGroup) => {
    setEditing(group);
    setForm({
      subjectId: group.subjectId,
      classIds: [...group.classIds],
      hoursPerWeek: group.hoursPerWeek,
      levels: group.levels.map((l) => ({ ...l })),
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (editing) {
      setGroups((prev) =>
        prev.map((g) =>
          g.id === editing.id ? { ...form, id: editing.id } : g
        )
      );
    } else {
      setGroups((prev) => [...prev, { ...form, id: `lg_${Date.now()}` }]);
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (!deletingId) return;
    setGroups((prev) => prev.filter((g) => g.id !== deletingId));
    setDeletingId(null);
  };

  // Form helpers
  const toggleClass = (classId: string) => {
    setForm((prev) => ({
      ...prev,
      classIds: prev.classIds.includes(classId)
        ? prev.classIds.filter((id) => id !== classId)
        : [...prev.classIds, classId],
    }));
  };

  const updateLevel = (index: number, field: keyof LevelGroupLevel, value: string) => {
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.map((l, i) =>
        i === index ? { ...l, [field]: value } : l
      ),
    }));
  };

  const addLevel = () => {
    setForm((prev) => ({
      ...prev,
      levels: [...prev.levels, { name: '', teacherId: '' }],
    }));
  };

  const removeLevel = (index: number) => {
    if (form.levels.length <= 2) return;
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.filter((_, i) => i !== index),
    }));
  };

  const isFormValid =
    form.subjectId &&
    form.classIds.length >= 1 &&
    form.levels.length >= 1 &&
    form.levels.every((l) => l.name && l.teacherId);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="size-5 text-violet-600" />
          <h2 className="text-lg font-semibold">{t('levelGroups')}</h2>
          <Badge variant="secondary" className="text-xs">
            {groups.length}
          </Badge>
        </div>
        <Button onClick={openAdd} size="sm">
          <Plus className="size-4 mr-1" />
          {t('addLevelGroup')}
        </Button>
      </div>

      {/* Group cards */}
      <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
        {groups.map((group) => {
          const subject = findSubject(storeSubjects, group.subjectId);
          const classNames = group.classIds
            .map((id) => storeClasses.find((c) => c.id === id)?.name)
            .filter(Boolean);

          return (
            <Card key={group.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1.5">
                    {/* Subject */}
                    <div className="flex items-center gap-2">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: subject?.color ?? '#94a3b8' }}
                      />
                      <CardTitle className="text-base">{subject?.name ?? '—'}</CardTitle>
                    </div>
                    {/* Combined classes */}
                    <div className="flex flex-wrap gap-1">
                      {classNames.map((name, idx) => (
                        <React.Fragment key={idx}>
                          {idx > 0 && (
                            <span className="text-xs text-muted-foreground self-center">+</span>
                          )}
                          <Badge variant="outline" className="text-xs">
                            {name}
                          </Badge>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEdit(group)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        setDeletingId(group.id);
                        setDeleteOpen(true);
                      }}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                {/* Hours + parallel info */}
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="secondary" className="text-xs">
                    {group.hoursPerWeek} {t('hoursPerWeek').toLowerCase()}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="text-xs bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
                  >
                    <Info className="size-3 mr-1" />
                    {t('parallelLessons', { count: group.levels.length })}
                  </Badge>
                </div>

                {/* Levels table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left py-1.5 font-medium text-xs">
                          {t('levelName')}
                        </th>
                        <th className="text-left py-1.5 font-medium text-xs">
                          {t('teachers')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.levels.map((level, idx) => {
                        const teacher = findTeacher(storeTeachers, level.teacherId);
                        return (
                          <tr
                            key={idx}
                            className="border-b last:border-b-0"
                          >
                            <td className="py-1.5">
                              <Badge
                                variant={
                                  idx === 0
                                    ? 'default'
                                    : idx === 1
                                      ? 'secondary'
                                      : 'outline'
                                }
                                className="text-xs"
                              >
                                {level.name}
                              </Badge>
                            </td>
                            <td className="py-1.5 text-sm">
                              {teacher?.name ?? '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? t('editLevelGroup') : t('addLevelGroup')}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Subject selector */}
            <div className="space-y-1.5">
              <Label>{t('selectSubject')}</Label>
              <Select
                value={form.subjectId}
                onValueChange={(val) => val && setForm({ ...form, subjectId: val })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {storeSubjects.find((s) => s.id === form.subjectId)?.name ??
                      t('selectSubject')}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {storeSubjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      <span
                        className="inline-block size-2.5 rounded-full mr-1.5"
                        style={{ backgroundColor: s.color }}
                      />
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Class multi-select (checkboxes) */}
            <div className="space-y-1.5">
              <Label>{t('selectClasses')}</Label>
              {form.classIds.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {form.classIds.map((cid) => {
                    const cls = storeClasses.find((c) => c.id === cid);
                    return (
                      <Badge key={cid} variant="secondary" className="gap-1 pr-1">
                        {cls?.name ?? cid}
                        <button
                          type="button"
                          className="ml-0.5 rounded-full hover:bg-black/10 p-0.5"
                          onClick={() => toggleClass(cid)}
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}
              <div className="max-h-36 overflow-y-auto border rounded-md p-2 space-y-1">
                {storeClasses.map((cls) => {
                  const checked = form.classIds.includes(cls.id);
                  return (
                    <label
                      key={cls.id}
                      className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 rounded px-1.5 py-1"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleClass(cls.id)}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm">
                        {cls.name}
                        <span className="text-xs text-muted-foreground ml-1">
                          ({(cls as { language?: string }).language ?? ''})
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Hours per week */}
            <div className="space-y-1.5">
              <Label>{t('hoursPerWeek')}</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={form.hoursPerWeek}
                onChange={(e) =>
                  setForm({ ...form, hoursPerWeek: Number(e.target.value) })
                }
              />
            </div>

            {/* Levels */}
            <div className="space-y-2">
              <Label>{t('levels')}</Label>
              {form.levels.map((level, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    className="flex-1"
                    placeholder={t('levelName')}
                    value={level.name}
                    onChange={(e) => updateLevel(idx, 'name', e.target.value)}
                  />
                  <Select
                    value={level.teacherId}
                    onValueChange={(val) =>
                      val && updateLevel(idx, 'teacherId', val)
                    }
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue>
                        {storeTeachers.find((te) => te.id === level.teacherId)
                          ?.name ?? t('selectTeacher')}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {storeTeachers.map((te) => (
                        <SelectItem key={te.id} value={te.id}>
                          {te.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.levels.length > 2 && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeLevel(idx)}
                    >
                      <X className="size-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={addLevel}
              >
                <Plus className="size-3.5 mr-1" />
                {t('addLevel')}
              </Button>
            </div>

            {/* Parallel schedule info */}
            <div className="rounded-md bg-violet-50 dark:bg-violet-900/20 border border-violet-200 dark:border-violet-800 p-3">
              <div className="flex items-center gap-2 text-sm text-violet-700 dark:text-violet-300">
                <Info className="size-4 shrink-0" />
                <span>{t('parallelSchedule')}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {tc('cancel')}
            </Button>
            <Button onClick={handleSave} disabled={!isFormValid}>
              {tc('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={tc('delete')}
        description={t('deleteLevelGroupConfirm')}
        onConfirm={handleDelete}
      />
    </div>
  );
}
