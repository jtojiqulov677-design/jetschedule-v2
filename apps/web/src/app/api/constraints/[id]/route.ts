import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const data = await request.json();
  const item = await prisma.constraint.updateMany({
    where: { id, userId: user.id },
    data: {
      type: data.type,
      targetType: data.targetType,
      targetId: data.targetId,
      priority: data.priority,
      parameters: data.parameters,
      description: data.description,
      enabled: data.enabled,
    },
  });
  if (item.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  
  const updated = await prisma.constraint.findUnique({ where: { id } });
  return NextResponse.json(updated);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const item = await prisma.constraint.deleteMany({
    where: { id, userId: user.id },
  });
  if (item.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}
