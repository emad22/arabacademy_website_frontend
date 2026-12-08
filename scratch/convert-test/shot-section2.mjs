import fs from "node:fs";
const PORT = 9444;
const tabId = fs.readFileSync("last-tab-id.txt", "utf8").trim();
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/devtools/page/${tabId}`);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pend.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
await send("Runtime.evaluate", {
  expression: `(() => { const tl = document.querySelector('[role="tablist"]'); if (!tl) return 0; tl.scrollIntoView({ block: "start" }); return 1; })()`,
  returnByValue: true,
});
await new Promise((r) => setTimeout(r, 900));
const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("tabs-section-live.png", Buffer.from(shot.result.data, "base64"));
console.log("saved tabs-section-live.png");
process.exit(0);
