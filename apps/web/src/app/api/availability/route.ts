import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory, targetLabel } from '@/lib/history';

// "Not available" times of a teacher, class or room.
// Stored as one Constraint row per target: type = "unavailable",
// parameters = { slots: ["day-period", ...] }.

const TARGETS = ['teacher', 'class', 'room'];
const SLOT_RE = /^[0-6]-\d{1,2}$/;

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await prisma.constraint.findMany({
    where: { userId: user.id, type: 'unavailable', enabled: true },
  });
  return NextResponse.json(
    rows.map((r) => ({
      targetType: r.targetType,
      targetId: r.targetId,
      slots: ((r.parameters as { slots?: unknown })?.slots as string[] | undefined) ?? [],
    }))
  );
}

export async function PUT(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const targetType = body.targetType as string;
  const targetId = body.targetId as string;
  if (!TARGETS.includes(targetType) || typeof targetId !== 'string' || !targetId) {
    return NextResponse.json({ error: 'Invalid target' }, { status: 400 });
  }
  const slots: string[] = Array.isArray(body.slots)
    ? [...new Set((body.slots as unknown[]).filter((s): s is string => typeof s === 'string' && SLOT_RE.test(s)))]
    : [];

  const where = { userId: user.id, type: 'unavailable', targetType, targetId };
  await prisma.$transaction([
    prisma.constraint.deleteMany({ where }),
    ...(slots.length > 0
      ? [prisma.constraint.create({ data: { ...where, priority: 'hard', parameters: { slots } } })]
      : []),
  ]);

  await logHistory(user.id, 'update', 'availability', `${await targetLabel(user.id, targetType, targetId)} (${slots.length})`);
  return NextResponse.json({ targetType, targetId, slots });
}
