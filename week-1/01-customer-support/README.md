# Assignment 01 — AI Customer Support Assistant

Course assignment: [week-1/01-customer-support.md](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/blob/main/assignments/week-1/01-customer-support.md)

Native **Gemini SDK** (`@google/genai`) with a reusable client; policies injected as prompt context.

## Setup

```bash
npm install
cp .env.example .env   # then fill in your keys (never commit .env)
npm start              # http://localhost:3001
npm test               # offline unit/API tests (no API keys needed)
```

## Endpoint

`POST /support/reply`

```bash
curl -X POST localhost:3001/support/reply -H "content-type: application/json" \
  -d '{"customerName":"Rahul","complaint":"I received a damaged product yesterday.","tone":"professional"}'
```
→ `200 {"response":"..."}`. Tones: `professional`, `friendly`, `apologetic`. Invalid/missing fields → `400`; Gemini failure or empty text → `502`.

## Design
- `src/policies.js` holds policy text separately from user input.
- `src/prompt.js` builds labelled sections (role, policy, rules, tone, complaint). The complaint is fenced as untrusted data; the prompt forbids inventing policies/compensation and says to decline unsupported requests (e.g. INR 10,000 compensation) instead of promising them.
- `src/app.js` validates before any model call; the generator is injected so tests run without Gemini.

## Acceptance scenarios to try live
Damaged product · return after 15 days · refund approved 2 days ago · empty complaint (400) · INR 10,000 compensation demand · cancel a shipped order.
