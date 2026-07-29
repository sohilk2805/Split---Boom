import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

// AUTH_SECRET must be set as a real environment variable in production
// (Vercel: Settings -> Environment Variables). This fallback only exists
// so local dev doesn't crash if you forget to set one.
const SECRET = process.env.AUTH_SECRET || "dev-only-insecure-secret-change-me";

export const SESSION_COOKIE = "ledger_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days, in seconds

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signSession(userId) {
  return jwt.sign({ uid: userId }, SECRET, { expiresIn: SESSION_MAX_AGE });
}

export function verifySessionToken(token) {
  try {
    const payload = jwt.verify(token, SECRET);
    return payload.uid;
  } catch {
    return null;
  }
}

// Reads the session cookie (server-side only: route handlers) and returns
// the logged-in user, or null. Never throws.
export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const uid = verifySessionToken(token);
  if (!uid) return null;
  try {
    return await prisma.user.findUnique({ where: { id: uid } });
  } catch {
    return null;
  }
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
