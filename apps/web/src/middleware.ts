import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextRequest, NextResponse } from 'next/server';

const intlMiddleware = createMiddleware(routing);

const PUBLIC_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow API routes without auth
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // Run intl middleware first
  const response = intlMiddleware(request);

  // Check if path is a public auth page (after stripping locale prefix)
  const segments = pathname.split('/');
  // segments: ['', locale, ...rest]
  const pathWithoutLocale = '/' + segments.slice(2).join('/');

  const isPublicPath = PUBLIC_PATHS.some(
    (p) => pathWithoutLocale === p || pathWithoutLocale.startsWith(p + '/')
  );

  // Root page is public
  if (pathWithoutLocale === '/' || pathWithoutLocale === '') {
    return response;
  }

  if (isPublicPath) {
    return response;
  }

  // Check for session cookie on (app) routes
  const sessionCookie = request.cookies.get('jetschedule_token');
  if (!sessionCookie?.value) {
    // Redirect to login
    const locale = segments[1] && routing.locales.includes(segments[1] as 'uz' | 'ru' | 'en')
      ? segments[1]
      : routing.defaultLocale;
    const loginUrl = new URL(`/${locale}/login`, request.url);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/', '/(uz|ru|en)/:path*'],
};
