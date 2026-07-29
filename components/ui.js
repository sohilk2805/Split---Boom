"use client";

import { X, ChevronLeft, Wallet, UtensilsCrossed, Car, Home, ShoppingBag, Ticket, ShoppingCart, Zap, Plane, Receipt } from "lucide-react";
import { useEffect, useState } from "react";
import { getRate } from "@/lib/fx";

export const CATEGORIES = [
  { id: "food", label: "Food & Drink", icon: UtensilsCrossed, color: "#B5533C" },
  { id: "transport", label: "Transport", icon: Car, color: "#3D6B4F" },
  { id: "stay", label: "Stay", icon: Home, color: "#7A6C4F" },
  { id: "shopping", label: "Shopping", icon: ShoppingBag, color: "#8A4B3B" },
  { id: "entertainment", label: "Entertainment", icon: Ticket, color: "#4A5B3F" },
  { id: "groceries", label: "Groceries", icon: ShoppingCart, color: "#1B4332" },
  { id: "utilities", label: "Utilities", icon: Zap, color: "#B08B3C" },
  { id: "travel", label: "Travel", icon: Plane, color: "#3D5A80" },
  { id: "other", label: "Other", icon: Receipt, color: "#8C8570" },
];

export function categoryMeta(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

export function CategoryIcon({ id, size = 18 }) {
  const { icon: Icon, color } = categoryMeta(id);
  return (
    <div
      style={{
        width: size + 22,
        height: size + 22,
        borderRadius: 10,
        background: `${color}1A`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icon size={size} color={color} />
    </div>
  );
}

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
        boxShadow: "0 1px 2px rgba(18,38,30,0.25)",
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
        animation: "ledgerFadeIn 0.25s ease both",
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
        boxShadow: "0 2px 10px rgba(18,38,30,0.18)",
      }}
    >
      {onBack ? (
        <button
          onClick={onBack}
          className="ledger-icon-btn"
          style={{ background: "none", border: "none", color: "var(--paper)", cursor: "pointer", padding: 4, borderRadius: 8 }}
        >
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

export function Fab({ onClick, icon, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="ledger-fab"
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
        boxShadow: "0 8px 20px rgba(18,38,30,0.3)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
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
        animation: "ledgerBackdropIn 0.18s ease both",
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
          boxShadow: "0 -12px 34px rgba(0,0,0,0.28)",
          animation: "ledgerSheetIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "Georgia, serif" }}>{title}</div>
          <button onClick={onClose} className="ledger-icon-btn" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink)", borderRadius: 8 }}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Skeleton placeholders shown instantly while data loads, instead of a bare "Loading…" string.
export function SkeletonRow({ height = 56 }) {
  return <div className="ledger-skeleton" style={{ height, borderRadius: 12, marginBottom: 8 }} />;
}

export function SkeletonList({ count = 4, height = 56 }) {
  return (
    <div>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonRow key={i} height={height} />
      ))}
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
  transition: "border-color 0.15s ease, box-shadow 0.15s ease",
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
  transition: "transform 0.1s ease, opacity 0.15s ease",
};

import { CURRENCIES } from "@/lib/currencies";
export { CURRENCIES } from "@/lib/currencies";

export function currencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}

export function fmt(n, currencyCode = "INR") {
  const { symbol, locale } = currencyMeta(currencyCode);
  const v = Math.round(n * 100) / 100;
  const decimals = ["JPY", "KRW", "VND", "IDR"].includes(currencyCode) ? 0 : 2;
  return (
    (v < 0 ? "-" : "") +
    symbol +
    Math.abs(v).toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  );
}

// Shows a small "≈ ₹X" line under an amount when the group's currency isn't INR.
// Fetches a live rate once (cached for the session) and fails silently if offline.
export function FxHint({ amount, currency, to = "INR", style }) {
  const [rate, setRate] = useState(null);

  useEffect(() => {
    if (currency === to) return;
    let cancelled = false;
    setRate(null);
    getRate(currency, to).then((r) => {
      if (!cancelled) setRate(r);
    });
    return () => {
      cancelled = true;
    };
  }, [currency, to]);

  if (currency === to || !rate) return null;

  return (
    <div style={{ fontSize: 11, color: "var(--faint)", opacity: 0.85, ...style }}>
      ≈ {fmt(amount * rate, to)}
    </div>
  );
}
