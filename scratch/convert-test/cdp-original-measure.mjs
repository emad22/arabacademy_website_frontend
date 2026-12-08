const PORT = 9444;
const TOKEN = process.argv[2];
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };
const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Page.javascriptDialogOpening") send("Page.handleJavaScriptDialog", { accept: true }); };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Network.setCookie", { name: "aa_token", value: TOKEN, url: "http://localhost:3000/" });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("aa_token",${JSON.stringify(TOKEN)});localStorage.setItem("aa_user",${JSON.stringify(JSON.stringify(USER))});localStorage.setItem("aa_auth_mode","admin");}catch(e){}` });
await send("Page.navigate", { url: "http://localhost:3000/en/admin/pages/1/builder" });
for (let i = 0; i < 120; i++) { if (await evalIn(`!!document.querySelector('.editor-canvas-frame')`)) break; await sleep(1000); }
await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Preview")); if (b) b.click(); return !!b; })()`);
await sleep(3500);
const out = await evalIn(`(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    try {
      const d = f.contentDocument; const h = d && d.querySelector(".headline2");
      if (!h) continue;
      const win = d.defaultView; const cs = win.getComputedStyle(h);
      const rg = d.createRange(); rg.selectNodeContents(h);
      const rects = Array.from(rg.getClientRects()).map((x) => Math.round(x.width));
      return JSON.stringify({ w: Math.round(h.getBoundingClientRect().width), h: Math.round(h.getBoundingClientRect().height), size: cs.fontSize, weight: cs.fontWeight, family: cs.fontFamily.slice(0, 40), lh: cs.lineHeight, rects, copyW: Math.round(d.querySelector(".copy").getBoundingClientRect().width), showcaseW: Math.round(d.querySelector(".hero-showcase").getBoundingClientRect().width) });
    } catch (e) {}
  }
  return "no hero iframe";
})()`);
console.log("original:", out);
process.exit(0);
