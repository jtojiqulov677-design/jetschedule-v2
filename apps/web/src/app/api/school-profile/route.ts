import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth-server';
import { logHistory } from '@/lib/history';

const MAX_LOGO_CHARS = 600_000; // ≈ 450 KB image
const LOGO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const TEXT_FIELDS: Record<string, number> = {
  fullName: 300, address: 300, phone: 60, email: 120, website: 120, directorName: 120, academicYear: 40,
};

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const profile = await prisma.schoolProfile.findUnique({ where: { userId: user.id } });
  return NextResponse.json({
    schoolName: user.schoolName,
    fullName: profile?.fullName ?? '',
    address: profile?.address ?? '',
    phone: profile?.phone ?? '',
    email: profile?.email ?? '',
    website: profile?.website ?? '',
    directorName: profile?.directorName ?? '',
    academicYear: profile?.academicYear ?? '',
    logo: profile?.logo ?? null,
    weekDays: profile?.weekDays ?? 5,
    printSettings: profile?.printSettings ?? {},
    solverSettings: profile?.solverSettings ?? {},
  });
}

// Partial update: only the fields present in the body are changed.
export async function PUT(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  if (!isObject(body)) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const data: Record<string, unknown> = {};
  for (const [key, max] of Object.entries(TEXT_FIELDS)) {
    if (typeof body[key] === 'string') data[key] = (body[key] as string).trim().slice(0, max);
  }
  if (body.weekDays !== undefined) data.weekDays = body.weekDays === 6 ? 6 : 5;
  if (isObject(body.printSettings)) data.printSettings = body.printSettings;
  if (isObject(body.solverSettings)) data.solverSettings = body.solverSettings;

  if (body.logo === null) data.logo = null;
  else if (typeof body.logo === 'string') {
    if (body.logo.length > MAX_LOGO_CHARS || !LOGO_RE.test(body.logo)) {
      return NextResponse.json({ error: 'invalidLogo' }, { status: 400 });
    }
    data.logo = body.logo;
  }

  let schoolName: string | undefined;
  if (body.schoolName !== undefined) {
    schoolName = typeof body.schoolName === 'string' ? body.schoolName.trim().slice(0, 200) : '';
    if (!schoolName) return NextResponse.json({ error: 'schoolNameRequired' }, { status: 400 });
  }

  await prisma.$transaction([
    ...(schoolName ? [prisma.user.update({ where: { id: user.id }, data: { schoolName } })] : []),
    prisma.schoolProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data },
      update: data,
    }),
  ]);

  const rulesOnly = Object.keys(data).length === 1 && 'solverSettings' in data && !schoolName;
  await logHistory(user.id, 'update', rulesOnly ? 'rules' : 'profile', '');
  return NextResponse.json({ success: true });
}
