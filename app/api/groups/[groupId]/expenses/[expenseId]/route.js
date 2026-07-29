import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { CURRENCY_CODES } from "@/lib/currencies";

const VALID_CATEGORIES = ["food", "transport", "stay", "shopping", "entertainment", "groceries", "utilities", "travel", "other"];

async function assertMember(groupId, userId) {
  const membership = await prisma.groupMember.findUnique({ where: { groupId_userId: { groupId, userId } } });
  return !!membership;
}

// PATCH /api/groups/:groupId/expenses/:expenseId
// body: { description, amount, paidById, splits: [{ userId, amount }], category?, currency?, items? }
export async function PATCH(req, { params }) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { groupId, expenseId } = await params;
  if (!(await assertMember(groupId, sessionUser.id))) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }

  const existing = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!existing || existing.groupId !== groupId) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  const group = await prisma.group.findUnique({ where: { id: groupId } });

  const { description, amount, paidById, splits, category, currency, items } = await req.json();
  const trimmedDesc = (description || "").trim();
  const amt = Number(amount);
  const cat = VALID_CATEGORIES.includes(category) ? category : "other";
  const cur = CURRENCY_CODES.includes(currency) ? currency : group.currency;

  if (!trimmedDesc || !amt || amt <= 0 || !paidById || !Array.isArray(splits) || splits.length === 0) {
    return NextResponse.json({ error: "Invalid expense payload" }, { status: 400 });
  }
  const splitSum = splits.reduce((s, x) => s + Number(x.amount || 0), 0);
  if (Math.abs(splitSum - amt) > 0.02) {
    return NextResponse.json({ error: "Splits must add up to the total amount" }, { status: 400 });
  }

  // Replace splits entirely (simplest correct way to handle add/remove/change of participants)
  await prisma.split.deleteMany({ where: { expenseId } });
  const expense = await prisma.expense.update({
    where: { id: expenseId },
    data: {
      description: trimmedDesc,
      amount: amt,
      paidById,
      category: cat,
      currency: cur,
      itemsJson: Array.isArray(items) && items.length > 0 ? JSON.stringify(items) : null,
      splits: { create: splits.map((s) => ({ userId: s.userId, amount: Number(s.amount) })) },
    },
    include: { splits: { include: { user: true } }, paidBy: true },
  });

  return NextResponse.json(expense);
}

// DELETE /api/groups/:groupId/expenses/:expenseId
export async function DELETE(req, { params }) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { groupId, expenseId } = await params;
  if (!(await assertMember(groupId, sessionUser.id))) {
    return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });
  }

  const existing = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!existing || existing.groupId !== groupId) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  await prisma.expense.delete({ where: { id: expenseId } }); // splits cascade-delete via schema relation
  return NextResponse.json({ ok: true });
}
