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
const r = await send("Runtime.evaluate", { expression: `(() => {
  const out = [];
  function walk(n) {
    if (n && n.className && /headline2|subhead|online-courses/.test(n.className)) out.push({ cls: n.className, type: n.type, props: n.props, style: n.style });
    (n && n.children || []).forEach(walk);
  }
  (window.__docs.hero || []).forEach(walk);
  return JSON.stringify(out);
})()`, returnByValue: true });
console.log(r.result?.result?.value);
process.exit(0);
