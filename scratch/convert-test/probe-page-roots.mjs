import fs from "node:fs";
const PORT = 9444;
const TOKEN = process.argv[2];
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };
const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Page.enable");
await send("Runtime.enable");
await send("Network.setCookie", { name: "aa_token", value: TOKEN, url: "http://localhost:3000/" });
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try{localStorage.setItem("aa_token",${JSON.stringify(TOKEN)});localStorage.setItem("aa_user",${JSON.stringify(JSON.stringify(USER))});localStorage.setItem("aa_auth_mode","admin");}catch(e){}`,
});
await send("Page.navigate", { url: "http://localhost:3000/en/admin/pages/1/builder" });
for (let i = 0; i < 120; i++) {
  const ok = await evalIn(`!!document.querySelector('.editor-canvas-frame')`);
  if (ok) break;
  await sleep(1000);
}
await sleep(8000);
const meta = await evalIn(`(async () => {
  const t = localStorage.getItem('aa_token');
  let me = null;
  try { const r = await fetch('http://127.0.0.1:8000/api/v1/auth/me', { headers: { Authorization: 'Bearer ' + t, Accept: 'application/json' } }); me = r.status; } catch (e) { me = 'ERR ' + e.message; }
  let pages = null;
  try { const r = await fetch('http://127.0.0.1:8000/api/v1/cms/pages/1', { headers: { Authorization: 'Bearer ' + t, Accept: 'application/json' } }); pages = r.status; } catch (e) { pages = 'ERR ' + e.message; }
  const f = document.querySelector('.editor-canvas-frame');
  return { token: t ? t.slice(0, 10) : null, me, pages, frame: !!f, empty: !!document.querySelector('.canvas-empty-container'), shells: document.querySelectorAll('.builder-node-shell').length, bodyHead: (document.body.innerText || '').slice(0, 120) };
})()`);
console.log('meta:', JSON.stringify(meta));
const dump = await evalIn(`(() => {
  const frame = document.querySelector('.editor-canvas-frame');
  if (!frame) return 'no frame';
  const roots = Array.from(frame.children).filter((c) => c.classList.contains('builder-node-shell'));
  return roots.map((s, i) => {
    const ifr = s.querySelector('iframe');
    let ifrText = null;
    if (ifr) { try { ifrText = (ifr.contentDocument?.body?.innerText || '').slice(0, 40); } catch (e) { ifrText = 'X'; } }
    return { i, text: (s.textContent || '').trim().slice(0, 50), cls: s.className.slice(0, 60), iframes: s.querySelectorAll('iframe').length, ifrText };
  });
})()`);
console.log(JSON.stringify(dump, null, 1));
fs.writeFileSync("last-tab-id.txt", tab.id);
process.exit(0);
