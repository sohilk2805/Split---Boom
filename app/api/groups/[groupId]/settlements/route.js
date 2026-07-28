import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/groups/:groupId/settlements  body: { fromId, toId, amount }
export async function POST(req, { params }) {
  const { groupId } = await params;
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
