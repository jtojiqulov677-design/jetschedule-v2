import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory } from '@/lib/history';

const META = {
  id: true, version: true, name: true, note: true, source: true, score: true,
  placed: true, unplaced: true, createdAt: true,
} as const;

// List of saved versions (newest first), without the heavy lesson payload.
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.timetable.findMany({
    where: { userId: user.id },
    orderBy: { version: 'desc' },
    select: META,
  });
  return NextResponse.json(items);
}

// Save a new version. Versions are never overwritten.
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  if (!Array.isArray(body.lessons)) {
    return NextResponse.json({ error: 'lessons must be an array' }, { status: 400 });
  }
  // A version without a single lesson is never worth keeping (and would become the "latest" one).
  if (body.lessons.length === 0) {
    return NextResponse.json({ error: 'empty' }, { status: 400 });
  }
  if (JSON.stringify(body).length > 3_000_000) {
    return NextResponse.json({ error: 'Timetable too large' }, { status: 413 });
  }

  const last = await prisma.timetable.aggregate({ where: { userId: user.id }, _max: { version: true } });
  const version = (last._max.version ?? 0) + 1;

  const item = await prisma.timetable.create({
    data: {
      userId: user.id,
      version,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : `v${version}`,
      note: typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 500) : null,
      source: ['generated', 'manual', 'restored'].includes(body.source) ? body.source : 'manual',
      score: typeof body.score === 'number' ? body.score : null,
      placed: body.lessons.length,
      unplaced: Number.isInteger(body.unplaced) ? body.unplaced : 0,
      lessons: body.lessons,
      snapshot: body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : {},
    },
    select: META,
  });
  await logHistory(user.id, item.source === 'generated' ? 'generate' : 'save', 'timetable', `v${item.version}${item.name !== `v${item.version}` ? ' · ' + item.name : ''} (${item.placed}${item.unplaced > 0 ? ' / −' + item.unplaced : ''})`);
  return NextResponse.json(item);
}
