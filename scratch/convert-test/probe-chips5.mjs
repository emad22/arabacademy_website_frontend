const PORT = 9444;
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const pages = targets.filter((t) => t.type === "page" && t.url.includes("/builder"));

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
      const pv = document.querySelector("iframe[src*='preview']");
      if (!pv) return null;
      const root = pv.contentDocument;
      if (!root) return null;
      const out = { tab: location.href, outer: { w: Math.round(pv.getBoundingClientRect().width) }, frags: [] };
      for (const f of Array.from(root.querySelectorAll("iframe"))) {
        let d; try { d = f.contentDocument; } catch (e) { continue; }
        const band = d && d.querySelector(".marquee-topic-chips");
        if (!band) continue;
        const chip = band.querySelector(".modern-standard-arabic");
        const label = chip && chip.querySelector(".institutions");
        const cs = (el) => { if (!el) return null; const c = d.defaultView.getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), sw: el.scrollWidth, font: c.fontSize + " / " + c.fontFamily.split(",")[0], ws: c.whiteSpace, flex: c.flex, minW: c.minWidth, pad: c.padding, lineH: c.lineHeight }; };
        const fr = f.getBoundingClientRect();
        out.frags.push({
          wrap: { w: Math.round(fr.width), h: Math.round(fr.height) },
          attrStyle: f.getAttribute("style"),
          innerW: d.documentElement.clientWidth,
          fontsStatus: d.fonts.status,
          fontCheckOutfit: d.fonts.check('600 18px Outfit'),
          fontCheckJakarta: d.fonts.check('400 18px "Plus Jakarta Sans"'),
          band: cs(band),
          track: cs(band.querySelector(".track")),
          copy: cs(band.querySelector(".copy-a")),
          chip: cs(chip),
          label: cs(label),
          labelText: label ? (label.textContent || "").trim() : null,
          labelHTML: label ? label.outerHTML.slice(0, 200) : null,
          chipCount: band.querySelectorAll(".modern-standard-arabic").length,
          srcdocLen: (f.getAttribute("srcdoc") || "").length,
        });
      }
      return out.frags.length ? JSON.stringify(out, null, 1) : null;
    })()`, returnByValue: true });
    const v = r.result?.result?.value;
    if (v) { console.log("TAB", target.id, "\n", v); ws.close(); process.exit(0); }
    ws.close();
  } catch (e) { try { ws?.close(); } catch {} }
}
console.log("none");
process.exit(1);
