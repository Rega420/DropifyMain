import crypto from 'node:crypto';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32);

function getSigningKey(): Buffer {
  const fromEnv = process.env['SESSION_SECRET'];
  if (fromEnv && fromEnv.trim().length >= 16) {
    return crypto.createHash('sha256').update(fromEnv.trim()).digest();
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

export function hashSecret(raw: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(raw, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecretHash(raw: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(raw, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyPlaintextConstantTime(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export type TokenPayload =
  | { role: 'member'; userId: string; exp: number }
  | { role: 'admin'; exp: number };

export function signToken(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningKey())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expected = crypto
    .createHmac('sha256', getSigningKey())
    .update(body)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.role === 'member' && typeof parsed.userId === 'string' && parsed.userId.length > 0) {
      return parsed;
    }
    if (parsed.role === 'admin') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function isSafeImageUrl(value: string | null | undefined): boolean {
  if (!value) return true;
  if (value.length > 2_500_000) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  if (/^https:\/\//i.test(value) || /^http:\/\//i.test(value)) return true;
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(value);
}

export function isSafeSupportUrl(value: string | null | undefined): boolean {
  if (!value || !value.trim()) return true;
  const trimmed = value.trim();
  return /^(https?:\/\/|mailto:)/i.test(trimmed);
}

export function roundMoney(val: number): number {
  return Number(val.toFixed(2));
}
