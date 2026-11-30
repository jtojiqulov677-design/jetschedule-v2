'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { History } from 'lucide-react';
import { api } from '@/lib/timetable/client';
import { HISTORY_ENTITIES, HistoryList, type HistoryEntry } from '@/components/jet/HistoryList';
import { formatDate } from '@/lib/format';

const selectCls =
  'h-8 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50';

export default function HistoryPage() {
  const tn = useTranslations('nav');
  const tc = useTranslations('common');
  const tj = useTranslations('jet');
  const locale = useParams().locale as string;

  const [entity, setEntity] = React.useState('');
  const [entries, setEntries] = React.useState<HistoryEntry[] | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    api<HistoryEntry[]>(`/api/history?limit=500${entity ? `&entity=${entity}` : ''}`)
      .then((rows) => {
        if (!cancelled) {
          setEntries(rows);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [entity]);

  // group by calendar day
  const groups = React.useMemo(() => {
    const map = new Map<string, HistoryEntry[]>();
    for (const e of entries ?? []) {
      const day = formatDate(e.createdAt, locale, 'long');
      const list = map.get(day) ?? [];
      list.push(e);
      map.set(day, list);
    }
    return [...map];
  }, [entries, locale]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <History className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{tn('history')}</h1>
            <p className="text-sm text-muted-foreground">{tj('historyHint')}</p>
          </div>
        </div>
        <select className={`${selectCls} w-52`} value={entity} onChange={(e) => setEntity(e.target.value)}>
          <option value="">{tj('historyAll')}</option>
          {HISTORY_ENTITIES.map((k) => (
            <option key={k} value={k}>
              {tj(`ent_${k}`)}
            </option>
          ))}
        </select>
      </div>

      {failed ? (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{tj('loadFailed')}</div>
      ) : entries === null ? (
        <p className="text-muted-foreground">{tc('loading')}</p>
      ) : entries.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">{tj('historyEmpty')}</div>
      ) : (
        groups.map(([day, list]) => (
          <section key={day} className="rounded-lg border bg-card p-3">
            <h2 className="mb-1 px-2 text-sm font-semibold">{day}</h2>
            <HistoryList entries={list} locale={locale} showDate={false} />
          </section>
        ))
      )}
    </div>
  );
}
