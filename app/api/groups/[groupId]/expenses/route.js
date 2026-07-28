import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/groups/:groupId/expenses
// body: { description, amount, paidById, splits: [{ userId, amount }] }
export async function POST(req, { params }) {
  const { groupId } = await params;
  const { description, amount, paidById, splits } = await req.json();

  const trimmedDesc = (description || "").trim();
  const amt = Number(amount);

  if (!trimmedDesc || !amt || amt <= 0 || !paidById || !Array.isArray(splits) || splits.length === 0) {
    return NextResponse.json({ error: "Invalid expense payload" }, { status: 400 });
  }

  const splitSum = splits.reduce((s, x) => s + Number(x.amount || 0), 0);
  if (Math.abs(splitSum - amt) > 0.02) {
    return NextResponse.json({ error: "Splits must add up to the total amount" }, { status: 400 });
  }

  const expense = await prisma.expense.create({
    data: {
      groupId,
      description: trimmedDesc,
      amount: amt,
      paidById,
      splits: {
        create: splits.map((s) => ({ userId: s.userId, amount: Number(s.amount) })),
      },
    },
    include: { splits: { include: { user: true } }, paidBy: true },
  });

  return NextResponse.json(expense);
}
