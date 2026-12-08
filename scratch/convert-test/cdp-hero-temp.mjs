import fs from "node:fs";
const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "18";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };
const HTML = fs.readFileSync("hero-src.html", "utf8");
const CSS = fs.readFileSync("hero-src.css", "utf8");
const GLOBAL = fs.readFileSync("hero-global.css", "utf8");
const M_HTML = fs.readFileSync("hero-mobile.html", "utf8");
const M_CSS = fs.readFileSync("hero-mobile.css", "utf8");

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") events.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 400));
  if (m.method === "Page.javascriptDialogOpening") { events.push("DIALOG " + m.params.message.slice(0, 90)); send("Page.handleJavaScriptDialog", { accept: true }); }
};
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text + " " + (r.result.exceptionDetails.exception?.description || "") }; return { value: r.result?.result?.value }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Network.setCookie", { name: "aa_token", value: TOKEN, url: "http://localhost:3000/" });
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try{localStorage.setItem("aa_token",${JSON.stringify(TOKEN)});localStorage.setItem("aa_user",${JSON.stringify(JSON.stringify(USER))});localStorage.setItem("aa_auth_mode","admin");}catch(e){}`,
});
await send("Page.navigate", { url: `http://localhost:3000/en/admin/pages/${PAGE_ID}/builder` });

let state = "";
for (let i = 0; i < 180; i++) {
  const r = await evalIn(`(()=>{const t=document.body?document.body.innerText:"";if(location.pathname.includes('signin'))return 'SIGNIN';if(t.includes('Failed to load page'))return 'LOAD_ERROR:'+t.slice(0,300);if(document.querySelector('.editor-canvas-frame'))return 'READY';return '';})()`);
  state = r.value || ""; if (state) break; await sleep(1000);
}
console.log("state:", state);
if (state !== "READY") { console.log(events.slice(0, 8).join("\n")); process.exit(0); }
await sleep(2500);

await evalIn(`(() => {
  const _fetch = window.fetch;
  window.fetch = function(input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    if (method === "PUT" && url.includes("/api/v1/cms/pages/")) return Promise.reject(new Error("blocked"));
    return _fetch.apply(this, arguments);
  };
  return "guarded";
})()`);

const addDivider = await evalIn(`(() => {
  const tile = Array.from(document.querySelectorAll(".widget-card")).find((b) => (b.textContent || "").includes("Divider"));
  if (!tile) return "no divider tile";
  tile.click();
  return "clicked";
})()`);
console.log("add divider:", JSON.stringify(addDivider.value));
await sleep(1200);

const addCustom = await evalIn(`(() => {
  const tile = Array.from(document.querySelectorAll(".widget-card")).find((b) => (b.textContent || "").includes("Custom HTML"));
  if (!tile) return "no custom html tile";
  tile.click();
  return "clicked";
})()`);
console.log("add custom html:", JSON.stringify(addCustom.value));
await sleep(1500);

const ready = await evalIn(`(() => {
  const btn = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML to Editable"));
  return { convertBtn: !!btn, textareas: document.querySelectorAll("textarea").length, shells: document.querySelectorAll(".editor-canvas-frame > .builder-node-shell").length };
})()`);
console.log("after add:", JSON.stringify(ready.value));

const fillDesk = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const byLabel = (needle) => Array.from(document.querySelectorAll("textarea")).find((t) => { const l = t.closest("div") && t.closest("div").querySelector("label"); return l && (l.textContent || "").includes(needle); });
  const html = byLabel("Desktop HTML"); const css = byLabel("Desktop CSS");
  if (!html || !css) return { err: "missing desks" };
  setVal(html, ${JSON.stringify(HTML)}); setVal(css, ${JSON.stringify(CSS)});
  return { ok: true };
})()`);
console.log("fill desk:", JSON.stringify(fillDesk.value));
await sleep(1500);

const readDesk = await evalIn(`(() => {
  const vals = Array.from(document.querySelectorAll("textarea")).map((t) => { const l = t.closest("div") && t.closest("div").querySelector("label"); return { label: l ? (l.textContent || "").slice(0, 40) : "", len: t.value.length }; });
  return vals;
})()`);
console.log("desk readback:", JSON.stringify(readDesk.value));

await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("🌐 CSS")); if (b) b.click(); return 1; })()`);
await sleep(600);
const fillG = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const ta = Array.from(document.querySelectorAll("textarea")).find((t) => { const l = t.closest("div") && t.closest("div").querySelector("label"); return l && (l.textContent || "").includes("Global CSS"); });
  if (!ta) return "missing";
  setVal(ta, ${JSON.stringify(GLOBAL)});
  return "filled";
})()`);
console.log("fill global:", fillG.value);
await sleep(1000);

const mobTabClick = await evalIn(`(() => {
  const mobTab = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("📲 Mob"));
  if (!mobTab) return "missing mob tab";
  mobTab.click();
  return "clicked";
})()`);
console.log("mob tab:", mobTabClick.value);
await sleep(1200);

const fillMob = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const byLabel = (needle) => Array.from(document.querySelectorAll("textarea")).find((t) => { const l = t.closest("div") && t.closest("div").querySelector("label"); return l && (l.textContent || "").includes(needle); });
  const html = byLabel("Mobile HTML"); const css = byLabel("Mobile CSS");
  if (!html || !css) return { err: "missing mobile fields", labels: Array.from(document.querySelectorAll("label")).map((l) => l.textContent).slice(0, 20) };
  setVal(html, ${JSON.stringify(M_HTML)}); setVal(css, ${JSON.stringify(M_CSS)});
  return { ok: true };
})()`);
console.log("fill mobile:", JSON.stringify(fillMob.value));
await sleep(1500);

