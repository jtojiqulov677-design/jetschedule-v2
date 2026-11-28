'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import {
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  GraduationCap,
  Map,
  Users,
  Star,
} from 'lucide-react';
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
import { ScrollArea } from '@/components/ui/scroll-area';

interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  eventType: 'holiday' | 'exam' | 'excursion' | 'meeting';
  startDate: string;
  endDate: string;
  affectsTimetable: boolean;
}

const EVENT_TYPE_CONFIG: Record<string, { icon: React.ElementType; color: string; dotColor: string }> = {
  holiday: { icon: Star, color: 'bg-amber-500/20 text-amber-400 border-amber-500/30', dotColor: 'bg-amber-500' },
  exam: { icon: GraduationCap, color: 'bg-red-500/20 text-red-400 border-red-500/30', dotColor: 'bg-red-500' },
  excursion: { icon: Map, color: 'bg-sky-500/20 text-sky-400 border-sky-500/30', dotColor: 'bg-sky-500' },
  meeting: { icon: Users, color: 'bg-violet-500/20 text-violet-400 border-violet-500/30', dotColor: 'bg-violet-500' },
};

const MOCK_EVENTS: SchoolEvent[] = [
  {
    id: 'e1',
    title: "Mustaqillik bayrami",
    description: "O'zbekiston Mustaqillik kuni",
    eventType: 'holiday',
    startDate: '2026-12-01',
    endDate: '2026-12-01',
    affectsTimetable: true,
  },
  {
    id: 'e2',
    title: "Chorak imtihonlari",
    description: 'Barcha sinflar uchun yakuniy imtihonlar',
    eventType: 'exam',
    startDate: '2026-12-15',
    endDate: '2026-12-20',
    affectsTimetable: true,
  },
  {
    id: 'e3',
    title: "Muzeyga ekskursiya",
    description: "Tarix muzeyi - 7-sinflar",
    eventType: 'excursion',
    startDate: '2026-12-05',
    endDate: '2026-12-05',
    affectsTimetable: false,
  },
  {
    id: 'e4',
    title: "Ota-onalar yig'ilishi",
    description: "2-chorak yakunlari bo'yicha yig'ilish",
    eventType: 'meeting',
    startDate: '2026-12-10',
    endDate: '2026-12-10',
    affectsTimetable: false,
  },
  {
    id: 'e5',
    title: "Yangi yil bayrami",
    description: 'Maktab yangi yil konserti',
    eventType: 'holiday',
    startDate: '2026-12-28',
    endDate: '2026-12-31',
    affectsTimetable: true,
  },
  {
    id: 'e6',
    title: "O'qituvchilar kengashi",
    description: "Pedagogik kengash yig'ilishi",
    eventType: 'meeting',
    startDate: '2026-12-08',
    endDate: '2026-12-08',
    affectsTimetable: false,
  },
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  // Convert from Sunday=0 to Monday=0
  return day === 0 ? 6 : day - 1;
}

