import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp, buildUserMessage } from "../src/app.js";
import { extractFinalText, getToolCalls, messageText } from "../src/agent-utils.js";

async function start(ask) {
  const server = createApp({ ask }).listen(0);
  await new Promise((r) => server.once("listening", r));
  const url = `http://localhost:${server.address().port}/career/analyze`;
  return {
    post: (body, raw) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: raw ?? JSON.stringify(body) }),
    close: () => server.close(),
  };
}
const valid = { targetRole: "Backend Developer", currentSkills: ["JavaScript", "Node.js"], experienceLevel: "Fresher", location: "India" };

test("valid -> 200; empty skills array allowed", async () => {
  const s = await start(async () => "report");
  assert.deepEqual(await (await s.post(valid)).json(), { response: "report" });
  assert.equal((await s.post({ ...valid, currentSkills: [] })).status, 200);
  assert.equal((await s.post({ ...valid, weeksAvailable: 8 })).status, 200);
  s.close();
});

test("invalid input -> 400 without calling the agent", async () => {
  let calls = 0;
  const s = await start(async () => (calls++, "x"));
  for (const bad of [
    { ...valid, targetRole: "" },
    { ...valid, targetRole: undefined },
    { ...valid, currentSkills: "JavaScript" },
    { ...valid, currentSkills: [1, 2] },
    { ...valid, currentSkills: ["ok", " "] },
    { ...valid, currentSkills: undefined },
    { ...valid, experienceLevel: "" },
    { ...valid, location: 5 },
    { ...valid, weeksAvailable: 0 },
    { ...valid, weeksAvailable: "4" },
    { ...valid, weeksAvailable: 2.5 },
  ])
    assert.equal((await s.post(bad)).status, 400, JSON.stringify(bad));
  assert.equal((await s.post(null, "{")).status, 400);
  assert.equal(calls, 0);
  s.close();
});

test("agent failure / empty answer -> 502", async () => {
  let s = await start(async () => { throw new Error("x"); });
  assert.equal((await s.post(valid)).status, 502);
  s.close();
  s = await start(async () => "");
  assert.equal((await s.post(valid)).status, 502);
  s.close();
});

test("profile message includes beginner marker and weeks", () => {
  assert.match(buildUserMessage({ ...valid, currentSkills: [] }), /none \(beginner\)/);
  assert.match(buildUserMessage({ ...valid, weeksAvailable: 6 }), /Weeks available: 6/);
});

test("final-text extraction handles string and parts content; tool calls are read from history", () => {
  const result = { messages: [{ tool_calls: [{ name: "tavily_search", args: { query: "q" } }] }, { content: [{ type: "text", text: "Hello " }, { type: "text", text: "world" }] }] };
  assert.equal(extractFinalText(result), "Hello world");
  assert.equal(messageText({ content: "hi" }), "hi");
  assert.deepEqual(getToolCalls(result), [{ name: "tavily_search", args: { query: "q" } }]);
});
