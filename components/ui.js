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

export const CURRENCIES = [
  { code: "INR", symbol: "₹", locale: "en-IN" },
  { code: "USD", symbol: "$", locale: "en-US" },
  { code: "EUR", symbol: "€", locale: "en-IE" },
  { code: "GBP", symbol: "£", locale: "en-GB" },
  { code: "AED", symbol: "AED ", locale: "en-AE" },
  { code: "AUD", symbol: "A$", locale: "en-AU" },
  { code: "CAD", symbol: "C$", locale: "en-CA" },
  { code: "SGD", symbol: "S$", locale: "en-SG" },
  { code: "JPY", symbol: "¥", locale: "en-JP" },
  { code: "THB", symbol: "฿", locale: "th-TH" },
  { code: "LKR", symbol: "Rs ", locale: "si-LK" },
  { code: "NPR", symbol: "Rs ", locale: "ne-NP" },
  { code: "PKR", symbol: "Rs ", locale: "en-PK" },
  { code: "BDT", symbol: "৳", locale: "bn-BD" },
  { code: "CNY", symbol: "¥", locale: "zh-CN" },
  { code: "HKD", symbol: "HK$", locale: "en-HK" },
  { code: "KRW", symbol: "₩", locale: "ko-KR" },
  { code: "IDR", symbol: "Rp", locale: "id-ID" },
  { code: "MYR", symbol: "RM", locale: "ms-MY" },
  { code: "PHP", symbol: "₱", locale: "en-PH" },
  { code: "VND", symbol: "₫", locale: "vi-VN" },
  { code: "NZD", symbol: "NZ$", locale: "en-NZ" },
  { code: "CHF", symbol: "CHF ", locale: "de-CH" },
  { code: "SEK", symbol: "kr", locale: "sv-SE" },
  { code: "NOK", symbol: "kr", locale: "nb-NO" },
  { code: "DKK", symbol: "kr", locale: "da-DK" },
  { code: "ZAR", symbol: "R", locale: "en-ZA" },
  { code: "SAR", symbol: "SAR ", locale: "ar-SA" },
  { code: "QAR", symbol: "QAR ", locale: "ar-QA" },
  { code: "EGP", symbol: "E£", locale: "ar-EG" },
  { code: "TRY", symbol: "₺", locale: "tr-TR" },
  { code: "MXN", symbol: "MX$", locale: "es-MX" },
  { code: "BRL", symbol: "R$", locale: "pt-BR" },
];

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
