import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/users - list known users (for the "known people" quick-login list)
export async function GET() {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json(users);
}

// POST /api/users { name } - login-or-create by name (no password, matches the original brief)
export async function POST(req) {
  const { name } = await req.json();
  const trimmed = (name || "").trim();
  if (!trimmed) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  const user = await prisma.user.upsert({
    where: { name: trimmed },
    update: {},
    create: { name: trimmed },
  });
  return NextResponse.json(user);
}
