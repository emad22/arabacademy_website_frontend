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
        const h = d && d.querySelector(".headline2");
        if (!h) continue;
        const win = d.defaultView;
        const faces = [];
        try { d.fonts.forEach((x) => { if (/jakarta/i.test(x.family)) faces.push({ family: x.family, weight: x.weight, style: x.style, status: x.status }); }); } catch (e) {}
        const canvas = d.createElement("canvas").getContext("2d");
        canvas.font = '800 64px "Plus Jakarta Sans", Arial, sans-serif';
        const wJak = Math.round(canvas.measureText("Learn Arabic online").width);
        canvas.font = "800 64px Arial";
        const wArial = Math.round(canvas.measureText("Learn Arabic online").width);
        const parentFaces = [];
        try { document.fonts.forEach((x) => { if (/jakarta/i.test(x.family)) parentFaces.push({ family: x.family, weight: x.weight, status: x.status }); }); } catch (e) {}
        const pcanvas = document.createElement("canvas").getContext("2d");
        pcanvas.font = '800 64px "Plus Jakarta Sans", Arial, sans-serif';
        const pW = Math.round(pcanvas.measureText("Learn Arabic online").width);
        return JSON.stringify({ iframeCheck: d.fonts.check('800 64px "Plus Jakarta Sans"'), wJak, wArial, iframeFaces: faces.slice(0, 6), parentCheck: document.fonts.check('800 64px "Plus Jakarta Sans"'), pW, parentFaces: parentFaces.slice(0, 6) }, null, 1);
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
