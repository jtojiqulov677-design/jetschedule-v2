import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/jwt';
import { logHistory } from '@/lib/history';
import { adminEmails, approvalRequired, isPlatformAdmin } from '@/lib/access';
import { describeUser } from '@/lib/auth-server';
import { sendMail } from '@/lib/mailer';

export async function POST(request: NextRequest) {
  try {
    const { email, password, schoolName } = await request.json();

    if (!email || !password || !schoolName) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'invalidEmail' }, { status: 400 });
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 200) {
      return NextResponse.json({ error: 'passwordTooShort' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      return NextResponse.json({ error: 'emailExists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // With administrators configured, a new account waits until one of them lets it in.
    const waits = approvalRequired() && !isPlatformAdmin(email);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        schoolName: String(schoolName).slice(0, 200),
        status: waits ? 'pending' : 'active',
        approvedAt: waits ? null : new Date(),
      },
    });

    await logHistory(user.id, 'create', 'account', user.email);
    if (waits) {
      const link = `${(process.env.APP_URL || request.nextUrl.origin).replace(/\/$/, '')}/uz/admin/users`;
      const safe = (v: string) => v.replace(/[<>&"]/g, '');
      for (const admin of adminEmails()) {
        // the request does not fail if the mail cannot be sent
        void sendMail(
          admin,
          `JetSchedule: yangi so'rov — ${safe(user.schoolName)}`,
          `<p><b>${safe(user.schoolName)}</b> (${safe(user.email)}) JetSchedule'dan foydalanishga ruxsat so'radi.</p><p><a href="${link}">Foydalanuvchilar bo'limini ochish</a></p>`
        ).catch(() => false);
      }
    }
    const token = await signToken(user.id);

    const response = NextResponse.json({
      user: describeUser(user),
    });

    response.cookies.set('jetschedule_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'serverError' }, { status: 500 });
  }
}
