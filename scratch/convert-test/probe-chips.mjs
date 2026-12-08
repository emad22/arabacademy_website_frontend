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
        const win = d.defaultView;
        const tcs = win.getComputedStyle(track);
        const copyA = d.querySelector(".marquee-topic-chips .copy-a");
        const pill = d.querySelector(".marquee-topic-chips .modern-standard-arabic");
        const pillCs = win.getComputedStyle(pill);
        const inst = d.querySelector(".marquee-topic-chips .institutions");
        return JSON.stringify({
          trackW: Math.round(track.getBoundingClientRect().width), trackCssW: tcs.width, ws: tcs.whiteSpace, scrollW: track.scrollWidth,
          copyAW: Math.round(copyA.getBoundingClientRect().width), pillW: Math.round(pill.getBoundingClientRect().width), pillH: Math.round(pill.getBoundingClientRect().height),
          pillFont: pillCs.fontSize, pillFlexShrink: pillCs.flexShrink, instFont: win.getComputedStyle(inst).fontSize, instText: inst.textContent,
          bandH: Math.round(d.querySelector(".marquee-topic-chips").getBoundingClientRect().height),
          styleText: Array.from(d.querySelectorAll("style")).map((s) => s.textContent).filter((t) => t.includes("max-content")).length,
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
