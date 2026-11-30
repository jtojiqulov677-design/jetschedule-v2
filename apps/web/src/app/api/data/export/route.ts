import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-server';
import { exportAccount } from '@/lib/transfer';

// All of the signed-in school's data as one JSON file.
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const file = await exportAccount(user.id, user.schoolName);
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(file), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="jetschedule-${day}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
