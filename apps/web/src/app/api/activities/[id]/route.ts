import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { parseActivity } from '@/lib/timetable/validate';
import { normalizeActivity } from '@/lib/timetable/activity';
import { activityLabel, logHistory } from '@/lib/history';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Ctx) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const parsed = parseActivity(await request.json());
  if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });

  const result = await prisma.activity.updateMany({ where: { id, userId: user.id }, data: parsed });
  if (result.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await logHistory(user.id, 'update', 'activity', await activityLabel(user.id, parsed.subjectId, parsed.classIds));
  const saved = await prisma.activity.findUnique({ where: { id } });
  return NextResponse.json(saved ? normalizeActivity(saved) : null);
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.activity.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const label = await activityLabel(user.id, existing.subjectId, existing.classIds);
  await prisma.activity.deleteMany({ where: { id, userId: user.id } });
  await logHistory(user.id, 'delete', 'activity', label);
  return NextResponse.json({ success: true });
}
