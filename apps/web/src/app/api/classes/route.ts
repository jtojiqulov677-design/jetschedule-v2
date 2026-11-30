import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory } from '@/lib/history';

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.schoolClass.findMany({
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
  const item = await prisma.schoolClass.create({
    data: {
      id: data.id || undefined,
      name: data.name.trim(),
      gradeLevel: Number.isInteger(data.gradeLevel) ? data.gradeLevel : 1,
      language: data.language || 'uz',
      capacity: data.capacity || 25,
      teacherId: data.teacherId || null,
      userId: user.id,
    },
  });
  await logHistory(user.id, 'create', 'class', item.name);
  return NextResponse.json(item);
}
