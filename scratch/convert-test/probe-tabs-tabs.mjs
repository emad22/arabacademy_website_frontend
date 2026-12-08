const PORT = 9444;
const tabs = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const builders = tabs.filter((t) => t.url.includes("builder"));

for (const t of builders) {
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  try {
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  } catch { console.log(t.id.slice(0, 8), "connect fail"); continue; }
  let id = 0; const pend = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pend.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
  const exp = `(() => {
    const frame = document.querySelector('.editor-canvas-frame');
    if (!frame) return { loaded: false };
    const roots = Array.from(frame.children).map((c) => {
      const t = (c.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 40);
      const ifr = c.querySelector('iframe');
      return { text: t, srcdoc: ifr ? (ifr.getAttribute('srcdoc') || '').length : 0 };
    });
    return {
      tablist: document.querySelectorAll('.builder-tabs [role=tablist]').length,
      anyRole: document.querySelectorAll('[role=tablist]').length,
      roots,
      richHeads: Array.from(document.querySelectorAll('.builder-text')).filter((el) => (el.textContent || '').includes('Online Arabic')).map((el) => ({ cls: /class=/.test(el.innerHTML), html: el.innerHTML.slice(0, 120) })),
    };
  })()`;
  const r = await send("Runtime.evaluate", { expression: exp, returnByValue: true });
  console.log(t.id.slice(0, 8), JSON.stringify(r.result?.result?.value ?? r.result?.exceptionDetails?.text ?? null));
  ws.close();
}
process.exit(0);
