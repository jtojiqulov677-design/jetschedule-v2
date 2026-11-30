import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Public liveness check. Deliberately reveals nothing about configuration.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: 'ok' });
  } catch {
    return NextResponse.json({ status: 'db_unavailable' }, { status: 503 });
  }
}
