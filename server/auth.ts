import crypto from 'crypto';

export type UserRole = 'admin' | 'operator' | 'viewer';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
}

export interface UserProfile extends AuthUser {
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export function toPublicUser(u: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...profile } = u;
  return profile;
}

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

const getSecret = (): string => {
  return (
    process.env.AUTH_SECRET ||
    process.env.DEYE_APP_SECRET ||
    'miangas-plts-dev-secret-change-in-prod'
  );
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signSessionToken(user: AuthUser): string {
  const payload = {
    sub: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string): AuthUser | null {
  try {
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expected = crypto.createHmac('sha256', getSecret()).update(body).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      sub: string;
      username: string;
      displayName: string;
      role: 'admin' | 'operator' | 'viewer';
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return {
      id: parsed.sub,
      username: parsed.username,
      displayName: parsed.displayName,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}
