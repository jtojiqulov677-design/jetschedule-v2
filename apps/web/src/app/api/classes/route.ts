import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';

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
  const item = await prisma.schoolClass.create({
    data: {
      id: data.id || undefined,
      name: data.name,
      gradeLevel: data.gradeLevel,
      language: data.language || 'uz',
      capacity: data.capacity || 25,
      teacherId: data.teacherId || null,
      userId: user.id,
    },
  });
  return NextResponse.json(item);
}
