import fs from "node:fs";

const PORT = 9444;
const TOKEN = process.argv[2];
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };
const HTML = fs.readFileSync("courses-html2.txt", "utf8");
const CSS = fs.readFileSync("courses-css2.txt", "utf8");
const GLOBAL = fs.readFileSync("courses-global-full.txt", "utf8");

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") events.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) events.push("console." + m.params.type + " " + m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
  if (m.method === "Page.javascriptDialogOpening") { events.push("DIALOG " + m.params.message.slice(0, 100)); send("Page.handleJavaScriptDialog", { accept: true }); }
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
await sleep(2000);

// HYDRATION + FRESHNESS marker: click heading until richtext control appears
let marker = { contentEditable: false };
for (let i = 0; i < 20; i++) {
  await evalIn(`(() => {
    const el = Array.from(document.querySelectorAll(".builder-text")).find((t) => (t.textContent || "").includes("Online Arabic"));
    if (el) el.closest(".builder-node-shell").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    return "click";
  })()`);
  await sleep(600);
  marker = await evalIn(`(() => ({ contentEditable: !!Array.from(document.querySelectorAll('[contenteditable="true"]')).find((el) => (el.textContent || "").includes("Online Arabic")) }))()`);
  if (marker.value?.contentEditable) break;
}
console.log("fresh marker (RichTextControl live):", JSON.stringify(marker.value));

// guard PUT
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

// select hero custom-html, wait until convert button appears
let heroReady = false;
for (let i = 0; i < 40; i++) {
  const r = await evalIn(`(() => {
    const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
    const target = shells.find((s) => { const fr = s.querySelector("iframe"); if (!fr) return false; try { return fr.contentDocument && fr.contentDocument.querySelector(".hero"); } catch (e) { return false; } });
    if (!target) return "no hero shell";
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    const btn = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML to Editable"));
    return btn ? "ready" : "clicked";
  })()`);
  if (r.value === "ready") { heroReady = true; break; }
  await sleep(600);
}
console.log("hero ready:", heroReady);
await sleep(1200);

const fillDesk = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const byLabel = (needle) => Array.from(document.querySelectorAll("textarea")).find((t) => { const l = t.closest("div") && t.closest("div").querySelector("label"); return l && (l.textContent || "").includes(needle); });
  const html = byLabel("Desktop HTML"); const css = byLabel("Desktop CSS");
  if (!html || !css) return { err: "missing desks", labels: Array.from(document.querySelectorAll("label")).map((l) => l.textContent).slice(0, 15) };
  setVal(html, ${JSON.stringify(HTML)}); setVal(css, ${JSON.stringify(CSS)});
  return { ok: true };
})()`);
console.log("fill desk:", JSON.stringify(fillDesk.value));
await sleep(2500);

await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("🌐 CSS")); if (b) b.click(); return "ok"; })()`);
await sleep(600);
const fillG = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const ta = Array.from(document.querySelectorAll("textarea")).find((t) => { const l = t.closest("div") && t.closest("div").querySelector("label"); return l && (l.textContent || "").includes("Global CSS"); });
  if (!ta) return "missing";
  setVal(ta, ${JSON.stringify(GLOBAL)});
  return "filled";
})()`);
console.log("fill global:", fillG.value);
await sleep(1200);

await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML to Editable")); if (b) b.click(); return "clicked"; })()`);
await sleep(7000);

const result = await evalIn(`(() => {
  const frame = document.querySelector(".editor-canvas-frame");
  const roots = frame ? Array.from(frame.children).filter((c) => c.classList.contains("builder-node-shell")) : [];
  const tablist = document.querySelector('[role="tablist"]');
  const heading = Array.from(document.querySelectorAll(".builder-text")).find((t) => (t.textContent || "").includes("Online Arabic"));
  return {
    rootCount: roots.length,
    hasTablist: !!tablist,
    tabButtons: tablist ? Array.from(tablist.querySelectorAll("button")).map((b) => ({ label: b.textContent.trim(), sel: b.getAttribute("aria-selected"), bg: getComputedStyle(b).backgroundColor, radius: getComputedStyle(b).borderRadius, color: getComputedStyle(b).color })) : [],
    headingClasses: heading ? /class=/.test(heading.innerHTML) : null,
    headingHtml: heading ? heading.innerHTML.slice(0, 160) : null,
    heroStillThere: Array.from(document.querySelectorAll("iframe")).some((f) => { try { return f.contentDocument && f.contentDocument.querySelector(".hero"); } catch (e) { return false; } }),
  };
})()`);
console.log("result:", JSON.stringify(result.value, null, 1));
console.log("events:", events.slice(0, 10).join("\n") || "none");
fs.writeFileSync("last-tab-id.txt", tab.id);
process.exit(0);
