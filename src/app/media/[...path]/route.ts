import { NextRequest, NextResponse } from 'next/server';

const MEDIA_BASE_URL = 'https://cps.safarnameh24.com/media';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const resolved = await params;
  const subPath = resolved.path ? resolved.path.join('/') : '';
  const search = req.nextUrl.search || '';
  return NextResponse.redirect(`${MEDIA_BASE_URL}/${subPath}${search}`, 307);
}
