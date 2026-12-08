const PORT = 9444;
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = await new Promise((res, rej) => { const w = new WebSocket(webSocketDebuggerUrl); w.onopen = () => res(w); w.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
await send("Runtime.enable"); await send("Page.enable");
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.consoleAPICalled") console.log("PAGE>", m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 1200)); };
await send("Page.navigate", { url: "http://127.0.0.1:8095/" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60; i++) {
  const r = await send("Runtime.evaluate", { expression: `window.__done !== undefined || (window.__docs ? 1 : 0)`, returnByValue: true });
  if (r.result?.result?.value) break;
  await sleep(300);
}
const r = await send("Runtime.evaluate", { expression: `(() => {
  const hero = window.__docs.hero;
  const out = [];
  function walk(n) {
    if (n && n.className === "ctas") out.push(n);
    (n.children || []).forEach(walk);
  }
  hero.forEach(walk);
  return JSON.stringify(out.map((n) => ({ type: n.type, name: n.name, props: n.props ? { html: (n.props.html || "").slice(0, 120), width: n.props.width } : null, kids: (n.children || []).map((c) => ({ type: c.type, name: c.name, cls: c.className })) })));
})()`, returnByValue: true });
console.log(r.result?.result?.value || JSON.stringify(r.result));
process.exit(0);
