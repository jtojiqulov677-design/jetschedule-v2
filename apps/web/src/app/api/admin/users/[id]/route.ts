import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminUser, describeUser } from '@/lib/auth-server';
import { isPlatformAdmin } from '@/lib/access';
import { logHistory } from '@/lib/history';
import { sendMail } from '@/lib/mailer';

type Ctx = { params: Promise<{ id: string }> };

// Let an account in, or switch it off — for platform administrators only.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const admin = await getAdminUser(request);
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const status = body?.status;
  if (status !== 'active' && status !== 'blocked') {
    return NextResponse.json({ error: 'status must be active or blocked' }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (target.id === admin.id || isPlatformAdmin(target.email)) {
    return NextResponse.json({ error: 'adminAccount' }, { status: 400 });
  }

  const wasWaiting = target.status === 'pending';
  const saved = await prisma.user.update({
    where: { id },
    data: { status, approvedAt: status === 'active' ? (target.approvedAt ?? new Date()) : target.approvedAt },
  });
  await logHistory(admin.id, 'update', 'account', `${saved.email} → ${status}`);

  if (status === 'active' && wasWaiting) {
    const link = `${(process.env.APP_URL || request.nextUrl.origin).replace(/\/$/, '')}/uz/login`;
    void sendMail(
      saved.email,
      'JetSchedule: hisobingiz tasdiqlandi',
      `<p>Hisobingiz tasdiqlandi. Endi maktabingiz uchun dars jadvali tuzishingiz mumkin.</p><p><a href="${link}">JetSchedule'ga kirish</a></p>`
    ).catch(() => false);
  }
  return NextResponse.json({ user: describeUser(saved) });
}
