import { NextRequest, NextResponse } from 'next/server';
import { isLocalDocsAllowed, verifyDocsSessionToken } from '@/lib/docs-auth';
import { listDocSections } from '@/lib/docs-loader';

export async function GET(req: NextRequest) {
  if (!isLocalDocsAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  if (!verifyDocsSessionToken(req.headers.get('authorization'))) {
    return NextResponse.json(
      { error: 'برای مشاهده مستندات ابتدا وارد شوید.' },
      { status: 401 },
    );
  }

  const sections = await listDocSections();
  return NextResponse.json({ sections });
}
