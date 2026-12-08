const PORT = 9444;
const targetId = process.argv[2];
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = targets.find((t) => t.id === targetId) || targets.filter((t) => t.type === "page" && t.url.includes("/builder"))[0];
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
await send("Runtime.enable");
const r = await send("Runtime.evaluate", { expression: `(() => ({
  href: location.href,
  iframes: Array.from(document.querySelectorAll("iframe")).map((f) => ({ src: (f.getAttribute("src") || "").slice(0, 100), srcdoc: f.hasAttribute("srcdoc"), cls: f.className, w: Math.round(f.getBoundingClientRect().width), h: Math.round(f.getBoundingClientRect().height), x: Math.round(f.getBoundingClientRect().x), y: Math.round(f.getBoundingClientRect().y) })),
  bodyHead: (document.body.innerText || "").slice(0, 120)
}))()`, returnByValue: true });
console.log(target.id, JSON.stringify(r.result?.result?.value, null, 1));
process.exit(0);
