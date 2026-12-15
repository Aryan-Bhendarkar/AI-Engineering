import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

export const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

let client;
// Created once, lazily, so validation/tests work without a key and requests reuse it.
export function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY");
  return (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));
}

export async function generateText(prompt) {
  const result = await getClient().models.generateContent({
    model,
    contents: prompt,
    config: { temperature: 0.4 },
  });
  return result.text;
}
