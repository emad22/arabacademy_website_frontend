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
      const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
      const frames = Array.from(root.querySelectorAll("iframe"));
      for (const f of frames) {
        try {
          const d = f.contentDocument;
          const h = d && d.querySelector(".headline2");
          if (!h) continue;
          const win = d.defaultView;
          const cs = win.getComputedStyle(h);
          const rg = d.createRange(); rg.selectNodeContents(h);
          const rects = Array.from(rg.getClientRects()).map((x) => Math.round(x.width));
          const hr = h.getBoundingClientRect();
          return JSON.stringify({ src: "iframesrcdoc", w: Math.round(hr.width), h: Math.round(hr.height), size: cs.fontSize, family: cs.fontFamily.slice(0,40), lh: cs.lineHeight, display: cs.display, rects, copyW: Math.round(d.querySelector(".copy").getBoundingClientRect().width) });
        } catch (e) {}
      }
      return null;
    })()`, returnByValue: true });
    const v = r.result?.result?.value;
    if (v) { console.log("TAB", target.id, "\n", v); ws.close(); process.exit(0); }
    ws.close();
  } catch (e) {}
}
console.log("none");
process.exit(1);
