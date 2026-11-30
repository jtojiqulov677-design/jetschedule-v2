import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory } from '@/lib/history';
import { removeRoom } from '@/lib/cascade';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Ctx) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const data = await request.json();
  if (data.name !== undefined && (typeof data.name !== 'string' || !data.name.trim())) {
    return NextResponse.json({ error: 'nameRequired' }, { status: 400 });
  }
  const result = await prisma.room.updateMany({
    where: { id, userId: user.id },
    data: {
      name: data.name,
      shortName: data.shortName,
      type: data.type,
      capacity: data.capacity,
    },
  });
  if (result.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const updated = await prisma.room.findUnique({ where: { id } });
  await logHistory(user.id, 'update', 'room', updated?.name ?? '');
  return NextResponse.json(updated);
}

// Also removes every reference to it from the curriculum and the constraints.
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.room.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const affectedActivities = await removeRoom(user.id, id);
  await logHistory(user.id, 'delete', 'room', existing.name);
  return NextResponse.json({ success: true, affectedActivities });
}
