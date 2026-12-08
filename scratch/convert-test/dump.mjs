const PORT = 9444;
async function httpJson(path, method = "GET") {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}`, { method });
  return res.json();
}
function connect(wsUrl) { return new Promise((res, rej) => { const ws = new WebSocket(wsUrl); ws.onopen = () => res(ws); ws.onerror = rej; }); }
const { webSocketDebuggerUrl } = await httpJson("/json/new?http://127.0.0.1:8095/", "PUT");
const ws = await connect(webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const msg = JSON.parse(ev.data); if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
await send("Runtime.enable"); await send("Page.enable");
const deadline = Date.now() + 20000;
while (Date.now() < deadline) {
  const r = await send("Runtime.evaluate", { expression: `window.__done ? JSON.stringify(window.__docs.hero) : null`, returnByValue: true });
  if (r.result?.result?.value) { const nodes = JSON.parse(r.result.result.value);
    function walk(n, d) {
      const p = n.props || {};
      const bits = [n.type, JSON.stringify(n.name)];
      if (n.className) bits.push("cls=" + n.className);
      if (p.direction) bits.push("dir=" + p.direction);
      if (p.widthMode) bits.push("wm=" + p.widthMode);
      if (p.width) bits.push("w=" + p.width);
      if (n.type === "button") bits.push("label=" + JSON.stringify(p.label) + " variant=" + p.variant);
      console.log("  ".repeat(d) + bits.join(" "));
      (n.children || []).forEach((c) => walk(c, d + 1));
    }
    nodes.forEach((n) => walk(n, 0));
    break;
  }
  await new Promise((r) => setTimeout(r, 300));
}
process.exit(0);
