"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Users, ArrowRight, X, UserPlus, Wallet } from "lucide-react";
import { Avatar, Screen, TopBar, Fab, Sheet, inputStyle, btnPrimary, CURRENCIES, SkeletonList } from "@/components/ui";
import { getMe, setMe as saveMe, clearMe } from "@/lib/session";

export default function HomePage() {
  const router = useRouter();
  const [me, setMeState] = useState(undefined); // undefined = not loaded yet
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [nameInput, setNameInput] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [members, setMembers] = useState([]);
  const [newMember, setNewMember] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [loadingGroups, setLoadingGroups] = useState(true);

  useEffect(() => {
    setMeState(getMe());
    fetch("/api/users")
      .then((r) => r.json())
      .then(setUsers)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!me) return;
    setMembers([me.name]);
    setLoadingGroups(true);
    fetch(`/api/groups?userId=${me.id}`)
      .then((r) => r.json())
      .then((gs) => {
        setGroups(gs);
        setLoadingGroups(false);
      });
  }, [me]);

  async function login(name) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    const user = await res.json();
    saveMe(user);
    setMeState(user);
  }

  const [creating, setCreating] = useState(false);

  async function createGroup() {
    if (!groupName.trim() || members.length < 2 || creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: groupName, memberNames: members, currency }),
      });
      const group = await res.json();
      router.push(`/g/${group.id}`);
    } catch {
      setCreating(false);
    }
  }

  if (me === undefined) {
    return (
      <Screen>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", color: "var(--faint)" }}>
          Loading…
        </div>
      </Screen>
    );
  }

  if (!me) {
    return (
      <Screen>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minHeight: "100vh", padding: 28 }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: "var(--ledger)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <Wallet size={30} color="var(--paper)" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "Georgia, serif" }}>Ledger</div>
            <div style={{ color: "var(--faint)", fontSize: 14, marginTop: 4 }}>split fair, settle simple</div>
          </div>
          <input
            style={inputStyle}
            placeholder="Enter your name to continue"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login(nameInput)}
          />
          <button style={btnPrimary} onClick={() => login(nameInput)}>
            Continue
          </button>
          {users.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 12, color: "var(--faint)", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
                Known people
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => login(u.name)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px 6px 6px",
                      borderRadius: 20,
                      border: "1px solid var(--line)",
                      background: "#fff",
                      cursor: "pointer",
                      fontSize: 13,
                    }}
                  >
                    <Avatar name={u.name} size={22} />
                    {u.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar
        title="Your groups"
        right={
          <button
            onClick={() => {
              clearMe();
              setMeState(null);
            }}
            style={{ background: "none", border: "none", cursor: "pointer" }}
          >
            <Avatar name={me.name} size={28} />
          </button>
        }
      />
      <div style={{ padding: 16, flex: 1 }}>
        {loadingGroups && <SkeletonList count={3} height={70} />}
        {!loadingGroups && groups.length === 0 && (
          <div style={{ textAlign: "center", marginTop: 60, color: "var(--faint)" }}>
            <Users size={36} style={{ marginBottom: 10, opacity: 0.5 }} />
            <div style={{ fontSize: 15 }}>No groups yet.</div>
            <div style={{ fontSize: 13 }}>Start one to split your first expense.</div>
          </div>
        )}
        {!loadingGroups && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {groups.map((g) => (
            <Link
              key={g.id}
              href={`/g/${g.id}`}
              prefetch
              className="ledger-card-link"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: 14,
                borderRadius: 12,
                border: "1px solid var(--line)",
                background: "#fff",
                cursor: "pointer",
                textAlign: "left",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  background: "var(--mint)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: 17,
                }}
              >
                {g.name[0].toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{g.name}</div>
                <div style={{ fontSize: 12, color: "var(--faint)" }}>
                  {g.members.length} people · {g.currency}
                </div>
              </div>
              <ArrowRight size={16} color="var(--faint)" />
            </Link>
          ))}
        </div>
        )}
      </div>
      <Fab onClick={() => setShowCreate(true)} icon={<Plus size={24} />} />
      {showCreate && (
        <Sheet title="New group" onClose={() => setShowCreate(false)}>
          <input style={inputStyle} placeholder="Group name (e.g. Goa Trip)" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
          <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Currency</div>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            style={{ ...inputStyle, appearance: "auto" }}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} ({c.symbol.trim()})
              </option>
            ))}
          </select>
          <div style={{ fontSize: 12, color: "var(--faint)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Members</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {members.map((m) => (
              <div
                key={m}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 10px",
                  borderRadius: 20,
                  background: "var(--ledger)",
                  color: "var(--paper)",
                  fontSize: 13,
                }}
              >
                {m}
                {m !== me.name && <X size={13} style={{ cursor: "pointer" }} onClick={() => setMembers(members.filter((x) => x !== m))} />}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              style={{ ...inputStyle, marginBottom: 0 }}
              placeholder="Add person by name"
              value={newMember}
              onChange={(e) => setNewMember(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && newMember.trim()) {
                  setMembers(Array.from(new Set([...members, newMember.trim()])));
                  setNewMember("");
                }
              }}
              list="known-users"
            />
            <datalist id="known-users">
              {users.map((u) => (
                <option key={u.id} value={u.name} />
              ))}
            </datalist>
            <button
              onClick={() => {
                if (newMember.trim()) {
                  setMembers(Array.from(new Set([...members, newMember.trim()])));
                  setNewMember("");
                }
              }}
              style={{ padding: "0 16px", borderRadius: 10, border: "none", background: "var(--rust)", color: "#fff", cursor: "pointer" }}
            >
              <UserPlus size={18} />
            </button>
          </div>
          <button style={{ ...btnPrimary, marginTop: 16, opacity: creating ? 0.6 : 1 }} onClick={createGroup} disabled={creating}>
            {creating ? "Creating…" : "Create group"}
          </button>
        </Sheet>
      )}
    </Screen>
  );
}
