"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Users, ArrowRight, X, UserPlus, LogOut } from "lucide-react";
import { Avatar, Screen, TopBar, Fab, Sheet, inputStyle, btnPrimary, CURRENCIES, SkeletonList } from "@/components/ui";

export default function HomePage() {
  const router = useRouter();
  const [me, setMeState] = useState(undefined); // undefined = not checked yet
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [members, setMembers] = useState([]);
  const [newMember, setNewMember] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [loadingGroups, setLoadingGroups] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((user) => {
        if (!user) {
          router.replace("/login");
          return;
        }
        setMeState(user);
      });
  }, [router]);

  useEffect(() => {
    if (!me) return;
    setMembers([me.name]);
    fetch("/api/users")
      .then((r) => (r.ok ? r.json() : []))
      .then(setUsers)
      .catch(() => {});
    setLoadingGroups(true);
    fetch("/api/groups")
      .then((r) => r.json())
      .then((gs) => {
        setGroups(gs);
        setLoadingGroups(false);
      });
  }, [me]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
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

  return (
    <Screen>
      <TopBar
        title="Your groups"
        right={
          <button
            onClick={logout}
            title="Log out"
            style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
          >
            <Avatar name={me.name} size={28} />
            <LogOut size={16} color="var(--paper)" style={{ opacity: 0.8 }} />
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
