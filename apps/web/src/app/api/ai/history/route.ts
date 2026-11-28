import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const messages = await prisma.aiChatMessage.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json(messages);
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await request.json();

  // Accept single message or array of messages
  const messages = Array.isArray(data) ? data : [data];
  
  const created = await prisma.aiChatMessage.createMany({
    data: messages.map((msg: { role: string; content: string; id?: string }) => ({
      id: msg.id || undefined,
      role: msg.role,
      content: msg.content,
      userId: user.id,
    })),
  });

  return NextResponse.json({ count: created.count });
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await prisma.aiChatMessage.deleteMany({ where: { userId: user.id } });
  return NextResponse.json({ success: true });
}
