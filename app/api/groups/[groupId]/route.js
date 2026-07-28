import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/groups/:groupId - full detail: members, expenses (with splits), settlements
export async function GET(req, { params }) {
  const { groupId } = await params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: { include: { user: true } },
      expenses: {
        include: { splits: { include: { user: true } }, paidBy: true },
        orderBy: { createdAt: "asc" },
      },
      settlements: {
        include: { from: true, to: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!group) return NextResponse.json({ error: "Group not found" }, { status: 404 });
  return NextResponse.json(group);
}

// POST /api/groups/:groupId - add a member by name
export async function POST(req, { params }) {
  const { groupId } = await params;
  const { name } = await req.json();
  const trimmed = (name || "").trim();
  if (!trimmed) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  const user = await prisma.user.upsert({ where: { name: trimmed }, update: {}, create: { name: trimmed } });

  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId, userId: user.id } },
    update: {},
    create: { groupId, userId: user.id },
  });

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { members: { include: { user: true } } },
  });
  return NextResponse.json(group);
}
