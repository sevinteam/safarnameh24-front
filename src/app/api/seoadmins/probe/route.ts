import { NextRequest, NextResponse } from 'next/server';
import { probeLivePath } from '@/lib/seoAuditEngine';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get('path') || '/';
  const host = request.nextUrl.searchParams.get('host') || 'safarnameh24.com';

  const result = await probeLivePath(path, host);
  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
    },
  });
}
