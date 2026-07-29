import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { CURRENCY_CODES } from "@/lib/currencies";

// GET /api/groups/:groupId - full detail: members, expenses (with splits), settlements
export async function GET(req, { params }) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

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
  if (!group.members.some((m) => m.userId === sessionUser.id)) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }
  return NextResponse.json(group);
}

// POST /api/groups/:groupId - add a member by name (must already be a member yourself)
export async function POST(req, { params }) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { groupId } = await params;

  const existingGroup = await prisma.group.findUnique({ where: { id: groupId }, include: { members: true } });
  if (!existingGroup) return NextResponse.json({ error: "Group not found" }, { status: 404 });
  if (!existingGroup.members.some((m) => m.userId === sessionUser.id)) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }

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

// PATCH /api/groups/:groupId  body: { displayCurrency }
export async function PATCH(req, { params }) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { groupId } = await params;
  const existingGroup = await prisma.group.findUnique({ where: { id: groupId }, include: { members: true } });
  if (!existingGroup) return NextResponse.json({ error: "Group not found" }, { status: 404 });
  if (!existingGroup.members.some((m) => m.userId === sessionUser.id)) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }

  const { displayCurrency } = await req.json();
  if (!CURRENCY_CODES.includes(displayCurrency)) {
    return NextResponse.json({ error: "Unsupported currency" }, { status: 400 });
  }

  const group = await prisma.group.update({
    where: { id: groupId },
    data: { displayCurrency },
    include: { members: { include: { user: true } } },
  });
  return NextResponse.json(group);
}
