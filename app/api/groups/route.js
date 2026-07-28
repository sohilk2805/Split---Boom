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

const SUPPORTED_CURRENCIES = [
  "INR", "USD", "EUR", "GBP", "AED", "AUD", "CAD", "SGD", "JPY", "THB", "LKR", "NPR", "PKR",
  "BDT", "CNY", "HKD", "KRW", "IDR", "MYR", "PHP", "VND", "NZD", "CHF", "SEK", "NOK", "DKK",
  "ZAR", "SAR", "QAR", "EGP", "TRY", "MXN", "BRL",
];

// POST /api/groups { name, memberNames: string[], currency? } - creates a group, upserting any new member by name
export async function POST(req) {
  const { name, memberNames, currency } = await req.json();
  const trimmedName = (name || "").trim();
  const names = Array.from(new Set((memberNames || []).map((n) => n.trim()).filter(Boolean)));
  const cur = SUPPORTED_CURRENCIES.includes(currency) ? currency : "INR";

  if (!trimmedName || names.length < 2) {
    return NextResponse.json({ error: "Group needs a name and at least 2 members" }, { status: 400 });
  }

  const users = await Promise.all(
    names.map((n) => prisma.user.upsert({ where: { name: n }, update: {}, create: { name: n } }))
  );

  const group = await prisma.group.create({
    data: {
      name: trimmedName,
      currency: cur,
      members: { create: users.map((u) => ({ userId: u.id })) },
    },
    include: { members: { include: { user: true } } },
  });

  return NextResponse.json(group);
}
