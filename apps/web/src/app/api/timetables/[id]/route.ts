import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory } from '@/lib/history';

type Ctx = { params: Promise<{ id: string }> };

// Full version, including lessons and the data snapshot. id "latest" = newest version.
export async function GET(request: NextRequest, { params }: Ctx) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const item =
    id === 'latest'
      ? await prisma.timetable.findFirst({ where: { userId: user.id }, orderBy: { version: 'desc' } })
      : await prisma.timetable.findFirst({ where: { id, userId: user.id } });

  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(item);
}

// Rename a version / edit its note. The lessons of a saved version never change.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const data: { name?: string; note?: string | null } = {};
  if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim().slice(0, 120);
  if (typeof body.note === 'string') data.note = body.note.trim().slice(0, 500) || null;

  const result = await prisma.timetable.updateMany({ where: { id, userId: user.id }, data });
  if (result.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const row = await prisma.timetable.findFirst({ where: { id, userId: user.id }, select: { version: true, name: true } });
  await logHistory(user.id, 'update', 'timetable', `v${row?.version} · ${row?.name}`);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const row = await prisma.timetable.findFirst({ where: { id, userId: user.id }, select: { version: true, name: true } });
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await prisma.timetable.deleteMany({ where: { id, userId: user.id } });
  await logHistory(user.id, 'delete', 'timetable', `v${row.version} · ${row.name}`);
  return NextResponse.json({ success: true });
}
