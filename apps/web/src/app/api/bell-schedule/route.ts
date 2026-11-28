import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';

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

  // Replace all bell periods for this user
  await prisma.bellPeriod.deleteMany({ where: { userId: user.id } });

  if (Array.isArray(periods) && periods.length > 0) {
    await prisma.bellPeriod.createMany({
      data: periods.map((p: Record<string, unknown>) => ({
        id: (p.id as string) || undefined,
        order: p.order as number,
        label: p.label as string,
        startTime: p.startTime as string,
        endTime: p.endTime as string,
        type: (p.type as string) || 'lesson',
        durationMin: (p.durationMin as number) || 45,
        userId: user.id,
      })),
    });
  }

  const updated = await prisma.bellPeriod.findMany({
    where: { userId: user.id },
    orderBy: { order: 'asc' },
  });
  return NextResponse.json(updated);
}
