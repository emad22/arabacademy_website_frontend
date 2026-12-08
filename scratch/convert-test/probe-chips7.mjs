const PORT = 9444;
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const pages = targets.filter((t) => t.type === "page" && t.url.includes("/builder"));

function evalInTab(t, expression) {
  return new Promise((resolve) => {
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    let id = 0; const pending = new Map();
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
    ws.onopen = async () => {
      const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
      await send("Runtime.enable");
      const r = await send("Runtime.evaluate", { expression, returnByValue: true });
      ws.close();
      resolve(r.result?.result?.value ?? null);
    };
    ws.onerror = () => { try { ws.close(); } catch {} resolve(null); };
  });
}

for (const target of pages) {
  const v = await evalInTab(target, `(() => {
    const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
    for (const f of Array.from(root.querySelectorAll("iframe"))) {
      let d; try { d = f.contentDocument; } catch (e) { continue; }
      const band = d && d.querySelector(".marquee-topic-chips");
      if (!band) continue;
      const sd = f.getAttribute("srcdoc") || "";
      const i = sd.indexOf("marquee-topic-chips");
      const track = band.querySelector(".track");
      const cs = d.defaultView.getComputedStyle(track);
      const rules = [];
      for (const sheet of Array.from(d.styleSheets)) {
        let rs; try { rs = sheet.cssRules; } catch (e) { continue; }
        for (const r of Array.from(rs)) {
          if (r.selectorText && /track/.test(r.selectorText)) rules.push(r.cssText.slice(0, 260));
        }
      }
      return JSON.stringify({
        markup: sd.slice(Math.max(0, i - 80), i + 700),
        trackInline: track.getAttribute("style"),
        trackComputed: { pos: cs.position, w: cs.width, ws: cs.whiteSpace, display: cs.display, flex: cs.flex, overflow: cs.overflow, top: cs.top, left: cs.left },
        bandW: Math.round(band.getBoundingClientRect().width),
        trackRules: rules.slice(0, 12),
      }, null, 1);
    }
    return null;
  })`);
  if (v) { console.log("TAB", target.id, "\n", v); process.exit(0); }
}
console.log("none");
process.exit(1);
