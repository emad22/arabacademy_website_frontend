const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "1";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };
const connect = (u) => new Promise((res, rej) => { const ws = new WebSocket(u); ws.onopen = () => res(ws); ws.onerror = rej; });
const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = await connect(tab.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Page.javascriptDialogOpening") send("Page.handleJavaScriptDialog", { accept: true });
};
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); return r.result?.exceptionDetails ? { error: r.result.exceptionDetails.text } : { value: r.result?.result?.value }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Network.setCookie", { name: "aa_token", value: TOKEN, url: "http://localhost:3000/" });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("aa_token",${JSON.stringify(TOKEN)});localStorage.setItem("aa_user",${JSON.stringify(JSON.stringify(USER))});localStorage.setItem("aa_auth_mode","admin");}catch(e){}` });
await send("Page.navigate", { url: `http://localhost:3000/en/admin/pages/${PAGE_ID}/builder` });
let state = "";
for (let i = 0; i < 180; i++) { const r = await evalIn(`(()=>{const t=document.body?document.body.innerText:"";if(location.pathname.includes('signin'))return 'SIGNIN';if(document.querySelector('.editor-canvas-frame'))return 'READY';return '';})()`); state = r.value || ""; if (state) break; await sleep(1000); }
console.log("state:", state);
await evalIn(`(() => { const _f = window.fetch; window.fetch = function(i, init){ const u = typeof i === "string" ? i : (i&&i.url)||""; const mm = ((init&&init.method)||(i&&i.method)||"GET").toUpperCase(); if (mm==="PUT"&&u.includes("/api/v1/cms/pages/")) return Promise.reject(new Error("blocked")); return _f.apply(this, arguments); }; return 1; })()`);

// Log all height messages
await evalIn(`(() => { window.__msgLog = []; window.addEventListener("message", (e) => { if (e.data && e.data.type === "aa-custom-html-height") window.__msgLog.push(e.data); }); return "logging"; })()`);

const select = await evalIn(`(() => { const s = Array.from(document.querySelectorAll(".builder-node-shell")).find((x) => { const f = x.querySelector("iframe"); if(!f) return false; try { return f.contentDocument && f.contentDocument.querySelector(".hero"); } catch(e){ return false; } }); if(!s) return "none"; s.dispatchEvent(new MouseEvent("click", { bubbles:true, cancelable:true, view:window })); return "selected"; })()`);
console.log("select:", select.value);
await sleep(1500);
await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x)=>(x.textContent||"").includes("Convert HTML")); if(b) b.click(); return !!b; })()`);
await sleep(8000);

const diag = await evalIn(`(() => {
  const out = [];
  document.querySelectorAll(".builder-node-shell iframe").forEach((f) => {
    const r = f.getBoundingClientRect();
    let ih = null, tag = null;
    try { const d = f.contentDocument; if (d && d.body) { ih = d.body.scrollHeight; tag = (d.body.firstElementChild && d.body.firstElementChild.className) || (d.body.firstElementChild && d.body.firstElementChild.tagName); } } catch (e) { ih = "ERR"; }
    out.push({ rendered: Math.round(r.height), innerScroll: ih, tag: String(tag).slice(0, 40) });
  });
  return { count: out.length, iframes: out, msgs: (window.__msgLog || []).map((m) => ({ id: String(m.id).slice(0, 14), h: m.height })) };
})()`);
console.log(JSON.stringify(diag.value, null, 1).slice(0, 6000));
process.exit(0);
