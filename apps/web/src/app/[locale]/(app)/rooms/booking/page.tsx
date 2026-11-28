'use client';

import * as React from 'react';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { DoorOpen, Plus, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';

interface Booking {
  id: string;
  roomId: string;
  roomName: string;
  title: string;
  description: string;
  date: string;
  startHour: number;
  endHour: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  bookedBy: string;
}

const MOCK_ROOMS = [
  { id: 'r1', name: '101 - Sinf xona', type: 'classroom' },
  { id: 'r2', name: '102 - Kompyuter xona', type: 'computer' },
  { id: 'r3', name: '103 - Laboratoriya', type: 'lab' },
  { id: 'r4', name: '104 - Sport zal', type: 'gym' },
  { id: 'r5', name: '105 - Kutubxona', type: 'library' },
];

const HOURS = Array.from({ length: 10 }, (_, i) => i + 8); // 8:00 - 17:00

const MOCK_BOOKINGS: Booking[] = [
  {
    id: 'b1',
    roomId: 'r1',
    roomName: '101 - Sinf xona',
    title: 'Matematika olimpiadasi',
    description: 'Maktab ichki olimpiadasi',
    date: '2026-11-27',
    startHour: 9,
    endHour: 11,
    status: 'confirmed',
    bookedBy: 'Karimov A.',
  },
  {
    id: 'b2',
    roomId: 'r2',
    roomName: '102 - Kompyuter xona',
    title: 'Informatika darsi',
    description: "Qo'shimcha dars",
    date: '2026-11-27',
    startHour: 13,
    endHour: 15,
    status: 'pending',
    bookedBy: 'Rahimova S.',
  },
  {
    id: 'b3',
    roomId: 'r4',
    roomName: '104 - Sport zal',
    title: "Voleybol musobaqasi",
    description: "Sinflar o'rtasida musobaqa",
    date: '2026-11-27',
    startHour: 10,
    endHour: 12,
    status: 'confirmed',
    bookedBy: 'Toshmatov B.',
  },
];

function getStatusColor(status: string) {
  if (status === 'confirmed') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  if (status === 'pending') return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
  return 'bg-red-500/20 text-red-400 border-red-500/30';
}

function getBookingBg(status: string) {
  if (status === 'confirmed') return 'bg-emerald-600/80 border-emerald-500';
  if (status === 'pending') return 'bg-amber-600/80 border-amber-500';
  return 'bg-red-600/80 border-red-500';
}

export default function RoomBookingPage() {
  const t = useTranslations('booking');
  const tc = useTranslations('common');
  const [bookings, setBookings] = useState<Booking[]>(MOCK_BOOKINGS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('2026-11-27');
  const [form, setForm] = useState({
    roomId: '',
    title: '',
    description: '',
    startHour: '9',
    endHour: '10',
  });

  const todayBookings = bookings.filter((b) => b.date === selectedDate);

  function getBookingForCell(roomId: string, hour: number) {
    return todayBookings.find(
      (b) => b.roomId === roomId && hour >= b.startHour && hour < b.endHour
    );
  }

  function isBookingStart(roomId: string, hour: number) {
    return todayBookings.some((b) => b.roomId === roomId && b.startHour === hour);
  }

  function handleSubmit() {
    const room = MOCK_ROOMS.find((r) => r.id === form.roomId);
    if (!room) return;
    const newBooking: Booking = {
      id: `b${Date.now()}`,
      roomId: form.roomId,
      roomName: room.name,
      title: form.title,
      description: form.description,
      date: selectedDate,
      startHour: parseInt(form.startHour),
      endHour: parseInt(form.endHour),
      status: 'pending',
      bookedBy: 'Siz',
    };
    setBookings([...bookings, newBooking]);
    setDialogOpen(false);
    setForm({ roomId: '', title: '', description: '', startHour: '9', endHour: '10' });
  }

  function changeDate(offset: number) {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + offset);
    setSelectedDate(d.toISOString().split('T')[0]);
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <DoorOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-muted-foreground text-sm">{t('bookRoom')}</p>
          </div>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          {t('bookRoom')}
        </Button>
      </div>

      {/* Date navigation */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => changeDate(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-48"
        />
        <Button variant="outline" size="icon" onClick={() => changeDate(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Calendar Grid: rooms as rows, hours as columns */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left p-3 font-medium text-sm w-48 sticky left-0 bg-card z-10">
                  {t('room')}
                </th>
                {HOURS.map((h) => (
                  <th key={h} className="p-2 text-center font-medium text-sm min-w-[80px]">
                    {String(h).padStart(2, '0')}:00
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MOCK_ROOMS.map((room) => (
                <tr key={room.id} className="border-b hover:bg-muted/30">
                  <td className="p-3 font-medium text-sm sticky left-0 bg-card z-10">
                    {room.name}
                  </td>
                  {HOURS.map((hour) => {
                    const booking = getBookingForCell(room.id, hour);
                    const isStart = isBookingStart(room.id, hour);

                    if (booking && !isStart) {
                      // Part of a multi-hour booking, skip rendering
                      return null;
                    }

                    if (booking && isStart) {
                      const span = booking.endHour - booking.startHour;
                      return (
                        <td
                          key={hour}
                          colSpan={span}
                          className="p-1"
                        >
                          <div
                            className={`rounded-md border px-2 py-1 text-xs text-white cursor-pointer truncate ${getBookingBg(booking.status)}`}
                            title={`${booking.title} (${booking.bookedBy})`}
                          >
                            <div className="font-medium truncate">{booking.title}</div>
                            <div className="opacity-80 truncate">{booking.bookedBy}</div>
                          </div>
                        </td>
                      );
                    }

                    return (
                      <td key={hour} className="p-1">
                        <div className="h-10 rounded-md bg-muted/30 border border-dashed border-muted-foreground/20 flex items-center justify-center">
                          <span className="text-[10px] text-muted-foreground/40">{t('available')}</span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* My Bookings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5" />
            {t('myBookings')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between p-3 rounded-lg border bg-card"
              >
                <div className="space-y-1">
                  <div className="font-medium">{b.title}</div>
                  <div className="text-sm text-muted-foreground">
                    {b.roomName} · {b.date} · {String(b.startHour).padStart(2, '0')}:00 -{' '}
                    {String(b.endHour).padStart(2, '0')}:00
                  </div>
                </div>
                <Badge variant="outline" className={getStatusColor(b.status)}>
                  {t(b.status)}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Booking Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('bookRoom')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{t('room')}</Label>
              <Select value={form.roomId} onValueChange={(v) => v && setForm({ ...form, roomId: v })}>
                <SelectTrigger>
                  <SelectValue>{MOCK_ROOMS.find((r) => r.id === form.roomId)?.name ?? t('room')}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {MOCK_ROOMS.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t('title')}</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <Label>{t('description')}</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t('startTime')}</Label>
                <Select
                  value={form.startHour}
                  onValueChange={(v) => v && setForm({ ...form, startHour: v })}
                >
                  <SelectTrigger>
                    <SelectValue>{form.startHour.padStart(2, '0')}:00</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {String(h).padStart(2, '0')}:00
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t('endTime')}</Label>
                <Select
                  value={form.endHour}
                  onValueChange={(v) => v && setForm({ ...form, endHour: v })}
                >
                  <SelectTrigger>
                    <SelectValue>{form.endHour.padStart(2, '0')}:00</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={String(h)}>
                        {String(h).padStart(2, '0')}:00
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {tc('cancel')}
            </Button>
            <Button onClick={handleSubmit}>{tc('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
