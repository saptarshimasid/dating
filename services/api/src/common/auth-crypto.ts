import * as crypto from 'node:crypto';

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'vybeme-dev-access-secret-do-not-use-in-prod-32bytes';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'vybeme-dev-refresh-secret-do-not-use-in-prod-32bytes';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(key, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export interface TokenPayload {
  sub: string;
  role: string;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
  jti: string;
}

export function signJwt(payload: Omit<TokenPayload, 'iat' | 'exp' | 'jti'>, ttlSeconds: number, kind: 'access' | 'refresh'): string {
  const secret = kind === 'access' ? ACCESS_SECRET : REFRESH_SECRET;
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: TokenPayload = {
    ...payload,
    type: kind,
    iat: now,
    exp: now + ttlSeconds,
    jti: crypto.randomUUID(),
  };
  const body = base64Url(JSON.stringify(fullPayload));
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${signature}`;
}

export function verifyJwt(token: string, kind: 'access' | 'refresh'): TokenPayload | null {
  try {
    const secret = kind === 'access' ? ACCESS_SECRET : REFRESH_SECRET;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${header}.${body}`)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(base64UrlDecode(body)) as TokenPayload;
    if (decoded.type !== kind) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Generates a standard LiveKit JWT access token when credentials are present.
 * Returns null in unconfigured dev environments so the frontend gracefully switches
 * to clearly labeled WebRTC local preview mode.
 */
export function generateLiveKitToken(roomName: string, identity: string, name: string): { token: string | null; mediaMode: 'livekit' | 'webrtc-dev-preview'; url: string } {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.LIVEKIT_URL || 'ws://localhost:7880';
  if (!apiKey || !apiSecret) {
    return { token: null, mediaMode: 'webrtc-dev-preview', url };
  }
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      iss: apiKey,
      sub: identity,
      name,
      nbf: now - 10,
      exp: now + 3600,
      video: { roomJoin: true, room: roomName, canPublish: true, canSubscribe: true, canPublishData: true },
    })
  );
  const sig = crypto
    .createHmac('sha256', apiSecret)
    .update(`${header}.${payload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return { token: `${header}.${payload}.${sig}`, mediaMode: 'livekit', url };
}

export function verifyWebhookHmac(rawBody: string, signatureHeader: string, secret: string): boolean {
  if (!signatureHeader || !secret) return false;
  const computed = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(computed);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
