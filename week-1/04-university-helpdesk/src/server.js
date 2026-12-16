import "dotenv/config";
import { createApp } from "./app.js";
import { runAgent, model } from "./agent.js";

if (!process.env.GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY. Copy .env.example to .env and fill it in.");
  process.exit(1);
}
const PORT = process.env.PORT || 3004;
createApp({ ask: runAgent }).listen(PORT, () => console.log(`University helpdesk on http://localhost:${PORT} (model: ${model})`));
