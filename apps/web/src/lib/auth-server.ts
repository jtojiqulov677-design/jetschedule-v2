import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/jwt';
import { effectiveStatus, isPlatformAdmin, type AccountStatus } from '@/lib/access';

export interface SessionUser {
  id: string;
  email: string;
  schoolName: string;
  role: string;
  createdAt: Date;
  /** active = may use the platform; pending = waits for an administrator; blocked = switched off */
  status: AccountStatus;
  /** platform administrator: lets other accounts in */
  isAdmin: boolean;
}

/** What the browser is told about an account. */
export function describeUser(row: { id: string; email: string; schoolName: string; role: string; createdAt: Date; status: string }): SessionUser {
  return {
    id: row.id,
    email: row.email,
    schoolName: row.schoolName,
    role: row.role,
    createdAt: row.createdAt,
    status: effectiveStatus(row.email, row.status),
    isAdmin: isPlatformAdmin(row.email),
  };
}

/** The signed-in account, whatever its state. Use it only where a waiting or blocked account may get an answer. */
export async function getSessionUser(request: NextRequest): Promise<SessionUser | null> {
  const token = request.cookies.get('jetschedule_token')?.value;
  if (!token) return null;

  const userId = await verifyToken(token);
  if (!userId) return null;

  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, schoolName: true, role: true, createdAt: true, status: true },
  });
  return row ? describeUser(row) : null;
}

/** The signed-in account if it may use the platform. Waiting and blocked accounts get nothing. */
export async function getAuthUser(request: NextRequest): Promise<SessionUser | null> {
  const user = await getSessionUser(request);
  return user && user.status === 'active' ? user : null;
}

/** The signed-in account if it is a platform administrator. */
export async function getAdminUser(request: NextRequest): Promise<SessionUser | null> {
  const user = await getSessionUser(request);
  return user && user.isAdmin ? user : null;
}
