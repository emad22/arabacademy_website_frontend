import fs from "node:fs";
const PORT = 9444;
const TOKEN = process.argv[2];
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };
const HTML = fs.readFileSync("hero-src.html", "utf8");
const CSS = fs.readFileSync("hero-src.css", "utf8");
const GLOBAL = fs.readFileSync("hero-global.css", "utf8");

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") events.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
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
await send("Page.navigate", { url: `http://localhost:3000/en/admin/pages/1/builder` });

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

let selected = false;
for (let i = 0; i < 30; i++) {
  const r = await evalIn(`(() => {
    const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
    const hasMarker = (s) => {
      if ((s.textContent || "").includes("Custom HTML embed")) return true;
      return Array.from(s.querySelectorAll("iframe")).some((f) => { try { return (f.contentDocument?.body?.textContent || "").includes("Custom HTML embed"); } catch (e) { return false; } });
    };
    const target = shells.find(hasMarker);
    if (!target) return "not found";
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    const btn = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML to Editable"));
    return btn ? "ready" : "clicked";
  })()`);
  if (r.value === "ready") { selected = true; break; }
  await sleep(600);
}
console.log("selected custom html:", selected);
if (!selected) process.exit(0);
await sleep(1200);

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

const before = await evalIn(`(() => document.querySelectorAll('.editor-canvas-frame > .builder-node-shell').length)()`);
await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML to Editable")); if (b) b.click(); return 1; })()`);
await sleep(7000);
const after = await evalIn(`(() => document.querySelectorAll('.editor-canvas-frame > .builder-node-shell').length)()`);
console.log("roots before/after:", before.value, after.value);

const measure = await evalIn(`(() => {
  const sections = Array.from(document.querySelectorAll('.editor-canvas-frame > .builder-node-shell'));
  const sec = sections[sections.length - 1];
  const q = (sel) => sec.querySelector(sel);
  const info = (el) => { if (!el) return null; const cs = getComputedStyle(el); return { w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), flex: cs.flex, width: cs.width, display: cs.display, minWidth: cs.minWidth, shrink: cs.flexShrink, basis: cs.flexBasis }; };
  return {
    sec: info(sec), hero: info(q('.hero')), showcase: info(q('.hero-showcase')), row: info(q('.hero-row')),
    copy: info(q('.copy')), visual: info(q('.visual')), photo: info(q('.photo')), headline2: info(q('.headline2')),
    lastThree: sections.slice(-3).map((s) => (s.textContent || "").trim().slice(0, 25)),
  };
})()`);
console.log("measure:", JSON.stringify(measure.value, null, 1));

const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("hero-converted-live.png", Buffer.from(shot.result.data, "base64"));
fs.writeFileSync("last-tab-id.txt", tab.id);
console.log("events:", events.slice(0, 8).join(" | ") || "none");
process.exit(0);
