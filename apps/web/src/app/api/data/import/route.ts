import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-server';
import { accountHasData, importAccount, parseExport } from '@/lib/transfer';
import { logHistory } from '@/lib/history';

export const maxDuration = 60;

// Reads an export file into the signed-in account. Only into an empty account,
// so nothing that is already there gets mixed up or lost.
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const file = parseExport(await request.json().catch(() => null));
  if (!file) return NextResponse.json({ error: 'badFile' }, { status: 400 });
  if (await accountHasData(user.id)) return NextResponse.json({ error: 'notEmpty' }, { status: 409 });

  try {
    const counts = await importAccount(user.id, file);
    await logHistory(user.id, 'import', 'account', `${file.schoolName} (${counts.teachers} / ${counts.classes} / ${counts.timetables})`);
    return NextResponse.json({ ok: true, counts });
  } catch (error) {
    console.error('Import failed:', error);
    return NextResponse.json({ error: 'serverError' }, { status: 500 });
  }
}
