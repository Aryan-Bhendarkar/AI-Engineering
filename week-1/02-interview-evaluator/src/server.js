import "dotenv/config";
import { createApp } from "./app.js";
import { evaluateWithLlm, model } from "./llm.js";

if (!process.env.GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY. Copy .env.example to .env and fill it in.");
  process.exit(1);
}
const PORT = process.env.PORT || 3002;
createApp({ evaluate: evaluateWithLlm }).listen(PORT, () =>
  console.log(`Interview evaluator on http://localhost:${PORT} (model: ${model})`),
);
