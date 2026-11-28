'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { DoorOpen, Plus, Download, Upload } from 'lucide-react';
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

type RoomType = 'classroom' | 'lab' | 'gym' | 'computer' | 'library' | 'assembly' | 'other' | 'it-lab';

interface Room {
  id: string;
  name: string;
  shortName: string;
  capacity: number;
  floor: number;
  roomType: RoomType;
  equipment: string;
}

const ROOM_TYPES: RoomType[] = ['classroom', 'lab', 'gym', 'computer', 'library', 'assembly', 'it-lab', 'other'];

const ROOM_TYPE_COLORS: Record<string, string> = {
  classroom: 'default',
  lab: 'secondary',
  gym: 'outline',
  computer: 'default',
  library: 'secondary',
  assembly: 'outline',
  'it-lab': 'default',
  other: 'outline',
};

const INITIAL_ROOMS: Room[] = [];

const emptyRoom: Omit<Room, 'id'> = {
  name: '',
  shortName: '',
  capacity: 30,
  floor: 1,
  roomType: 'classroom',
  equipment: '',
};

export default function RoomsPage() {
  const t = useTranslations('rooms');
  const tc = useTranslations('common');

  const storeRooms = useSchoolData((s) => s.rooms);

  const [rooms, setRooms] = React.useState<Room[]>(INITIAL_ROOMS);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Room | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState(emptyRoom);
  const [importExportOpen, setImportExportOpen] = React.useState(false);
  const [duplicateError, setDuplicateError] = React.useState('');

  // Sync from store
  React.useEffect(() => {
    setRooms(
      storeRooms.map((r) => ({
        id: r.id,
        name: r.name,
        shortName: r.shortName,
        capacity: r.type === 'gym' ? 50 : r.type === 'library' ? 40 : r.type === 'it-lab' ? 20 : 30,
        floor: r.shortName.startsWith('1') ? 1 : r.shortName.startsWith('2') ? 2 : 1,
        roomType: r.type as RoomType,
        equipment: r.type === 'gym' ? 'Sport jihozlari' : r.type === 'it-lab' ? '20 ta kompyuter, Proyektor' : r.type === 'library' ? 'Kitob javonlari, Kompyuterlar' : 'Doska, Proyektor',
      }))
    );
  }, [storeRooms]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyRoom);
    setDuplicateError('');
    setDialogOpen(true);
  };

  const openEdit = (room: Room) => {
    setEditing(room);
    setForm({ ...room });
    setDuplicateError('');
    setDialogOpen(true);
  };

  const handleSave = () => {
    const isDuplicate = rooms.some(
      (r) =>
        r.name.toLowerCase() === form.name.toLowerCase() &&
        (!editing || r.id !== editing.id)
    );
    if (isDuplicate) {
      setDuplicateError(tc('duplicateError'));
      return;
    }
    if (editing) {
      setRooms((prev) =>
        prev.map((r) => (r.id === editing.id ? { ...form, id: editing.id } : r))
      );
    } else {
      setRooms((prev) => [...prev, { ...form, id: crypto.randomUUID() }]);
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (deletingId) {
      setRooms((prev) => prev.filter((r) => r.id !== deletingId));
      setDeletingId(null);
    }
  };

  const columns: Column<Room>[] = [
    { key: 'name', header: t('name'), sortable: true },
    { key: 'capacity', header: t('capacity'), sortable: true },
    { key: 'floor', header: t('floor'), sortable: true },
    {
      key: 'roomType',
      header: t('roomType'),
      sortable: true,
      render: (item) => (
        <Badge variant={(ROOM_TYPE_COLORS[item.roomType] ?? 'outline') as 'default' | 'secondary' | 'outline'}>
          {t(item.roomType === 'it-lab' ? 'computer' : item.roomType)}
        </Badge>
      ),
    },
    {
      key: 'equipment',
      header: t('equipment'),
      render: (item) => (
        <span className="text-sm text-muted-foreground line-clamp-1">{item.equipment}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <DoorOpen className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">{t('total')}: {rooms.length}</p>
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
            {t('addRoom')}
          </Button>
        </div>
      </div>

      {/* Table */}
      <DataTable<Room>
        data={rooms}
        columns={columns}
        searchKeys={['name', 'shortName', 'equipment']}
        onEdit={openEdit}
        onDelete={(item) => {
          setDeletingId(item.id);
          setDeleteOpen(true);
        }}
        getId={(item) => item.id}
        mobileCard={(item) => (
          <>
            <div className="flex items-center justify-between">
              <span className="font-medium">{item.name}</span>
              <Badge variant={(ROOM_TYPE_COLORS[item.roomType] ?? 'outline') as 'default' | 'secondary' | 'outline'}>
                {t(item.roomType === 'it-lab' ? 'computer' : item.roomType)}
              </Badge>
            </div>
            <div className="text-sm text-muted-foreground">
              {t('floor')}: {item.floor} · {t('capacity')}: {item.capacity}
            </div>
            {item.equipment && (
              <div className="text-sm text-muted-foreground">{item.equipment}</div>
            )}
          </>
        )}
      />

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? t('editRoom') : t('addRoom')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3">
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
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>{t('capacity')}</Label>
                <Input
                  type="number"
                  min={1}
                  max={200}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('floor')}</Label>
                <Input
                  type="number"
                  min={0}
                  max={10}
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('roomType')}</Label>
                <Select
                  value={form.roomType}
                  onValueChange={(val) => setForm({ ...form, roomType: val as RoomType })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{t(form.roomType === 'it-lab' ? 'computer' : form.roomType)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ROOM_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(type === 'it-lab' ? 'computer' : type)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t('equipment')}</Label>
              <Input
                value={form.equipment}
                onChange={(e) => setForm({ ...form, equipment: e.target.value })}
                placeholder="Doska, Proyektor, ..."
              />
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
        defaultDataType="rooms"
      />
    </div>
  );
}
