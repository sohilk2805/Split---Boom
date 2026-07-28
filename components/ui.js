"use client";

import { X, ChevronLeft, Wallet } from "lucide-react";

export function Avatar({ name, size = 36 }) {
  const colors = ["#1B4332", "#B5533C", "#7A6C4F", "#3D6B4F", "#8A4B3B", "#4A5B3F"];
  const idx = name ? name.charCodeAt(0) % colors.length : 0;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: colors[idx],
        color: "#F6F3EA",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Georgia, serif",
        fontWeight: 600,
        fontSize: size * 0.4,
        flexShrink: 0,
      }}
    >
      {name ? name[0].toUpperCase() : "?"}
    </div>
  );
}

export function Screen({ children }) {
  return (
    <div
      style={{
        maxWidth: 420,
        margin: "0 auto",
        minHeight: "100vh",
        background: "var(--paper)",
        position: "relative",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {children}
    </div>
  );
}

export function TopBar({ title, onBack, right }) {
  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        background: "var(--ledger)",
        color: "var(--paper)",
        padding: "18px 16px",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      {onBack ? (
        <button onClick={onBack} style={{ background: "none", border: "none", color: "var(--paper)", cursor: "pointer", padding: 4 }}>
          <ChevronLeft size={22} />
        </button>
      ) : (
        <Wallet size={20} />
      )}
      <div style={{ fontSize: 19, fontWeight: 600, letterSpacing: 0.3, flex: 1, fontFamily: "Georgia, serif" }}>{title}</div>
      {right}
    </div>
  );
}

export function Fab({ onClick, icon }) {
  return (
    <button
      onClick={onClick}
      style={{
        position: "fixed",
        bottom: 24,
        right: "calc(50% - 210px + 20px)",
        width: 56,
        height: 56,
        borderRadius: "50%",
        background: "var(--rust)",
        color: "var(--paper)",
        border: "none",
        boxShadow: "0 6px 16px rgba(18,38,30,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        zIndex: 20,
      }}
    >
      {icon}
    </button>
  );
}

export function Sheet({ title, onClose, children }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        background: "rgba(18,38,30,0.45)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 420,
          maxHeight: "88vh",
          overflowY: "auto",
          background: "var(--paper)",
          borderRadius: "20px 20px 0 0",
          padding: 20,
          boxShadow: "0 -8px 30px rgba(0,0,0,0.25)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "Georgia, serif" }}>{title}</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink)" }}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inputStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 10,
  border: "1px solid var(--line)",
  background: "#fff",
  fontSize: 15,
  color: "var(--ink)",
  boxSizing: "border-box",
  marginBottom: 12,
};

export const btnPrimary = {
  width: "100%",
  padding: "13px",
  borderRadius: 10,
  border: "none",
  background: "var(--ledger)",
  color: "var(--paper)",
  fontSize: 15,
  fontWeight: 600,
  cursor: "pointer",
};

export function fmt(n) {
  const v = Math.round(n * 100) / 100;
  return (v < 0 ? "-₹" : "₹") + Math.abs(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
