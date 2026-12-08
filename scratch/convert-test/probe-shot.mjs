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
    await send("Runtime.enable"); await send("Page.enable");
    const info = await send("Runtime.evaluate", { expression: `(() => {
      const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
      const vw = root.defaultView ? root.defaultView.innerWidth : window.innerWidth;
      for (const f of Array.from(root.querySelectorAll("iframe"))) {
        let d; try { d = f.contentDocument; } catch (e) { continue; }
        if (!d || !d.querySelector(".marquee-topic-chips")) continue;
        const r = f.getBoundingClientRect();
        return JSON.stringify({ vw, x: r.x, y: r.y, w: r.width, h: r.height, photoH: Math.round(d.querySelector(".photo").getBoundingClientRect().height), bandTop: Math.round(d.querySelector(".marquee-topic-chips").getBoundingClientRect().top - d.querySelector(".visual").getBoundingClientRect().top) });
      }
      return null;
    })()`, returnByValue: true });
    const v = info.result?.result?.value && JSON.parse(info.result.result.value);
    if (v && v.vw > 1200) {
      console.log("TAB", target.id, JSON.stringify(v));
      const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: v.x, y: v.y, width: v.w, height: v.h, scale: 1 } });
      const { writeFileSync } = await import("node:fs");
      writeFileSync("visual-fragment.png", Buffer.from(shot.result.data, "base64"));
      console.log("saved visual-fragment.png");
      ws.close(); process.exit(0);
    }
    ws.close();
  } catch (e) {}
}
console.log("no 1440 preview tab found");
process.exit(1);
