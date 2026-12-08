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
      for (const f of Array.from(root.querySelectorAll("iframe"))) {
        let d; try { d = f.contentDocument; } catch (e) { continue; }
        if (!d || !d.querySelector(".marquee-topic-chips")) continue;
        const sd = f.getAttribute("srcdoc") || "";
        const track = d.querySelector(".marquee-topic-chips .track");
        return JSON.stringify({
          previewMode: !!document.querySelector("iframe[src*='preview']") || (document.body.innerText || "").includes("Exit Preview"),
          hasBaseTrackRule: sd.includes('[class*="marquee"] [class*="track"]'),
          hasMaxContent: sd.includes("max-content"),
          styleTagCount: (sd.match(/<style/g) || []).length,
          sdHead: sd.slice(0, 900),
          trackW: Math.round(track.getBoundingClientRect().width),
          trackMatchesBase: !!track.matches('[class*="marquee"] [class*="track"]'),
          linkCount: d.querySelectorAll("link[rel=stylesheet]").length,
          title: (root.querySelector("h1,h2") || {}).textContent,
        });
      }
      return null;
    })()`, returnByValue: true });
    const v = r.result?.result?.value;
    if (v) { console.log("TAB", target.id, "\n", v); ws.close(); process.exit(0); }
    ws.close();
  } catch (e) { try { ws?.close(); } catch {} }
}
console.log("none");
process.exit(1);
