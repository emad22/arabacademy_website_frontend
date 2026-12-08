import fs from "node:fs";
const PORT = 9444;
const BUNDLE = fs.readFileSync("conv-bundle.js", "utf8");
const HTML = fs.readFileSync("hero-src.html", "utf8");
const CSS = fs.readFileSync("hero-src.css", "utf8");
const GLOBAL = fs.readFileSync("hero-global.css", "utf8");
const M_CSS = fs.readFileSync("hero-mobile.css", "utf8");
const M_HTML = fs.readFileSync("hero-mobile.html", "utf8");
const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { error: (r.result.exceptionDetails.text||"") + " " + (r.result.exceptionDetails.exception?.description||"") }; return { value: r.result?.result?.value }; };
await send("Runtime.enable");
await send("Page.enable");
await send("Page.navigate", { url: "http://localhost:3000/en" });
await new Promise(r => setTimeout(r, 4000));
await evalIn(`(() => { var s = document.createElement("script"); s.textContent = ${JSON.stringify(BUNDLE)}; document.documentElement.appendChild(s); return typeof AAConv; })()`);
const out = await evalIn(`(() => {
  const nodes = AAConv.convertHtmlToBuilderNodes(${JSON.stringify(HTML)}, ${JSON.stringify(CSS)}, ${JSON.stringify(GLOBAL)}, { mobileHtml: ${JSON.stringify(M_HTML)}, mobileCss: ${JSON.stringify(M_CSS)} });
  const strip = (n, depth) => ({
    d: depth, type: n.type, name: (n.name||"").slice(0,42), cls: (n.className||"").slice(0,42),
    hidden: n.hidden || undefined,
    props: Object.fromEntries(Object.entries(n.props||{}).filter(([k]) => ["span","layout","columns","padding","html","tag","alt","src","width","mobileHtml"].includes(k)).map(([k,v]) => [k, k === "html" || k === "mobileHtml" ? String(v||"").length : v])),
    style: n.style && n.style.desktop ? n.style.desktop.normal : (n.style||undefined),
    kids: (n.children||[]).map(c => strip(c, depth+1)),
  });
  return nodes.map(n => strip(n, 0));
})()`);
if (out.error) console.log("ERR:", out.error);
else fs.writeFileSync("hero-converted.json", JSON.stringify(out.value, null, 1));
console.log("written hero-converted.json");
process.exit(0);
