import "dotenv/config";
import { createApp } from "./app.js";
import { runAgent, model } from "./agent.js";

if (!process.env.GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY. Copy .env.example to .env and fill it in.");
  process.exit(1);
}
if (!process.env.TAVILY_API_KEY) console.warn("TAVILY_API_KEY missing: searches will fail and the agent will disclose that.");

const PORT = process.env.PORT || 3003;
createApp({ ask: runAgent }).listen(PORT, () => console.log(`Career research API on http://localhost:${PORT} (model: ${model})`));
