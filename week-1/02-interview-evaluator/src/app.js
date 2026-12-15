import express from "express";
import { buildPrompt } from "./prompt.js";

const REQUIRED = ["topic", "difficulty", "question", "candidateAnswer"];
const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

export function validateEvaluateRequest(body) {
  for (const field of REQUIRED)
    if (!isNonEmptyString(body?.[field])) return `${field} must be a non-empty string`;
  const ref = body.referenceAnswer;
  if (ref !== undefined && ref !== null && !isNonEmptyString(ref))
    return "referenceAnswer, if provided, must be a non-empty string";
  return null;
}

// `evaluate(prompt) => Promise<string>` is injected (real impl: llm.invoke).
export function createApp({ evaluate }) {
  const app = express();
  app.use(express.json());

  app.post("/interview/evaluate", async (req, res) => {
    const error = validateEvaluateRequest(req.body);
    if (error) return res.status(400).json({ error });

    const b = req.body;
    try {
      const text = await evaluate(
        buildPrompt({
          topic: b.topic.trim(),
          difficulty: b.difficulty.trim(),
          question: b.question.trim(),
          candidateAnswer: b.candidateAnswer.trim(),
          referenceAnswer: b.referenceAnswer?.trim(),
        }),
      );
      if (typeof text !== "string" || !text.trim())
        return res.status(502).json({ error: "AI service returned an empty answer" });
      return res.json({ response: text.trim() });
    } catch (err) {
      console.error("LangChain call failed:", err.message);
      return res.status(502).json({ error: "AI service failed" });
    }
  });

  app.use((err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" });
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  });
  return app;
}
