import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const checks: Record<string, string> = {};
  
  // Check DATABASE_URL
  checks.hasDbUrl = process.env.DATABASE_URL ? 'yes' : 'no';
  checks.dbUrlPrefix = process.env.DATABASE_URL?.substring(0, 30) + '...' || 'missing';
  checks.hasJwtSecret = process.env.JWT_SECRET ? 'yes' : 'no';
  
  // Check DB connection
  try {
    await prisma.$connect();
    const result = await prisma.$queryRaw`SELECT 1 as ok`;
    checks.dbConnection = 'ok';
    checks.dbResult = JSON.stringify(result);
    
    const userCount = await prisma.user.count();
    checks.userCount = String(userCount);
  } catch (e: unknown) {
    checks.dbConnection = 'failed';
    checks.dbError = e instanceof Error ? e.message : String(e);
  } finally {
    await prisma.$disconnect();
  }
  
  return NextResponse.json(checks);
}
