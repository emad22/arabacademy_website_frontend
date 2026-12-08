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
      const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
      const hasCourses = !!root.querySelector(".featured-courses") || Array.from(root.querySelectorAll("iframe")).some((f) => { try { return f.contentDocument && f.contentDocument.querySelector(".featured-courses"); } catch (e) { return false; } });
      if (!hasCourses) return null;
      const el = root.elementFromPoint(554, 300);
      const desc = (e) => e ? e.tagName + "." + (e.className && e.className.toString ? e.className.toString().slice(0, 80) : "") : null;
      const chain = [];
      let cur = el;
      while (cur && chain.length < 6) { chain.push(desc(cur)); cur = cur.parentElement; }
      const nearby = Array.from(root.querySelectorAll("iframe")).map((f) => { const r = f.getBoundingClientRect(); return { src: (f.getAttribute("srcdoc") || "").slice(0, 0), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), scrollH: f.contentDocument ? f.contentDocument.body.scrollHeight : null, contentH: f.contentWindow ? f.contentWindow.innerHeight : null }; }).filter((f) => f.w < 60 || f.h < 60);
      return JSON.stringify({ chain, outer: el ? el.outerHTML.slice(0, 300) : null, nearby, rootScrollY: root.defaultView ? root.defaultView.scrollY : null });
    })()`, returnByValue: true });
    const v = r.result?.result?.value;
    if (v) { console.log("TAB", target.id, "\n", v); ws.close(); process.exit(0); }
    ws.close();
  } catch (e) { try { ws?.close(); } catch {} }
}
console.log("none");
process.exit(1);
