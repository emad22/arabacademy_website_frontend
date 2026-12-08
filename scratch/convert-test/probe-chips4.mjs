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
        const w = (el) => el ? Math.round(el.getBoundingClientRect().width) : null;
        const h = (el) => el ? Math.round(el.getBoundingClientRect().height) : null;
        const chips = Array.from(d.querySelectorAll(".marquee-topic-chips .modern-standard-arabic")).slice(0, 6);
        const labels = chips.map((c) => {
          const l = c.querySelector(".institutions");
          return l ? { w: w(l), h: h(l), sw: l.scrollWidth, text: (l.textContent || "").trim().slice(0, 24) } : null;
        });
        out.push({
          iframeW: Math.round(f.getBoundingClientRect().width),
          innerW: d.documentElement.clientWidth,
          visualW: w(d.querySelector(".visual")), photoW: w(d.querySelector(".photo")),
          bandW: w(band), bandH: h(band),
          chipCount: chips.length,
          chips: chips.map((c) => ({ w: w(c), h: h(c) })),
          labels,
          fluid: (f.getAttribute("srcdoc") || "").includes("aaFluidFit"),
          hasHeroShellInSrc: (f.getAttribute("srcdoc") || "").includes("class=\\"hero\\"") || (f.getAttribute("srcdoc") || "").includes("class='hero'"),
        });
      }
      return JSON.stringify(out);
    })()`, returnByValue: true });
    const v = r.result?.result?.value;
    if (v) console.log("TAB", target.id, "\n", v, "\n");
    ws.close();
  } catch (e) { try { ws?.close(); } catch {} }
}
process.exit(0);
