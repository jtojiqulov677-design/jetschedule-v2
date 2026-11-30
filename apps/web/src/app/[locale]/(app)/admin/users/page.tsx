'use client';

// Platform administrators decide here who may use JetSchedule.

import * as React from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Check, ShieldOff, UserCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/timetable/client';
import { formatDate } from '@/lib/format';

interface Account {
  id: string;
  email: string;
  schoolName: string;
  status: 'active' | 'pending' | 'blocked';
  isAdmin: boolean;
  createdAt: string;
  counts: { teachers: number; classes: number; activities: number; timetables: number };
}
interface Answer {
  users: Account[];
  approvalRequired: boolean;
  me: string;
}

export default function UsersPage() {
  const tn = useTranslations('nav');
  const tj = useTranslations('jet');
  const tc = useTranslations('common');
  const locale = useParams().locale as string;

  const [data, setData] = React.useState<Answer | null>(null);
  const [state, setState] = React.useState<'loading' | 'ok' | 'forbidden' | 'error'>('loading');
  const [busy, setBusy] = React.useState('');

  const load = React.useCallback(
    () =>
      api<Answer>('/api/admin/users')
        .then((d) => {
          setData(d);
          setState('ok');
        })
        .catch((e: unknown) => setState(e instanceof Error && e.message === 'Forbidden' ? 'forbidden' : 'error')),
    []
  );
  React.useEffect(() => {
    void load();
  }, [load]);

  const change = async (id: string, status: 'active' | 'blocked') => {
    setBusy(id);
    try {
      await api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch {
      setState('error');
    } finally {
      setBusy('');
    }
  };

  const users = data?.users ?? [];
  const waiting = users.filter((u) => u.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <UserCog className="size-8 text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold">{tn('users')}</h1>
          <p className="text-sm text-muted-foreground">{tj('usersSummary', { count: users.length, waiting })}</p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{tj('usersHint')}</p>
      {state === 'forbidden' && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{tj('usersForbidden')}</div>
      )}
      {state === 'error' && <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{tj('loadFailed')}</div>}
      {state === 'ok' && data && !data.approvalRequired && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {tj('usersOpen')}
        </div>
      )}

      {state !== 'forbidden' && (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-3 py-2">{tj('colSchool')}</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">{tj('colRegistered')}</th>
                <th className="px-3 py-2">{tj('colData')}</th>
                <th className="px-3 py-2">{tj('colStatus')}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                    {state === 'loading' ? tc('loading') : tc('noData')}
                  </td>
                </tr>
              )}
              {users.map((u) => (
                <tr key={u.id} className={`border-t ${u.status === 'pending' ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''}`}>
                  <td className="px-3 py-2 font-medium">{u.schoolName}</td>
                  <td className="px-3 py-2">{u.email}</td>
                  <td className="whitespace-nowrap px-3 py-2">{formatDate(u.createdAt, locale, 'short')}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">
                    {tj('usersCounts', { teachers: u.counts.teachers, classes: u.counts.classes, timetables: u.counts.timetables })}
                  </td>
                  <td className="px-3 py-2">
                    {u.isAdmin ? (
                      <Badge>{tj('status_admin')}</Badge>
                    ) : (
                      <Badge variant={u.status === 'active' ? 'secondary' : u.status === 'blocked' ? 'destructive' : 'outline'}>
                        {tj(`status_${u.status}`)}
                      </Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    {!u.isAdmin && u.id !== data?.me && (
                      <>
                        {u.status !== 'active' && (
                          <Button size="sm" disabled={busy === u.id} onClick={() => change(u.id, 'active')}>
                            <Check className="mr-1 size-4" />
                            {tj(u.status === 'blocked' ? 'userUnblock' : 'userApprove')}
                          </Button>
                        )}
                        {u.status !== 'blocked' && (
                          <Button size="sm" variant="outline" className="ml-2" disabled={busy === u.id} onClick={() => change(u.id, 'blocked')}>
                            <ShieldOff className="mr-1 size-4" />
                            {tj(u.status === 'pending' ? 'userReject' : 'userBlock')}
                          </Button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
