"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet } from "lucide-react";
import { Screen, inputStyle, btnPrimary } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState("login"); // login | register
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name.trim() || !password) {
      setError("Enter a name and password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        setLoading(false);
        return;
      }
      router.push("/");
    } catch {
      setError("Couldn't reach the server. Try again.");
      setLoading(false);
    }
  }

  return (
    <Screen>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minHeight: "100vh", padding: 28 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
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

        <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
          {["login", "register"].map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setError("");
              }}
              style={{
                flex: 1,
                padding: "9px 0",
                borderRadius: 8,
                border: "none",
                background: mode === m ? "var(--ink)" : "#eee",
                color: mode === m ? "#fff" : "var(--ink)",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {m === "login" ? "Log in" : "Create account"}
            </button>
          ))}
        </div>

        <input
          style={inputStyle}
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoCapitalize="words"
        />
        <input
          style={inputStyle}
          placeholder={mode === "register" ? "Choose a password (6+ characters)" : "Password"}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />

        {error && <div style={{ color: "var(--rust)", fontSize: 13, marginBottom: 12 }}>{error}</div>}

        <button style={{ ...btnPrimary, opacity: loading ? 0.6 : 1 }} onClick={submit} disabled={loading}>
          {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>

        {mode === "register" && (
          <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 12, textAlign: "center" }}>
            Already added to a group by someone else? Just create an account with the same name to claim it.
          </div>
        )}
      </div>
    </Screen>
  );
}
