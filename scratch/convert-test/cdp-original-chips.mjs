const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "1";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };
const connect = (u) => new Promise((res, rej) => { const w = new WebSocket(u); w.onopen = () => res(w); w.onerror = rej; });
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
for (let i = 0; i < 180; i++) { const r = await evalIn(`document.querySelector('.editor-canvas-frame') ? 'READY' : ''`); if (r.value === "READY") break; await sleep(1000); }

await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Preview")); if (b) b.click(); return !!b; })()`);
await sleep(3000);
await evalIn(`(() => { const d = document.querySelector("iframe[src*='preview']")?.contentDocument || document; const h = d.querySelector(".hero"); if (h) h.scrollIntoView({ block: "start" }); return "ok"; })()`);
await sleep(2000);
const shot = await send("Page.captureScreenshot", { format: "png" });
const { writeFileSync } = await import("node:fs");
writeFileSync("hero-original-preview.png", Buffer.from(shot.result.data, "base64"));
console.log("saved hero-original-preview.png");
const measured = await evalIn(`(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    const band = d && d.querySelector(".marquee-topic-chips");
    if (!band) continue;
    const track = band.querySelector(".track");
    const chip = band.querySelector(".modern-standard-arabic");
    const cs = (el) => { const c = d.defaultView.getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), pos: c.position, ws: c.whiteSpace, flex: c.flex, display: c.display, overflow: c.overflow }; };
    return JSON.stringify({ innerW: d.documentElement.clientWidth, band: cs(band), track: cs(track), copy: cs(band.querySelector(".copy-a")), chip: cs(chip), chipCount: band.querySelectorAll(".modern-standard-arabic").length, trackInline: track.getAttribute("style") });
  }
  return null;
})()`);
console.log("original chips:", measured.value);
process.exit(0);
