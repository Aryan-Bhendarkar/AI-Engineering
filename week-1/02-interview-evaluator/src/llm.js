import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

export const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

let llm;
// One reusable chat model; low temperature = more consistent (not identical) grading.
export function getLlm() {
  if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY");
  return (llm ??= new ChatGoogle({
    model,
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.2,
    maxOutputTokens: 1024,
    maxRetries: 2,
  }));
}

// Returns the AIMessage's text, not the message object.
export async function evaluateWithLlm(prompt) {
  const message = await getLlm().invoke(prompt);
  return message.text;
}
