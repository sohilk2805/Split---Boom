import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signSession, SESSION_COOKIE, cookieOptions } from "@/lib/auth";

// POST /api/auth/login { name, password }
export async function POST(req) {
  const { name, password } = await req.json();
  const trimmed = (name || "").trim();

  const user = await prisma.user.findUnique({ where: { name: trimmed } });
  if (!user || !user.passwordHash) {
    return NextResponse.json({ error: "No account found with that name. Try creating one." }, { status: 404 });
  }

  const ok = await verifyPassword(password || "", user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const token = signSession(user.id);
  const res = NextResponse.json({ id: user.id, name: user.name });
  res.cookies.set(SESSION_COOKIE, token, cookieOptions);
  return res;
}
