'use client';

// An account that an administrator has not let in yet (or has switched off)
// sees this screen instead of the app.

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Clock, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

export function AccessGate({ children, locale }: { children: React.ReactNode; locale: string }) {
  const { user, isLoading, logout, refresh } = useAuth();
  const tj = useTranslations('jet');
  const tc = useTranslations('common');
  const router = useRouter();
  const [checking, setChecking] = React.useState(false);

  // Until the account is known, nothing of the app is shown: an account that
  // is still waiting must not see the app flash up before this screen.
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" aria-busy="true">
        <div className="size-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }
  if (!user || user.status === 'active') return <>{children}</>;

  const blocked = user.status === 'blocked';
  const Icon = blocked ? ShieldOff : Clock;
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
      <div className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-8 text-center shadow-sm">
        <div className={`mx-auto flex size-14 items-center justify-center rounded-full ${blocked ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
          <Icon className="size-7" />
        </div>
        <h1 className="text-xl font-bold">{tj(blocked ? 'accessBlockedTitle' : 'accessPendingTitle')}</h1>
        <p className="text-sm text-muted-foreground">{tj(blocked ? 'accessBlockedText' : 'accessPendingText')}</p>
        <p className="text-sm font-medium">
          {user.schoolName} · {user.email}
        </p>
        <div className="flex justify-center gap-2 pt-2">
          {!blocked && (
            <Button
              disabled={checking}
              onClick={async () => {
                setChecking(true);
                await refresh();
                setChecking(false);
              }}
            >
              {checking ? tc('loading') : tj('accessCheckAgain')}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={async () => {
              await logout();
              router.push(`/${locale}/login`);
            }}
          >
            {tc('logout')}
          </Button>
        </div>
      </div>
    </div>
  );
}
