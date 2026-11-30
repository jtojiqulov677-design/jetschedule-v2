'use client';

import { useTranslations } from 'next-intl';
import { Settings } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { SchoolProfileTab } from '@/components/settings/SchoolProfileTab';
import { BellScheduleTab } from '@/components/settings/BellScheduleTab';
import { PrintFormatTab } from '@/components/settings/PrintFormatTab';
import { SecurityTab } from '@/components/settings/SecurityTab';
import { DataTransferTab } from '@/components/settings/DataTransferTab';

export default function SettingsPage() {
  const t = useTranslations('settings');
  const tNav = useTranslations('nav');
  const tj = useTranslations('jet');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="h-8 w-8 text-indigo-600" />
        <h1 className="text-3xl font-bold">{tNav('settings')}</h1>
      </div>
      <Tabs defaultValue="school-profile">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="school-profile">{t('schoolProfile')}</TabsTrigger>
          <TabsTrigger value="bell-schedule">{t('bellSchedule')}</TabsTrigger>
          <TabsTrigger value="print-format">{tj('printFormat')}</TabsTrigger>
          <TabsTrigger value="security">{tj('security')}</TabsTrigger>
          <TabsTrigger value="data">{tj('dataTab')}</TabsTrigger>
        </TabsList>
        <TabsContent value="school-profile">
          <SchoolProfileTab />
        </TabsContent>
        <TabsContent value="bell-schedule">
          <BellScheduleTab />
        </TabsContent>
        <TabsContent value="print-format">
          <PrintFormatTab />
        </TabsContent>
        <TabsContent value="security">
          <SecurityTab />
        </TabsContent>
        <TabsContent value="data">
          <DataTransferTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
