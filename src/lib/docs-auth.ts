import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const AUTH_HASH_FILE = path.resolve(process.cwd(), 'docs', '.auth-hash.json');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

declare global {
  var __zarvanDocsSessionSecret: string | undefined;
}

export function isLocalDocsAllowed(): boolean {
  return process.env.NODE_ENV === 'development';
}

function getSessionSecret(): string {
  const envSecret = process.env.DOCS_SESSION_SECRET?.trim();
  if (envSecret) return envSecret;
  if (!globalThis.__zarvanDocsSessionSecret) {
    globalThis.__zarvanDocsSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__zarvanDocsSessionSecret;
}

type StoredAuthHash = {
  salt: string;
  hash: string;
  createdAt: string;
};

async function readStoredAuthHash(): Promise<StoredAuthHash | null> {
  try {
    const raw = await fs.readFile(AUTH_HASH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAuthHash>;
    if (
      typeof parsed?.salt === 'string' &&
      typeof parsed?.hash === 'string' &&
      parsed.salt.length > 0 &&
      parsed.hash.length > 0
    ) {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: parsed.createdAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getDocsAuthStatus(): Promise<{
  envConfigured: boolean;
  needsSetup: boolean;
}> {
  const envPassword = process.env.DOCS_ACCESS_PASSWORD?.trim();
  if (envPassword) {
    return { envConfigured: true, needsSetup: false };
  }
  const stored = await readStoredAuthHash();
  return { envConfigured: false, needsSetup: !stored };
}

export async function setupInitialDocsPassword(password: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const clean = password.trim();
  if (clean.length < 4 || clean.length > 128) {
    return { ok: false, error: 'رمز عبور باید بین ۴ تا ۱۲۸ کاراکتر باشد.' };
  }

  const status = await getDocsAuthStatus();
  if (!status.needsSetup) {
    return { ok: false, error: 'رمز عبور قبلاً تنظیم شده است.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(clean, salt, 64).toString('hex');
  const payload: StoredAuthHash = {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };

  await fs.mkdir(path.dirname(AUTH_HASH_FILE), { recursive: true });
  await fs.writeFile(AUTH_HASH_FILE, JSON.stringify(payload, null, 2), {
    encoding: 'utf8',
    flag: 'wx',
  });

  return { ok: true };
}

export async function verifyDocsPassword(password: string): Promise<boolean> {
  const clean = password.trim();
  if (!clean) return false;

  const envPassword = process.env.DOCS_ACCESS_PASSWORD?.trim();
  if (envPassword) {
    const a = crypto.createHash('sha256').update(clean).digest();
    const b = crypto.createHash('sha256').update(envPassword).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const stored = await readStoredAuthHash();
  if (!stored) return false;

  const derived = crypto.scryptSync(clean, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function issueDocsSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      scope: 'local-docs',
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
    }),
    'utf8',
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

export function verifyDocsSessionToken(authHeader?: string | null): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest();

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return false;
  }

  if (providedSig.length !== expectedSig.length) return false;
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as { scope?: string; exp?: number };
    return (
      decoded.scope === 'local-docs' &&
      typeof decoded.exp === 'number' &&
      Date.now() < decoded.exp
    );
  } catch {
    return false;
  }
}
