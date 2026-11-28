'use client';

import { useTranslations } from 'next-intl';
import { Settings } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { SchoolProfileTab } from '@/components/settings/SchoolProfileTab';
import { AcademicYearTab } from '@/components/settings/AcademicYearTab';
import { BellScheduleTab } from '@/components/settings/BellScheduleTab';

export default function SettingsPage() {
  const t = useTranslations('settings');
  const tNav = useTranslations('nav');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="h-8 w-8 text-indigo-600" />
        <h1 className="text-3xl font-bold">{tNav('settings')}</h1>
      </div>
      <Tabs defaultValue="school-profile">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="school-profile">{t('schoolProfile')}</TabsTrigger>
          <TabsTrigger value="academic-year">{t('academicYear')}</TabsTrigger>
          <TabsTrigger value="bell-schedule">{t('bellSchedule')}</TabsTrigger>
        </TabsList>
        <TabsContent value="school-profile">
          <SchoolProfileTab />
        </TabsContent>
        <TabsContent value="academic-year">
          <AcademicYearTab />
        </TabsContent>
        <TabsContent value="bell-schedule">
          <BellScheduleTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
