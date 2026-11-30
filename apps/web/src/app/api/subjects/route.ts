import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory } from '@/lib/history';

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.subject.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await request.json();
  if (typeof data.name !== 'string' || !data.name.trim()) {
    return NextResponse.json({ error: 'nameRequired' }, { status: 400 });
  }
  const item = await prisma.subject.create({
    data: {
      id: data.id || undefined,
      name: data.name.trim(),
      shortName: data.shortName || data.name.trim(),
      color: data.color || '#3B82F6',
      userId: user.id,
    },
  });
  await logHistory(user.id, 'create', 'subject', item.name);
  return NextResponse.json(item);
}
