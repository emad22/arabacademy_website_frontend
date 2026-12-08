import fs from "node:fs";
const PORT = 9444;
const tabId = fs.readFileSync("last-tab-id.txt", "utf8").trim();
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/devtools/page/${tabId}`);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pend.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const rect = (await send("Runtime.evaluate", {
  expression: `(() => {
    const tablist = document.querySelector('[role="tablist"]');
    if (!tablist) return null;
    let section = tablist;
    while (section && section.parentElement && !section.parentElement.classList.contains("editor-canvas-frame")) section = section.parentElement;
    section.scrollIntoView({ block: "start" });
    const r = section.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  })()`,
  returnByValue: true,
})).result?.result?.value;
await new Promise((r) => setTimeout(r, 800));
const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: Math.max(0, rect.x), y: Math.max(0, rect.y), width: Math.min(1440, rect.w), height: Math.min(1600, Math.max(400, rect.h)), scale: 1 } });
fs.writeFileSync("tabs-section-live.png", Buffer.from(shot.result.data, "base64"));
console.log("saved tabs-section-live.png", JSON.stringify(rect));
process.exit(0);
