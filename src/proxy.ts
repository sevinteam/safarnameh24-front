import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getBackendApiBaseUrl, safeDecode, shouldSendNoIndexForHost } from '@/lib/seo';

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

async function resolveShortLinkSlug(id: string): Promise<string | null> {
  const baseUrl = getBackendApiBaseUrl();
  try {
    const directRes = await fetch(`${baseUrl}/blog/articles/${encodeURIComponent(id)}/`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
      cache: 'no-store',
    });
    if (directRes.ok) {
      const directData = (await directRes.json()) as { slug?: string };
      if (directData?.slug) return directData.slug;
    }
  } catch {
    // Fallback to list lookup below
  }

  try {
    const listRes = await fetch(`${baseUrl}/blog/articles/?page_size=100`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
      cache: 'no-store',
    });
    if (listRes.ok) {
      const listData = (await listRes.json()) as
        | Array<{ id?: number | string; slug?: string }>
        | { results?: Array<{ id?: number | string; slug?: string }> };
      const items = Array.isArray(listData) ? listData : listData?.results ?? [];
      const match = items.find((item) => String(item?.id) === id && item?.slug);
      if (match?.slug) return match.slug;
    }
  } catch {
    return null;
  }

  return null;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const shortLinkId = request.nextUrl.searchParams.get('p')?.trim();

  if (pathname === '/' && shortLinkId && /^\d+$/.test(shortLinkId)) {
    const slug = await resolveShortLinkSlug(shortLinkId);
    if (slug) {
      const target = new URL(
        `/blog/${encodeURIComponent(safeDecode(slug))}`,
        request.url,
      );
      return NextResponse.redirect(target, 307);
    }
  }

  const response = NextResponse.next();
  const hostHeader =
    request.headers.get('x-forwarded-host') || request.headers.get('host');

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
