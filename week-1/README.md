# Week 1 — Gemini SDK, LangChain, Tavily, custom tools and agents

Solutions to the six [course assignments](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/tree/main/assignments/week-1). Each folder is an independent Express app (own `package.json`, `.env.example`, README and tests).

| # | Project | Concept | Port |
| --- | --- | --- | --- |
| 01 | [customer-support](01-customer-support) | Gemini SDK | 3001 |
| 02 | [interview-evaluator](02-interview-evaluator) | LangChain `invoke` | 3002 |
| 03 | [career-research](03-career-research) | Agent + Tavily | 3003 |
| 04 | [university-helpdesk](04-university-helpdesk) | Custom tool | 3004 |
| 05 | [expense-assistant](05-expense-assistant) | Multiple custom tools | 3005 |
| 06 | [shopping-advisor](06-shopping-advisor) | Internal + external tools | 3006 |

Common behaviour: invalid input → `400` (before any model call); failed/empty AI result → `502`; success → `200 {"response": "..."}`. Agents log tool executions in the terminal and never expose tool messages to clients.

## Run any project
```bash
cd 0X-name && npm install && cp .env.example .env   # add GEMINI_API_KEY (and TAVILY_API_KEY for 03 and 06)
npm start
npm test      # offline tests; no keys needed
```
The model defaults to `gemini-3.5-flash-lite` (the class model); override with `GEMINI_MODEL`.
