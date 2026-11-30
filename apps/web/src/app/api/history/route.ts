import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';

// The signed-in user's own history, newest first.
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const limit = Math.min(500, Math.max(1, parseInt(params.get('limit') ?? '200', 10) || 200));
  const entity = params.get('entity');

  const items = await prisma.historyEntry.findMany({
    where: { userId: user.id, ...(entity ? { entity } : {}) },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { id: true, action: true, entity: true, label: true, createdAt: true },
  });
  return NextResponse.json(items);
}
