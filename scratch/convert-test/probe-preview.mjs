const PORT = 9444;
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const pages = targets.filter((t) => t.type === "page" && t.url.includes("/builder"));
for (const target of pages) {
  try {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pending = new Map();
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
    const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
    await send("Runtime.enable");
    const r = await send("Runtime.evaluate", { expression: `(() => {
      const c = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
      const h = c.querySelector(".headline2");
      if (!h) return null;
      const cs = getComputedStyle(h);
      const rg = document.createRange(); rg.selectNodeContents(h);
      const rects = Array.from(rg.getClientRects()).map((x) => ({ x: Math.round(x.x), y: Math.round(x.y), w: Math.round(x.width) }));
      return JSON.stringify({ cls: h.className, w: Math.round(h.getBoundingClientRect().width), pad: cs.padding, padL: cs.paddingLeft, padR: cs.paddingRight, maxW: cs.maxWidth, box: cs.boxSizing, html: h.innerHTML.slice(0, 60), rects }, null, 1);
    })()`, returnByValue: true });
    const v = r.result?.result?.value;
    if (v) { console.log("TAB", target.id, "\n", v); ws.close(); process.exit(0); }
    ws.close();
  } catch (e) { console.log("skip", target.id, e.message); }
}
console.log("none found");
process.exit(1);
