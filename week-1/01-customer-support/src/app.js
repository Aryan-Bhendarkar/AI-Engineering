import express from "express";
import { ALLOWED_TONES } from "./policies.js";
import { buildPrompt } from "./prompt.js";

const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

export function validateSupportRequest(body) {
  const { customerName, complaint, tone } = body ?? {};
  if (!isNonEmptyString(customerName)) return "customerName must be a non-empty string";
  if (!isNonEmptyString(complaint)) return "complaint must be a non-empty string";
  if (!isNonEmptyString(tone)) return "tone must be a non-empty string";
  if (!ALLOWED_TONES.includes(tone.trim().toLowerCase()))
    return `tone must be one of: ${ALLOWED_TONES.join(", ")}`;
  return null;
}

// `generate(prompt) => Promise<string>` is injected so the route is testable without Gemini.
export function createApp({ generate }) {
  const app = express();
  app.use(express.json());

  app.post("/support/reply", async (req, res) => {
    const error = validateSupportRequest(req.body);
    if (error) return res.status(400).json({ error });

    const { customerName, complaint, tone } = req.body;
    try {
      const text = await generate(
        buildPrompt({
          customerName: customerName.trim(),
          complaint: complaint.trim(),
          tone: tone.trim().toLowerCase(),
        }),
      );
      if (typeof text !== "string" || !text.trim())
        return res.status(502).json({ error: "AI service returned an empty answer" });
      return res.json({ response: text.trim() });
    } catch (err) {
      console.error("Gemini call failed:", err.message);
      return res.status(502).json({ error: "AI service failed" });
    }
  });

  // Malformed JSON body -> 400 rather than a stack trace.
  app.use((err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" });
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
