import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory, targetLabel } from '@/lib/history';
import { int } from '@/lib/timetable/validate';

// Personal limits of a teacher or a class (lessons per day, working days).
// Stored as one Constraint row per target: type = "limits",
// parameters = { maxPerDay, maxDays }. 0 = no limit.

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await prisma.constraint.findMany({ where: { userId: user.id, type: 'limits', enabled: true } });
  return NextResponse.json(
    rows.map((r) => {
      const p = (r.parameters ?? {}) as { maxPerDay?: number; maxDays?: number };
      return { targetType: r.targetType, targetId: r.targetId, maxPerDay: p.maxPerDay ?? 0, maxDays: p.maxDays ?? 0 };
    })
  );
}

export async function PUT(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const targetType = body.targetType as string;
  const targetId = body.targetId as string;
  if (!['teacher', 'class'].includes(targetType) || typeof targetId !== 'string' || !targetId) {
    return NextResponse.json({ error: 'Invalid target' }, { status: 400 });
  }
  const maxPerDay = int(body.maxPerDay, 0, 20, 0);
  const maxDays = targetType === 'teacher' ? int(body.maxDays, 0, 7, 0) : 0;

  const where = { userId: user.id, type: 'limits', targetType, targetId };
  await prisma.$transaction([
    prisma.constraint.deleteMany({ where }),
    ...(maxPerDay > 0 || maxDays > 0
      ? [prisma.constraint.create({ data: { ...where, priority: 'hard', parameters: { maxPerDay, maxDays } } })]
      : []),
  ]);
  await logHistory(user.id, 'update', 'limits', await targetLabel(user.id, targetType, targetId));
  return NextResponse.json({ targetType, targetId, maxPerDay, maxDays });
}
