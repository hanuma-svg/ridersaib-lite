import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import type { SessionUser } from '@/lib/types/database';
import { userRoleSchema } from '@/lib/validation/schemas';

export const SESSION_COOKIE_NAME = 'ridersaib_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getJwtSecret(): Uint8Array {
  const rawSecret =
    process.env.AUTH_SECRET || 'ridersaib-lite-demo-dev-secret-change-in-production-32c';
  return new TextEncoder().encode(rawSecret);
}

/**
 * Signs a compact JWT for the demo session cookie.
 */
export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    role: user.role,
    name: user.name,
    phone: user.phone,
    zone_id: user.zone_id,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

/**
 * Verifies a session JWT and extracts the SessionUser payload.
 */
export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const parsedRole = userRoleSchema.safeParse(payload.role);
    if (
      !parsedRole.success ||
      typeof payload.sub !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.phone !== 'string' ||
      typeof payload.zone_id !== 'string'
    ) {
      return null;
    }

    return {
      id: payload.sub,
      role: parsedRole.data,
      name: payload.name,
      phone: payload.phone,
      zone_id: payload.zone_id,
    };
  } catch {
    return null;
  }
}

/**
 * Reads and verifies the current session from Next.js request cookies.
 */
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
