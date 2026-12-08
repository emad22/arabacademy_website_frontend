const PORT = 9444;
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const pages = targets.filter((t) => t.type === "page" && (t.url.includes("/builder") || t.url.includes("preview")));

for (const target of pages) {
  let ws;
  try {
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pending = new Map();
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
    const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
    await send("Runtime.enable");
    const r = await send("Runtime.evaluate", { expression: `(() => {
      const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
      const out = [];
      for (const f of Array.from(root.querySelectorAll("iframe"))) {
        let d; try { d = f.contentDocument; } catch (e) { continue; }
        const band = d && d.querySelector(".marquee-topic-chips");
        if (!band) continue;
        const cs = (el) => { const c = d.defaultView.getComputedStyle(el); return { w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), whiteSpace: c.whiteSpace, fontSize: c.fontSize, flex: c.flex, overflow: c.overflow, minWidth: c.minWidth, transform: c.transform, display: c.display }; };
        const chips = Array.from(d.querySelectorAll(".marquee-topic-chips .modern-standard-arabic"));
        const firstCopy = band.querySelector(".copy-a");
        const firstChip = chips[0];
        const label = firstChip && firstChip.querySelector(".institutions");
        out.push({
          tab: location.href,
          iframeRect: { w: Math.round(f.getBoundingClientRect().width), h: Math.round(f.getBoundingClientRect().height) },
          iframeInnerW: d.documentElement.clientWidth,
          visual: cs(d.querySelector(".visual")),
          photo: cs(d.querySelector(".photo")),
          band: cs(band),
          track: cs(band.querySelector(".track")),
          copyA: cs(firstCopy),
          chip0: firstChip ? cs(firstChip) : null,
          chip1: chips[1] ? cs(chips[1]) : null,
          label0: label ? { ...cs(label), scrollW: label.scrollWidth, text: (label.textContent || "").trim() } : null,
          chipCount: chips.length,
          srcHasFluid: (f.getAttribute("srcdoc") || "").includes("aaFluidFit"),
          srcHead: (f.getAttribute("srcdoc") || "").slice(0, 300),
        });
      }
      return out.length ? JSON.stringify(out, null, 1) : null;
    })()`, returnByValue: true });
    const v = r.result?.result?.value;
    if (v) { console.log("TAB", target.id, target.url, "\n", v); ws.close(); process.exit(0); }
    ws.close();
  } catch (e) { try { ws?.close(); } catch {} }
}
console.log("none");
process.exit(1);
