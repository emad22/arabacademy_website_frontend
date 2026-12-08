const PORT = 9444;
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const pages = targets.filter((t) => t.type === "page" && t.url.includes("/builder"));

function probe(t) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    try {
      const ws = new WebSocket(t.webSocketDebuggerUrl);
      ws.onopen = async () => {
        let id = 0; const pending = new Map();
        ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
        const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
        await send("Runtime.enable");
        const r = await send("Runtime.evaluate", { expression: `(() => {
          if (!document.body.innerText.includes("Exit Preview")) return null;
          if (!document.body.innerText.includes("View course")) return null;
          const el = document.elementFromPoint(554, 300);
          if (!el || el === document.body || el === document.documentElement) return null;
          const chain = [];
          let cur = el;
          while (cur && chain.length < 8 && cur !== document.body) {
            const cs = getComputedStyle(cur);
            chain.push({ tag: cur.tagName, cls: (cur.className && cur.className.toString ? cur.className.toString() : "").slice(0, 90), ov: cs.overflow + "/" + cs.overflowY, h: Math.round(cur.getBoundingClientRect().height), w: Math.round(cur.getBoundingClientRect().width), pos: cs.position });
            cur = cur.parentElement;
          }
          return JSON.stringify({ outer: el.outerHTML.slice(0, 400), chain });
        })()`, returnByValue: true });
        ws.close();
        finish(r.result?.result?.value ?? null);
      };
      ws.onerror = () => { try { ws.close(); } catch {} finish(null); };
    } catch (e) { finish(null); }
  });
}

for (const t of pages) {
  const v = await probe(t);
  if (!v) continue;
  console.log("TAB", t.id, "\n", v);
  process.exit(0);
}
console.log("none");
process.exit(1);
