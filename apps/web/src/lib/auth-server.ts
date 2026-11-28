import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/jwt';

export async function getAuthUser(request: NextRequest) {
  const token = request.cookies.get('jetschedule_token')?.value;
  if (!token) return null;

  const userId = await verifyToken(token);
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, schoolName: true, role: true, createdAt: true },
  });

  return user;
}
