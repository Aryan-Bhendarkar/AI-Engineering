import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { buildPrompt } from "../src/prompt.js";

async function start(generate) {
  const server = createApp({ generate }).listen(0);
  await new Promise((r) => server.once("listening", r));
  const url = `http://localhost:${server.address().port}/support/reply`;
  const post = (body, raw) =>
    fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: raw ?? JSON.stringify(body) });
  return { post, close: () => server.close() };
}

const valid = { customerName: "Rahul", complaint: "I received a damaged product yesterday.", tone: "professional" };

test("valid request returns 200 with response only", async () => {
  const s = await start(async () => "  Dear Rahul, ...  ");
  const res = await s.post(valid);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { response: "Dear Rahul, ..." });
  s.close();
});

test("invalid input returns 400 and never reaches the model", async () => {
  let calls = 0;
  const s = await start(async () => (calls++, "x"));
  for (const bad of [
    { ...valid, complaint: "" },
    { ...valid, complaint: "   " },
    { ...valid, customerName: undefined },
    { ...valid, customerName: 5 },
    { ...valid, tone: "angry" },
    { ...valid, tone: undefined },
    {},
  ])
    assert.equal((await s.post(bad)).status, 400, JSON.stringify(bad));
  assert.equal((await s.post(null, "{bad json")).status, 400);
  assert.equal(calls, 0);
  s.close();
});

test("all three tones are accepted (case-insensitive)", async () => {
  const s = await start(async () => "ok");
  for (const tone of ["professional", "Friendly", "APOLOGETIC"])
    assert.equal((await s.post({ ...valid, tone })).status, 200);
  s.close();
});

test("upstream failure or empty text -> 502", async () => {
  let s = await start(async () => { throw new Error("boom"); });
  assert.equal((await s.post(valid)).status, 502);
  s.close();
  s = await start(async () => "   ");
  assert.equal((await s.post(valid)).status, 502);
  s.close();
});

test("prompt contains policies, tone and delimits complaint", () => {
  const p = buildPrompt({ ...valid, tone: "friendly" });
  assert.match(p, /seven days of delivery/);
  assert.match(p, /only before shipment/);
  assert.match(p, /friendly:/);
  assert.match(p, /untrusted data/);
});
