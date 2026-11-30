'use client';

// Print / "Save as PDF" view of one saved timetable version.
// It renders only from the version's own snapshot, so an old version prints
// exactly as it was saved, even if teachers or subjects were changed later.
//
// Two layouts: one page per class / teacher / room, or everybody in one table
// on a single landscape sheet ("all classes", "all teachers").

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useParams, useSearchParams } from 'next/navigation';
import { TimetableTable } from '@/components/jet/TimetableTable';
import { OverviewPrint } from '@/components/jet/OverviewPrint';
import {
  api, DAY_KEYS, makeLookups, printSettingsOf, lessonsOf,
  type Grid, type Named, type SchoolProfile,
} from '@/lib/timetable/client';
import type { Availability, Lesson, TargetType } from '@/lib/timetable/types';
import { formatDate } from '@/lib/format';

interface Version {
  id: string;
  version: number;
  name: string;
  createdAt: string;
  lessons: Lesson[];
  snapshot: {
    subjects?: Named[];
    teachers?: Named[];
    classes?: Named[];
    rooms?: Named[];
    grid?: Grid;
    availability?: Availability[];
  };
}

const FONT = { sm: '9px', md: '11px', lg: '13px' } as const;
const FONT_SCALE = { sm: 0.9, md: 1, lg: 1.12 } as const;
const PAPER_MM = { A4: [210, 297], A3: [297, 420] } as const; // short side, long side
const MARGIN_MM = 10;
const PX_PER_MM = 96 / 25.4;
const btn = 'rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-100';
const btnOn = 'rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-1.5 text-sm text-white';

