'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Bell } from 'lucide-react';
import { useSchoolData } from '@/contexts/SchoolDataContext';

type PeriodType = 'lesson' | 'break' | 'lunch';

interface Period {
  id: string;
  order: number;
  label: string;
  startTime: string;
  endTime: string;
  type: PeriodType;
}

interface BellSchedule {
  id: string;
  name: string;
  isDefault: boolean;
  periods: Period[];
}

const DEFAULT_SCHEDULE: BellSchedule[] = [];

const TYPE_STYLES: Record<PeriodType, string> = {
  lesson: 'bg-background',
  break: 'bg-blue-50 dark:bg-blue-950/30',
  lunch: 'bg-orange-50 dark:bg-orange-950/30',
};

const TYPE_BADGE_VARIANT: Record<PeriodType, 'default' | 'secondary' | 'outline'> = {
  lesson: 'outline',
  break: 'secondary',
  lunch: 'default',
};

export function BellScheduleTab() {
  const t = useTranslations('settings');

  const storeBell = useSchoolData((s) => s.bellSchedule);

  const [schedules, setSchedules] = useState<BellSchedule[]>(() => {
    if (storeBell.length > 0) {
      return [{
        id: '1',
        name: 'Asosiy jadval',
        isDefault: true,
        periods: storeBell.map((p) => ({
          id: p.id,
          order: p.order,
          label: p.label,
          startTime: p.startTime,
          endTime: p.endTime,
          type: p.type as PeriodType,
        })),
      }];
    }
    return DEFAULT_SCHEDULE;
  });

  const addSchedule = () => {
    const newSchedule: BellSchedule = {
      id: String(Date.now()),
      name: `${t('scheduleName')} ${schedules.length + 1}`,
      isDefault: false,
      periods: [],
    };
    setSchedules([...schedules, newSchedule]);
  };

  const addPeriod = (scheduleId: string) => {
    setSchedules((prev) =>
      prev.map((s) =>
        s.id === scheduleId
          ? {
              ...s,
              periods: [
                ...s.periods,
                {
                  id: String(Date.now()),
                  order: s.periods.length + 1,
                  label: '',
                  startTime: '',
                  endTime: '',
                  type: 'lesson' as PeriodType,
                },
              ],
            }
          : s
      )
    );
  };

  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('bellSchedule')}</h2>
        <Button size="sm" onClick={addSchedule}>
          <Plus className="mr-1.5 size-4" />
          {t('addSchedule')}
        </Button>
      </div>

      {schedules.map((schedule) => (
        <Card key={schedule.id}>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-muted-foreground" />
              <CardTitle>{schedule.name}</CardTitle>
              {schedule.isDefault && (
                <Badge variant="default">{t('defaultSchedule')}</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="w-16 px-3 py-2 text-left font-medium">
                      {t('order')}
                    </th>
                    <th className="px-3 py-2 text-left font-medium">
                      {t('periodLabel')}
                    </th>
                    <th className="px-3 py-2 text-left font-medium">
                      {t('startTime')}
                    </th>
                    <th className="px-3 py-2 text-left font-medium">
                      {t('endTime')}
                    </th>
                    <th className="px-3 py-2 text-left font-medium">
                      {t('periodType')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.periods.map((period) => (
                    <tr
                      key={period.id}
                      className={`border-b last:border-0 ${TYPE_STYLES[period.type]}`}
                    >
                      <td className="px-3 py-2 text-center font-mono text-muted-foreground">
                        {period.order}
                      </td>
                      <td className="px-3 py-2 font-medium">{period.label}</td>
                      <td className="px-3 py-2 font-mono">{period.startTime}</td>
                      <td className="px-3 py-2 font-mono">{period.endTime}</td>
                      <td className="px-3 py-2">
                        <Badge variant={TYPE_BADGE_VARIANT[period.type]}>
                          {t(period.type)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {schedule.periods.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-4 text-center text-muted-foreground"
                      >
                        {t('addPeriod')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() => addPeriod(schedule.id)}
              >
                <Plus className="mr-1 size-3" />
                {t('addPeriod')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
