import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();
    if (typeof token !== 'string' || !token || typeof password !== 'string') {
      return NextResponse.json({ error: 'invalidToken' }, { status: 400 });
    }
    if (password.length < 6 || password.length > 200) {
      return NextResponse.json({ error: 'passwordTooShort' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: createHash('sha256').update(token).digest('hex'),
        resetTokenExpires: { gt: new Date() },
      },
    });
    if (!user) return NextResponse.json({ error: 'invalidToken' }, { status: 400 });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(password, 10),
        resetTokenHash: null,
        resetTokenExpires: null,
      },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'serverError' }, { status: 500 });
  }
}
