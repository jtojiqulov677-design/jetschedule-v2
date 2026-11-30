'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function ResetForm() {
  const t = useTranslations('auth');
  const tj = useTranslations('jet');
  const tc = useTranslations('common');
  const locale = useParams().locale as string;
  const token = useSearchParams().get('token') ?? '';

  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) return setError(t('errors.passwordTooShort'));
    if (password !== confirm) return setError(t('errors.passwordMismatch'));
    setBusy(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      if (res.ok) setDone(true);
      else {
        const body = await res.json().catch(() => ({}));
        setError(
          body.error === 'invalidToken'
            ? tj('resetInvalid')
            : body.error === 'passwordTooShort'
              ? t('errors.passwordTooShort')
              : t('errors.serverError')
        );
      }
    } catch {
      setError(t('errors.serverError'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-4">
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
          {tj('resetDone')}
        </div>
        <Link href={`/${locale}/login`}>
          <Button className="w-full bg-indigo-600 hover:bg-indigo-700">{t('signIn')}</Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {(error || !token) && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">
          {error || tj('resetInvalid')}
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="password">{tj('newPassword')}</Label>
        <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm">{t('confirmPassword')}</Label>
        <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      </div>
      <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={busy || !token}>
        {busy ? tc('loading') : tc('save')}
      </Button>
      <Link href={`/${locale}/forgot-password`} className="block text-center text-sm text-muted-foreground hover:underline">
        {tj('resetAgain')}
      </Link>
    </form>
  );
}

export default function ResetPasswordPage() {
  const tj = useTranslations('jet');
  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold text-xl">
          JS
        </div>
        <CardTitle className="text-2xl">{tj('newPassword')}</CardTitle>
      </CardHeader>
      <CardContent>
        <React.Suspense fallback={null}>
          <ResetForm />
        </React.Suspense>
      </CardContent>
    </Card>
  );
}
