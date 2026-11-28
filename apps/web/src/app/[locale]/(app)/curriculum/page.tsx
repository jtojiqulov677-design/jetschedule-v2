'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  BookOpenCheck,
  Plus,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  Users,
  X,
} from 'lucide-react';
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
import {
  ZAMIN_SUBJECTS,
  ZAMIN_TEACHERS,
  ZAMIN_ROOMS,
  getZaminSubject,
  getZaminTeacher,
  getZaminRoom,
} from '@/data/zamin-school-data';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { findSubject, findTeacher, findRoom } from '@/stores/useSchoolStore';
import { ZAMIN_CURRICULUM } from '@/data/zamin-curriculum-data';
import { TeamTeachingConfig } from '@/components/curriculum/TeamTeachingConfig';
import { LevelGroupConfig } from '@/components/curriculum/LevelGroupConfig';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

// ── Types ──────────────────────────────────────────────────
interface CurriculumEntry {
  id: string;
  subjectId: string;
  teacherIds: string[];
  hoursPerWeek: number;
  lessonDuration: '1' | '2';
  preferredRoom: string;
  levelGroups?: LevelGroup[];
}

interface LevelGroup {
  id: string;
  label: string;
  teacherId: string;
  roomId: string;
  combinedClassIds: string[];
}

interface ClassData {
  id: string;
  name: string;
  grade: number;
  entries: CurriculumEntry[];
}

// ── Helpers ─────────────────────────────────────────────────
function totalHours(entries: CurriculumEntry[]) {
  return entries.reduce((sum, e) => sum + e.hoursPerWeek, 0);
}
function maxHoursForGrade(grade: number) {
  return grade >= 9 ? 36 : grade >= 5 ? 32 : 24;
}

// ── Empty form ──────────────────────────────────────────────
const emptyForm: Omit<CurriculumEntry, 'id'> = {
  subjectId: '',
  teacherIds: [],
  hoursPerWeek: 2,
  lessonDuration: '1',
  preferredRoom: '',
};

