import { NextRequest, NextResponse } from 'next/server';

const TARGET_BASE_URL = 'https://cps.zarvantrip.com/api/v1';

const SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  Pragma: 'no-cache',
  Expires: '0',
  'X-Robots-Tag': 'noindex, nofollow',
};

interface DjangoProbeResult {
  ok: boolean;
  status: number;
  data: Record<string, unknown> | null;
  networkError?: boolean;
}

async function probeDjango(
  endpoint: string,
  authHeader: string,
  cookieHeader: string,
): Promise<DjangoProbeResult> {
  const headers = new Headers({
    Accept: 'application/json',
    Origin: 'https://zarvantrip.com',
    Referer: 'https://zarvantrip.com/',
  });

  if (authHeader) {
    headers.set('Authorization', authHeader);
  }
  if (cookieHeader) {
    headers.set('Cookie', cookieHeader);
  }

  try {
    const res = await fetch(`${TARGET_BASE_URL}/${endpoint}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(7000),
    });

    let data: Record<string, unknown> | null = null;
    try {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const parsed = await res.json();
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          data = (
            parsed.data && typeof parsed.data === 'object'
              ? parsed.data
              : parsed
          ) as Record<string, unknown>;
        }
      }
    } catch {
      data = null;
    }

    return {
      ok: res.ok,
      status: res.status,
      data,
    };
  } catch {
    return {
      ok: false,
      status: 504,
      data: null,
      networkError: true,
    };
  }
}

function hasExplicitNonAdminFlag(
  profile: Record<string, unknown> | null,
): boolean {
  if (!profile) return false;
  const hasStaffField = 'is_staff' in profile;
  const hasSuperField = 'is_superuser' in profile;
  const hasAdminField = 'is_admin' in profile;

  if (!hasStaffField && !hasSuperField && !hasAdminField) {
    return false;
  }

  return (
    profile.is_staff !== true &&
    profile.is_superuser !== true &&
    profile.is_admin !== true
  );
}

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')?.trim() || '';
  const cookieHeader = req.headers.get('cookie')?.trim() || '';

  const hasBearer = /^Bearer\s+\S+/i.test(authHeader);
  const hasCookieToken =
    /(?:^|;\s*)(?:access_token|access|refresh_token|sessionid)=/i.test(
      cookieHeader,
    );

  if (!hasBearer && !hasCookieToken) {
    return NextResponse.json(
      {
        authenticated: false,
        isAdmin: false,
        code: 'NOT_AUTHENTICATED',
        message: 'نشست فعالی یافت نشد. لطفاً با شماره ادمین وارد شوید.',
      },
      { status: 401, headers: SECURITY_HEADERS },
    );
  }

  const [profileProbe, ticketsAdminProbe, reviewAdminProbe] = await Promise.all(
    [
      probeDjango('natural-profiles/', authHeader, cookieHeader),
      probeDjango('tickets/admin/', authHeader, cookieHeader),
      probeDjango('hotel/reviews/admin/init/', authHeader, cookieHeader),
    ],
  );

  if (
    profileProbe.networkError &&
    ticketsAdminProbe.networkError &&
    reviewAdminProbe.networkError
  ) {
    return NextResponse.json(
      {
        authenticated: false,
        isAdmin: false,
        code: 'UPSTREAM_UNAVAILABLE',
        message:
          'ارتباط با سرور احراز هویت برقرار نشد. دسترسی تا زمان اتصال قفل است.',
      },
      { status: 504, headers: SECURITY_HEADERS },
    );
  }

  // If any admin endpoint or profile returns 401, treat session as unauthenticated
  if (
    ticketsAdminProbe.status === 401 ||
    reviewAdminProbe.status === 401 ||
    (profileProbe.status === 401 &&
      !ticketsAdminProbe.ok &&
      !reviewAdminProbe.ok)
  ) {
    return NextResponse.json(
      {
        authenticated: false,
        isAdmin: false,
        code: 'NOT_AUTHENTICATED',
        message:
          'نشست کاربری شما منقضی شده یا معتبر نیست. لطفاً مجدداً وارد شوید.',
      },
      { status: 401, headers: SECURITY_HEADERS },
    );
  }

  // Strictly block regular non-admin users (403 from Django or explicit non-staff flag)
  if (
    ticketsAdminProbe.status === 403 ||
    reviewAdminProbe.status === 403 ||
    hasExplicitNonAdminFlag(profileProbe.data)
  ) {
    return NextResponse.json(
      {
        authenticated: true,
        isAdmin: false,
        code: 'ADMIN_FORBIDDEN',
        message:
          'حساب کاربری شما دسترسی مدیریت (ادمین) ندارد. ورود فقط با شماره ادمین مجاز است.',
      },
      { status: 403, headers: SECURITY_HEADERS },
    );
  }

  // Require positive backend admin confirmation (fail closed otherwise)
  const adminConfirmed = ticketsAdminProbe.ok || reviewAdminProbe.ok;
  if (!adminConfirmed) {
    return NextResponse.json(
      {
        authenticated: profileProbe.ok,
        isAdmin: false,
        code: 'ADMIN_VERIFICATION_FAILED',
        message:
          'تایید دسترسی ادمین از سمت سرور ممکن نشد. دسترسی به سامانه تیکتینگ قفل ماند.',
      },
      { status: profileProbe.ok ? 403 : 502, headers: SECURITY_HEADERS },
    );
  }

  const profileData = profileProbe.data || {};
  return NextResponse.json(
    {
      authenticated: true,
      isAdmin: true,
      ticketingBackendReady: ticketsAdminProbe.ok,
      admin: {
        firstName:
          typeof profileData.first_name === 'string' && profileData.first_name
            ? profileData.first_name
            : 'ادمین',
        lastName:
          typeof profileData.last_name === 'string' && profileData.last_name
            ? profileData.last_name
            : 'پشتیبانی',
        phoneNumber:
          typeof profileData.phone_number === 'string'
            ? profileData.phone_number
            : '',
        image:
          typeof profileData.image === 'string' && profileData.image
            ? profileData.image
            : null,
      },
    },
    { status: 200, headers: SECURITY_HEADERS },
  );
}
