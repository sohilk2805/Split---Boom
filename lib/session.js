"use client";

// Tiny client-side session: remembers "who you are" in this browser.
// Swap for real auth (NextAuth, Clerk, etc.) when you're ready to lock this down.
const KEY = "ledger:me";

export function getMe() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setMe(user) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(user));
}

export function clearMe() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
