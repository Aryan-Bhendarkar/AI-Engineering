// All amounts are INR for one simulated month. All maths is deterministic JavaScript.
export const STARTER_EXPENSES = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
];
export const MONTHLY_BUDGET = 20000;

// Each store gets a copy, so the starter array is never mutated.
export function createStore(expenses = STARTER_EXPENSES, monthlyBudget = MONTHLY_BUDGET) {
  return { expenses: expenses.map((e) => ({ ...e })), monthlyBudget };
}

const norm = (s) => String(s).trim().toLowerCase();

export function getTotalExpenses(store) {
  return { total: store.expenses.reduce((sum, e) => sum + e.amount, 0), currency: "INR" };
}

export function getExpenseBreakdown(store) {
  const totals = {};
  for (const e of store.expenses) totals[e.category] = (totals[e.category] ?? 0) + e.amount;
  const breakdown = Object.entries(totals)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
  return { currency: "INR", breakdown, highestCategory: breakdown[0] ?? null };
}

export function getCategoryExpenses(store, category) {
  const c = typeof category === "string" ? norm(category) : "";
  const matches = store.expenses.filter((e) => e.category === c);
  if (!c || matches.length === 0)
    return {
      found: false,
      message: `No recorded expenses for category "${category}".`,
      recordedCategories: [...new Set(store.expenses.map((e) => e.category))],
    };
  return { found: true, category: c, total: matches.reduce((s, e) => s + e.amount, 0), count: matches.length, currency: "INR" };
}

// Optional proposedAmount lets the tool do exact "can I spend X more?" arithmetic.
export function getBudgetStatus(store, proposedAmount) {
  const { total } = getTotalExpenses(store);
  const remaining = store.monthlyBudget - total;
  const status = { currency: "INR", monthlyBudget: store.monthlyBudget, totalSpent: total, remaining, overBudget: remaining < 0 };
  if (proposedAmount !== undefined) {
    const after = remaining - proposedAmount;
    status.proposal = {
      proposedAmount,
      withinBudget: after >= 0,
      remainingAfterPurchase: after,
      exceedsBudgetBy: after < 0 ? -after : 0,
    };
  }
  return status;
}

// Bonus. Writes only when `authorized` is true; that flag comes from the API caller, never from the model.
export function addExpense(store, { category, amount }, authorized) {
  if (authorized !== true)
    return { added: false, error: "NOT_AUTHORIZED", message: "The user has not authorized modifying expense data." };
  if (typeof category !== "string" || !norm(category)) return { added: false, error: "INVALID_CATEGORY" };
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) return { added: false, error: "INVALID_AMOUNT", message: "Amount must be a positive finite number." };
  const expense = { id: Math.max(0, ...store.expenses.map((e) => e.id)) + 1, category: norm(category), amount };
  store.expenses.push(expense);
  return { added: true, expense, note: "Stored in memory only; resets when the server restarts." };
}
