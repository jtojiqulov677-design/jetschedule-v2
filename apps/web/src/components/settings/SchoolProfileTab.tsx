'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Save } from 'lucide-react';
import { useSchoolData } from '@/contexts/SchoolDataContext';

const TIMEZONES = [
  'Asia/Tashkent',
  'Asia/Samarkand',
  'Europe/Moscow',
  'Asia/Almaty',
  'Asia/Bishkek',
  'UTC',
];

const WEEK_DAYS = [
  { key: 'mon', label: 'Dush' },
  { key: 'tue', label: 'Sesh' },
  { key: 'wed', label: 'Chor' },
  { key: 'thu', label: 'Pay' },
  { key: 'fri', label: 'Jum' },
  { key: 'sat', label: 'Shan' },
] as const;

export function SchoolProfileTab() {
  const t = useTranslations('settings');
  const tCommon = useTranslations('common');

  const schoolName = useSchoolData((s) => s.schoolName);

  const [form, setForm] = useState({
    name: schoolName || '',
    address: '',
    phone: '',
    email: '',
    timezone: 'Asia/Tashkent',
    weekDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
  });

  const toggleDay = (day: string) => {
    setForm((prev) => ({
      ...prev,
      weekDays: prev.weekDays.includes(day)
        ? prev.weekDays.filter((d) => d !== day)
        : [...prev.weekDays, day],
    }));
  };

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>{t('schoolProfile')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="school-name">{t('schoolName')}</Label>
            <Input
              id="school-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">{t('address')}</Label>
            <Input
              id="address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">{t('phone')}</Label>
            <Input
              id="phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">{t('email')}</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t('timezone')}</Label>
            <Select
              value={form.timezone}
              onValueChange={(val) => { if (val) setForm({ ...form, timezone: val }); }}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{form.timezone}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>{t('weekDays')}</Label>
            <div className="flex flex-wrap gap-2">
              {WEEK_DAYS.map((day) => (
                <Button
                  key={day.key}
                  type="button"
                  variant={form.weekDays.includes(day.key) ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleDay(day.key)}
                >
                  {day.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <Button>
            <Save className="mr-1.5 size-4" />
            {tCommon('save')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
