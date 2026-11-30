'use client';

// Download all of the school's data as one file, or read such a file into an
// empty account (for example to move from a local installation to the online one).

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function DataTransferTab() {
  const tj = useTranslations('jet');
  const tc = useTranslations('common');
  const input = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<{ ok: boolean; text: string } | null>(null);

  const importFile = async (file: File) => {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch('/api/data/import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: await file.text(),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        const c = body.counts ?? {};
        setResult({ ok: true, text: tj('importDone', { teachers: c.teachers ?? 0, classes: c.classes ?? 0, activities: c.activities ?? 0, timetables: c.timetables ?? 0 }) });
      } else {
        setResult({ ok: false, text: tj(body.error === 'notEmpty' ? 'importNotEmpty' : body.error === 'badFile' ? 'importBadFile' : 'saveFailed') });
      }
    } catch {
      setResult({ ok: false, text: tj('saveFailed') });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{tj('exportTitle')}</CardTitle>
          <CardDescription>{tj('exportText')}</CardDescription>
        </CardHeader>
        <CardContent>
          <a href="/api/data/export" download>
            <Button>
              <Download className="mr-1 size-4" />
              {tj('exportButton')}
            </Button>
          </a>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{tj('importTitle')}</CardTitle>
          <CardDescription>{tj('importText')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            ref={input} type="file" accept="application/json,.json" className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importFile(f);
            }}
          />
          <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
            <Upload className="mr-1 size-4" />
            {busy ? tc('loading') : tj('importButton')}
          </Button>
          {result && (
            <p className={`text-sm ${result.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>{result.text}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
