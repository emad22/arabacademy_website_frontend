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
          const pv = document.querySelector("iframe[src*='preview']");
          if (!pv) return null;
          const root = pv.contentDocument || document;
          const iframes = Array.from(root.querySelectorAll("iframe")).map((f) => { const b = f.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), hasCourses: (() => { try { return !!f.contentDocument.querySelector(".featured-courses"); } catch (e) { return false; } })(), hasHero: (() => { try { return !!f.contentDocument.querySelector(".hero"); } catch (e) { return false; } })() }; });
          return JSON.stringify({ tab: location.href, innerW: window.innerWidth, iframes });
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
  let data; try { data = JSON.parse(v); } catch { continue; }
  const small = data.iframes.filter((f) => f.w < 80 || f.h < 80);
  const hasCourses = data.iframes.some((f) => f.hasCourses);
  if (!hasCourses) continue;
  console.log("TAB", t.id, JSON.stringify({ innerW: data.innerW, smallCount: small.length, small: small.slice(0, 6), allCount: data.iframes.length }));
  if (small.length) process.exit(0);
}
process.exit(0);
