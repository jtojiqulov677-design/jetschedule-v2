'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, ChevronDown, ChevronRight, CalendarDays } from 'lucide-react';

interface Term {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  terms: Term[];
}

const MOCK_YEARS: AcademicYear[] = [
  {
    id: '1',
    name: '2026-2027',
    startDate: '2026-09-01',
    endDate: '2027-05-25',
    isCurrent: true,
    terms: [
      { id: 't1', name: '1-chorak', startDate: '2026-09-01', endDate: '2026-10-31' },
      { id: 't2', name: '2-chorak', startDate: '2026-11-08', endDate: '2026-12-27' },
      { id: 't3', name: '3-chorak', startDate: '2027-01-12', endDate: '2027-03-21' },
      { id: 't4', name: '4-chorak', startDate: '2027-04-01', endDate: '2027-05-25' },
    ],
  },
];

export function AcademicYearTab() {
  const t = useTranslations('settings');

  const [years, setYears] = useState<AcademicYear[]>(MOCK_YEARS);
  const [expandedYear, setExpandedYear] = useState<string | null>('1');

  const toggleExpand = (id: string) => {
    setExpandedYear((prev) => (prev === id ? null : id));
  };

  const addYear = () => {
    const newYear: AcademicYear = {
      id: String(Date.now()),
      name: '2027-2028',
      startDate: '2027-09-01',
      endDate: '2028-05-25',
      isCurrent: false,
      terms: [],
    };
    setYears([...years, newYear]);
  };

  const addTerm = (yearId: string) => {
    setYears((prev) =>
      prev.map((y) =>
        y.id === yearId
          ? {
              ...y,
              terms: [
                ...y.terms,
                {
                  id: String(Date.now()),
                  name: `${y.terms.length + 1}-chorak`,
                  startDate: '',
                  endDate: '',
                },
              ],
            }
          : y
      )
    );
  };

  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('academicYear')}</h2>
        <Button size="sm" onClick={addYear}>
          <Plus className="mr-1.5 size-4" />
          {t('addYear')}
        </Button>
      </div>

      {years.map((year) => (
        <Card key={year.id}>
          <CardHeader
            className="cursor-pointer"
            onClick={() => toggleExpand(year.id)}
          >
            <div className="flex items-center gap-2">
              {expandedYear === year.id ? (
                <ChevronDown className="size-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="size-4 text-muted-foreground" />
              )}
              <CalendarDays className="size-4 text-muted-foreground" />
              <CardTitle>{year.name}</CardTitle>
              {year.isCurrent && (
                <Badge variant="default">{t('currentYear')}</Badge>
              )}
            </div>
            <CardDescription>
              {year.startDate} — {year.endDate}
            </CardDescription>
          </CardHeader>

          {expandedYear === year.id && (
            <CardContent>
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{t('yearName')}</Label>
                    <Input value={year.name} readOnly />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('startDate')}</Label>
                    <Input type="date" value={year.startDate} readOnly />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium">{t('terms')}</h3>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => addTerm(year.id)}
                    >
                      <Plus className="mr-1 size-3" />
                      {t('addTerm')}
                    </Button>
                  </div>

                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="px-3 py-2 text-left font-medium">
                            {t('termName')}
                          </th>
                          <th className="px-3 py-2 text-left font-medium">
                            {t('startDate')}
                          </th>
                          <th className="px-3 py-2 text-left font-medium">
                            {t('endDate')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {year.terms.map((term) => (
                          <tr key={term.id} className="border-b last:border-0">
                            <td className="px-3 py-2">{term.name}</td>
                            <td className="px-3 py-2">{term.startDate}</td>
                            <td className="px-3 py-2">{term.endDate}</td>
                          </tr>
                        ))}
                        {year.terms.length === 0 && (
                          <tr>
                            <td
                              colSpan={3}
                              className="px-3 py-4 text-center text-muted-foreground"
                            >
                              {t('addTerm')}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      ))}
    </div>
  );
}
