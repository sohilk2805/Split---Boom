"use client";

import { useEffect, useMemo, useState, use as usePromise } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt, ArrowRight, Check, X, UserPlus } from "lucide-react";
import { Avatar, Screen, TopBar, Fab, Sheet, inputStyle, btnPrimary, fmt, SkeletonList, SkeletonRow } from "@/components/ui";
import { getMe } from "@/lib/session";
import { computeBalances, simplifyDebts } from "@/lib/balances";

export default function GroupPage({ params }) {
  const { groupId } = usePromise(params);
  const router = useRouter();
  const [me, setMe] = useState(undefined);
  const [group, setGroup] = useState(null);
  const [tab, setTab] = useState("activity");
  const [showAdd, setShowAdd] = useState(false);
  const [settleTxn, setSettleTxn] = useState(null);

  useEffect(() => {
    const m = getMe();
    if (!m) {
      router.replace("/");
      return;
    }
    setMe(m);
  }, [router]);

  async function load() {
    const res = await fetch(`/api/groups/${groupId}`);
    if (res.ok) setGroup(await res.json());
  }

  useEffect(() => {
    if (me) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, groupId]);

  const idToName = useMemo(() => {
    if (!group) return {};
    const m = {};
    group.members.forEach((gm) => (m[gm.user.id] = gm.user.name));
    return m;
  }, [group]);

  const balances = useMemo(() => {
    if (!group) return {};
    return computeBalances(
      group.members.map((gm) => gm.user),
      group.expenses,
      group.settlements
    );
  }, [group]);

  const txns = useMemo(() => simplifyDebts(balances, idToName), [balances, idToName]);
  const myBalance = me ? balances[me.id] || 0 : 0;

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
            {group.currency}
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
            {fmt(Math.abs(myBalance), group.currency)}
          </div>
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
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: 12,
                      background: "#fff",
                      borderRadius: 12,
                      border: "1px solid var(--line)",
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 8,
                        background: "var(--paper)",
                        border: "1px solid var(--line)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Receipt size={17} color="var(--faint)" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{e.description}</div>
                      <div style={{ fontSize: 12, color: "var(--faint)" }}>
                        {e.paidBy.name} paid {fmt(e.amount, group.currency)}
                      </div>
                    </div>
                    {mySplit && (
                      <div style={{ textAlign: "right", fontSize: 13 }}>
                        <div style={{ color: e.paidById === me.id ? "var(--mint)" : "var(--rust)", fontWeight: 600 }}>
                          {e.paidById === me.id ? "lent " : "your share "}
                          {fmt(e.paidById === me.id ? e.amount - mySplit.amount : mySplit.amount, group.currency)}
                        </div>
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
              <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                Balances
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
                        {fmt(v, group.currency)}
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
                      <div style={{ flex: 1, textAlign: "right", fontWeight: 700 }}>{fmt(t.amount, group.currency)}</div>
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
                        <span>{fmt(s.amount, group.currency)}</span>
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

      {settleTxn && (
        <Sheet title="Confirm settlement" onClose={() => setSettleTxn(null)}>
          <div style={{ textAlign: "center", padding: "10px 0 20px" }}>
            <div style={{ fontSize: 15, marginBottom: 6 }}>
              <strong>{settleTxn.from}</strong> pays <strong>{settleTxn.to}</strong>
            </div>
            <div style={{ fontSize: 30, fontWeight: 700, fontFamily: "Georgia, serif", color: "var(--ledger)" }}>
              {fmt(settleTxn.amount, group.currency)}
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

function AddExpenseSheet({ members, me, currency, onClose, onSave }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidById, setPaidById] = useState(me.id);
  const [splitType, setSplitType] = useState("equal");
  const [included, setIncluded] = useState(members.map((m) => m.id));
  const [exactAmounts, setExactAmounts] = useState({});
  const [percents, setPercents] = useState({});

  const amt = parseFloat(amount) || 0;

  function toggleMember(id) {
    setIncluded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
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

  const splits = buildSplits();
  const splitSum = splits.reduce((a, s) => a + s.amount, 0);
  const valid = description.trim() && amt > 0 && included.length > 0 && (splitType === "equal" || Math.abs(splitSum - amt) < 0.02);

  function save() {
    if (!valid) return;
    onSave({ description: description.trim(), amount: amt, paidById, splits });
  }

  return (
    <Sheet title="Add expense" onClose={onClose}>
      <input style={inputStyle} placeholder="What was it for?" value={description} onChange={(e) => setDescription(e.target.value)} />
      <input
        style={inputStyle}
        placeholder="Amount"
        type="number"
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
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
              <div style={{ fontSize: 13, color: "var(--faint)" }}>{fmt(amt / (included.length || 1), currency)}</div>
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
          Split total: {fmt(splitSum, currency)} of {fmt(amt, currency)}
        </div>
      )}
      <button style={{ ...btnPrimary, opacity: valid ? 1 : 0.5 }} disabled={!valid} onClick={save}>
        Save expense
      </button>
    </Sheet>
  );
}
