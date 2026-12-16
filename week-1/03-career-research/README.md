# Assignment 03 — AI Career Research Assistant

Course assignment: [week-1/03-career-research.md](https://github.com/mrinal1224/L-D_AI-Batch-2028-B/blob/main/assignments/week-1/03-career-research.md)

LangChain `createAgent()` + **Tavily** search (wrapped so a failed search is disclosed rather than crashing).

## Setup

```bash
npm install
cp .env.example .env   # then fill in your keys (never commit .env)
npm start              # http://localhost:3003
npm test               # offline unit/API tests (no API keys needed)
```

## Endpoint

`POST /career/analyze`

```bash
curl -X POST localhost:3003/career/analyze -H "content-type: application/json" \
  -d '{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}'
```
→ `200 {"response":"..."}` containing requirements, strengths, gaps, 4-week roadmap, projects, sources. Needs `GEMINI_API_KEY` and `TAVILY_API_KEY`.

Validation: `targetRole`, `experienceLevel`, `location` non-empty strings; `currentSkills` array of non-empty strings (`[]` allowed → beginner). **Bonus:** optional integer `weeksAvailable` (1–52) adapts the roadmap.

## Design
- `src/agent-utils.js`: `createSearchTool()` delegates to `TavilySearch`; on failure it returns a `SEARCH_FAILED` result the agent must disclose. `extractFinalText()` returns only the last AI message text; `logToolCalls()` prints every tool call to the terminal (use these logs as evidence of real tool execution).
- System prompt requires searching before market claims, citing only returned URLs and separating observation from recommendation.
