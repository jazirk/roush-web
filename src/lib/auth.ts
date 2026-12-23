import "server-only";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { sealData, unsealData } from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getDb, schema } from "@/db";
import type { StaffRole } from "@/db/schema";

export const SESSION_COOKIE = "roush_admin";
const MAX_AGE = 60 * 60 * 12; // 12 hours

function password() {
  const p = process.env.SESSION_PASSWORD;
  if (p && p.length >= 32) return p;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("SESSION_PASSWORD must be set to a random string of at least 32 characters.");
  }
  return "local-development-session-password-change-me-please";
}

export type SessionUser = { id: number; name: string; email: string; role: StaffRole; branchId: number | null };

export async function createSession(staffId: number) {
  const sealed = await sealData({ staffId }, { password: password(), ttl: MAX_AGE });
  (await cookies()).set(SESSION_COOKIE, sealed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in staff member, or null. Reads the session cookie, so call it inside <Suspense>. */
export async function getCurrentStaff(): Promise<SessionUser | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  // Checking the seal's expiry reads the current time. With Partial Prefetching, cookies can
  // resolve while Next builds the page shell, where reading the time is not allowed, so wait
  // for the real request first. Staff checks must be fresh on every request anyway.
  await connection();
  let staffId: number | undefined;
  try {
    ({ staffId } = await unsealData<{ staffId?: number }>(raw, { password: password(), ttl: MAX_AGE }));
  } catch {
    return null;
  }
  if (!staffId) return null;
  const db = await getDb();
  const [s] = await db.select().from(schema.staff).where(eq(schema.staff.id, staffId)).limit(1);
  if (!s) return null;
  return { id: s.id, name: s.name, email: s.email, role: s.role, branchId: s.branchId };
}

/**
 * Use at the top of every admin page and Server Action. Redirects to the login
 * page when signed out, and to the dashboard when the role isn't allowed.
 */
export async function requireStaff(roles: StaffRole[] = ["owner", "manager", "branch"]): Promise<SessionUser> {
  const me = await getCurrentStaff();
  if (!me) redirect("/admin/login");
  if (!roles.includes(me.role)) redirect("/admin?denied=1");
  return me;
}

export const MANAGERS: StaffRole[] = ["owner", "manager"];

let dummyHash: string | undefined;

export async function verifyLogin(email: string, pass: string) {
  const db = await getDb();
  const [s] = await db.select().from(schema.staff).where(eq(schema.staff.email, email.trim().toLowerCase())).limit(1);
  if (!s) {
    // Spend the same time as a real check so emails can't be guessed by timing.
    dummyHash ??= await bcrypt.hash("not-a-real-password", 10);
    await bcrypt.compare(pass, dummyHash);
    return null;
  }
  return (await bcrypt.compare(pass, s.passwordHash)) ? s : null;
}

export const hashPassword = (p: string) => bcrypt.hash(p, 10);
