
// Final AI message content may be a string or an array of content parts.
export function messageText(message) {
  const c = message?.content;
  if (typeof c === "string") return c;
  if (Array.isArray(c))
    return c.map((p) => (typeof p === "string" ? p : p?.type === "text" ? p.text : "")).join("");
  return "";
}

export function extractFinalText(result) {
  const last = result?.messages?.at(-1);
  return messageText(last).trim();
}

// Collect tool executions from the message history (for terminal logs only; never sent to clients).
export function getToolCalls(result) {
  const calls = [];
  for (const m of result?.messages ?? []) {
    for (const tc of m.tool_calls ?? []) calls.push({ name: tc.name, args: tc.args });
  }
  return calls;
}

export function logToolCalls(label, result) {
  const calls = getToolCalls(result);
  if (calls.length === 0) console.log(`[${label}] no tools were called`);
  for (const c of calls) console.log(`[${label}] tool call: ${c.name}`, JSON.stringify(c.args));
  return calls;
}

