import "dotenv/config";
import { createApp } from "./app.js";
import { generateText, model } from "./gemini.js";

if (!process.env.GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const PORT = process.env.PORT || 3001;
createApp({ generate: generateText }).listen(PORT, () =>
  console.log(`Customer support API on http://localhost:${PORT} (model: ${model})`),
);
