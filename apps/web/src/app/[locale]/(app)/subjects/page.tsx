'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, Plus, Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ImportExportDialog } from '@/components/shared/ImportExportDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useSchoolData } from '@/contexts/SchoolDataContext';

interface Subject {
  id: string;
  name: string;
  shortName: string;
  color: string;
}

const PRESET_COLORS = [
  '#3B82F6', '#22C55E', '#8B5CF6', '#F97316',
  '#EC4899', '#14B8A6', '#A855F7', '#EAB308',
  '#06B6D4', '#EF4444', '#F472B6', '#FB923C',
];

const INITIAL_SUBJECTS: Subject[] = [];

const emptySubject: Omit<Subject, 'id'> = {
  name: '',
  shortName: '',
  color: PRESET_COLORS[0],
};

export default function SubjectsPage() {
  const t = useTranslations('subjects');
  const tc = useTranslations('common');

  const storeSubjects = useSchoolData((s) => s.subjects);

  const [subjects, setSubjects] = React.useState<Subject[]>(INITIAL_SUBJECTS);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Subject | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState(emptySubject);
  const [importExportOpen, setImportExportOpen] = React.useState(false);
  const [duplicateError, setDuplicateError] = React.useState('');

  // Sync from store
  React.useEffect(() => {
    setSubjects(
      storeSubjects.map((s) => ({
        id: s.id,
        name: s.name,
        shortName: s.shortName,
        color: s.color,
      }))
    );
  }, [storeSubjects]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptySubject);
    setDuplicateError('');
    setDialogOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setForm({ ...subject });
    setDuplicateError('');
    setDialogOpen(true);
  };

  const handleSave = () => {
    const isDuplicate = subjects.some(
      (s) =>
        (s.name.toLowerCase() === form.name.toLowerCase() ||
          s.shortName.toLowerCase() === form.shortName.toLowerCase()) &&
        (!editing || s.id !== editing.id)
    );
    if (isDuplicate) {
      setDuplicateError(tc('duplicateError'));
      return;
    }
    if (editing) {
      setSubjects((prev) =>
        prev.map((s) => (s.id === editing.id ? { ...form, id: editing.id } : s))
      );
    } else {
      setSubjects((prev) => [...prev, { ...form, id: crypto.randomUUID() }]);
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (deletingId) {
      setSubjects((prev) => prev.filter((s) => s.id !== deletingId));
      setDeletingId(null);
    }
  };

  const columns: Column<Subject>[] = [
    {
      key: 'color',
      header: t('color'),
      className: 'w-12',
      render: (item) => (
        <div
          className="size-5 rounded-full border border-black/10"
          style={{ backgroundColor: item.color }}
        />
      ),
    },
    { key: 'name', header: t('name'), sortable: true },
    { key: 'shortName', header: t('shortName'), sortable: true },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpen className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">{t('total')}: {subjects.length}</p>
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
            {t('addSubject')}
          </Button>
        </div>
      </div>

      {/* Table */}
      <DataTable<Subject>
        data={subjects}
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
            <div className="flex items-center gap-2">
              <div
                className="size-4 rounded-full border border-black/10"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-medium">{item.name}</span>
              <span className="text-muted-foreground">({item.shortName})</span>
            </div>
          </>
        )}
      />

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? t('editSubject') : t('addSubject')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label>{t('name')}</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('shortName')}</Label>
              <Input
                value={form.shortName}
                onChange={(e) => setForm({ ...form, shortName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('color')}</Label>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm({ ...form, color })}
                    className={`size-8 rounded-full border-2 transition-all ${
                      form.color === color
                        ? 'border-foreground scale-110'
                        : 'border-transparent hover:border-muted-foreground/50'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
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
            <Button onClick={handleSave} disabled={!form.name || !form.shortName}>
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

      <ImportExportDialog
        open={importExportOpen}
        onOpenChange={setImportExportOpen}
        defaultDataType="subjects"
      />
    </div>
  );
}
