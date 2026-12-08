import fs from "node:fs";
const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "18";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text }; return { value: r.result?.result?.value }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Network.setCookie", { name: "aa_token", value: TOKEN, url: "http://localhost:3000/" });
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try{localStorage.setItem("aa_token",${JSON.stringify(TOKEN)});localStorage.setItem("aa_user",${JSON.stringify(JSON.stringify(USER))});localStorage.setItem("aa_auth_mode","admin");}catch(e){}`,
});
await send("Page.navigate", { url: `http://localhost:3000/en/admin/pages/${PAGE_ID}/builder` });

let ready = false;
for (let i = 0; i < 120; i++) {
  const r = await evalIn(`(()=>{const t=document.body?document.body.innerText:"";if(location.pathname.includes('signin'))return 'SIGNIN';if(document.querySelector('.editor-canvas-frame .hero'))return 'READY';if(t.includes('Failed to load page'))return 'LOAD_ERROR';return '';})()`);
  if (r.value === "READY") { ready = true; break; }
  if (r.value === "SIGNIN" || r.value === "LOAD_ERROR") { console.log("state:", r.value); process.exit(0); }
  await sleep(1000);
}
console.log("ready:", ready);
await sleep(2000);

const measure = await evalIn(`(() => {
  const sec = Array.from(document.querySelectorAll('.editor-canvas-frame .hero')).pop();
  if (!sec) return { err: 'no hero' };
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const q = (s) => sec.querySelector(s);
  const rel = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const b = sec.getBoundingClientRect(); return { dx: Math.round(r.x - b.x), dy: Math.round(r.y - b.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const photo = q('.photo');
  const chips = q('.marquee-topic-chips');
  const track = q('.track');
  return {
    sec: box(sec),
    row: rel(q('.hero-row')),
    copy: rel(q('.copy')),
    visual: rel(q('.visual')),
    photo: rel(photo),
    photoStyle: photo ? photo.getAttribute('style') : null,
    photoBg: photo ? getComputedStyle(photo).backgroundImage.slice(0, 80) : null,
    photoRadius: photo ? getComputedStyle(photo).borderRadius : null,
    chips: rel(chips),
    chipsStyle: chips ? chips.getAttribute('style') : null,
    track: rel(track),
    trackDir: track ? getComputedStyle(track).flexDirection + '/' + getComputedStyle(track).flexWrap : null,
    live: rel(q('.float-live-class')),
    level: rel(q('.float-level-progress')),
    livePos: q('.float-live-class') ? getComputedStyle(q('.float-live-class')).position : null,
    levelPos: q('.float-level-progress') ? getComputedStyle(q('.float-level-progress')).position : null,
    tabs: rel(q('.tabs')),
    tabPositions: Array.from(sec.querySelectorAll('.tabs > .builder-column, .tabs > div')).map((t) => rel(t)),
    partner: rel(q('.partner-strip')),
  };
})()`);
console.log(JSON.stringify(measure.value, null, 1));

const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("hero-geom.png", Buffer.from(shot.result.data, "base64"));
ws.close();
process.exit(0);
