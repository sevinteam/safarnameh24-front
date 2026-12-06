import { NextRequest, NextResponse } from 'next/server';
import { isLocalDocsAllowed, verifyDocsSessionToken } from '@/lib/docs-auth';
import { getFileDetailDoc, saveFileDetailDoc } from '@/lib/docs-loader';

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

  const filePath = req.nextUrl.searchParams.get('path') || '';
  if (!filePath.trim()) {
    return NextResponse.json(
      { error: 'مسیر فایل مشخص نشده است.' },
      { status: 400 },
    );
  }

  const fileDoc = await getFileDetailDoc(filePath);
  if (!fileDoc) {
    return NextResponse.json(
      { error: 'فایل موردنظر یافت نشد یا مسیر آن مجاز نیست.' },
      { status: 404 },
    );
  }

  return NextResponse.json({ fileDoc });
}

export async function PUT(req: NextRequest) {
  if (!isLocalDocsAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  if (!verifyDocsSessionToken(req.headers.get('authorization'))) {
    return NextResponse.json(
      { error: 'نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.' },
      { status: 401 },
    );
  }

  let body: { path?: unknown; rawMarkdown?: unknown } = {};
  try {
    body = (await req.json()) as { path?: unknown; rawMarkdown?: unknown };
  } catch {
    return NextResponse.json({ error: 'بدنه درخواست نامعتبر است.' }, { status: 400 });
  }

  if (
    typeof body.path !== 'string' ||
    !body.path.trim() ||
    typeof body.rawMarkdown !== 'string' ||
    !body.rawMarkdown.trim()
  ) {
    return NextResponse.json(
      { error: 'مسیر فایل و محتوای مستندات الزامی هستند.' },
      { status: 400 },
    );
  }

  const fileDoc = await saveFileDetailDoc(body.path, body.rawMarkdown);
  if (!fileDoc) {
    return NextResponse.json(
      { error: 'امکان ذخیره مستند برای این فایل وجود ندارد.' },
      { status: 404 },
    );
  }

  return NextResponse.json({ fileDoc });
}
