import { SignJWT, jwtVerify } from 'jose';

function getSecret(): Uint8Array {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      // Never fall back to a known key in production: anyone could forge tokens.
      throw new Error('JWT_SECRET is not set (min 16 characters)');
    }
    return new TextEncoder().encode('jetschedule_dev_only_secret_not_for_production');
  }
  return new TextEncoder().encode(value);
}

export async function signToken(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return (payload.userId as string) ?? null;
  } catch {
    return null;
  }
}
