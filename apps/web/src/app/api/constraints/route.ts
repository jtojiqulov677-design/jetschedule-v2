import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.constraint.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await request.json();
  const item = await prisma.constraint.create({
    data: {
      id: data.id || undefined,
      type: data.type,
      targetType: data.targetType,
      targetId: data.targetId,
      priority: data.priority || 'hard',
      parameters: data.parameters || {},
      description: data.description || null,
      enabled: data.enabled ?? true,
      userId: user.id,
    },
  });
  return NextResponse.json(item);
}
