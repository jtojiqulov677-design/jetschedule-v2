'use client';

import * as React from 'react';
import type { Availability, Lesson, TargetType } from '@/lib/timetable/types';
import { type Grid, type Lookups, type Named, lessonsOf, textOn } from '@/lib/timetable/client';

interface Props {
  lessons: Lesson[];
  mode: TargetType;
  entities: Named[];
  grid: Grid;
  dayLabels: string[];
  lookups: Lookups;
  availability: Availability[];
  options: { showTeacher: boolean; showRoom: boolean; colored: boolean };
  /** width of the first (name) column in millimetres */
  nameWidthMm: number;
}

const short = (n: Named | undefined) => n?.shortName || n?.name || '?';

/**
 * The whole school in one table for printing: one row per class (or teacher,
 * or room), one column per lesson period of the week. A lesson that lasts
 * several periods is one wide cell. Font size is inherited from the parent.
 */
export function OverviewPrint({ lessons, mode, entities, grid, dayLabels, lookups, availability, options, nameWidthMm }: Props) {
  const P = grid.periods.length;
  const D = grid.days;

  const rows = React.useMemo(
    () =>
      entities.map((entity) => {
        const cells: Lesson[][] = Array.from({ length: D * P }, () => []);
        for (const l of lessonsOf(lessons, mode, entity.id)) {
          if (l.day >= D) continue;
          for (let k = 0; k < l.duration; k++) if (l.period + k < P) cells[l.day * P + l.period + k].push(l);
        }
        const off = new Set(availability.find((a) => a.targetType === mode && a.targetId === entity.id)?.slots ?? []);
        return { entity, cells, off };
      }),
    [entities, lessons, mode, availability, D, P]
  );

  /** what a cell says about its lesson: the first line is the main one */
  const lines = (l: Lesson): string[] => {
    const subject = short(lookups.subjects.get(l.subjectId));
    const classes = l.classIds.map((id) => lookups.classes.get(id)?.name ?? '?').join(', ');
    const teachers = options.showTeacher ? l.teacherIds.map((id) => short(lookups.teachers.get(id))).join(', ') : '';
    const room = options.showRoom && l.roomId ? short(lookups.rooms.get(l.roomId)) : '';
    if (mode === 'class') return [subject, teachers, room];
    if (mode === 'teacher') return [classes, subject, room];
    return [classes, subject, teachers];
  };

  return (
    <table className="jet-ov">
      <colgroup>
        <col style={{ width: `${nameWidthMm}mm` }} />
        {Array.from({ length: D * P }, (_, i) => (
          <col key={i} />
        ))}
      </colgroup>
      <thead>
        <tr>
          <th rowSpan={2} />
          {Array.from({ length: D }, (_, d) => (
            <th key={d} colSpan={P} className="jet-ov-day">
              {dayLabels[d]}
            </th>
          ))}
        </tr>
        <tr>
          {Array.from({ length: D * P }, (_, i) => (
            <th key={i} className={i % P === 0 ? 'jet-ov-day' : undefined} style={{ fontWeight: 400 }}>
              {(i % P) + 1}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ entity, cells, off }) => {
          const tds: React.ReactNode[] = [];
          for (let i = 0; i < D * P; i++) {
            const day = Math.floor(i / P);
            const cell = cells[i];
            const dayCls = i % P === 0 ? 'jet-ov-day' : undefined;
            if (cell.length === 0) {
              tds.push(<td key={i} className={dayCls} style={off.has(`${day}-${i % P}`) ? { backgroundColor: '#e5e7eb' } : undefined} />);
              continue;
            }
            const l = cell[0];
            // a lesson of several periods becomes one wide cell (unless something else overlaps it)
            let span = 1;
            if (cell.length === 1) {
              while (i + span < (day + 1) * P && cells[i + span].length === 1 && cells[i + span][0] === l) span++;
            }
            const subject = lookups.subjects.get(l.subjectId);
            const [main, ...rest] = cell.length === 1 ? lines(l) : [cell.map((x) => lines(x)[0]).join(' / ')];
            tds.push(
              <td
                key={i}
                colSpan={span}
                className={dayCls}
                style={{
                  backgroundColor: options.colored ? subject?.color ?? '#e5e7eb' : undefined,
                  color: options.colored ? textOn(subject?.color) : undefined,
                  outline: cell.length > 1 ? '2px solid #dc2626' : undefined,
                  outlineOffset: cell.length > 1 ? '-2px' : undefined,
                }}
              >
                <div className={mode === 'class' ? 'jet-ov-clip' : undefined} style={{ fontWeight: 600 }}>
                  {main}
                </div>
                {rest.filter(Boolean).map((text, k) => (
                  <div key={k} className="jet-ov-clip">
                    {text}
                  </div>
                ))}
              </td>
            );
            i += span - 1;
          }
          return (
            <tr key={entity.id}>
              <th className="jet-ov-name">{entity.name}</th>
              {tds}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
