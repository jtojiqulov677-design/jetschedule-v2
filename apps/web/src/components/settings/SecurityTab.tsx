'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { KeyRound } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/timetable/client';

export function SecurityTab() {
  const t = useTranslations('auth');
  const tj = useTranslations('jet');
  const tCommon = useTranslations('common');
  const { user } = useAuth();

  const [current, setCurrent] = React.useState('');
  const [next, setNext] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [error, setError] = React.useState('');
  const [ok, setOk] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOk(false);
    if (next.length < 6) return setError(t('errors.passwordTooShort'));
    if (next !== confirm) return setError(t('errors.passwordMismatch'));
    setBusy(true);
    try {
      await api('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      setOk(true);
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      setError(
        code === 'wrongPassword'
          ? t('errors.wrongPassword')
          : code === 'passwordTooShort'
            ? t('errors.passwordTooShort')
            : t('errors.serverError')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>{tj('security')}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">
          {tj('account')}: <span className="font-medium text-foreground">{user?.email}</span>
        </p>
        <form onSubmit={submit} className="max-w-sm space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cur">{tj('currentPassword')}</Label>
            <Input id="cur" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new">{tj('newPassword')}</Label>
            <Input id="new" type="password" value={next} onChange={(e) => setNext(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conf">{t('confirmPassword')}</Label>
            <Input id="conf" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {ok && <p className="text-sm text-emerald-600">{tj('passwordChanged')}</p>}
          <Button type="submit" disabled={busy}>
            <KeyRound className="mr-1.5 size-4" />
            {busy ? tCommon('loading') : tj('changePassword')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
