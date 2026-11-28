'use client';

import * as React from 'react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import {
  type TimetableLesson,
  SUBJECTS,
  CLASSES,
  TEACHERS,
  ROOMS,
  DAYS,
  getSubject,
  getTeacherNames,
  getRoom,
} from './timetable-data';

// ── Template Configuration ──────────────────────────────────

export interface TemplateConfig {
  school: {
    name: string;
    subtitle: string;
    phone: string;
    address: string;
    email: string;
    logoUrl?: string;
  };
  colors: {
    primary: string; // default #1a56a0
    accent: string; // default #c8992e
  };
  bellSchedule: {
    startTime: string; // '09:00'
    lessonDuration: number; // 45
    breakDuration: number; // 10
    lunchAfterPeriod: number; // 4
    lunchDuration: number; // 45
    totalPeriods: number; // 7
    clubsEnabled: boolean;
    clubsDuration: number; // 50
  };
  display: {
    showSubject: boolean;
    showTeacher: boolean;
    showRoom: boolean;
    showIcons: boolean;
    showBellSchedule: boolean;
  };
}

export const DEFAULT_TEMPLATE_CONFIG: TemplateConfig = {
  school: {
    name: 'JetSchedule Maktabi',
    subtitle: "Umumiy o'rta ta'lim maktabi",
    phone: '+998 71 123 45 67',
    address: "Toshkent sh., Mirzo Ulug'bek tumani",
    email: 'info@jetschedule.uz',
  },
  colors: {
    primary: '#1a56a0',
    accent: '#c8992e',
  },
  bellSchedule: {
    startTime: '09:00',
    lessonDuration: 45,
    breakDuration: 10,
    lunchAfterPeriod: 4,
    lunchDuration: 45,
    totalPeriods: 7,
    clubsEnabled: true,
    clubsDuration: 50,
  },
  display: {
    showSubject: true,
    showTeacher: true,
    showRoom: true,
    showIcons: true,
    showBellSchedule: true,
  },
};

// Keep old type for backward compat
export type PrintTheme = 'colorful' | 'minimal' | 'dark';

// ── Time calculation helpers ────────────────────────────────

