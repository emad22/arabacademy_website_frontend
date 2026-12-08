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
      for (const f of Array.from(root.querySelectorAll("iframe"))) {
        let d; try { d = f.contentDocument; } catch (e) { continue; }
        const track = d && d.querySelector(".marquee-topic-chips .track");
        if (!track) continue;
        const fr = f.getBoundingClientRect();
        const rel = (el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top - fr.top), bottom: Math.round(r.bottom - fr.top), left: Math.round(r.left - fr.left), w: Math.round(r.width), h: Math.round(r.height) }; };
        const pills = Array.from(d.querySelectorAll(".marquee-topic-chips .modern-standard-arabic")).slice(0, 4).map(rel);
        return JSON.stringify({
          iframe: { w: Math.round(fr.width), h: Math.round(fr.height) },
          bodyH: d.body.scrollHeight,
          visual: rel(d.querySelector(".visual")),
          photo: rel(d.querySelector(".photo")),
          band: rel(d.querySelector(".marquee-topic-chips")),
          track: rel(track),
          pills,
          copyA: rel(d.querySelector(".marquee-topic-chips .copy-a")),
        }, null, 1);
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
