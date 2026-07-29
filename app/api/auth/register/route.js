import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signSession, SESSION_COOKIE, cookieOptions } from "@/lib/auth";

// POST /api/auth/register { name, password }
// If a user with this name already exists but has no password set (created
// before real auth existed - e.g. added as a group member by someone else),
// this "claims" that account by setting its password, preserving all their
// existing groups and expenses.
export async function POST(req) {
  const { name, password } = await req.json();
  const trimmed = (name || "").trim();

  if (!trimmed || !password || password.length < 6) {
    return NextResponse.json({ error: "Name and a password (6+ characters) are required" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { name: trimmed } });
  if (existing && existing.passwordHash) {
    return NextResponse.json({ error: "That name is already taken. Try logging in instead." }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = existing
      ? await prisma.user.update({ where: { id: existing.id }, data: { passwordHash } })
      : await prisma.user.create({ data: { name: trimmed, passwordHash } });
  } catch {
    return NextResponse.json({ error: "That name was just taken. Try another." }, { status: 409 });
  }

  const token = signSession(user.id);
  const res = NextResponse.json({ id: user.id, name: user.name });
  res.cookies.set(SESSION_COOKIE, token, cookieOptions);
  return res;
}