interface TimeSlot {
  periodNumber: number;
  startTime: string;
  endTime: string;
  type: 'lesson' | 'break' | 'lunch' | 'clubs';
  duration: number;
}

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const hh = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const mm = (total % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function calculateBellSchedule(config: TemplateConfig['bellSchedule']): TimeSlot[] {
  const slots: TimeSlot[] = [];
  let currentTime = config.startTime;
  let periodNum = 1;

  for (let i = 0; i < config.totalPeriods; i++) {
    // Add lesson
    const lessonEnd = addMinutes(currentTime, config.lessonDuration);
    slots.push({
      periodNumber: periodNum,
      startTime: currentTime,
      endTime: lessonEnd,
      type: 'lesson',
      duration: config.lessonDuration,
    });
    currentTime = lessonEnd;
    periodNum++;

    // After lesson: break or lunch
    if (i < config.totalPeriods - 1) {
      if (i + 1 === config.lunchAfterPeriod) {
        // Lunch break
        const lunchEnd = addMinutes(currentTime, config.lunchDuration);
        slots.push({
          periodNumber: 0,
          startTime: currentTime,
          endTime: lunchEnd,
          type: 'lunch',
          duration: config.lunchDuration,
        });
        currentTime = lunchEnd;
      } else {
        // Regular break
        const breakEnd = addMinutes(currentTime, config.breakDuration);
        slots.push({
          periodNumber: 0,
          startTime: currentTime,
          endTime: breakEnd,
          type: 'break',
          duration: config.breakDuration,
        });
        currentTime = breakEnd;
      }
    }
  }

  // Clubs at end
  if (config.clubsEnabled) {
    const breakEnd = addMinutes(currentTime, config.breakDuration);
    slots.push({
      periodNumber: 0,
      startTime: currentTime,
      endTime: breakEnd,
      type: 'break',
      duration: config.breakDuration,
    });
    currentTime = breakEnd;
    const clubEnd = addMinutes(currentTime, config.clubsDuration);
    slots.push({
      periodNumber: 0,
      startTime: currentTime,
      endTime: clubEnd,
      type: 'clubs',
      duration: config.clubsDuration,
    });
  }

  return slots;
}

// ── Helpers ─────────────────────────────────────────────────

function getEntityName(viewMode: string, id: string): string {
  switch (viewMode) {
    case 'class':
      return CLASSES.find((c) => c.id === id)?.name ?? id;
    case 'teacher':
      return TEACHERS.find((t) => t.id === id)?.name ?? id;
    case 'room':
      return ROOMS.find((r) => r.id === id)?.name ?? id;
    default:
      return id;
  }
}

function getEntities(viewMode: string) {
  switch (viewMode) {
    case 'class':
      return CLASSES.map((c) => c.id);
    case 'teacher':
      return TEACHERS.map((t) => t.id);
    case 'room':
      return ROOMS.map((r) => r.id);
    default:
      return [];
  }
}

function filterLessons(lessons: TimetableLesson[], viewMode: string, entityId: string) {
  switch (viewMode) {
    case 'class':
      return lessons.filter((l) => l.classId === entityId);
    case 'teacher':
      return lessons.filter((l) => l.teacherIds.includes(entityId));
    case 'room':
      return lessons.filter((l) => l.roomId === entityId);
    default:
      return lessons;
  }
}

const DAY_LABELS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

// ── Default logo SVG ────────────────────────────────────────

function DefaultLogo({ color, size = 56 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <circle cx="28" cy="28" r="27" stroke={color} strokeWidth="2" />
      <path
        d="M28 12L38 20V36L28 44L18 36V20L28 12Z"
        fill={color}
        fillOpacity="0.1"
        stroke={color}
        strokeWidth="1.5"
      />
      <text
        x="28"
        y="32"
        textAnchor="middle"
        fill={color}
        fontSize="14"
        fontWeight="bold"
        fontFamily="sans-serif"
      >
        JS
      </text>
    </svg>
  );
}

// ── Bell Schedule Table Component ───────────────────────────

function BellScheduleSection({
  config,
  t,
}: {
  config: TemplateConfig;
  t: ReturnType<typeof useTranslations>;
}) {
  const slots = calculateBellSchedule(config.bellSchedule);
  const lessons = slots.filter((s) => s.type === 'lesson');
  const { primary, accent } = config.colors;

  return (
    <div className="mb-6">
      <h3
        className="text-sm font-bold mb-2 text-center uppercase tracking-wider"
        style={{ color: primary }}
      >
        {t('bellScheduleTitle')}
      </h3>
      <table className="w-full border-collapse text-xs" style={{ maxWidth: 500, margin: '0 auto' }}>
        <thead>
          <tr>
            <th
              className="border px-2 py-1.5 text-center text-white text-[10px] font-bold"
              style={{ backgroundColor: primary, borderColor: primary, width: '28px' }}
            >
              #
            </th>
            <th
              className="border px-2 py-1.5 text-center text-white text-[10px] font-bold"
              style={{ backgroundColor: primary, borderColor: primary }}
            >
              Vaqt
            </th>
            <th
              className="border px-2 py-1.5 text-center text-white text-[10px] font-bold"
              style={{ backgroundColor: primary, borderColor: primary }}
            >
              {t('primaryClasses')}
            </th>
            <th
              className="border px-2 py-1.5 text-center text-white text-[10px] font-bold"
              style={{ backgroundColor: primary, borderColor: primary }}
            >
              {t('upperClasses')}
            </th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot, idx) => {
            if (slot.type === 'lesson') {
              const lessonNum = lessons.indexOf(slot) + 1;
              return (
                <tr key={idx}>
                  <td className="border px-1 py-1.5 text-center" style={{ borderColor: '#d1d5db' }}>
                    <span
                      className="inline-flex items-center justify-center rounded-full text-white text-[10px] font-bold"
                      style={{
                        backgroundColor: primary,
                        width: 20,
                        height: 20,
                      }}
                    >
                      {lessonNum}
                    </span>
                  </td>
                  <td
                    className="border px-2 py-1.5 text-center font-semibold text-[11px]"
                    style={{ borderColor: '#d1d5db' }}
                  >
                    {slot.startTime} – {slot.endTime}
                  </td>
                  <td
                    className="border px-2 py-1.5 text-center text-[10px] text-gray-500"
                    style={{ borderColor: '#d1d5db' }}
                  >
                    {lessonNum}-{t('period')}
                  </td>
                  <td
                    className="border px-2 py-1.5 text-center text-[10px] text-gray-500"
                    style={{ borderColor: '#d1d5db' }}
                  >
                    {lessonNum}-{t('period')}
                  </td>
                </tr>
              );
            }

            if (slot.type === 'break') {
              return (
                <tr key={idx}>
                  <td
                    colSpan={4}
                    className="px-2 py-0.5 text-center text-[9px] text-gray-400 italic"
                    style={{ backgroundColor: '#f9fafb', borderLeft: '1px solid #d1d5db', borderRight: '1px solid #d1d5db' }}
                  >
                    {slot.startTime} – {slot.endTime} · {t('breakLabel')}{' '}
                    {slot.duration} {t('minuteShort')}
                  </td>
                </tr>
              );
            }

            if (slot.type === 'lunch') {
              return (
                <tr key={idx}>
                  <td
                    colSpan={4}
                    className="border px-2 py-1.5 text-center font-bold text-[11px]"
                    style={{
                      backgroundColor: `${accent}30`,
                      borderColor: accent,
                      color: '#92400e',
                    }}
                  >
                    {config.display.showIcons && '🍴 '}
                    {t('lunch').toUpperCase()} · {slot.startTime} – {slot.endTime} ({slot.duration}{' '}
                    {t('minuteShort')})
                  </td>
                </tr>
              );
            }

            if (slot.type === 'clubs') {
              return (
                <tr key={idx}>
                  <td
                    colSpan={4}
                    className="border px-2 py-1.5 text-center font-bold text-[11px] text-white"
                    style={{
                      backgroundColor: primary,
                      borderColor: primary,
                    }}
                  >
                    {config.display.showIcons && '⭐ '}
                    {t('clubs').toUpperCase()} · {slot.startTime} – {slot.endTime} ({slot.duration}{' '}
                    {t('minuteShort')})
                  </td>
                </tr>
              );
            }

            return null;
          })}
        </tbody>
      </table>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-2 text-[9px] text-gray-500">
        <span className="flex items-center gap-1">
          <span
            className="inline-block rounded-full"
            style={{ width: 8, height: 8, backgroundColor: primary }}
          />
          {t('lessonMinutes')}
        </span>
        <span className="flex items-center gap-1">
          <span
            className="inline-block rounded-full"
            style={{ width: 8, height: 8, backgroundColor: accent }}
          />
          {t('lunchLabel')}
        </span>
        {config.bellSchedule.clubsEnabled && (
          <span className="flex items-center gap-1">
            <span
              className="inline-block rounded-full"
              style={{ width: 8, height: 8, backgroundColor: '#6366f1' }}
            />
            {t('clubMinutes')}
          </span>
        )}
        <span className="flex items-center gap-1">
          <span
            className="inline-block rounded-full"
            style={{ width: 8, height: 8, backgroundColor: '#d1d5db' }}
          />
          {t('breakMinutes')}
        </span>
      </div>
    </div>
  );
}

