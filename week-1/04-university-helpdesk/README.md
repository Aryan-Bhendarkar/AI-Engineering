# Assignment 04 — AI University Helpdesk Agent

Course assignment: [week-1/04-university-helpdesk.md](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/blob/main/assignments/week-1/04-university-helpdesk.md)

One custom tool (`get_university_information`, Zod schema) registered with a LangChain agent. **No Tavily.**

## Setup

```bash
npm install
cp .env.example .env   # then fill in your keys (never commit .env)
npm start              # http://localhost:3004
npm test               # offline unit/API tests (no API keys needed)
```

## Endpoint

`POST /helpdesk/chat`

```bash
curl -X POST localhost:3004/helpdesk/chat -H "content-type: application/json" -d '{"prompt":"What happens if my attendance is 70%?"}'
```
→ `200 {"response":"..."}`; blank/non-string prompt → `400`; upstream failure → `502`.

## Design
- `src/university.js`: plain-JS lookup (case/space-insensitive, a few aliases like `exams`→`examination`, not-found result listing valid topics). Test it with no AI involved.
- `src/tools.js`: wraps it with `tool()` + `z.object({ topic: z.string() })`; every execution logs `[tool] get_university_information called with topic="…"`.
- The system prompt names the topics but **not** the facts (a test enforces this), so changing the data changes answers without touching the model.