export default function EventsPage() {
  const t = useTranslations('events');
  const tc = useTranslations('common');
  const td = useTranslations('days');
  const [events, setEvents] = useState<SchoolEvent[]>(MOCK_EVENTS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(11); // December (0-indexed)
  const [currentYear, setCurrentYear] = useState(2026);
  const [form, setForm] = useState({
    title: '',
    description: '',
    eventType: 'holiday' as SchoolEvent['eventType'],
    startDate: '',
    endDate: '',
    affectsTimetable: false,
  });

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
  const dayNames = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
  const monthNames = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr',
  ];

  const calendarDays = useMemo(() => {
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(d);
    }
    return days;
  }, [firstDay, daysInMonth]);

  function getEventsForDay(day: number) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter((e) => {
      return dateStr >= e.startDate && dateStr <= e.endDate;
    });
  }

  function changeMonth(offset: number) {
    let newMonth = currentMonth + offset;
    let newYear = currentYear;
    if (newMonth < 0) {
      newMonth = 11;
      newYear--;
    } else if (newMonth > 11) {
      newMonth = 0;
      newYear++;
    }
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  }

  function handleSubmit() {
    const newEvent: SchoolEvent = {
      id: `e${Date.now()}`,
      title: form.title,
      description: form.description,
      eventType: form.eventType,
      startDate: form.startDate,
      endDate: form.endDate || form.startDate,
      affectsTimetable: form.affectsTimetable,
    };
    setEvents([...events, newEvent]);
    setDialogOpen(false);
    setForm({
      title: '',
      description: '',
      eventType: 'holiday',
      startDate: '',
      endDate: '',
      affectsTimetable: false,
    });
  }

  // Upcoming events sorted by start date
  const upcomingEvents = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return [...events]
      .filter((e) => e.endDate >= today)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [events]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600 text-white">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-muted-foreground text-sm">{t('calendar')}</p>
          </div>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          {t('addEvent')}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <CardTitle className="text-lg">
                  {monthNames[currentMonth]} {currentYear}
                </CardTitle>
                <Button variant="outline" size="icon" onClick={() => changeMonth(1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Day headers */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {dayNames.map((d) => (
                  <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">
                    {td(d).slice(0, 3)}
                  </div>
                ))}
              </div>
              {/* Day cells */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="h-20 rounded-lg" />;
                  }
                  const dayEvents = getEventsForDay(day);
                  const isToday =
                    day === new Date().getDate() &&
                    currentMonth === new Date().getMonth() &&
                    currentYear === new Date().getFullYear();

                  return (
                    <div
                      key={day}
                      className={`h-20 rounded-lg border p-1 transition-colors hover:bg-muted/30 ${
                        isToday ? 'border-indigo-500 bg-indigo-500/10' : 'border-border/50'
                      }`}
                    >
                      <div className={`text-xs font-medium ${isToday ? 'text-indigo-400' : 'text-muted-foreground'}`}>
                        {day}
                      </div>
                      <div className="flex flex-wrap gap-0.5 mt-1">
                        {dayEvents.map((ev) => {
                          const config = EVENT_TYPE_CONFIG[ev.eventType];
                          return (
                            <div
                              key={ev.id}
                              className={`w-2 h-2 rounded-full ${config?.dotColor ?? 'bg-gray-500'}`}
                              title={ev.title}
                            />
                          );
                        })}
                      </div>
                      {dayEvents.length > 0 && (
                        <div className="mt-0.5">
                          <div className="text-[9px] leading-tight truncate text-muted-foreground">
                            {dayEvents[0].title}
                          </div>
                          {dayEvents.length > 1 && (
                            <div className="text-[9px] text-muted-foreground/60">
                              +{dayEvents.length - 1}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t">
                {Object.entries(EVENT_TYPE_CONFIG).map(([key, cfg]) => (
                  <div key={key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <div className={`w-2.5 h-2.5 rounded-full ${cfg.dotColor}`} />
                    {t(key as 'holiday' | 'exam' | 'excursion' | 'meeting')}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Events Sidebar */}
        <div className="lg:col-span-1">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                {t('upcoming')}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                <div className="space-y-3 p-4 pt-0">
                  {upcomingEvents.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      {t('noEvents')}
                    </p>
                  )}
                  {upcomingEvents.map((ev) => {
                    const config = EVENT_TYPE_CONFIG[ev.eventType];
                    const Icon = config?.icon ?? Star;
                    return (
                      <div key={ev.id} className="p-3 rounded-lg border bg-card space-y-2">
                        <div className="flex items-start gap-2">
                          <div className={`p-1.5 rounded-md ${config?.color ?? ''}`}>
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm truncate">{ev.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {ev.startDate === ev.endDate
                                ? ev.startDate
                                : `${ev.startDate} — ${ev.endDate}`}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1.5 flex-wrap">
                          <Badge variant="outline" className={config?.color ?? ''}>
                            {t(ev.eventType)}
                          </Badge>
                          {ev.affectsTimetable && (
                            <Badge variant="outline" className="bg-orange-500/20 text-orange-400 border-orange-500/30">
                              {t('affectsTimetable')}
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Event Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('addEvent')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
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
            <div>
              <Label>{t('eventType')}</Label>
              <Select
                value={form.eventType}
                onValueChange={(v) =>
                  setForm({ ...form, eventType: v as SchoolEvent['eventType'] })
                }
              >
                <SelectTrigger>
                  <SelectValue>{t(form.eventType)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="holiday">{t('holiday')}</SelectItem>
                  <SelectItem value="exam">{t('exam')}</SelectItem>
                  <SelectItem value="excursion">{t('excursion')}</SelectItem>
                  <SelectItem value="meeting">{t('meeting')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t('startDate')}</Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label>{t('endDate')}</Label>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="affectsTimetable"
                checked={form.affectsTimetable}
                onChange={(e) => setForm({ ...form, affectsTimetable: e.target.checked })}
                className="rounded border-gray-300"
              />
              <Label htmlFor="affectsTimetable">{t('affectsTimetable')}</Label>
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
