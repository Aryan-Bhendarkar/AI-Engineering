import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { lookupUniversityInformation } from "../src/university.js";
import { universityTool } from "../src/tools.js";
import { SYSTEM_PROMPT } from "../src/agent.js";

test("lookup: exact, case/space-insensitive, aliases, unknown", () => {
  assert.equal(lookupUniversityInformation("fees").information, "The semester fee payment deadline is December 5.");
  assert.equal(lookupUniversityInformation("  LiBrArY ").topic, "library");
  assert.equal(lookupUniversityInformation("exams").topic, "examination");
  assert.equal(lookupUniversityInformation("Merit  Scholarship").topic, "scholarship");
  const miss = lookupUniversityInformation("hostel wifi password");
  assert.equal(miss.found, false);
  assert.match(miss.message, /Available topics/);
  assert.equal(lookupUniversityInformation("").found, false);
});

test("tool.invoke: valid topic, unknown topic, invalid argument type", async () => {
  const ok = JSON.parse(await universityTool.invoke({ topic: "attendance" }));
  assert.match(ok.information, /75%/);
  assert.equal(JSON.parse(await universityTool.invoke({ topic: "parking" })).found, false);
  await assert.rejects(() => universityTool.invoke({ topic: 123 }));
  await assert.rejects(() => universityTool.invoke({}));
});

test("system prompt does not leak the policy facts", () => {
  for (const fact of ["75%", "December 15", "December 5", "10 PM", "10% per day", "CGPA above 9"])
    assert.ok(!SYSTEM_PROMPT.includes(fact), fact);
});

async function start(ask) {
  const server = createApp({ ask }).listen(0);
  await new Promise((r) => server.once("listening", r));
  const url = `http://localhost:${server.address().port}/helpdesk/chat`;
  return {
    post: (body, raw) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: raw ?? JSON.stringify(body) }),
    close: () => server.close(),
  };
}

test("endpoint: 200 / 400 / 502", async () => {
  let s = await start(async (p) => `echo:${p}`);
  assert.deepEqual(await (await s.post({ prompt: " hi " })).json(), { response: "echo:hi" });
  for (const bad of [{}, { prompt: "" }, { prompt: "  " }, { prompt: 4 }]) assert.equal((await s.post(bad)).status, 400);
  assert.equal((await s.post(null, "{")).status, 400);
  s.close();
  s = await start(async () => { throw new Error("x"); });
  assert.equal((await s.post({ prompt: "hi" })).status, 502);
  s.close();
  s = await start(async () => "");
  assert.equal((await s.post({ prompt: "hi" })).status, 502);
  s.close();
});
