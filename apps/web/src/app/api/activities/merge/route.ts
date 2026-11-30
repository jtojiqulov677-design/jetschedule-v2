import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { normalizeActivity, planMerge } from '@/lib/timetable/activity';
import { logHistory } from '@/lib/history';

/**
 * Joins rows that describe the same lessons (same subject, classes, teachers
 * and room) and differ only in lesson length into one row each, e.g.
 * "3 × double" + "1 × single" → "2+2+2+1". Nothing is lost: the total number
 * of lessons and periods stays the same.
 */
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await prisma.activity.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } });
  const plans = planMerge(rows.map(normalizeActivity));
  if (plans.length === 0) return NextResponse.json({ merged: 0, removed: 0 });

  const remove = plans.flatMap((p) => p.remove);
  await prisma.$transaction([
    ...plans.map((p) =>
      prisma.activity.update({
        where: { id: p.keep.id },
        data: {
          durations: p.keep.durations,
          perWeek: p.keep.durations.length,
          duration: Math.max(...p.keep.durations),
          fixedSlots: p.keep.fixedSlots.map((f) => ({ ...f })),
          note: p.keep.note,
        },
      })
    ),
    prisma.activity.deleteMany({ where: { userId: user.id, id: { in: remove } } }),
  ]);

  await logHistory(user.id, 'merge', 'activity', `${plans.length + remove.length} → ${plans.length}`);
  return NextResponse.json({ merged: plans.length, removed: remove.length });
}
