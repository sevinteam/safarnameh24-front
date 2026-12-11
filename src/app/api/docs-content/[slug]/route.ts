import { NextRequest, NextResponse } from 'next/server';
import { isLocalDocsAllowed, verifyDocsSessionToken } from '@/lib/docs-auth';
import { saveDocSection } from '@/lib/docs-loader';

type Params = {
  params: Promise<{ slug: string }>;
};

export async function PUT(req: NextRequest, { params }: Params) {
  if (!isLocalDocsAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  if (!verifyDocsSessionToken(req.headers.get('authorization'))) {
    return NextResponse.json(
      { error: 'نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.' },
      { status: 401 },
    );
  }

  const { slug } = await params;
  let body: { rawMarkdown?: unknown } = {};
  try {
    body = (await req.json()) as { rawMarkdown?: unknown };
  } catch {
    return NextResponse.json({ error: 'بدنه درخواست نامعتبر است.' }, { status: 400 });
  }

  if (typeof body.rawMarkdown !== 'string' || !body.rawMarkdown.trim()) {
    return NextResponse.json(
      { error: 'محتوای مستندات نمی‌تواند خالی باشد.' },
      { status: 400 },
    );
  }

  const updated = await saveDocSection(slug, body.rawMarkdown);
  if (!updated) {
    return NextResponse.json(
      { error: 'بخش موردنظر یافت نشد یا مسیر نامعتبر است.' },
      { status: 404 },
    );
  }

  return NextResponse.json({ section: updated });
}