await evalIn(`window.confirm = () => true; 1`);
const convClick = await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML to Editable")); if (!b) return "missing convert"; b.click(); return "clicked"; })()`);
console.log("convert click:", convClick.value);
for (let i = 0; i < 90; i++) {
  const st = await evalIn(`(() => {
    const shells = Array.from(document.querySelectorAll('.editor-canvas-frame > .builder-node-shell'));
    const txt = document.body.innerText;
    return { shells: shells.length, done: /Converted|Could not|No convertible|Convert failed/.test(txt), hero: document.querySelectorAll('.editor-canvas-frame .hero').length };
  })()`);
  const v = st.value || {};
  if (v.done || v.hero > 0) break;
  await sleep(1000);
}
await sleep(1500);

const post = await evalIn(`(() => {
  const statuses = Array.from(document.querySelectorAll("div,span,p")).map((el) => (el.textContent || "").trim()).filter((t) => /Converted|Could not|No convertible|Convert failed/.test(t) && t.length < 220);
  return { status: statuses.slice(0, 3), roots: Array.from(document.querySelectorAll('.editor-canvas-frame > .builder-node-shell')).map((s) => (s.getAttribute('data-node-id') || '') + ':' + (s.textContent || '').trim().slice(0, 30)) };
})()`);
console.log("post-convert:", JSON.stringify(post.value));

const measureFn = `(() => {
  const secs = Array.from(document.querySelectorAll('.editor-canvas-frame > .builder-node-shell'));
  const heroSecs = secs.filter((s) => s.querySelector('.hero'));
  const heroSec = heroSecs.find((s) => getComputedStyle(s.querySelector('.hero')).display !== 'none') || heroSecs[0];
  const q = (sel) => (heroSec ? heroSec.querySelector(sel) : null);
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
  return {
    rootCount: secs.length,
    sections: secs.map((s) => { const el = s.querySelector('.hero') || s.firstElementChild || s; const cs = getComputedStyle(el); return { hero: !!s.querySelector('.hero'), display: cs.display, name: (el.textContent || '').trim().slice(0, 18) }; }),
    canvas: box(document.querySelector('.editor-canvas-frame')),
    copy: box(q('.copy')), row: box(q('.hero-row')),
    headline: (() => {
      const el = q('.headline2');
      if (!el) return null;
      const cs = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return { font: cs.fontSize, weight: cs.fontWeight, family: cs.fontFamily.slice(0, 34), tracking: cs.letterSpacing, color: cs.color, boxW: Math.round(b.width), boxH: Math.round(b.height), lineH: cs.lineHeight };
    })(),
    visualBlock: box(q('.builder-custom-html-isolated')),
    tabs: box(q('.tabs')),
    iframes: heroSec ? heroSec.querySelectorAll('iframe').length : 0,
  };
})()`;

const clickDevice = async (name) => evalIn(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => (((x.getAttribute('title') || '') + ' ' + (x.getAttribute('aria-label') || ''))).toLowerCase().includes(${JSON.stringify(name)})); if (!b) return 'missing'; b.click(); return 'clicked'; })()`);

await clickDevice("desktop");
await sleep(1800);
console.log("measure desktop:", JSON.stringify((await evalIn(measureFn)).value, null, 1));
const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("hero-twin-desktop.png", Buffer.from(shot.result.data, "base64"));

const devInfo = await evalIn(`(() => Array.from(document.querySelectorAll('button')).filter((b) => /desktop|tablet|mobile|device/i.test(((b.getAttribute('title') || '') + ' ' + (b.getAttribute('aria-label') || '') + ' ' + String(b.className || '')))).map((b) => ({ title: b.getAttribute('title'), aria: b.getAttribute('aria-label'), cls: String(b.className).slice(0, 70) })).slice(0, 12))()`);
console.log("device buttons:", JSON.stringify(devInfo.value));

for (const [device, file] of [["tablet", "hero-twin-tablet.png"], ["mobile", "hero-twin-mobile.png"]]) {
  const clicked = await clickDevice(device);
  console.log(`switch ${device}:`, clicked.value);
  if (clicked.value !== "clicked") continue;
  await sleep(1800);
  console.log(`measure ${device}:`, JSON.stringify((await evalIn(measureFn)).value, null, 1));
  const s = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(file, Buffer.from(s.result.data, "base64"));
}

fs.writeFileSync("last-tab-id.txt", tab.id);
console.log("events:", events.slice(0, 8).join(" | ") || "none");
process.exit(0);
