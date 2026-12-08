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
          const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
          const wrap = root.querySelector(".n-kytlw2q90t");
          if (!wrap) return null;
          const f = wrap.querySelector("iframe");
          const b = f.getBoundingClientRect();
          const bodyStart = (f.getAttribute("srcdoc") || "").indexOf("<body>");
          const siblings = wrap.parentElement ? Array.from(wrap.parentElement.children).map((c) => c.tagName + "." + String(c.className || "").slice(0, 50) + " h=" + Math.round(c.getBoundingClientRect().height)) : [];
          return JSON.stringify({
            rect: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) },
            innerH: f.contentWindow ? f.contentWindow.innerHeight : null,
            bodyH: f.contentDocument ? f.contentDocument.body.scrollHeight : null,
            bodySnippet: (f.getAttribute("srcdoc") || "").slice(bodyStart, bodyStart + 500),
            wrapStyle: wrap.getAttribute("style"),
            siblings,
            colDisplay: wrap.parentElement ? getComputedStyle(wrap.parentElement).display : null,
          });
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
  if (v) { console.log("TAB", t.id, "\n", v); process.exit(0); }
}
console.log("none");
process.exit(1);
