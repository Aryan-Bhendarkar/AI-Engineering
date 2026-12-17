import { tool } from "langchain";
import * as z from "zod";
import { addExpense, getBudgetStatus, getCategoryExpenses, getExpenseBreakdown, getTotalExpenses } from "./expenses.js";

const run = (name, args, fn) => {
  console.log(`[tool] ${name}`, JSON.stringify(args));
  return JSON.stringify(fn());
};

// `writeAuthorized` is fixed per request by the API layer; the model cannot change it.
export function createTools(store, { writeAuthorized = false } = {}) {
  return [
    tool(async () => run("get_total_expenses", {}, () => getTotalExpenses(store)), {
      name: "get_total_expenses",
      description: "Total amount spent across all categories this month, in INR.",
      schema: z.object({}),
    }),
    tool(async ({ category }) => run("get_category_expenses", { category }, () => getCategoryExpenses(store, category)), {
      name: "get_category_expenses",
      description: "Total spent in ONE category (e.g. food, travel, shopping, entertainment, utilities). Returns found:false for categories with no records.",
      schema: z.object({ category: z.string().describe("Expense category name, e.g. 'food'") }),
    }),
    tool(async () => run("get_expense_breakdown", {}, () => getExpenseBreakdown(store)), {
      name: "get_expense_breakdown",
      description: "Spending grouped by category, sorted highest first, plus the highest category. Use for 'where am I spending the most' and for budgeting suggestions.",
      schema: z.object({}),
    }),
    tool(async ({ proposedAmount }) => run("get_budget_status", { proposedAmount }, () => getBudgetStatus(store, proposedAmount)), {
      name: "get_budget_status",
      description: "Monthly budget, total spent and remaining balance. Pass proposedAmount (INR) when the user asks whether they can spend an additional amount; the tool computes the exact result.",
      schema: z.object({
        proposedAmount: z.number().nonnegative().finite().optional().describe("Optional extra spend to test against the remaining budget, in INR"),
      }),
    }),
    tool(async ({ category, amount }) => run("add_expense", { category, amount }, () => addExpense(store, { category, amount }, writeAuthorized)), {
      name: "add_expense",
      description: "Record a NEW expense, only when the user explicitly asks to add one. Fails unless the API caller authorized modifications. Data lives in memory and resets on restart.",
      schema: z.object({
        category: z.string().describe("Expense category"),
        amount: z.number().positive().finite().describe("Positive amount in INR"),
      }),
    }),
  ];
}
