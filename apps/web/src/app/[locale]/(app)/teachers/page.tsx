'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Users, Plus, Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ImportExportDialog } from '@/components/shared/ImportExportDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import { DataTable, type Column } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { findSubject } from '@/contexts/SchoolDataContext';

interface Teacher {
  id: string;
  name: string;
  shortName: string;
  subjects: string[];
  phone: string;
  email: string;
  employmentType: 'fullTime' | 'partTime';
  maxHoursDay: number;
  maxHoursWeek: number;
}

const emptyTeacher: Omit<Teacher, 'id'> = {
  name: '',
  shortName: '',
  subjects: [],
  phone: '',
  email: '',
  employmentType: 'fullTime',
  maxHoursDay: 6,
  maxHoursWeek: 30,
};

export default function TeachersPage() {
  const t = useTranslations('teachers');
  const tc = useTranslations('common');

  const storeTeachers = useSchoolData((s) => s.teachers);
  const storeSubjects = useSchoolData((s) => s.subjects);

  const [teachers, setTeachers] = React.useState<Teacher[]>([]);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Teacher | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState(emptyTeacher);
  const [importExportOpen, setImportExportOpen] = React.useState(false);
  const [duplicateError, setDuplicateError] = React.useState('');

  // Sync from store
  React.useEffect(() => {
    setTeachers(
      storeTeachers.map((t) => ({
        id: t.id,
        name: t.name,
        shortName: t.shortName,
        subjects: t.subjects,
        phone: '',
        email: '',
        employmentType: 'fullTime' as const,
        maxHoursDay: 6,
        maxHoursWeek: 30,
      }))
    );
  }, [storeTeachers]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyTeacher);
    setDuplicateError('');
    setDialogOpen(true);
  };

  const openEdit = (teacher: Teacher) => {
    setEditing(teacher);
    setForm({ ...teacher });
    setDuplicateError('');
    setDialogOpen(true);
  };

  const handleSave = () => {
    const isDuplicate = teachers.some(
      (t) =>
        t.name.toLowerCase() === form.name.toLowerCase() &&
        (!editing || t.id !== editing.id)
    );
    if (isDuplicate) {
      setDuplicateError(tc('duplicateError'));
      return;
    }
    if (editing) {
      setTeachers((prev) =>
        prev.map((t) => (t.id === editing.id ? { ...form, id: editing.id } : t))
      );
    } else {
      setTeachers((prev) => [...prev, { ...form, id: crypto.randomUUID() }]);
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (deletingId) {
      setTeachers((prev) => prev.filter((t) => t.id !== deletingId));
      setDeletingId(null);
    }
  };

  const columns: Column<Teacher>[] = [
    { key: 'name', header: t('fullName'), sortable: true },
    { key: 'shortName', header: t('shortName'), sortable: true },
    {
      key: 'subjects',
      header: t('subjects'),
      render: (item) => (
        <div className="flex flex-wrap gap-1 max-w-xs">
          {item.subjects.slice(0, 3).map((sid) => {
            const sub = findSubject(storeSubjects, sid);
            return sub ? (
              <Badge key={sid} variant="secondary" className="text-xs">
                {sub.shortName}
              </Badge>
            ) : null;
          })}
          {item.subjects.length > 3 && (
            <Badge variant="outline" className="text-xs">+{item.subjects.length - 3}</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'employmentType',
      header: t('employmentType'),
      sortable: true,
      render: (item) => (
        <Badge variant={item.employmentType === 'fullTime' ? 'default' : 'secondary'}>
          {t(item.employmentType)}
        </Badge>
      ),
    },
    {
      key: 'maxHoursWeek',
      header: t('maxHoursWeek'),
      sortable: true,
      render: (item) => (
        <span className="tabular-nums">{item.maxHoursDay}h/{item.maxHoursWeek}h</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Users className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">{t('total')}: {teachers.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setImportExportOpen(true)}>
            <Download className="size-4 mr-1" />
            <Upload className="size-4 mr-1" />
            {tc('import')}/{tc('export')}
          </Button>
          <Button onClick={openAdd}>
            <Plus className="size-4 mr-1" />
            {t('addTeacher')}
          </Button>
        </div>
      </div>

      {/* Table */}
      <DataTable<Teacher>
        data={teachers}
        columns={columns}
        searchKeys={['name', 'shortName']}
        onEdit={openEdit}
        onDelete={(item) => {
          setDeletingId(item.id);
          setDeleteOpen(true);
        }}
        getId={(item) => item.id}
        mobileCard={(item) => (
          <>
            <div className="font-medium">{item.name}</div>
            <div className="text-sm text-muted-foreground">{item.shortName}</div>
            <div className="flex flex-wrap gap-1 mt-1">
              {item.subjects.slice(0, 3).map((sid) => {
                const sub = findSubject(storeSubjects, sid);
                return sub ? (
                  <Badge key={sid} variant="secondary" className="text-xs">{sub.shortName}</Badge>
                ) : null;
              })}
            </div>
            <Badge variant={item.employmentType === 'fullTime' ? 'default' : 'secondary'}>
              {t(item.employmentType)}
            </Badge>
          </>
        )}
      />

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? t('editTeacher') : t('addTeacher')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t('firstName')}</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('lastName')}</Label>
                <Input
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t('employmentType')}</Label>
              <Select
                value={form.employmentType}
                onValueChange={(val) =>
                  setForm({ ...form, employmentType: val as 'fullTime' | 'partTime' })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{t(form.employmentType)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fullTime">{t('fullTime')}</SelectItem>
                  <SelectItem value="partTime">{t('partTime')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t('maxHoursDay')}</Label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={form.maxHoursDay}
                  onChange={(e) => setForm({ ...form, maxHoursDay: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('maxHoursWeek')}</Label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={form.maxHoursWeek}
                  onChange={(e) => setForm({ ...form, maxHoursWeek: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
          {duplicateError && (
            <p className="text-sm text-destructive font-medium">{duplicateError}</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {tc('cancel')}
            </Button>
            <Button onClick={handleSave} disabled={!form.name}>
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

      {/* Import/Export Dialog */}
      <ImportExportDialog
        open={importExportOpen}
        onOpenChange={setImportExportOpen}
        defaultDataType="teachers"
      />
    </div>
  );
}
