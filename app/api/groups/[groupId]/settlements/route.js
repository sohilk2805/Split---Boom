import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

// POST /api/groups/:groupId/settlements  body: { fromId, toId, amount }
export async function POST(req, { params }) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { groupId } = await params;
  const membership = await prisma.groupMember.findUnique({ where: { groupId_userId: { groupId, userId: sessionUser.id } } });
  if (!membership) return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });

  const { fromId, toId, amount } = await req.json();
  const amt = Number(amount);

  if (!fromId || !toId || !amt || amt <= 0) {
    return NextResponse.json({ error: "Invalid settlement payload" }, { status: 400 });
  }

  const settlement = await prisma.settlement.create({
    data: { groupId, fromId, toId, amount: amt },
    include: { from: true, to: true },
  });

  return NextResponse.json(settlement);
}
