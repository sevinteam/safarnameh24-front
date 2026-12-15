import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { shouldSendNoIndexForHost } from '@/lib/seo';

const PRIVATE_ROBOTS_PREFIXES = [
  '/seoadmins',
  '/admins',
  '/admin',
  '/dashboard',
  '/payment',
  '/docs',
  '/api',
  '/review',
  '/admin-review',
  '/tourism-magazine',
];

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const hostHeader =
    request.headers.get('x-forwarded-host') || request.headers.get('host');
  const pathname = request.nextUrl.pathname;

  const isPrivatePath = PRIVATE_ROBOTS_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isPrivatePath || shouldSendNoIndexForHost(hostHeader)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon.png|font/|image/|images/).*)',
  ],
};
