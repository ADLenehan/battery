import { cookies } from "next/headers";
import type { Session, SessionUser } from "./workos";

const SESSION_COOKIE = "battery_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function encryptSession(session: Session): string {
  return Buffer.from(JSON.stringify(session)).toString("base64");
}

function decryptSession(encrypted: string): Session | null {
  try {
    const data = JSON.parse(Buffer.from(encrypted, "base64").toString());
    return {
      ...data,
      expiresAt: new Date(data.expiresAt),
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE);

  if (!sessionCookie) {
    return null;
  }

  const session = decryptSession(sessionCookie.value);

  if (!session) {
    return null;
  }

  if (new Date() > session.expiresAt) {
    await clearSession();
    return null;
  }

  return session;
}

export async function setSession(session: Session): Promise<void> {
  const cookieStore = await cookies();
  const encrypted = encryptSession(session);

  cookieStore.set(SESSION_COOKIE, encrypted, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();

  if (!session) {
    throw new Error("Unauthorized");
  }

  return session;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getSession();
  return session?.user ?? null;
}
