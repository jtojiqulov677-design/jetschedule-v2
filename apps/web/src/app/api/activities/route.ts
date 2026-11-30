import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { parseActivity } from '@/lib/timetable/validate';
import { normalizeActivity } from '@/lib/timetable/activity';
import { activityLabel, logHistory } from '@/lib/history';

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.activity.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json(items.map(normalizeActivity));
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = parseActivity(await request.json());
  if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });

  const item = await prisma.activity.create({ data: { ...parsed, userId: user.id } });
  await logHistory(user.id, 'create', 'activity', await activityLabel(user.id, item.subjectId, item.classIds));
  return NextResponse.json(normalizeActivity(item));
}
