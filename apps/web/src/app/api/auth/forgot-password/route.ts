import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { sendMail } from '@/lib/mailer';

const LOCALES = ['uz', 'ru', 'en'];

const TEXT: Record<string, { subject: string; body: string; button: string }> = {
  uz: {
    subject: 'JetSchedule — parolni tiklash',
    body: 'Parolni tiklash uchun quyidagi havolani oching. Havola 1 soat amal qiladi. Agar siz so‘ramagan bo‘lsangiz, bu xatga e’tibor bermang.',
    button: 'Parolni tiklash',
  },
  ru: {
    subject: 'JetSchedule — восстановление пароля',
    body: 'Чтобы задать новый пароль, откройте ссылку ниже. Ссылка действует 1 час. Если вы не запрашивали восстановление, просто проигнорируйте это письмо.',
    button: 'Восстановить пароль',
  },
  en: {
    subject: 'JetSchedule — reset your password',
    body: 'Open the link below to set a new password. The link is valid for 1 hour. If you did not request this, you can ignore this e-mail.',
    button: 'Reset password',
  },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const locale = LOCALES.includes(body.locale) ? (body.locale as string) : 'uz';

    if (email) {
      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        const token = randomBytes(32).toString('hex');
        await prisma.user.update({
          where: { id: user.id },
          data: {
            resetTokenHash: createHash('sha256').update(token).digest('hex'),
            resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000),
          },
        });

        const origin = process.env.APP_URL || request.nextUrl.origin;
        const link = `${origin}/${locale}/reset-password?token=${token}`;
        const t = TEXT[locale];
        await sendMail(
          email,
          t.subject,
          `<p>${t.body}</p><p><a href="${link}">${t.button}</a></p><p>${link}</p>`
        );
      }
    }

    // Same answer whether or not the address exists, so accounts can't be enumerated.
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'serverError' }, { status: 500 });
  }
}
