const PORT = 9444;
const tabs = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const builders = tabs.filter((t) => t.url.includes("builder"));

for (const t of builders.slice(0, 12)) {
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  try { await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; }); } catch { continue; }
  let id = 0; const pend = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pend.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
  const exp = `(() => {
    const frame = document.querySelector('.editor-canvas-frame');
    if (!frame) return null;
    const roots = Array.from(frame.children).filter((c) => c.classList.contains('builder-node-shell'));
    return {
      roots: roots.length,
      rootInfo: roots.map((r) => ({
        text: (r.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 50),
        iframes: r.querySelectorAll('iframe').length,
        buttons: Array.from(r.querySelectorAll('button')).map((b) => (b.textContent || '').trim()).filter((x) => x && !['⠿','⧉','✕','⊞ Split'].includes(x)).slice(0, 8),
        hasTabsWidget: !!r.querySelector('.builder-tabs'),
      })),
      msaButtons: Array.from(document.querySelectorAll('button')).filter((b) => ['MSA','Egyptian Arabic','Teens','Kids'].includes((b.textContent || '').trim())).map((b) => ({ label: (b.textContent || '').trim(), sel: b.getAttribute('aria-selected') })),
    };
  })()`;
  const r = await send("Runtime.evaluate", { expression: exp, returnByValue: true });
  const v = r.result?.result?.value;
  if (v && v.msaButtons !== undefined) console.log(t.id.slice(0, 8), JSON.stringify(v).slice(0, 700));
  ws.close();
}
process.exit(0);
