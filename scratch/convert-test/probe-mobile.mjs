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
          if (!(root.defaultView || window).innerWidth) return null;
          const w = (root.defaultView || window).innerWidth;
          if (w > 500) return null;
          if (!(root.body.innerText || "").includes("Learn Arabic")) return null;
          const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + (root.defaultView.scrollY || 0)), w: Math.round(b.width), h: Math.round(b.height) }; };
          const sec = root.querySelector("section.n-") || root.querySelector("section");
          const col = root.querySelector(".builder-column");
          const kids = sec ? Array.from(sec.querySelectorAll(".builder-column")).slice(0, 6).map((c) => ({ cls: String(c.className).slice(0, 60), ...rect(c) })) : [];
          const frames = Array.from(root.querySelectorAll("iframe")).map((f) => { const b = f.getBoundingClientRect(); let inner = null; try { inner = { w: f.contentDocument.documentElement.clientWidth, photo: rect(f.contentDocument.querySelector(".photo")), visual: rect(f.contentDocument.querySelector(".visual")), bg: f.contentDocument.querySelector(".photo") ? f.contentDocument.defaultView.getComputedStyle(f.contentDocument.querySelector(".photo")).backgroundImage.slice(0, 60) : null }; } catch (e) {} return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), inner }; });
          const h1 = root.querySelector("h1, .builder-heading, [class*=headline]");
          const cs = h1 ? root.defaultView.getComputedStyle(h1) : null;
          return JSON.stringify({ vw: w, sec: rect(sec), kids, frames, h1: h1 ? { text: (h1.textContent || "").slice(0, 30), size: cs.fontSize, ws: cs.whiteSpace, ...rect(h1) } : null });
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
