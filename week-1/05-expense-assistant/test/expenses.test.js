import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/expenses.js";
import { createTools } from "../src/tools.js";
import { createApp } from "../src/app.js";

const fresh = () => E.createStore();

test("reference values", () => {
  const s = fresh();
  assert.equal(E.getTotalExpenses(s).total, 13500);
  const b = E.getExpenseBreakdown(s);
  const m = Object.fromEntries(b.breakdown.map((x) => [x.category, x.total]));
  assert.deepEqual(m, { food: 2200, travel: 1800, shopping: 5500, entertainment: 2200, utilities: 1800 });
  assert.deepEqual(b.highestCategory, { category: "shopping", total: 5500 });
  const st = E.getBudgetStatus(s);
  assert.equal(st.remaining, 6500);
  assert.equal(st.overBudget, false);
});

test("category lookup: case-insensitive, unknown, blank", () => {
  const s = fresh();
  assert.equal(E.getCategoryExpenses(s, "Food").total, 2200);
  assert.equal(E.getCategoryExpenses(s, " food ").found, true);
  const rent = E.getCategoryExpenses(s, "rent");
  assert.equal(rent.found, false);
  assert.ok(rent.recordedCategories.includes("food"));
  assert.equal(E.getCategoryExpenses(s, "").found, false);
});

test("proposed INR 8,000 exceeds budget by INR 1,500; INR 6,500 fits exactly", () => {
  const s = fresh();
  const p = E.getBudgetStatus(s, 8000).proposal;
  assert.deepEqual(p, { proposedAmount: 8000, withinBudget: false, remainingAfterPurchase: -1500, exceedsBudgetBy: 1500 });
  assert.equal(E.getBudgetStatus(s, 6500).proposal.withinBudget, true);
});

test("read-only functions do not mutate; stores are isolated from the starter data", () => {
  const s = fresh();
  const before = JSON.stringify(s.expenses);
  E.getTotalExpenses(s); E.getExpenseBreakdown(s); E.getBudgetStatus(s, 1);
  assert.equal(JSON.stringify(s.expenses), before);
  E.addExpense(s, { category: "food", amount: 100 }, true);
  assert.equal(E.STARTER_EXPENSES.length, 10);
  assert.equal(fresh().expenses.length, 10);
});

test("empty data and over-budget case", () => {
  const empty = E.createStore([], 1000);
  assert.equal(E.getTotalExpenses(empty).total, 0);
  assert.equal(E.getExpenseBreakdown(empty).highestCategory, null);
  const over = E.createStore([{ id: 1, category: "x", amount: 1500 }], 1000);
  assert.equal(E.getBudgetStatus(over).overBudget, true);
  assert.equal(E.getBudgetStatus(over).remaining, -500);
});

test("add_expense: refused without authorization, validated with it", () => {
  const s = fresh();
  assert.equal(E.addExpense(s, { category: "food", amount: 100 }, false).error, "NOT_AUTHORIZED");
  assert.equal(E.addExpense(s, { category: "food", amount: 100 }, undefined).error, "NOT_AUTHORIZED");
  assert.equal(s.expenses.length, 10);
  for (const amount of [0, -5, NaN, Infinity, "10"]) assert.equal(E.addExpense(s, { category: "food", amount }, true).error, "INVALID_AMOUNT");
  const ok = E.addExpense(s, { category: " Rent ", amount: 5000 }, true);
  assert.equal(ok.added, true);
  assert.equal(ok.expense.category, "rent");
  assert.equal(E.getTotalExpenses(s).total, 18500);
});

test("tools: four required + add_expense; schemas validate; model cannot self-authorize", async () => {
  const s = fresh();
  const tools = createTools(s);
  assert.deepEqual(tools.map((t) => t.name), ["get_total_expenses", "get_category_expenses", "get_expense_breakdown", "get_budget_status", "add_expense"]);
  const by = Object.fromEntries(tools.map((t) => [t.name, t]));
  assert.equal(JSON.parse(await by.get_total_expenses.invoke({})).total, 13500);
  assert.equal(JSON.parse(await by.get_category_expenses.invoke({ category: "food" })).total, 2200);
  assert.equal(JSON.parse(await by.get_budget_status.invoke({ proposedAmount: 8000 })).proposal.exceedsBudgetBy, 1500);
  await assert.rejects(() => by.get_category_expenses.invoke({ category: 5 }));
  await assert.rejects(() => by.add_expense.invoke({ category: "x", amount: -1 }));
  assert.equal(JSON.parse(await by.add_expense.invoke({ category: "x", amount: 5 })).error, "NOT_AUTHORIZED");
  const authed = Object.fromEntries(createTools(s, { writeAuthorized: true }).map((t) => [t.name, t]));
  assert.equal(JSON.parse(await authed.add_expense.invoke({ category: "x", amount: 5 })).added, true);
});

async function start(ask) {
  const server = createApp({ ask }).listen(0);
  await new Promise((r) => server.once("listening", r));
  const url = `http://localhost:${server.address().port}/expenses/chat`;
  return { post: (b, raw) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: raw ?? JSON.stringify(b) }), close: () => server.close() };
}

test("endpoint validation and authorization flag plumbing", async () => {
  const seen = [];
  let s = await start(async (p, o) => (seen.push(o), "ok"));
  assert.equal((await s.post({ prompt: "hi" })).status, 200);
  assert.equal((await s.post({ prompt: "hi", allowModifications: true })).status, 200);
  assert.deepEqual(seen, [{ allowModifications: false }, { allowModifications: true }]);
  for (const bad of [{}, { prompt: " " }, { prompt: 1 }, { prompt: "hi", allowModifications: "yes" }]) assert.equal((await s.post(bad)).status, 400);
  assert.equal((await s.post(null, "{")).status, 400);
  s.close();
  s = await start(async () => { throw new Error("x"); });
  assert.equal((await s.post({ prompt: "hi" })).status, 502);
  s.close();
});
