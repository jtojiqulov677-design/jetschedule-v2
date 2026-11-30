'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { api, DEFAULT_PRINT, printSettingsOf, type PrintSettings, type SchoolProfile } from '@/lib/timetable/client';

type ToggleKey = 'showLogo' | 'showSchoolInfo' | 'showTime' | 'showTeacher' | 'showRoom' | 'colored' | 'approvalBlock';

export function PrintFormatTab() {
  const t = useTranslations('settings');
  const tj = useTranslations('jet');
  const tCommon = useTranslations('common');

  const [profile, setProfile] = React.useState<SchoolProfile | null>(null);
  const [ps, setPs] = React.useState<PrintSettings>(DEFAULT_PRINT);
  const [status, setStatus] = React.useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  React.useEffect(() => {
    api<SchoolProfile>('/api/school-profile')
      .then((p) => {
        setProfile(p);
        setPs(printSettingsOf(p));
      })
      .catch(() => setStatus('error'));
  }, []);

  const set = <K extends keyof PrintSettings>(key: K, value: PrintSettings[K]) => {
    setPs((prev) => ({ ...prev, [key]: value }));
    setStatus('idle');
  };

  const save = async () => {
    if (!profile) return;
    setStatus('saving');
    try {
      // The logo is left out so the image is not re-sent; the API keeps it unchanged.
      const body: Partial<SchoolProfile> = { ...profile, printSettings: ps };
      delete body.logo;
      await api('/api/school-profile', { method: 'PUT', body: JSON.stringify(body) });
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  const choice = <K extends 'paper' | 'orientation' | 'fontSize'>(key: K, values: PrintSettings[K][], labels: string[]) => (
    <div className="flex gap-2">
      {values.map((v, i) => (
        <Button key={String(v)} type="button" size="sm" variant={ps[key] === v ? 'default' : 'outline'} onClick={() => set(key, v)}>
          {labels[i]}
        </Button>
      ))}
    </div>
  );

  const toggle = (key: ToggleKey, label: string) => (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-indigo-600" checked={ps[key]} onChange={(e) => set(key, e.target.checked)} />
      {label}
    </label>
  );

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>{tj('printFormat')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">{tj('printFormatHint')}</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>{tj('paper')}</Label>
            {choice('paper', ['A4', 'A3'], ['A4', 'A3'])}
          </div>
          <div className="space-y-2">
            <Label>{tj('orientation')}</Label>
            {choice('orientation', ['landscape', 'portrait'], [tj('landscape'), tj('portrait')])}
          </div>
          <div className="space-y-2">
            <Label>{tj('fontSize')}</Label>
            {choice('fontSize', ['sm', 'md', 'lg'], [tj('small'), tj('medium'), tj('large')])}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ptitle">{tj('printTitle')}</Label>
            <Input id="ptitle" value={ps.title} placeholder={tj('printTitleDefault')} onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pfooter">{tj('footerText')}</Label>
            <Input id="pfooter" value={ps.footerText} onChange={(e) => set('footerText', e.target.value)} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {toggle('showLogo', tj('showLogo'))}
          {toggle('showSchoolInfo', tj('showSchoolInfo'))}
          {toggle('showTime', tj('showTime'))}
          {toggle('showTeacher', tj('showTeacher'))}
          {toggle('showRoom', tj('showRoom'))}
          {toggle('colored', tj('colored'))}
          {toggle('approvalBlock', tj('approvalBlock'))}
        </div>
        <div className="flex items-center justify-end gap-3">
          {status === 'saved' && <span className="text-sm text-emerald-600">{t('saved')}</span>}
          {status === 'error' && <span className="text-sm text-red-600">{t('saveError')}</span>}
          <Button onClick={save} disabled={!profile || status === 'saving'}>
            <Save className="mr-1.5 size-4" />
            {status === 'saving' ? tCommon('loading') : tCommon('save')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
