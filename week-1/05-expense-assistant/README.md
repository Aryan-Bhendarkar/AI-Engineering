# Assignment 05 — AI Smart Expense Assistant

Course assignment: [week-1/05-expense-assistant.md](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/blob/main/assignments/week-1/05-expense-assistant.md)

Four independent custom tools (plus a bonus `add_expense`) over deterministic JavaScript calculations; one agent.

## Setup

```bash
npm install
cp .env.example .env   # then fill in your keys (never commit .env)
npm start              # http://localhost:3005
npm test               # offline unit/API tests (no API keys needed)
```

## Endpoint

`POST /expenses/chat`

```bash
curl -X POST localhost:3005/expenses/chat -H "content-type: application/json" \
  -d '{"prompt":"Where am I spending the most money and how much budget is left?"}'
```
Tools: `get_total_expenses`, `get_category_expenses`, `get_expense_breakdown`, `get_budget_status` (optional `proposedAmount` for exact "can I spend INR 8,000 more?" arithmetic → exceeds by INR 1,500).
Reference values (verified by `npm test`): total 13,500 · shopping 5,500 (highest) · remaining 6,500.

**Bonus — `add_expense`:** only writes when the *API caller* sends `"allowModifications": true`. That flag is fixed per request in application code (the model cannot set it), the amount must be a positive finite number, and data is in-memory only (resets on restart). Without the flag the tool returns `NOT_AUTHORIZED` and nothing changes.

```bash
curl -X POST localhost:3005/expenses/chat -H "content-type: application/json" \
  -d '{"prompt":"Add a 5000 rent expense","allowModifications":true}'
```
Unknown categories (e.g. `rent`) return `found:false` with recorded categories, so the agent reports "no recorded category".
