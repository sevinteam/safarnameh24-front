import { NextRequest, NextResponse } from 'next/server';
import { runSeoAudit } from '@/lib/seoAuditEngine';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const refresh = request.nextUrl.searchParams.get('refresh') === '1';
    const report = await runSeoAudit(refresh);

    return NextResponse.json(report, {
      headers: {
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'خطا در تحلیل سئو' },
      { status: 500 },
    );
  }
}