// ── Timetable Grid for a single entity ──────────────────────

function TimetableGrid({
  lessons,
  viewMode,
  entityId,
  config,
}: {
  lessons: TimetableLesson[];
  viewMode: string;
  entityId: string;
  config: TemplateConfig;
}) {
  const filtered = filterLessons(lessons, viewMode, entityId);
  const grid = new Map<string, TimetableLesson>();
  filtered.forEach((l) => grid.set(`${l.day}-${l.period}`, l));

  const { primary } = config.colors;
  const periodsCount = config.bellSchedule.totalPeriods;
  const periods = Array.from({ length: periodsCount }, (_, i) => i);

  // Calculate time slots for each period
  const slots = calculateBellSchedule(config.bellSchedule);
  const lessonSlots = slots.filter((s) => s.type === 'lesson');

  return (
    <div className="mb-4">
      <h4
        className="text-sm font-bold mb-1.5 pl-1"
        style={{ color: primary }}
      >
        {getEntityName(viewMode, entityId)}
      </h4>
      <table className="w-full border-collapse text-[10px]" style={{ tableLayout: 'fixed' }}>
        <thead>
          <tr>
            <th
              className="border p-1 text-center text-white text-[9px] font-bold"
              style={{ backgroundColor: primary, borderColor: primary, width: 42 }}
            >
              #
            </th>
            {DAY_LABELS.map((day, i) => (
              <th
                key={i}
                className="border p-1 text-center text-white text-[9px] font-bold"
                style={{ backgroundColor: primary, borderColor: primary }}
              >
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((pIdx) => {
            const timeSlot = lessonSlots[pIdx];
            return (
              <tr key={pIdx}>
                <td
                  className="border p-0.5 text-center"
                  style={{ borderColor: '#d1d5db', backgroundColor: '#f9fafb' }}
                >
                  <div className="font-bold text-[10px]" style={{ color: primary }}>
                    {pIdx + 1}
                  </div>
                  {timeSlot && (
                    <div className="text-[8px] text-gray-400">
                      {timeSlot.startTime}
                    </div>
                  )}
                </td>
                {DAYS.map((_, dIdx) => {
                  const lesson = grid.get(`${dIdx}-${pIdx}`);
                  if (!lesson) {
                    return (
                      <td
                        key={dIdx}
                        className="border p-0.5 text-center"
                        style={{ borderColor: '#e5e7eb' }}
                      >
                        <span className="text-gray-300">—</span>
                      </td>
                    );
                  }

                  const subject = getSubject(lesson.subjectId);
                  const teacherDisplay = getTeacherNames(lesson.teacherIds);
                  const room = getRoom(lesson.roomId);
                  const subColor = subject?.color ?? '#6b7280';

                  return (
                    <td
                      key={dIdx}
                      className="border p-0.5"
                      style={{
                        borderColor: '#e5e7eb',
                        backgroundColor: `${subColor}12`,
                        borderLeft: `2.5px solid ${subColor}`,
                      }}
                    >
                      <div className="flex flex-col gap-0">
                        {config.display.showSubject && (
                          <span
                            className="font-semibold text-[9px] truncate leading-tight"
                            style={{ color: subColor }}
                          >
                            {subject?.name ?? '—'}
                          </span>
                        )}
                        {config.display.showTeacher && (
                          <span className="text-[8px] text-gray-500 truncate leading-tight">
                            {teacherDisplay}
                          </span>
                        )}
                        {config.display.showRoom && (
                          <span className="text-[8px] text-gray-400 truncate leading-tight">
                            {room?.short ?? '—'}
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Single Page Component (Header + Bell + Grid) ────────────

function SingleTimetablePage({
  lessons,
  viewMode,
  entityId,
  config,
  t,
  showBellSchedule = false,
}: {
  lessons: TimetableLesson[];
  viewMode: string;
  entityId: string;
  config: TemplateConfig;
  t: ReturnType<typeof useTranslations>;
  showBellSchedule?: boolean;
}) {
  const { primary, accent } = config.colors;

  return (
    <div
      className="print-timetable-page bg-white text-gray-900"
      style={{ pageBreakAfter: 'always', pageBreakInside: 'avoid', padding: '12px 16px', maxHeight: '100vh', overflow: 'hidden' }}
    >
      {/* ── Compact Header ── */}
      <div className="flex items-center gap-3 mb-1.5">
        {/* Logo */}
        <div className="shrink-0">
          {config.school.logoUrl ? (
            <img
              src={config.school.logoUrl}
              alt="Logo"
              className="rounded-full object-cover"
              style={{ width: 40, height: 40 }}
            />
          ) : (
            <DefaultLogo color={primary} size={40} />
          )}
        </div>

        {/* School info */}
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-bold leading-tight" style={{ color: primary }}>
            {config.school.name}
          </h1>
          <div className="flex flex-wrap gap-x-3 text-[9px] text-gray-400">
            {config.school.phone && <span>📞 {config.school.phone}</span>}
            {config.school.address && <span>📍 {config.school.address}</span>}
          </div>
        </div>
      </div>

      {/* Accent line */}
      <div
        className="mb-2"
        style={{
          height: 1.5,
          background: `linear-gradient(to right, ${primary}, ${accent})`,
        }}
      />

      {/* ── Bell Schedule (only on dedicated page) ── */}
      {showBellSchedule && config.display.showBellSchedule && <BellScheduleSection config={config} t={t} />}

      {/* ── Timetable Grid ── */}
      <TimetableGrid
        lessons={lessons}
        viewMode={viewMode}
        entityId={entityId}
        config={config}
      />
    </div>
  );
}

// ── Main Export Component ────────────────────────────────────

interface PrintTimetableProps {
  lessons: TimetableLesson[];
  viewMode: 'class' | 'teacher' | 'room';
  entityId: string | 'all';
  config?: TemplateConfig;
  orientation?: 'landscape' | 'portrait';
  classesPerPage?: 1 | 2 | 4;
  // Legacy props for backward compat
  theme?: PrintTheme;
  schoolName?: string;
}

// ── Multi-class page (2 or 4 classes per page) ──────────────

function MultiClassPage({
  lessons,
  viewMode,
  entityIds,
  config,
  classesPerPage,
  t,
}: {
  lessons: TimetableLesson[];
  viewMode: string;
  entityIds: string[];
  config: TemplateConfig;
  classesPerPage: 2 | 4;
  t: ReturnType<typeof useTranslations>;
}) {
  const { primary, accent } = config.colors;
  const cols = classesPerPage === 2 ? 2 : 2;
  const textScale = classesPerPage === 4 ? 'text-[7px]' : 'text-[9px]';

  return (
    <div
      className="print-timetable-page bg-white text-gray-900"
      style={{ pageBreakAfter: 'always', padding: '12px 16px' }}
    >
      {/* Compact header */}
      <div className="flex items-center gap-3 mb-1.5">
        <div className="shrink-0">
          {config.school.logoUrl ? (
            <img
              src={config.school.logoUrl}
              alt="Logo"
              className="rounded-full object-cover"
              style={{ width: classesPerPage === 4 ? 36 : 44, height: classesPerPage === 4 ? 36 : 44 }}
            />
          ) : (
            <DefaultLogo color={primary} size={classesPerPage === 4 ? 36 : 44} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h1
            className={cn('font-bold leading-tight', classesPerPage === 4 ? 'text-sm' : 'text-base')}
            style={{ color: primary }}
          >
            {config.school.name}
          </h1>
          {config.school.subtitle && (
            <p className={cn('text-gray-500 mt-0.5', classesPerPage === 4 ? 'text-[9px]' : 'text-[10px]')}>
              {config.school.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Accent line */}
      <div
        className="mb-2"
        style={{
          height: 1.5,
          background: `linear-gradient(to right, ${primary}, ${accent})`,
        }}
      />

      {/* Grid of classes */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: classesPerPage === 4 ? '8px' : '12px',
        }}
      >
        {entityIds.map((eid) => (
          <div key={eid} className={textScale}>
            <TimetableGrid
              lessons={lessons}
              viewMode={viewMode}
              entityId={eid}
              config={config}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PrintTimetable({
  lessons,
  viewMode,
  entityId,
  config: configProp,
  orientation = 'landscape',
  classesPerPage = 1,
  theme: _theme,
  schoolName,
}: PrintTimetableProps) {
  const t = useTranslations('printDesign');

  // Merge defaults with provided config
  const config: TemplateConfig = React.useMemo(() => {
    if (configProp) return configProp;
    return {
      ...DEFAULT_TEMPLATE_CONFIG,
      school: {
        ...DEFAULT_TEMPLATE_CONFIG.school,
        ...(schoolName ? { name: schoolName } : {}),
      },
    };
  }, [configProp, schoolName]);

  const entityIds = entityId === 'all' ? getEntities(viewMode) : [entityId];

  // Group entity IDs into chunks for multi-class pages
  const perPage = classesPerPage as number;
  const pages: string[][] = [];
  if (perPage > 1) {
    for (let i = 0; i < entityIds.length; i += perPage) {
      pages.push(entityIds.slice(i, i + perPage));
    }
  }

  return (
    <>
      {/* Print-specific styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-timetable-container, .print-timetable-container * { visibility: visible; }
          .print-timetable-container { position: absolute; left: 0; top: 0; width: 100%; }
          .print-timetable-page { page-break-after: always; }
          .print-timetable-page:last-child { page-break-after: auto; }
          @page { size: ${orientation}; margin: 10mm; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="print-timetable-container">
        {/* Page 1: Bell Schedule (if enabled) */}
        {config.display.showBellSchedule && (
          <SingleTimetablePage
            key="bell-schedule"
            lessons={lessons}
            viewMode={viewMode}
            entityId={entityIds[0] || 'c1'}
            config={config}
            t={t}
            showBellSchedule={true}
          />
        )}

        {/* Remaining pages: each class gets its own page */}
        {perPage === 1 ? (
          entityIds.map((eid) => (
            <SingleTimetablePage
              key={eid}
              lessons={lessons}
              viewMode={viewMode}
              entityId={eid}
              config={config}
              t={t}
              showBellSchedule={false}
            />
          ))
        ) : (
          pages.map((group, idx) => (
            <MultiClassPage
              key={idx}
              lessons={lessons}
              viewMode={viewMode}
              entityIds={group}
              config={config}
              classesPerPage={perPage as 2 | 4}
              t={t}
            />
          ))
        )}
      </div>
    </>
  );
}
