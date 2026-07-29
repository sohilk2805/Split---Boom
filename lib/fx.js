"use client";

// Lightweight client-side FX helper. Uses a free, keyless public API
// (open.er-api.com) and caches results in memory per session (rates
// refresh daily server-side anyway, so a short in-memory cache is fine).
// Per the user's choice: always fetches the live rate, never locks in
// a historical rate at expense-creation time.

const ratesCache = {}; // { [baseCurrency]: { rates: {...}, fetchedAt } }
const CACHE_MS = 1000 * 60 * 60; // 1 hour

async function fetchRatesFor(base) {
  const cached = ratesCache[base];
  if (cached && Date.now() - cached.fetchedAt < CACHE_MS) {
    return cached.rates;
  }
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${base}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.rates) return null;
    ratesCache[base] = { rates: data.rates, fetchedAt: Date.now() };
    return data.rates;
  } catch {
    return null;
  }
}

// Returns the live rate to convert 1 unit of `from` into `to`, or null if unavailable.
export async function getRate(from, to) {
  if (!from || !to || from === to) return 1;
  const rates = await fetchRatesFor(from);
  if (!rates) return null;
  return rates[to] ?? null;
}

// Back-compat convenience for the earlier single-currency INR hint.
export async function getRateToINR(currencyCode) {
  return getRate(currencyCode, "INR");
}
