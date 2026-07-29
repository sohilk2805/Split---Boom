// Shared balance / debt-simplification logic used by the settle-up view.
//
// `rates` is a map of { [currencyCode]: rateToDisplayCurrency } for every
// currency actually used by an expense in this group, fetched live by the
// caller (see app/g/[groupId]/page.js). Settlements are assumed to already
// be recorded in the display currency (that's what the user sees and pays).

export function computeBalances(members, expenses, settlements, rates = {}, displayCurrency) {
  const bal = {};
  members.forEach((m) => (bal[m.id] = 0));

  expenses.forEach((e) => {
    const currency = e.currency || displayCurrency;
    const rate = currency === displayCurrency ? 1 : rates[currency] ?? 1; // falls back to 1:1 if a rate hasn't loaded yet
    bal[e.paidById] = (bal[e.paidById] || 0) + e.amount * rate;
    e.splits.forEach((s) => {
      bal[s.userId] = (bal[s.userId] || 0) - s.amount * rate;
    });
  });

  settlements.forEach((s) => {
    bal[s.fromId] = (bal[s.fromId] || 0) + s.amount;
    bal[s.toId] = (bal[s.toId] || 0) - s.amount;
  });

  return bal;
}

// Greedy debt simplification: minimizes number of payments needed to settle a group.
export function simplifyDebts(balances, idToName) {
  const debtors = [];
  const creditors = [];

  Object.entries(balances).forEach(([id, v]) => {
    const r = Math.round(v * 100) / 100;
    if (r < -0.005) debtors.push({ id, v: -r });
    else if (r > 0.005) creditors.push({ id, v: r });
  });

  debtors.sort((a, b) => b.v - a.v);
  creditors.sort((a, b) => b.v - a.v);

  const txns = [];
  let i = 0,
    j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].v, creditors[j].v);
    txns.push({
      fromId: debtors[i].id,
      toId: creditors[j].id,
      from: idToName[debtors[i].id],
      to: idToName[creditors[j].id],
      amount: Math.round(amt * 100) / 100,
    });
    debtors[i].v -= amt;
    creditors[j].v -= amt;
    if (debtors[i].v < 0.005) i++;
    if (creditors[j].v < 0.005) j++;
  }
  return txns;
}
