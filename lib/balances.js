// Shared balance / debt-simplification logic used by the settle-up view.

export function computeBalances(members, expenses, settlements) {
  const bal = {};
  members.forEach((m) => (bal[m.id] = 0));

  expenses.forEach((e) => {
    bal[e.paidById] = (bal[e.paidById] || 0) + e.amount;
    e.splits.forEach((s) => {
      bal[s.userId] = (bal[s.userId] || 0) - s.amount;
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