// ── Page ────────────────────────────────────────────────────
export default function CurriculumPage() {
  const t = useTranslations('curriculum');
  const tc = useTranslations('common');

  const storeSubjects = useSchoolData((s) => s.subjects);
  const storeTeachers = useSchoolData((s) => s.teachers);
  const storeRooms = useSchoolData((s) => s.rooms);
  const hasData = useSchoolData((s) => s._hasData);

  const [classes, setClasses] = React.useState<ClassData[]>(hasData ? (ZAMIN_CURRICULUM as ClassData[]) : []);
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({ zc2: true });

  // Dialog state
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [activeClassId, setActiveClassId] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<CurriculumEntry | null>(null);
  const [deletingEntry, setDeletingEntry] = React.useState<{ classId: string; entryId: string } | null>(null);
  const [form, setForm] = React.useState(emptyForm);

  const totalEntries = classes.reduce((sum, c) => sum + c.entries.length, 0);

  const toggleExpand = (classId: string) => {
    setExpanded((prev) => ({ ...prev, [classId]: !prev[classId] }));
  };

  const openAdd = (classId: string) => {
    setActiveClassId(classId);
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (classId: string, entry: CurriculumEntry) => {
    setActiveClassId(classId);
    setEditing(entry);
    setForm({
      subjectId: entry.subjectId,
      teacherIds: entry.teacherIds,
      hoursPerWeek: entry.hoursPerWeek,
      lessonDuration: entry.lessonDuration,
      preferredRoom: entry.preferredRoom,
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!activeClassId) return;
    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id !== activeClassId) return cls;
        if (editing) {
          return {
            ...cls,
            entries: cls.entries.map((e) =>
              e.id === editing.id ? { ...form, id: editing.id } : e
            ),
          };
        }
        return {
          ...cls,
          entries: [...cls.entries, { ...form, id: crypto.randomUUID() }],
        };
      })
    );
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (!deletingEntry) return;
    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id !== deletingEntry.classId) return cls;
        return {
          ...cls,
          entries: cls.entries.filter((e) => e.id !== deletingEntry.entryId),
        };
      })
    );
    setDeletingEntry(null);
  };

  // Multi-teacher helpers
  const addTeacher = (teacherId: string) => {
    if (!teacherId || form.teacherIds.includes(teacherId)) return;
    setForm({ ...form, teacherIds: [...form.teacherIds, teacherId] });
  };

  const removeTeacher = (teacherId: string) => {
    setForm({ ...form, teacherIds: form.teacherIds.filter((id) => id !== teacherId) });
  };

  const availableTeachers = (storeTeachers.length > 0 ? storeTeachers : ZAMIN_TEACHERS).filter(
    (te) => !form.teacherIds.includes(te.id)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpenCheck className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">
              {classes.length} sinflar · {totalEntries} {t('total')}
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="text-sm">
          {totalEntries} {t('total').toLowerCase()}
        </Badge>
      </div>

      {/* Tabs: Curriculum | Team Teaching | Level Groups */}
      <Tabs defaultValue="curriculum">
        <TabsList>
          <TabsTrigger value="curriculum">{t('curriculumTab')}</TabsTrigger>
          <TabsTrigger value="teamTeaching">{t('teamTeachingTab')}</TabsTrigger>
          <TabsTrigger value="levelGroups">{t('levelGroupsTab')}</TabsTrigger>
        </TabsList>

        <TabsContent value="curriculum">
          {/* Class cards grid */}
          <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2 mt-4">
        {classes.map((cls) => {
          const hours = totalHours(cls.entries);
          const maxH = maxHoursForGrade(cls.grade);
          const pct = Math.min((hours / maxH) * 100, 100);
          const isExpanded = !!expanded[cls.id];

          return (
            <Card key={cls.id}>
              {/* Card header – clickable to expand */}
              <CardHeader
                className="cursor-pointer select-none"
                onClick={() => toggleExpand(cls.id)}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg">{cls.name}</CardTitle>
                    <Badge variant="outline">{cls.grade}-sinf</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      {hours} {t('hours')} / {cls.entries.length} {t('subjects')}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="size-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="size-4 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-2 w-full">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span>
                      {t('filled')}: {hours}/{maxH} {t('hours')}
                    </span>
                    <span>{Math.round(pct)}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 90
                          ? 'bg-red-500'
                          : pct >= 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </CardHeader>

              {/* Expandable content */}
              {isExpanded && (
                <CardContent>
                  {/* Subjects table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-muted-foreground">
                          <th className="text-left py-2 font-medium">{t('selectSubject')}</th>
                          <th className="text-left py-2 font-medium hidden sm:table-cell">
                            {t('teachers')}
                          </th>
                          <th className="text-center py-2 font-medium">{t('hoursPerWeek')}</th>
                          <th className="text-left py-2 font-medium hidden md:table-cell">
                            {t('preferredRoom')}
                          </th>
                          <th className="text-right py-2 font-medium w-20" />
                        </tr>
                      </thead>
                      <tbody>
                        {cls.entries.map((entry) => {
                          const subject = getZaminSubject(entry.subjectId);
                          const isTeamTaught = entry.teacherIds.length > 1;
                          const teacherNames = entry.teacherIds.map(
                            (tid) => getZaminTeacher(tid)?.name ?? '—'
                          );
                          const room = getZaminRoom(entry.preferredRoom);
                          return (
                            <tr
                              key={entry.id}
                              className="border-b last:border-b-0 hover:bg-muted/50 transition-colors"
                            >
                              <td className="py-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="size-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: subject?.color ?? '#94a3b8' }}
                                  />
                                  <span className="font-medium">{subject?.name ?? '—'}</span>
                                  {isTeamTaught && (
                                    <Users className="size-3.5 text-indigo-500" />
                                  )}
                                </div>
                                {/* Mobile: show teacher below subject */}
                                <div className="text-xs text-muted-foreground sm:hidden">
                                  {teacherNames.join(', ')}
                                </div>
                              </td>
                              <td className="py-2 hidden sm:table-cell">
                                {isTeamTaught ? (
                                  <div className="flex flex-wrap gap-1">
                                    {teacherNames.map((name, idx) => (
                                      <Badge
                                        key={idx}
                                        variant={idx === 0 ? 'default' : 'secondary'}
                                        className="text-xs"
                                      >
                                        {name}
                                      </Badge>
                                    ))}
                                  </div>
                                ) : (
                                  <span>{teacherNames[0] ?? '—'}</span>
                                )}
                              </td>
                              <td className="py-2 text-center">
                                {entry.hoursPerWeek}
                              </td>
                              <td className="py-2 text-muted-foreground hidden md:table-cell">
                                {room?.name ?? '—'}
                              </td>
                              <td className="py-2">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEdit(cls.id, entry);
                                    }}
                                  >
                                    <Pencil className="size-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeletingEntry({ classId: cls.id, entryId: entry.id });
                                      setDeleteOpen(true);
                                    }}
                                  >
                                    <Trash2 className="size-3.5 text-destructive" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Add subject button */}
                  <Button
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() => openAdd(cls.id)}
                  >
                    <Plus className="size-4 mr-1" />
                    {t('addEntry')}
                  </Button>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
        </TabsContent>

        <TabsContent value="teamTeaching">
          <div className="mt-4">
            <TeamTeachingConfig />
          </div>
        </TabsContent>

        <TabsContent value="levelGroups">
          <div className="mt-4">
            <LevelGroupConfig />
          </div>
        </TabsContent>
      </Tabs>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? t('editEntry') : t('addEntry')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {/* Subject */}
            <div className="space-y-1.5">
              <Label>{t('selectSubject')}</Label>
              <Select
                value={form.subjectId}
                onValueChange={(val) => val && setForm({ ...form, subjectId: val })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{(storeSubjects.length > 0 ? storeSubjects : ZAMIN_SUBJECTS).find((s) => s.id === form.subjectId)?.name ?? t('selectSubject')}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(storeSubjects.length > 0 ? storeSubjects : ZAMIN_SUBJECTS).map((s) => (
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

            {/* Teachers (multi-select) */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                {t('teachers')}
                {form.teacherIds.length > 1 && (
                  <Badge variant="secondary" className="text-xs font-normal">
                    <Users className="size-3 mr-0.5" />
                    {t('teamTeaching')}
                  </Badge>
                )}
              </Label>

              {/* Selected teachers badges */}
              {form.teacherIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {form.teacherIds.map((tid, idx) => {
                    const teacher = getZaminTeacher(tid);
                    return (
                      <Badge
                        key={tid}
                        variant={idx === 0 ? 'default' : 'secondary'}
                        className="gap-1 pr-1"
                      >
                        {idx === 0 && (
                          <span className="text-xs opacity-70">{t('primaryTeacher').charAt(0)}.</span>
                        )}
                        {teacher?.name ?? tid}
                        <button
                          type="button"
                          className="ml-0.5 rounded-full hover:bg-black/10 p-0.5"
                          onClick={() => removeTeacher(tid)}
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}

              {/* Add teacher dropdown */}
              <Select
                value=""
                onValueChange={(val) => val && addTeacher(val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{t('addTeacher')}...</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {availableTeachers.map((te) => (
                    <SelectItem key={te.id} value={te.id}>
                      {te.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Hours + Duration row */}
            <div className="grid grid-cols-2 gap-3">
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
              <div className="space-y-1.5">
                <Label>{t('lessonDuration')}</Label>
                <Select
                  value={form.lessonDuration}
                  onValueChange={(val) =>
                    setForm({ ...form, lessonDuration: val as '1' | '2' })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{form.lessonDuration === '1' ? t('singlePeriod') : t('doublePeriod')}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">{t('singlePeriod')}</SelectItem>
                    <SelectItem value="2">{t('doublePeriod')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Preferred room */}
            <div className="space-y-1.5">
              <Label>{t('preferredRoom')}</Label>
              <Select
                value={form.preferredRoom || '__none__'}
                onValueChange={(val) =>
                  setForm({ ...form, preferredRoom: !val || val === '__none__' ? '' : val })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{form.preferredRoom ? ((storeRooms.length > 0 ? storeRooms : ZAMIN_ROOMS).find((r) => r.id === form.preferredRoom)?.name ?? '—') : t('preferredRoom')}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {(storeRooms.length > 0 ? storeRooms : ZAMIN_ROOMS).map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {tc('cancel')}
            </Button>
            <Button
              onClick={handleSave}
              disabled={!form.subjectId || form.teacherIds.length === 0}
            >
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
        description={t('deleteConfirm')}
        onConfirm={handleDelete}
      />
    </div>
  );
}
