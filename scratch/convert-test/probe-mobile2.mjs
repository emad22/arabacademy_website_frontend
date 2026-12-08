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
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await new Promise((r) => setTimeout(r, 1500));

const r = await send("Runtime.evaluate", { expression: `(() => {
  const root = document;
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + window.scrollY), w: Math.round(b.width), h: Math.round(b.height) }; };
  const sec = Array.from(root.querySelectorAll("section")).find((s) => (s.textContent || "").includes("Learn Arabic online") || (s.textContent || "").includes("BOOK A FREE LESSON") || (s.textContent || "").includes("Book a free lesson"));
  const cols = sec ? Array.from(sec.querySelectorAll(".builder-column")).map((c) => ({ cls: String(c.className).slice(0, 70), ...rect(c) })) : [];
  const frames = Array.from(root.querySelectorAll("iframe")).map((f) => { const b = f.getBoundingClientRect(); let inner = null; try { const d = f.contentDocument; const photo = d.querySelector(".photo"); inner = { iw: d.documentElement.clientWidth, photo: photo ? { w: Math.round(photo.getBoundingClientRect().width), bg: d.defaultView.getComputedStyle(photo).backgroundImage.slice(0, 50), bgSize: d.defaultView.getComputedStyle(photo).backgroundSize } : null, visual: (() => { const v = d.querySelector(".visual"); const r2 = v ? v.getBoundingClientRect() : null; return r2 ? { w: Math.round(r2.width), h: Math.round(r2.height) } : null; })() }; } catch (e) {} return { ...rect(f), inner }; });
  const h1 = root.querySelector("h1");
  const cs = h1 ? getComputedStyle(h1) : null;
  const eyebrow = root.querySelector(".online-courses");
  const cs2 = eyebrow ? getComputedStyle(eyebrow) : null;
  return JSON.stringify({ vw: innerWidth, bodyScrollW: document.body.scrollWidth, sec: rect(sec), cols, frames, h1: h1 ? { size: cs.fontSize, ws: cs.whiteSpace, ...rect(h1) } : null, eyebrow: eyebrow ? { size: cs2.fontSize, ...rect(eyebrow) } : null });
})()`, returnByValue: true });
console.log(r.result?.result?.value);
const shot = await send("Page.captureScreenshot", { format: "png" });
const { writeFileSync } = await import("node:fs");
writeFileSync("hero-mobile-full.png", Buffer.from(shot.result.data, "base64"));
console.log("saved hero-mobile-full.png");
process.exit(0);
