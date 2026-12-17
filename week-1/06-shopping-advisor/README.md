# Assignment 06 — AI Shopping Advisor and Market Comparison Agent

Course assignment: [week-1/06-shopping-advisor.md](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/blob/main/assignments/week-1/06-shopping-advisor.md)

Three custom tools (`search_product`, `filter_products`, `check_stock`) + **Tavily** on one agent; bonus `calculate_bundle`.

## Setup

```bash
npm install
cp .env.example .env   # then fill in your keys (never commit .env)
npm start              # http://localhost:3006
npm test               # offline unit/API tests (no API keys needed)
```

## Endpoint

`POST /shopping/chat`

```bash
curl -X POST localhost:3006/shopping/chat -H "content-type: application/json" \
  -d '{"prompt":"I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"}'
```
Needs `GEMINI_API_KEY` and `TAVILY_API_KEY` (search only used for market comparisons).

## Design
- `src/catalogue.js`: all business rules in JavaScript — inclusive `maxPrice`, numeric RAM parsing (`"16GB"`→16; accessories without RAM are excluded when a RAM floor is given), out-of-stock items returned with `inStock:false` so the agent can disclose them but not recommend them, ambiguous-name handling.
- System prompt states the evidence source for each claim type (store facts → internal tools only; external → Tavily only on request), labels store vs external prices, and forbids like-for-like claims when model/config is unclear.
- **Bonus:** `calculate_bundle` takes `{items:[{productName, quantity}], budget}` and returns the exact total, budget check and stock check.
