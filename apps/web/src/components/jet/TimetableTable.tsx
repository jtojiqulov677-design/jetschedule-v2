'use client';

import * as React from 'react';
import type { Lesson, TargetType } from '@/lib/timetable/types';
import { type Grid, type Lookups, lessonsOf, textOn } from '@/lib/timetable/client';

export interface TableOptions {
  showTime: boolean;
  showTeacher: boolean;
  showRoom: boolean;
  colored: boolean;
}

interface Props {
  lessons: Lesson[];
  mode: TargetType;
  entityId: string;
  grid: Grid;
  dayLabels: string[];
  lookups: Lookups;
  options: TableOptions;
  /** "day-period" keys where this entity is not available */
  blocked?: Set<string>;
  // Editing (all optional — the print view passes none of these)
  selectedId?: string | null;
  conflictIds?: Set<string>;
  onLessonClick?: (lesson: Lesson) => void;
  onCellClick?: (day: number, period: number) => void;
  onLessonDrop?: (lessonId: string, day: number, period: number) => void;
  className?: string;
}

export function TimetableTable({
  lessons, mode, entityId, grid, dayLabels, lookups, options, blocked,
  selectedId, conflictIds, onLessonClick, onCellClick, onLessonDrop, className,
}: Props) {
  const mine = React.useMemo(() => lessonsOf(lessons, mode, entityId), [lessons, mode, entityId]);
  const P = grid.periods.length;
  const editable = !!onLessonDrop;

  // cover[day][period] = lessons occupying that cell
  const cover = React.useMemo(() => {
    const c: Lesson[][][] = Array.from({ length: grid.days }, () => Array.from({ length: P }, () => []));
    for (const l of mine) {
      if (l.day >= grid.days) continue;
      for (let k = 0; k < l.duration; k++) if (l.period + k < P) c[l.day][l.period + k].push(l);
    }
    return c;
  }, [mine, grid.days, P]);

  // Merge multi-period lessons into one tall cell, unless that day has overlaps.
  const canMerge = cover.map((day) => day.every((cell) => cell.length <= 1));

  const card = (l: Lesson) => {
    const subject = lookups.subjects.get(l.subjectId);
    const bg = options.colored ? subject?.color ?? '#e5e7eb' : '#ffffff';
    const teachers = l.teacherIds.map((id) => lookups.teachers.get(id)?.shortName || lookups.teachers.get(id)?.name || '?');
    const classes = l.classIds.map((id) => lookups.classes.get(id)?.name ?? '?');
    const room = l.roomId ? lookups.rooms.get(l.roomId)?.shortName || lookups.rooms.get(l.roomId)?.name : '';
    const conflict = conflictIds?.has(l.id);
    return (
      <div
        key={l.id}
        draggable={editable && !l.locked}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', l.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onClick={(e) => {
          if (!onLessonClick) return;
          e.stopPropagation();
          onLessonClick(l);
        }}
        className={[
          'jet-lesson flex h-full min-h-[2.6em] flex-col items-center justify-center px-1 py-0.5 text-center leading-tight',
          editable && !l.locked ? 'cursor-grab' : onLessonClick ? 'cursor-pointer' : '',
          selectedId === l.id ? 'outline outline-2 outline-offset-[-2px] outline-indigo-600' : '',
          conflict ? 'outline outline-2 outline-offset-[-2px] outline-red-600' : '',
        ].join(' ')}
        style={{ backgroundColor: bg, color: options.colored ? textOn(subject?.color) : '#000000' }}
      >
        {(mode !== 'class' || l.classIds.length > 1) && (
          <div className="font-semibold">{classes.join(', ')}</div>
        )}
        <div className={mode === 'class' && l.classIds.length === 1 ? 'font-semibold' : ''}>
          {subject?.name ?? '?'}
          {l.locked ? ' 🔒' : ''}
        </div>
        {options.showTeacher && mode !== 'teacher' && teachers.length > 0 && <div>{teachers.join(', ')}</div>}
        {options.showTeacher && mode === 'teacher' && teachers.length > 1 && <div>{teachers.join(', ')}</div>}
        {options.showRoom && mode !== 'room' && room && <div>{room}</div>}
      </div>
    );
  };

  const dropProps = (day: number, period: number) =>
    editable
      ? {
          onDragOver: (e: React.DragEvent) => e.preventDefault(),
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            const id = e.dataTransfer.getData('text/plain');
            if (id) onLessonDrop!(id, day, period);
          },
        }
      : {};

  return (
    <table className={`jet-table w-full table-fixed border-collapse ${className ?? ''}`}>
      <thead>
        <tr>
          <th className="jet-cell w-[7.5em]" />
          {Array.from({ length: grid.days }, (_, d) => (
            <th key={d} className="jet-cell py-1 font-semibold">
              {dayLabels[d]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {grid.periods.map((period, p) => (
          <tr key={p}>
            <th className="jet-cell px-1 py-1 text-center font-semibold">
              <div>{period.label}</div>
              {options.showTime && period.start && (
                <div className="font-normal opacity-70">
                  {period.start}–{period.end}
                </div>
              )}
            </th>
            {Array.from({ length: grid.days }, (_, d) => {
              const cell = cover[d][p];
              if (canMerge[d]) {
                const l = cell[0];
                if (l && l.period !== p) return null; // covered by the cell above
                if (l) {
                  return (
                    <td key={d} rowSpan={Math.min(l.duration, P - p)} className="jet-cell p-0 align-middle" {...dropProps(d, p)}>
                      {card(l)}
                    </td>
                  );
                }
              } else if (cell.length > 0) {
                return (
                  <td key={d} className="jet-cell p-0 align-middle" {...dropProps(d, p)}>
                    {cell.map(card)}
                  </td>
                );
              }
              const off = blocked?.has(`${d}-${p}`);
              return (
                <td
                  key={d}
                  className={`jet-cell text-center align-middle ${onCellClick ? 'cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-950/30' : ''}`}
                  onClick={onCellClick ? () => onCellClick(d, p) : undefined}
                  {...dropProps(d, p)}
                >
                  <span className="opacity-40">{off ? '-x-' : ''}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
