import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/groups?userId=xxx - groups the given user belongs to
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });

  const groups = await prisma.group.findMany({
    where: { members: { some: { userId } } },
    include: { members: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(groups);
}

// POST /api/groups { name, memberNames: string[] } - creates a group, upserting any new member by name
export async function POST(req) {
  const { name, memberNames } = await req.json();
  const trimmedName = (name || "").trim();
  const names = Array.from(new Set((memberNames || []).map((n) => n.trim()).filter(Boolean)));

  if (!trimmedName || names.length < 2) {
    return NextResponse.json({ error: "Group needs a name and at least 2 members" }, { status: 400 });
  }

  const users = await Promise.all(
    names.map((n) => prisma.user.upsert({ where: { name: n }, update: {}, create: { name: n } }))
  );

  const group = await prisma.group.create({
    data: {
      name: trimmedName,
      members: { create: users.map((u) => ({ userId: u.id })) },
    },
    include: { members: { include: { user: true } } },
  });

  return NextResponse.json(group);
}
