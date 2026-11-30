import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminUser, describeUser } from '@/lib/auth-server';
import { approvalRequired } from '@/lib/access';

// Every account on the platform — for platform administrators only.
export async function GET(request: NextRequest) {
  const admin = await getAdminUser(request);
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const rows = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, email: true, schoolName: true, role: true, status: true, createdAt: true, approvedAt: true,
      _count: { select: { teachers: true, classes: true, activities: true, timetables: true } },
    },
  });
  const order = { pending: 0, active: 1, blocked: 2 } as const;
  const users = rows
    .map((row) => ({ ...describeUser(row), approvedAt: row.approvedAt, counts: row._count }))
    .sort((a, b) => order[a.status] - order[b.status]);

  return NextResponse.json({ users, approvalRequired: approvalRequired(), me: admin.id });
}
