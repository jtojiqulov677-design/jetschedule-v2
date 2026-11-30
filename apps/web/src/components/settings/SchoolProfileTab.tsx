'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ImagePlus, Save, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { api, EMPTY_PROFILE, type SchoolProfile } from '@/lib/timetable/client';

/** Shrinks the chosen image in the browser so the stored logo stays small. */
function fileToLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 400;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });
}

type TextKey = 'schoolName' | 'fullName' | 'address' | 'phone' | 'email' | 'website' | 'directorName' | 'academicYear';

export function SchoolProfileTab() {
  const t = useTranslations('settings');
  const tj = useTranslations('jet');
  const tCommon = useTranslations('common');
  const setSchoolName = useSchoolData((s) => s.setSchoolName);

  const [form, setForm] = React.useState<SchoolProfile>(EMPTY_PROFILE);
  const [loaded, setLoaded] = React.useState(false);
  const [status, setStatus] = React.useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [message, setMessage] = React.useState('');
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    api<SchoolProfile>('/api/school-profile')
      .then(setForm)
      .catch(() => setStatus('error'))
      .finally(() => setLoaded(true));
  }, []);

  const set = <K extends keyof SchoolProfile>(key: K, value: SchoolProfile[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStatus('idle');
  };

  const pickLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      set('logo', await fileToLogo(file));
    } catch {
      setStatus('error');
      setMessage(tj('logoError'));
    }
  };

  const save = async () => {
    setStatus('saving');
    setMessage('');
    try {
      await api('/api/school-profile', { method: 'PUT', body: JSON.stringify(form) });
      setSchoolName(form.schoolName);
      setStatus('saved');
    } catch (e) {
      setStatus('error');
      const code = e instanceof Error ? e.message : '';
      setMessage(code === 'invalidLogo' ? tj('logoError') : code === 'schoolNameRequired' ? tj('nameRequired') : t('saveError'));
    }
  };

  const field = (key: TextKey, label: string, placeholder = '') => (
    <div className="space-y-2">
      <Label htmlFor={key}>{label}</Label>
      <Input id={key} value={form[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
    </div>
  );

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>{t('schoolProfile')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-6 flex items-center gap-4">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white">
            {form.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.logo} alt="" className="max-h-full max-w-full object-contain" />
            ) : (
              <ImagePlus className="size-8 text-muted-foreground" />
            )}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{tj('logo')}</p>
            <p className="text-xs text-muted-foreground">{tj('logoHint')}</p>
            <div className="flex gap-2">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pickLogo} />
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="mr-1 size-3.5" />
                {tj('logoUpload')}
              </Button>
              {form.logo && (
                <Button type="button" variant="outline" size="sm" onClick={() => set('logo', null)}>
                  <Trash2 className="mr-1 size-3.5" />
                  {tCommon('delete')}
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {field('schoolName', t('schoolName'))}
          {field('fullName', tj('fullName'), tj('fullNameHint'))}
          {field('address', t('address'))}
          {field('phone', t('phone'), '+998 ')}
          {field('email', t('email'))}
          {field('website', tj('website'))}
          {field('directorName', tj('director'))}
          {field('academicYear', t('academicYear'), '2026-2027')}
          <div className="space-y-2 sm:col-span-2">
            <Label>{t('weekDays')}</Label>
            <div className="flex gap-2">
              {[5, 6].map((n) => (
                <Button key={n} type="button" size="sm" variant={form.weekDays === n ? 'default' : 'outline'} onClick={() => set('weekDays', n)}>
                  {tj('dayWeek', { n })}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          {status === 'saved' && <span className="text-sm text-emerald-600">{t('saved')}</span>}
          {status === 'error' && <span className="text-sm text-red-600">{message || t('saveError')}</span>}
          <Button onClick={save} disabled={!loaded || status === 'saving'}>
            <Save className="mr-1.5 size-4" />
            {status === 'saving' ? tCommon('loading') : tCommon('save')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
