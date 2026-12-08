const PORT = 9444;
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = await new Promise((res, rej) => { const w = new WebSocket(webSocketDebuggerUrl); w.onopen = () => res(w); w.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
await send("Runtime.enable"); await send("Page.enable");
await send("Page.navigate", { url: "http://127.0.0.1:8095/" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(4000);
const r = await send("Runtime.evaluate", { expression: `(() => ({
  text: document.body.innerText.slice(0, 400),
  docs: window.__docs ? Object.keys(window.__docs) : null,
  heroLen: window.__docs && window.__docs.hero ? window.__docs.hero.length : null,
}))()`, returnByValue: true });
console.log(JSON.stringify(r.result?.result?.value, null, 1));
process.exit(0);
