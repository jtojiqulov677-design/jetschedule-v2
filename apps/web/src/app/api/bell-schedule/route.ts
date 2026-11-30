import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory } from '@/lib/history';

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.bellPeriod.findMany({
    where: { userId: user.id },
    orderBy: { order: 'asc' },
  });
  return NextResponse.json(items);
}

export async function PUT(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const periods = await request.json();

  // Replace all bell periods for this user atomically
  const rows = (Array.isArray(periods) ? periods : []).map((p: Record<string, unknown>) => ({
    id: (p.id as string) || undefined,
    order: p.order as number,
    label: p.label as string,
    startTime: p.startTime as string,
    endTime: p.endTime as string,
    type: (p.type as string) || 'lesson',
    durationMin: (p.durationMin as number) || 45,
    userId: user.id,
  }));
  await prisma.$transaction([
    prisma.bellPeriod.deleteMany({ where: { userId: user.id } }),
    ...(rows.length > 0 ? [prisma.bellPeriod.createMany({ data: rows })] : []),
  ]);

  const updated = await prisma.bellPeriod.findMany({
    where: { userId: user.id },
    orderBy: { order: 'asc' },
  });
  await logHistory(user.id, 'update', 'bell', String(updated.filter((p) => p.type === 'lesson').length));
  return NextResponse.json(updated);
}
