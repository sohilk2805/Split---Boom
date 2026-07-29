"use client";

import { useEffect, useMemo, useState, use as usePromise } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt, ArrowRight, Check, X, UserPlus } from "lucide-react";
import { Avatar, Screen, TopBar, Fab, Sheet, inputStyle, btnPrimary, fmt, SkeletonList, SkeletonRow, CATEGORIES, CategoryIcon, FxHint, CURRENCIES } from "@/components/ui";
import { computeBalances, simplifyDebts } from "@/lib/balances";
import { getRate } from "@/lib/fx";

export default function GroupPage({ params }) {
  const { groupId } = usePromise(params);
  const router = useRouter();
  const [me, setMe] = useState(undefined);
  const [group, setGroup] = useState(null);
  const [tab, setTab] = useState("activity");
  const [showAdd, setShowAdd] = useState(false);
  const [settleTxn, setSettleTxn] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [rates, setRates] = useState({});

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((user) => {
        if (!user) {
          router.replace("/login");
          return;
        }
        setMe(user);
      });
  }, [router]);

  async function load() {
    const res = await fetch(`/api/groups/${groupId}`);
    if (res.ok) setGroup(await res.json());
  }

  useEffect(() => {
    if (me) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, groupId]);

  const displayCurrency = group?.displayCurrency || group?.currency || "INR";

  const idToName = useMemo(() => {
    if (!group) return {};
    const m = {};
    group.members.forEach((gm) => (m[gm.user.id] = gm.user.name));
    return m;
  }, [group]);

  // Every expense can have its own currency now - fetch a live rate for
  // each one that differs from the group's display currency.
  useEffect(() => {
    if (!group) return;
    const needed = Array.from(
      new Set(group.expenses.map((e) => e.currency || group.currency).filter((c) => c !== displayCurrency))
    );
    needed.forEach((code) => {
      if (rates[code] !== undefined) return;
      getRate(code, displayCurrency).then((r) => {
        setRates((prev) => ({ ...prev, [code]: r ?? 1 }));
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, displayCurrency]);

  const balances = useMemo(() => {
    if (!group) return {};
    return computeBalances(
      group.members.map((gm) => gm.user),
      group.expenses,
      group.settlements,
      rates,
      displayCurrency
    );
  }, [group, rates, displayCurrency]);

  const txns = useMemo(() => simplifyDebts(balances, idToName), [balances, idToName]);
  const myBalance = me ? balances[me.id] || 0 : 0;

  async function setDisplayCurrency(code) {
    const res = await fetch(`/api/groups/${groupId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayCurrency: code }),
    });
    if (res.ok) {
      const updated = await res.json();
      setGroup((prev) => ({ ...prev, displayCurrency: updated.displayCurrency }));
    }
  }

  async function addMember(name) {
    if (!name.trim()) return;
    const res = await fetch(`/api/groups/${groupId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const g = await res.json();
    setGroup((prev) => ({ ...prev, members: g.members }));
  }

  async function recordSettlement(txn) {
    const optimistic = {
      id: `optimistic-${Date.now()}`,
      fromId: txn.fromId,
      toId: txn.toId,
      amount: txn.amount,
      from: { id: txn.fromId, name: txn.from },
      to: { id: txn.toId, name: txn.to },
    };
    setGroup((prev) => ({ ...prev, settlements: [...prev.settlements, optimistic] }));
    setSettleTxn(null);

    try {
      const res = await fetch(`/api/groups/${groupId}/settlements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromId: txn.fromId, toId: txn.toId, amount: txn.amount }),
      });
      if (!res.ok) throw new Error("settlement failed");
      load(); // quietly reconcile with the real record (real id, timestamp)
    } catch {
      // roll back the optimistic entry if the save actually failed
      setGroup((prev) => ({ ...prev, settlements: prev.settlements.filter((s) => s.id !== optimistic.id) }));
    }
  }

  if (!me || !group) {
    return (
      <Screen>
        <TopBar title="" />
        <div style={{ padding: "14px 16px 0" }}>
          <div className="ledger-skeleton" style={{ height: 84, borderRadius: 14, marginBottom: 14 }} />
          <div className="ledger-skeleton" style={{ height: 36, borderRadius: 8, marginBottom: 14 }} />
          <SkeletonList count={4} height={64} />
        </div>
      </Screen>
    );
  }

  const members = group.members.map((gm) => gm.user);

  return (
    <Screen>
      <TopBar
        title={group.name}
        onBack={() => router.push("/")}
        right={
          <div style={{ fontSize: 12, opacity: 0.8, border: "1px solid rgba(246,243,234,0.4)", borderRadius: 20, padding: "3px 10px" }}>
            {displayCurrency}
          </div>
        }
      />
      <div style={{ padding: "14px 16px 0" }}>
        <div
          className="ledger-hero"
          style={{
            background: "linear-gradient(135deg, var(--ledger) 0%, #163a2c 100%)",
            color: "var(--paper)",
            borderRadius: 16,
            padding: "18px 18px 20px",
            marginBottom: 16,
            boxShadow: "0 8px 20px rgba(18,38,30,0.25)",
          }}
        >
          <div style={{ fontSize: 12, opacity: 0.7, textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 600 }}>
            {myBalance >= 0 ? "You are owed" : "You owe"}
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 700,
              fontFamily: "Georgia, serif",
              color: myBalance >= 0 ? "#8FD9B0" : "#E9A48D",
              marginTop: 4,
              letterSpacing: -0.5,
            }}
          >
            {fmt(Math.abs(myBalance), displayCurrency)}
          </div>
          <FxHint amount={Math.abs(myBalance)} currency={displayCurrency} style={{ marginTop: 4, color: "rgba(246,243,234,0.65)" }} />
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
          {["activity", "balances"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                flex: 1,
                padding: "8px 0",
                borderRadius: 8,
                border: "none",
                background: tab === t ? "var(--ink)" : "transparent",
                color: tab === t ? "var(--paper)" : "var(--ink)",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 600,
                textTransform: "capitalize",
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: "8px 16px 90px", flex: 1 }}>
        {tab === "activity" ? (
          group.expenses.length === 0 ? (
            <div style={{ textAlign: "center", marginTop: 50, color: "var(--faint)" }}>
              <Receipt size={32} style={{ opacity: 0.5, marginBottom: 8 }} />
              <div>No expenses yet</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[...group.expenses].reverse().map((e) => {
                const mySplit = e.splits.find((s) => s.userId === me.id);
                return (
                  <div
                    key={e.id}
                    className="ledger-card ledger-row-enter"
                    onClick={() => !e.id.startsWith("optimistic-") && setEditingExpense(e)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: 12,
                      background: "#fff",
                      borderRadius: 12,
                      border: "1px solid var(--line)",
                      cursor: e.id.startsWith("optimistic-") ? "default" : "pointer",
                    }}
                  >
                    <CategoryIcon id={e.category} size={17} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{e.description}</div>
                      <div style={{ fontSize: 12, color: "var(--faint)" }}>
                        {e.paidBy.name} paid {fmt(e.amount, e.currency || group.currency)}
                      </div>
                      {e.itemsJson && (
                        <div style={{ fontSize: 11, color: "var(--faint)", marginTop: 2, fontStyle: "italic" }}>
                          {(() => {
                            try {
                              const parsed = JSON.parse(e.itemsJson);
                              return `${parsed.length} items: ${parsed.map((it) => it.name).join(", ")}`;
                            } catch {
                              return null;
                            }
                          })()}
                        </div>
                      )}
                    </div>
                    {mySplit && (
                      <div style={{ textAlign: "right", fontSize: 13 }}>
                        <div style={{ color: e.paidById === me.id ? "var(--mint)" : "var(--rust)", fontWeight: 600 }}>
                          {e.paidById === me.id ? "lent " : "your share "}
                          {fmt(e.paidById === me.id ? e.amount - mySplit.amount : mySplit.amount, e.currency || group.currency)}
                        </div>
                        <FxHint
                          amount={e.paidById === me.id ? e.amount - mySplit.amount : mySplit.amount}
                          currency={e.currency || group.currency}
                          to={displayCurrency}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div>
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1 }}>
                  Balances
                </div>
                <select
                  value={displayCurrency}
                  onChange={(e) => setDisplayCurrency(e.target.value)}
                  style={{
                    fontSize: 12,
                    padding: "3px 6px",
                    borderRadius: 6,
                    border: "1px solid var(--line)",
                    background: "#fff",
                    color: "var(--faint)",
                  }}
                  title="Show balances in"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      Show in {c.code}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {members.map((m) => {
                  const v = balances[m.id] || 0;
                  return (
                    <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0" }}>
                      <Avatar name={m.name} size={30} />
                      <div style={{ flex: 1, fontSize: 14 }}>{m.name}</div>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 14,
                          color: v > 0.005 ? "var(--mint)" : v < -0.005 ? "var(--rust)" : "var(--faint)",
                        }}
                      >
                        {v > 0.005 ? "+" : ""}
                        {fmt(v, displayCurrency)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <button
                onClick={() => {
                  const name = prompt("Add member name");
                  if (name) addMember(name);
                }}
                style={{
                  marginTop: 10,
                  background: "none",
                  border: "1px dashed var(--line)",
                  borderRadius: 10,
                  padding: "8px 12px",
                  fontSize: 13,
                  color: "var(--faint)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <UserPlus size={14} /> Add member
              </button>
            </div>
            <div>
              <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                Settle up
              </div>
              {txns.length === 0 ? (
                <div style={{ color: "var(--faint)", fontSize: 13 }}>All settled up.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {txns.map((t, i) => (
                    <div
                      key={i}
                      className="ledger-card"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: 12,
                        background: "#fff",
                        border: "1px solid var(--line)",
                        borderRadius: 12,
                        fontSize: 13,
                      }}
                    >
                      <Avatar name={t.from} size={26} />
                      <span style={{ fontWeight: 600 }}>{t.from}</span>
                      <ArrowRight size={14} color="var(--faint)" />
                      <span style={{ fontWeight: 600 }}>{t.to}</span>
                      <Avatar name={t.to} size={26} />
                      <div style={{ flex: 1, textAlign: "right" }}>
                        <div style={{ fontWeight: 700 }}>{fmt(t.amount, displayCurrency)}</div>
                        <FxHint amount={t.amount} currency={displayCurrency} />
                      </div>
                      {(t.fromId === me.id || t.toId === me.id) && (
                        <button
                          onClick={() => setSettleTxn(t)}
                          style={{
                            background: "var(--mint)",
                            color: "#fff",
                            border: "none",
                            borderRadius: 8,
                            padding: "6px 10px",
                            fontSize: 12,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Check size={13} /> Settle
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {group.settlements.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                    Settled history
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {[...group.settlements].reverse().map((s) => (
                      <div key={s.id} style={{ fontSize: 12, color: "var(--faint)", display: "flex", justifyContent: "space-between" }}>
                        <span>
                          {s.from.name} → {s.to.name}
                        </span>
                        <span>{fmt(s.amount, displayCurrency)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <Fab onClick={() => setShowAdd(true)} icon={<Plus size={24} />} />

      {showAdd && (
        <AddExpenseSheet
          members={members}
          me={me}
          currency={group.currency}
          onClose={() => setShowAdd(false)}
          onSave={async (payload) => {
            const optimistic = {
              id: `optimistic-${Date.now()}`,
              description: payload.description,
              amount: payload.amount,
              paidById: payload.paidById,
              paidBy: members.find((m) => m.id === payload.paidById),
              splits: payload.splits.map((s) => ({ userId: s.userId, amount: s.amount })),
              category: payload.category || "other",
              currency: payload.currency || group.currency,
              itemsJson: payload.items && payload.items.length > 0 ? JSON.stringify(payload.items) : null,
            };
            setGroup((prev) => ({ ...prev, expenses: [...prev.expenses, optimistic] }));
            setShowAdd(false);

            try {
              const res = await fetch(`/api/groups/${groupId}/expenses`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              if (!res.ok) throw new Error("save failed");
              load(); // quietly reconcile with the real record
            } catch {
              setGroup((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== optimistic.id) }));
            }
          }}
        />
      )}

      {editingExpense && (
        <AddExpenseSheet
          members={members}
          me={me}
          currency={group.currency}
          existing={editingExpense}
          onClose={() => setEditingExpense(null)}
          onDelete={async () => {
            const id = editingExpense.id;
            setGroup((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
            setEditingExpense(null);
            try {
              const res = await fetch(`/api/groups/${groupId}/expenses/${id}`, { method: "DELETE" });
              if (!res.ok) throw new Error("delete failed");
            } catch {
              load(); // reconcile if the delete actually failed
            }
          }}
          onSave={async (payload) => {
            const id = editingExpense.id;
            const updated = {
              ...editingExpense,
              description: payload.description,
              amount: payload.amount,
              paidById: payload.paidById,
              paidBy: members.find((m) => m.id === payload.paidById),
              splits: payload.splits.map((s) => ({ userId: s.userId, amount: s.amount })),
              category: payload.category || "other",
              currency: payload.currency || group.currency,
              itemsJson: payload.items && payload.items.length > 0 ? JSON.stringify(payload.items) : null,
            };
            setGroup((prev) => ({ ...prev, expenses: prev.expenses.map((e) => (e.id === id ? updated : e)) }));
            setEditingExpense(null);

            try {
              const res = await fetch(`/api/groups/${groupId}/expenses/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              if (!res.ok) throw new Error("save failed");
              load(); // quietly reconcile
            } catch {
              load(); // revert to server truth if the edit failed
            }
          }}
        />
      )}

      {settleTxn && (
        <Sheet title="Confirm settlement" onClose={() => setSettleTxn(null)}>
          <div style={{ textAlign: "center", padding: "10px 0 20px" }}>
            <div style={{ fontSize: 15, marginBottom: 6 }}>
              <strong>{settleTxn.from}</strong> pays <strong>{settleTxn.to}</strong>
            </div>
            <div style={{ fontSize: 30, fontWeight: 700, fontFamily: "Georgia, serif", color: "var(--ledger)" }}>
              {fmt(settleTxn.amount, displayCurrency)}
            </div>
          </div>
          <button style={btnPrimary} onClick={() => recordSettlement(settleTxn)}>
            Mark as settled
          </button>
        </Sheet>
      )}
    </Screen>
  );
}

function AddExpenseSheet({ members, me, currency, existing, onClose, onSave, onDelete }) {
  const isEdit = !!existing;
  const existingItems = existing?.itemsJson ? JSON.parse(existing.itemsJson) : null;

  const [description, setDescription] = useState(existing?.description || "");
  const [amount, setAmount] = useState(existing ? String(existing.amount) : "");
  const [paidById, setPaidById] = useState(existing?.paidById || me.id);
  const [splitType, setSplitType] = useState(existing && !existingItems ? "exact" : "equal");
  const [included, setIncluded] = useState(existing ? existing.splits.map((s) => s.userId) : members.map((m) => m.id));
  const [exactAmounts, setExactAmounts] = useState(
    existing ? Object.fromEntries(existing.splits.map((s) => [s.userId, String(s.amount)])) : {}
  );
  const [percents, setPercents] = useState({});
  const [category, setCategory] = useState(existing?.category || "other");
  const [expenseCurrency, setExpenseCurrency] = useState(existing?.currency || currency);
  const [itemized, setItemized] = useState(!!existingItems);
  const [items, setItems] = useState(
    existingItems ? existingItems.map((it, i) => ({ ...it, id: `it-existing-${i}` })) : []
  );
  const [itemName, setItemName] = useState("");
  const [itemAmount, setItemAmount] = useState("");
  const [itemMembers, setItemMembers] = useState(members.map((m) => m.id));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const amt = parseFloat(amount) || 0;
  const nameById = Object.fromEntries(members.map((m) => [m.id, m.name]));

  function toggleMember(id) {
    setIncluded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }
  function toggleItemMember(id) {
    setItemMembers((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function addItem() {
    const a = parseFloat(itemAmount) || 0;
    if (!itemName.trim() || a <= 0 || itemMembers.length === 0) return;
    setItems([...items, { id: `it-${Date.now()}`, name: itemName.trim(), amount: a, memberIds: itemMembers }]);
    setItemName("");
    setItemAmount("");
  }
  function removeItem(id) {
    setItems(items.filter((it) => it.id !== id));
  }

  const itemsTotal = items.reduce((s, it) => s + it.amount, 0);

  function buildSplitsFromItems() {
    const totals = {};
    items.forEach((it) => {
      const share = it.amount / it.memberIds.length;
      it.memberIds.forEach((id) => {
        totals[id] = (totals[id] || 0) + share;
      });
    });
    return Object.entries(totals).map(([userId, total]) => ({ userId, amount: Math.round(total * 100) / 100 }));
  }

  function buildSplits() {
    if (splitType === "equal") {
      const share = amt / (included.length || 1);
      return included.map((id) => ({ userId: id, amount: Math.round(share * 100) / 100 }));
    }
    if (splitType === "exact") {
      return included.map((id) => ({ userId: id, amount: parseFloat(exactAmounts[id]) || 0 }));
    }
    if (splitType === "percent") {
      return included.map((id) => ({
        userId: id,
        amount: Math.round(((parseFloat(percents[id]) || 0) / 100) * amt * 100) / 100,
      }));
    }
    return [];
  }

  const splits = itemized ? buildSplitsFromItems() : buildSplits();
  const splitSum = splits.reduce((a, s) => a + s.amount, 0);
  const finalAmount = itemized ? itemsTotal : amt;

  const valid = itemized
    ? description.trim() && items.length > 0 && paidById
    : description.trim() && amt > 0 && included.length > 0 && (splitType === "equal" || Math.abs(splitSum - amt) < 0.02);

  function save() {
    if (!valid) return;
    onSave({
      description: description.trim(),
      amount: finalAmount,
      paidById,
      splits,
      category,
      currency: expenseCurrency,
      items: itemized ? items.map((it) => ({ name: it.name, amount: it.amount, memberIds: it.memberIds })) : undefined,
    });
  }

  return (
    <Sheet title={isEdit ? "Edit expense" : "Add expense"} onClose={onClose}>
      <input style={inputStyle} placeholder="What was it for?" value={description} onChange={(e) => setDescription(e.target.value)} />

      <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Category</div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, overflowX: "auto", paddingBottom: 4 }}>
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          const active = category === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              title={c.label}
              style={{
                flexShrink: 0,
                width: 54,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 4,
                padding: "8px 4px",
                borderRadius: 10,
                border: `1.5px solid ${active ? c.color : "var(--line)"}`,
                background: active ? `${c.color}1A` : "#fff",
                cursor: "pointer",
              }}
            >
              <Icon size={16} color={c.color} />
              <span style={{ fontSize: 9.5, color: "var(--ink)", textAlign: "center", lineHeight: 1.1 }}>{c.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1 }}>Currency</div>
        <select
          value={expenseCurrency}
          onChange={(e) => setExpenseCurrency(e.target.value)}
          style={{ borderRadius: 8, border: "1px solid var(--line)", background: "#fff", fontSize: 13, padding: "4px 8px" }}
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={() => setItemized(!itemized)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          padding: "10px 14px",
          borderRadius: 10,
          border: `1px solid ${itemized ? "var(--ledger)" : "var(--line)"}`,
          background: itemized ? "rgba(27,67,50,0.06)" : "#fff",
          cursor: "pointer",
          marginBottom: 14,
          fontSize: 13.5,
          color: "var(--ink)",
        }}
      >
        <span>Itemize this bill (split line items differently)</span>
        <span
          style={{
            width: 34,
            height: 20,
            borderRadius: 10,
            background: itemized ? "var(--ledger)" : "var(--line)",
            position: "relative",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              position: "absolute",
              top: 2,
              left: itemized ? 16 : 2,
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: "#fff",
              transition: "left 0.15s ease",
            }}
          />
        </span>
      </button>

      {!itemized && (
        <input
          style={inputStyle}
          placeholder="Amount"
          type="number"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      )}

      {itemized && (
        <div style={{ marginBottom: 14 }}>
          {items.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
              {items.map((it) => (
                <div
                  key={it.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "8px 10px",
                    background: "#fff",
                    border: "1px solid var(--line)",
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{it.name}</div>
                    <div style={{ fontSize: 11, color: "var(--faint)" }}>{it.memberIds.map((id) => nameById[id]).join(", ")}</div>
                  </div>
                  <div style={{ fontWeight: 600 }}>{fmt(it.amount, expenseCurrency)}</div>
                  <X size={15} style={{ cursor: "pointer", color: "var(--faint)" }} onClick={() => removeItem(it.id)} />
                </div>
              ))}
              <div style={{ textAlign: "right", fontSize: 13, fontWeight: 700, color: "var(--ledger)" }}>
                Total: {fmt(itemsTotal, expenseCurrency)}
              </div>
            </div>
          )}

          <div style={{ background: "#fff", border: "1px dashed var(--line)", borderRadius: 10, padding: 12 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input
                placeholder="Item name"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)" }}
              />
              <input
                placeholder="Amount"
                type="number"
                inputMode="decimal"
                value={itemAmount}
                onChange={(e) => setItemAmount(e.target.value)}
                style={{ width: 90, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)" }}
              />
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => toggleItemMember(m.id)}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 16,
                    border: `1px solid ${itemMembers.includes(m.id) ? "var(--ledger)" : "var(--line)"}`,
                    background: itemMembers.includes(m.id) ? "var(--ledger)" : "#fff",
                    color: itemMembers.includes(m.id) ? "#fff" : "var(--ink)",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {m.name}
                </button>
              ))}
            </div>
            <button
              onClick={addItem}
              style={{
                width: "100%",
                padding: "8px",
                borderRadius: 8,
                border: "none",
                background: "var(--rust)",
                color: "#fff",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              + Add item
            </button>
          </div>
        </div>
      )}

      <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Paid by</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {members.map((m) => (
          <button
            key={m.id}
            onClick={() => setPaidById(m.id)}
            style={{
              padding: "6px 12px",
              borderRadius: 20,
              border: `1px solid ${paidById === m.id ? "var(--ledger)" : "var(--line)"}`,
              background: paidById === m.id ? "var(--ledger)" : "#fff",
              color: paidById === m.id ? "#fff" : "var(--ink)",
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            {m.name}
          </button>
        ))}
      </div>

      {!itemized && (
        <>
          <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Split</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {["equal", "exact", "percent"].map((t) => (
              <button
                key={t}
                onClick={() => setSplitType(t)}
                style={{
                  flex: 1,
                  padding: "7px 0",
                  borderRadius: 8,
                  border: "none",
                  background: splitType === t ? "var(--ink)" : "#eee",
                  color: splitType === t ? "#fff" : "var(--ink)",
                  cursor: "pointer",
                  fontSize: 13,
                  textTransform: "capitalize",
                }}
              >
                {t}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
            {members.map((m) => (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="checkbox" checked={included.includes(m.id)} onChange={() => toggleMember(m.id)} />
                <Avatar name={m.name} size={24} />
                <div style={{ flex: 1, fontSize: 14 }}>{m.name}</div>
                {splitType === "equal" && included.includes(m.id) && (
                  <div style={{ fontSize: 13, color: "var(--faint)" }}>{fmt(amt / (included.length || 1), expenseCurrency)}</div>
                )}
                {splitType === "exact" && included.includes(m.id) && (
                  <input
                    type="number"
                    placeholder="0.00"
                    value={exactAmounts[m.id] || ""}
                    onChange={(e) => setExactAmounts({ ...exactAmounts, [m.id]: e.target.value })}
                    style={{ width: 70, padding: "4px 6px", borderRadius: 6, border: "1px solid var(--line)" }}
                  />
                )}
                {splitType === "percent" && included.includes(m.id) && (
                  <input
                    type="number"
                    placeholder="0"
                    value={percents[m.id] || ""}
                    onChange={(e) => setPercents({ ...percents, [m.id]: e.target.value })}
                    style={{ width: 55, padding: "4px 6px", borderRadius: 6, border: "1px solid var(--line)" }}
                  />
                )}
              </div>
            ))}
          </div>
          {splitType !== "equal" && amt > 0 && (
            <div style={{ fontSize: 12, color: Math.abs(splitSum - amt) < 0.02 ? "var(--mint)" : "var(--rust)", marginBottom: 12 }}>
              Split total: {fmt(splitSum, expenseCurrency)} of {fmt(amt, expenseCurrency)}
            </div>
          )}
        </>
      )}

      {itemized && items.length > 0 && (
        <div style={{ fontSize: 12, color: "var(--faint)", marginBottom: 12 }}>
          Splits computed automatically from items: {splits.map((s) => `${nameById[s.userId]} ${fmt(s.amount, expenseCurrency)}`).join(", ")}
        </div>
      )}

      <button style={{ ...btnPrimary, opacity: valid ? 1 : 0.5 }} disabled={!valid} onClick={save}>
        {isEdit ? "Save changes" : "Save expense"}
      </button>

      {isEdit && onDelete && (
        <div style={{ marginTop: 12 }}>
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              style={{
                width: "100%",
                padding: "11px",
                borderRadius: 10,
                border: "1px solid var(--rust)",
                background: "none",
                color: "var(--rust)",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Delete expense
            </button>
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setConfirmDelete(false)}
                style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1px solid var(--line)", background: "#fff", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={onDelete}
                style={{ flex: 1, padding: "11px", borderRadius: 10, border: "none", background: "var(--rust)", color: "#fff", fontWeight: 600, cursor: "pointer" }}
              >
                Confirm delete
              </button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
