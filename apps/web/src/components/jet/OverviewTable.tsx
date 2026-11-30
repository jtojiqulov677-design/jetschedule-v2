'use client';

import * as React from 'react';
import type { Lesson, TargetType } from '@/lib/timetable/types';
import { type Grid, type Lookups, type Named, lessonsOf, textOn } from '@/lib/timetable/client';

interface Props {
  lessons: Lesson[];
  mode: TargetType;
  entities: Named[];
  grid: Grid;
  dayLabels: string[];
  lookups: Lookups;
  colored: boolean;
  conflictIds?: Set<string>;
  onPick?: (id: string) => void;
}

/** The whole school on one screen: one row per class (or teacher, or room). */
export function OverviewTable({ lessons, mode, entities, grid, dayLabels, lookups, colored, conflictIds, onPick }: Props) {
  const P = grid.periods.length;
  const rows = React.useMemo(
    () =>
      entities.map((e) => {
        const cells: Lesson[][] = Array.from({ length: grid.days * P }, () => []);
        for (const l of lessonsOf(lessons, mode, e.id)) {
          if (l.day >= grid.days) continue;
          for (let k = 0; k < l.duration; k++) if (l.period + k < P) cells[l.day * P + l.period + k].push(l);
        }
        return { entity: e, cells };
      }),
    [entities, lessons, mode, grid.days, P]
  );

  return (
    <table className="jet-table border-collapse" style={{ fontSize: '0.62rem' }}>
      <thead>
        <tr>
          <th className="jet-cell sticky left-0 z-10 bg-card px-2" rowSpan={2} />
          {Array.from({ length: grid.days }, (_, d) => (
            <th key={d} colSpan={P} className="jet-cell border-l-2 px-1 font-semibold">
              {dayLabels[d]}
            </th>
          ))}
        </tr>
        <tr>
          {Array.from({ length: grid.days * P }, (_, i) => (
            <th key={i} className={`jet-cell w-9 min-w-9 font-normal ${i % P === 0 ? 'border-l-2' : ''}`} style={{ height: '1.8em' }}>
              {(i % P) + 1}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ entity, cells }) => (
          <tr key={entity.id}>
            <th
              className={`jet-cell sticky left-0 z-10 whitespace-nowrap bg-card px-2 text-left font-semibold ${onPick ? 'cursor-pointer hover:underline' : ''}`}
              onClick={onPick ? () => onPick(entity.id) : undefined}
            >
              {entity.name}
            </th>
            {cells.map((cell, i) => {
              const l = cell[0];
              const subject = l ? lookups.subjects.get(l.subjectId) : undefined;
              const bad = cell.length > 1 || (l && conflictIds?.has(l.id));
              return (
                <td
                  key={i}
                  title={
                    l
                      ? `${subject?.name ?? '?'} · ${l.classIds.map((id) => lookups.classes.get(id)?.name ?? '?').join(', ')}` +
                        (l.teacherIds.length ? ` · ${l.teacherIds.map((id) => lookups.teachers.get(id)?.name ?? '?').join(', ')}` : '')
                      : undefined
                  }
                  className={`jet-cell overflow-hidden p-0 text-center ${i % P === 0 ? 'border-l-2' : ''} ${bad ? 'outline outline-2 outline-offset-[-2px] outline-red-600' : ''}`}
                  style={
                    l
                      ? { backgroundColor: colored ? subject?.color ?? '#e5e7eb' : undefined, color: colored ? textOn(subject?.color) : undefined }
                      : undefined
                  }
                >
                  {l ? (subject?.shortName || subject?.name || '?').slice(0, 5) : ''}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
