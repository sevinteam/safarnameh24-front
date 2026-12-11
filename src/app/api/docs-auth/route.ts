import { NextRequest, NextResponse } from 'next/server';
import {
  getDocsAuthStatus,
  isLocalDocsAllowed,
  issueDocsSessionToken,
  setupInitialDocsPassword,
  verifyDocsPassword,
} from '@/lib/docs-auth';

export async function GET() {
  if (!isLocalDocsAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const status = await getDocsAuthStatus();
  return NextResponse.json(status);
}

export async function POST(req: NextRequest) {
  if (!isLocalDocsAllowed()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  let body: { action?: unknown; password?: unknown } = {};
  try {
    body = (await req.json()) as { action?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 400 });
  }

  const action = body.action === 'setup' ? 'setup' : 'login';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!password.trim()) {
    return NextResponse.json(
      { error: 'لطفاً رمز عبور را وارد کنید.' },
      { status: 400 },
    );
  }

  if (action === 'setup') {
    const setupRes = await setupInitialDocsPassword(password);
    if (!setupRes.ok) {
      return NextResponse.json(
        { error: setupRes.error || 'امکان ثبت رمز اولیه وجود ندارد.' },
        { status: 409 },
      );
    }
    const token = issueDocsSessionToken();
    return NextResponse.json({ token });
  }

  const valid = await verifyDocsPassword(password);
  if (!valid) {
    return NextResponse.json(
      { error: 'رمز عبور واردشده صحیح نیست.' },
      { status: 401 },
    );
  }

  const token = issueDocsSessionToken();
  return NextResponse.json({ token });
}
