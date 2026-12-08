import fs from "node:fs";
const PORT = 9444;
const tabId = fs.readFileSync("last-tab-id.txt", "utf8").trim();
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const tab = list.find((t) => t.id === tabId);
if (!tab) { console.log("tab gone"); process.exit(0); }
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text }; return { value: r.result?.result?.value }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await sleep(1200);

const measureFn = `(() => {
  const secs = Array.from(document.querySelectorAll('.editor-canvas-frame > .builder-node-shell'));
  const heroSecs = secs.filter((s) => s.querySelector('.hero'));
  const heroSec = heroSecs.find((s) => { const h = s.querySelector('.hero'); return getComputedStyle(h).display !== 'none'; }) || heroSecs[0];
  const q = (sel) => (heroSec ? heroSec.querySelector(sel) : null);
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) }; };
  const hl = q('.headline2');
  const hlCs = hl ? getComputedStyle(hl) : null;
  const copyEl = q('.copy'); const rowEl = q('.hero-row');
  const copyCs = copyEl ? getComputedStyle(copyEl) : null;
  const rowCs = rowEl ? getComputedStyle(rowEl) : null;
  const heroEl = heroSec ? heroSec.querySelector('.hero') : null;
  const heroCs = heroEl ? getComputedStyle(heroEl) : null;
  const frame = document.querySelector('.editor-canvas-frame');
  const frameCs = frame ? getComputedStyle(frame) : null;
  return {
    innerW: window.innerWidth,
    canvasW: frame ? Math.round(frame.getBoundingClientRect().width) : null,
    canvasH: frame ? Math.round(frame.getBoundingClientRect().height) : null,
    canvasTransform: frameCs ? frameCs.transform : null,
    roots: secs.length,
    copyW: copyCs ? copyCs.width : null, copyPad: copyCs ? copyCs.padding : null,
    copyGap: copyCs ? copyCs.gap : null,
    rowW: rowCs ? rowCs.width : null, rowGap: rowCs ? rowCs.columnGap : null,
    rowDisplay: rowCs ? rowCs.display : null,
    heroW: heroCs ? heroCs.width : null, heroPad: heroCs ? heroCs.padding : null,
    headlineBox: box(hl), headlineFont: hlCs ? hlCs.fontSize : null, headlineLH: hlCs ? hlCs.lineHeight : null,
    headlineText: hl ? hl.textContent.trim() : null, headlineScrollW: hl ? hl.scrollWidth : null,
    visualBlock: box(q('.builder-custom-html-isolated')),
    tabs: box(q('.tabs')),
    iframeCount: heroSec ? heroSec.querySelectorAll('iframe').length : 0,
  };
})()`;

for (const device of ["desktop", "tablet", "mobile"]) {
  const clicked = await evalIn(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => (((x.getAttribute('title') || '') + ' ' + (x.getAttribute('aria-label') || ''))).toLowerCase().includes(${JSON.stringify(device)})); if (!b) return 'missing'; b.click(); return 'clicked'; })()`);
  await sleep(2500);
  console.log(device + ":", JSON.stringify((await evalIn(measureFn)).value));
  const s = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("hero-final-" + device + ".png", Buffer.from(s.result.data, "base64"));
}
process.exit(0);
