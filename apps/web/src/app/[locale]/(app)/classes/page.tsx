'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { School, Plus, Download, Upload } from 'lucide-react';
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

interface ClassItem {
  id: string;
  name: string;
  gradeLevel: number;
  language: string;
  capacity: number;
  classTeacher: string;
}

const INITIAL_CLASSES: ClassItem[] = [];

const emptyClass: Omit<ClassItem, 'id'> = {
  name: '',
  gradeLevel: 1,
  language: 'uz',
  capacity: 25,
  classTeacher: '',
};

export default function ClassesPage() {
  const t = useTranslations('classes');
  const tc = useTranslations('common');

  const storeClasses = useSchoolData((s) => s.classes);
  const storeTeachers = useSchoolData((s) => s.teachers);

  const [classes, setClasses] = React.useState<ClassItem[]>(INITIAL_CLASSES);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ClassItem | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState(emptyClass);
  const [importExportOpen, setImportExportOpen] = React.useState(false);
  const [duplicateError, setDuplicateError] = React.useState('');

  // Sync from store
  React.useEffect(() => {
    setClasses(
      storeClasses.map((c, i) => ({
        id: c.id,
        name: c.name,
        gradeLevel: c.gradeLevel,
        language: c.language,
        capacity: 25,
        classTeacher: storeTeachers[i % (storeTeachers.length || 1)]?.name ?? '',
      }))
    );
  }, [storeClasses, storeTeachers]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyClass);
    setDuplicateError('');
    setDialogOpen(true);
  };

  const openEdit = (cls: ClassItem) => {
    setEditing(cls);
    setForm({ ...cls });
    setDuplicateError('');
    setDialogOpen(true);
  };

  const handleSave = () => {
    const isDuplicate = classes.some(
      (c) =>
        c.name.toLowerCase() === form.name.toLowerCase() &&
        (!editing || c.id !== editing.id)
    );
    if (isDuplicate) {
      setDuplicateError(tc('duplicateError'));
      return;
    }
    if (editing) {
      setClasses((prev) =>
        prev.map((c) => (c.id === editing.id ? { ...form, id: editing.id } : c))
      );
    } else {
      setClasses((prev) => [...prev, { ...form, id: crypto.randomUUID() }]);
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (deletingId) {
      setClasses((prev) => prev.filter((c) => c.id !== deletingId));
      setDeletingId(null);
    }
  };

  const columns: Column<ClassItem>[] = [
    { key: 'name', header: t('name'), sortable: true },
    { key: 'gradeLevel', header: t('gradeLevel'), sortable: true },
    {
      key: 'language',
      header: 'Til',
      sortable: true,
      render: (item) => (
        <Badge variant={item.language === 'uz' ? 'default' : 'secondary'}>
          {item.language === 'uz' ? "O'zbek" : 'Rus'}
        </Badge>
      ),
    },
    { key: 'capacity', header: t('capacity'), sortable: true },
    { key: 'classTeacher', header: t('classTeacher'), sortable: true },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <School className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">{t('total')}: {classes.length}</p>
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
            {t('addClass')}
          </Button>
        </div>
      </div>

      {/* Table */}
      <DataTable<ClassItem>
        data={classes}
        columns={columns}
        searchKeys={['name', 'classTeacher']}
        onEdit={openEdit}
        onDelete={(item) => {
          setDeletingId(item.id);
          setDeleteOpen(true);
        }}
        getId={(item) => item.id}
        mobileCard={(item) => (
          <>
            <div className="flex items-center justify-between">
              <span className="font-medium text-lg">{item.name}</span>
              <div className="flex items-center gap-2">
                <Badge variant={item.language === 'uz' ? 'default' : 'secondary'}>
                  {item.language === 'uz' ? "O'zbek" : 'Rus'}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {t('gradeLevel')}: {item.gradeLevel}
                </span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              {t('classTeacher')}: {item.classTeacher}
            </div>
            <div className="text-sm text-muted-foreground">
              {t('capacity')}: {item.capacity}
            </div>
          </>
        )}
      />

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? t('editClass') : t('addClass')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label>{t('name')}</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="1A uz"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>{t('gradeLevel')}</Label>
                <Select
                  value={String(form.gradeLevel)}
                  onValueChange={(val) => setForm({ ...form, gradeLevel: Number(val) })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{String(form.gradeLevel)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => i).map((g) => (
                      <SelectItem key={g} value={String(g)}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Til</Label>
                <Select
                  value={form.language}
                  onValueChange={(val) => { if (val) setForm({ ...form, language: val }); }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{form.language === 'uz' ? "O'zbek" : 'Rus'}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="uz">O&apos;zbek</SelectItem>
                    <SelectItem value="rus">Rus</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t('capacity')}</Label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t('classTeacher')}</Label>
              <Select value={form.classTeacher} onValueChange={(v) => setForm({ ...form, classTeacher: v ?? '' })}>
                <SelectTrigger>
                  <SelectValue>{form.classTeacher || t('selectTeacher')}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {storeTeachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.name}>{teacher.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

      <ImportExportDialog
        open={importExportOpen}
        onOpenChange={setImportExportOpen}
        defaultDataType="classes"
      />
    </div>
  );
}
