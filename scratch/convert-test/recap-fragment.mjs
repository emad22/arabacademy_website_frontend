const PORT = 9444;
const targetId = process.argv[2];
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = targets.find((t) => t.id === targetId);
if (!target) { console.log("target not found"); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
await send("Runtime.enable");
await send("Page.enable");

const r = await send("Runtime.evaluate", { expression: `(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument;
  if (!root) return null;
  const pv = document.querySelector("iframe[src*='preview']").getBoundingClientRect();
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    if (!d || !d.querySelector(".marquee-topic-chips")) continue;
    const visual = d.querySelector(".visual").getBoundingClientRect();
    const band = d.querySelector(".marquee-topic-chips").getBoundingClientRect();
    return { x: pv.x + f.getBoundingClientRect().x, y: pv.y + f.getBoundingClientRect().y, w: f.getBoundingClientRect().width, h: f.getBoundingClientRect().height, band: { top: band.top - visual.top, h: band.height } };
  }
  return null;
})()`, returnByValue: true });
const v = r.result?.result?.value;
console.log("fragment:", JSON.stringify(v));
if (!v) process.exit(1);

const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: v.x, y: v.y, width: v.w, height: v.h, scale: 1 } });
const { writeFileSync } = await import("node:fs");
writeFileSync("visual-fragment-fresh.png", Buffer.from(shot.result.data, "base64"));

const shot2 = await send("Page.captureScreenshot", { format: "png", clip: { x: v.x, y: v.y + v.band.top, width: v.w, height: Math.min(v.band.h, v.h - v.band.top), scale: 2 } });
writeFileSync("visual-band-fresh.png", Buffer.from(shot2.result.data, "base64"));
console.log("saved visual-fragment-fresh.png and visual-band-fresh.png");
process.exit(0);