function PrintView() {
  const tj = useTranslations('jet');
  const td = useTranslations('days');
  const tc = useTranslations('common');
  const params = useSearchParams();
  const versionId = params.get('v') || 'latest';
  const locale = useParams().locale as string;

  const [profile, setProfile] = React.useState<SchoolProfile | null>(null);
  const [version, setVersion] = React.useState<Version | null>(null);
  const [failed, setFailed] = React.useState(false);
  // the timetable page opens this view the way it was being looked at: ?mode=teacher&view=all
  const [mode, setMode] = React.useState<TargetType>(() => {
    const m = params.get('mode');
    return m === 'teacher' || m === 'room' ? m : 'class';
  });
  const [all, setAll] = React.useState(() => params.get('view') === 'all');
  const [only, setOnly] = React.useState('');
  const [paperPick, setPaperPick] = React.useState<'' | 'A4' | 'A3'>('');
  const [fit, setFit] = React.useState(true);
  const sheetRef = React.useRef<HTMLElement>(null);
  const boxRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    Promise.all([api<SchoolProfile>('/api/school-profile'), api<Version>(`/api/timetables/${versionId}`)])
      .then(([p, v]) => {
        setProfile(p);
        setVersion(v);
      })
      .catch(() => setFailed(true));
  }, [versionId]);

  const snap = version?.snapshot;
  const lookups = React.useMemo(
    () => makeLookups({ subjects: [], teachers: [], classes: [], rooms: [] }, snap),
    [snap]
  );

  // ── "Everybody in one table": sized like the sheet it is printed on ──
  const ps = printSettingsOf(profile);
  const grid = snap?.grid;
  const paper = paperPick || ps.paper;
  const sheetW = PAPER_MM[paper][1] - 2 * MARGIN_MM; // always landscape
  const sheetH = PAPER_MM[paper][0] - 2 * MARGIN_MM;
  const nameWidthMm = mode === 'teacher' ? 28 : 20;
  const columns = grid ? Math.max(1, grid.days * grid.periods.length) : 1;
  const columnPx = ((sheetW - nameWidthMm) * PX_PER_MM) / columns;
  const baseFont = Math.min(11, Math.max(5, columnPx / 3.1)) * FONT_SCALE[ps.fontSize];

  // Shrinks the text until the sheet fits on one page (the screen layout is
  // millimetre-exact, so what fits here fits on paper).
  React.useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const box = boxRef.current;
    if (!all || !sheet || !box) return;
    const limit = (sheetH - 1) * PX_PER_MM;
    const run = () => {
      let size = baseFont;
      box.style.fontSize = `${size}px`;
      while (fit && sheet.scrollHeight > limit && size > 4) {
        size -= 0.25;
        box.style.fontSize = `${size}px`;
      }
    };
    run();
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) run();
    });
    return () => {
      alive = false;
    };
  }, [all, fit, baseFont, sheetH, mode, version, profile]);

  if (failed) return <p className="p-10 text-center text-red-700">{tj('loadFailed')}</p>;
  if (!profile || !version) return <p className="p-10 text-center">{tc('loading')}</p>;

  if (!grid || grid.periods.length === 0) return <p className="p-10 text-center">{tj('needBell')}</p>;

  const source = (mode === 'class' ? snap?.classes : mode === 'teacher' ? snap?.teachers : snap?.rooms) ?? [];
  const entities = source.filter((e) => lessonsOf(version.lessons, mode, e.id).length > 0);
  const pages = only ? entities.filter((e) => e.id === only) : entities;
  const dayLabels = DAY_KEYS.map((k) => td(k));
  const title = ps.title || tj('printTitleDefault');
  const contact = [profile.address, profile.phone, profile.email, profile.website].filter(Boolean).join(' · ');

  const header = (
    <header className="mb-3 flex items-center gap-4">
      {ps.showLogo && profile.logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.logo} alt="" className="h-16 w-auto max-w-[120px] object-contain" />
      )}
      <div className="min-w-0 flex-1">
        <div className="text-lg font-bold leading-tight">{profile.fullName || profile.schoolName}</div>
        {ps.showSchoolInfo && contact && <div className="text-xs text-gray-700">{contact}</div>}
        <div className="mt-1 text-sm">
          {title}
          {profile.academicYear ? ` · ${profile.academicYear}` : ''}
        </div>
      </div>
      {ps.approvalBlock && (
        <div className="shrink-0 text-right text-xs leading-relaxed">
          <div className="font-semibold uppercase">{tj('approved')}</div>
          <div>{tj('director')}</div>
          <div>__________ {profile.directorName}</div>
          <div>«____» ____________ 20___</div>
        </div>
      )}
    </header>
  );
  const footer = (
    <footer className="mt-2 flex justify-between text-[10px] text-gray-600">
      <span>{ps.footerText}</span>
      <span>
        JetSchedule · v{version.version} · {formatDate(version.createdAt, locale, 'short')}
      </span>
    </footer>
  );

  return (
    <div className="jet-print-root min-h-screen">
      <style>{`@page { size: ${all ? `${paper} landscape` : `${ps.paper} ${ps.orientation}`}; margin: ${MARGIN_MM}mm; } @media print { html, body { background: #fff !important; } }`}</style>

      {/* Controls (not printed) */}
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b bg-white p-3">
        {(['class', 'teacher', 'room'] as TargetType[]).map((k) => (
          <button
            key={k} type="button" className={mode === k ? btnOn : btn}
            onClick={() => {
              setMode(k);
              setOnly('');
            }}
          >
            {tj(k === 'teacher' ? 'teachers' : k === 'class' ? 'classes' : 'rooms')}
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-gray-300" />
        <button type="button" className={all ? btn : btnOn} onClick={() => setAll(false)}>
          {tj('printSeparate')}
        </button>
        <button type="button" className={all ? btnOn : btn} onClick={() => setAll(true)}>
          {tj('printAll')}
        </button>
        {all ? (
          <>
            <select className="rounded-lg border px-2 py-1.5 text-sm" value={paper} onChange={(e) => setPaperPick(e.target.value as 'A4' | 'A3')}>
              <option value="A4">A4</option>
              <option value="A3">A3</option>
            </select>
            <label className="flex cursor-pointer items-center gap-1.5 text-sm">
              <input type="checkbox" className="size-4 accent-indigo-600" checked={fit} onChange={(e) => setFit(e.target.checked)} />
              {tj('fitOnePage')}
            </label>
          </>
        ) : (
          <select className="rounded-lg border px-2 py-1.5 text-sm" value={only} onChange={(e) => setOnly(e.target.value)}>
            <option value="">{tj('allPages', { n: entities.length })}</option>
            {entities.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        )}
        <span className="text-sm text-gray-500">
          v{version.version} · {all ? `${paper} · ${tj('landscape')}` : `${ps.paper} · ${tj(ps.orientation)}`}
        </span>
        <button type="button" className={`${btnOn} ml-auto`} onClick={() => window.print()}>
          {tj('printPdf')}
        </button>
        <p className="w-full text-xs text-gray-500">
          {tj('printHint')}
          {all ? ` ${tj('printAllHint')}` : ''}
        </p>
      </div>

      {pages.length === 0 && <p className="p-10 text-center text-gray-500">{tc('noData')}</p>}

      {/* Everybody in one table, on one landscape sheet */}
      {all && entities.length > 0 && (
        <div className="overflow-x-auto p-6 print:overflow-visible print:p-0">
          <section
            ref={sheetRef}
            className="jet-page mx-auto outline outline-1 outline-offset-8 outline-gray-300 print:outline-none"
            style={{ width: `${sheetW}mm`, minHeight: `${sheetH - 1}mm` }}
          >
            {header}
            <h2 className="mb-2 text-center text-xl font-bold">
              {tj(mode === 'class' ? 'allClasses' : mode === 'teacher' ? 'allTeachers' : 'allRooms')}
            </h2>
            <div ref={boxRef} style={{ fontSize: `${baseFont}px` }}>
              <OverviewPrint
                lessons={version.lessons}
                mode={mode}
                entities={entities}
                grid={grid}
                dayLabels={dayLabels}
                lookups={lookups}
                availability={snap?.availability ?? []}
                options={{ showTeacher: ps.showTeacher, showRoom: ps.showRoom, colored: ps.colored }}
                nameWidthMm={nameWidthMm}
              />
              {ps.showTime && (
                <p className="mt-1 text-left" style={{ fontSize: '1.15em' }}>
                  {tj('lessonTimes')}: {grid.periods.map((p, i) => `${i + 1}) ${p.start}–${p.end}`).join('   ')}
                </p>
              )}
            </div>
            {footer}
          </section>
        </div>
      )}

      {!all && pages.map((e) => {
        const blocked = new Set(
          snap?.availability?.find((a) => a.targetType === mode && a.targetId === e.id)?.slots ?? []
        );
        return (
          <section key={e.id} className="jet-page mx-auto max-w-[1100px] p-6 print:max-w-none print:p-0">
            {header}

            <h2 className="mb-2 text-center text-xl font-bold">{e.name}</h2>

            <div style={{ fontSize: FONT[ps.fontSize] }}>
              <TimetableTable
                lessons={version.lessons}
                mode={mode}
                entityId={e.id}
                grid={grid}
                dayLabels={dayLabels}
                lookups={lookups}
                options={{ showTime: ps.showTime, showTeacher: ps.showTeacher, showRoom: ps.showRoom, colored: ps.colored }}
                blocked={blocked}
                className="[font-size:inherit]"
              />
            </div>

            {footer}
          </section>
        );
      })}
    </div>
  );
}

export default function PrintPage() {
  return (
    <React.Suspense fallback={null}>
      <PrintView />
    </React.Suspense>
  );
}
