import express from "express";

// `ask(prompt) => Promise<string>` runs the agent and returns only the final text.
export function createApp({ ask }) {
  const app = express();
  app.use(express.json());

  app.post("/shopping/chat", async (req, res) => {
    const { prompt } = req.body ?? {};
    if (typeof prompt !== "string" || !prompt.trim())
      return res.status(400).json({ error: "A non-empty prompt is required" });
    try {
      const text = await ask(prompt.trim());
      if (!text) return res.status(502).json({ error: "AI service returned an empty answer" });
      return res.json({ response: text });
    } catch (err) {
      console.error("Agent failed:", err.message);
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
