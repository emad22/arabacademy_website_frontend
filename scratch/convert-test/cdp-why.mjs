import fs from "node:fs";

const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "1";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };

const WHY_HTML = fs.readFileSync("why-html.txt", "utf8");
const WHY_CSS = fs.readFileSync("why-css.txt", "utf8");

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => resolve(ws);
    ws.onerror = reject;
  });
}

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = await connect(tab.webSocketDebuggerUrl);

let id = 0;
const pending = new Map();
const events = [];

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
  if (msg.method === "Runtime.exceptionThrown") {
    const d = msg.params.exceptionDetails;
    events.push(`EXCEPTION: ${d.exception?.className || ""} ${d.exception?.description || d.text}`);
  }
  if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
    events.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(" ").slice(0, 600)}`);
  }
};

function send(method, params = {}) {
  return new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}

async function evalIn(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) {
    return { error: (r.result.exceptionDetails.text || "") + " " + (r.result.exceptionDetails.exception?.description || "") };
  }
  return { value: r.result?.result?.value };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Network.enable");
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Network.setCookie", { name: "aa_token", value: TOKEN, url: "http://localhost:3000/" });
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try{localStorage.setItem("aa_token",${JSON.stringify(TOKEN)});localStorage.setItem("aa_user",${JSON.stringify(JSON.stringify(USER))});localStorage.setItem("aa_auth_mode","admin");}catch(e){}`,
});
await send("Page.navigate", { url: `http://localhost:3000/en/admin/pages/${PAGE_ID}/builder` });

let state = "";
for (let i = 0; i < 180; i++) {
  const r = await evalIn(`(()=>{const t=document.body?document.body.innerText:"";if(location.pathname.includes('signin'))return 'SIGNIN';if(t.includes('Failed to load page'))return 'LOAD_ERROR:'+t.slice(0,300);if(document.querySelector('.editor-canvas-frame'))return 'READY';return '';})()`);
  state = r.value || "";
  if (state) break;
  await sleep(1000);
}
console.log("state:", String(state).slice(0, 300));
if (state !== "READY") {
  console.log(events.join("\n---\n"));
  process.exit(0);
}

await evalIn(`(() => {
  const _fetch = window.fetch;
  window.fetch = function(input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    if (method === "PUT" && url.includes("/api/v1/cms/pages/")) {
      return Promise.reject(new Error("blocked by test"));
    }
    return _fetch.apply(this, arguments);
  };
  return "guarded";
})()`);

let select = { value: "not ready" };
for (let i = 0; i < 30; i++) {
  select = await evalIn(`(() => {
    const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
    const target = shells.find((s) => s.querySelector("iframe"));
    if (!target) return "no iframe shell";
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    return "selected";
  })()`);
  if (select.value === "selected") break;
  await sleep(500);
}
console.log("select:", JSON.stringify(select));
await sleep(1200);

const fill = await evalIn(`(() => {
  const ta = Array.from(document.querySelectorAll("textarea"));
  const byLabel = (needle) => ta.find((t) => {
    const box = t.closest("div");
    const label = box && box.querySelector("label");
    return label && (label.textContent || "").toUpperCase().includes(needle);
  });
  const html = byLabel("HTML CODE");
  const css = byLabel("COMPONENT CSS");
  const global = byLabel("GLOBAL CSS");
  if (!html || !css) return { err: "textarea not found", labels: ta.map(t => (t.closest("div")?.querySelector("label")?.textContent || "?")).slice(0, 20) };
  const setVal = (el, v) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
    setter.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  };
  setVal(html, ${JSON.stringify(WHY_HTML)});
  setVal(css, ${JSON.stringify(WHY_CSS)});
  if (global) setVal(global, "");
  return { ok: true, hasGlobal: !!global };
})()`);
console.log("fill:", JSON.stringify(fill.value));
await sleep(2500);

const preview = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Preview"));
  if (!b) return "no preview button";
  b.click();
  return "preview clicked";
})()`);
console.log("preview:", JSON.stringify(preview));
await sleep(3500);

const probe = await evalIn(`(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  let doc = null, frame = null;
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    if (d && d.querySelector(".why-choose")) { doc = d; frame = f; break; }
  }
  if (!doc) return { err: "no why-choose iframe", frames: root.querySelectorAll("iframe").length };
  const q = (s) => doc.querySelector(s);
  const cs = (s) => { const el = q(s); if (!el) return null; const c = doc.defaultView.getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), opacity: c.opacity, display: c.display, pos: c.position, bottom: c.bottom, left: c.left, top: c.top, font: (c.fontSize + "/" + c.fontFamily.split(",")[0]), bg: c.backgroundColor }; };
  const varOpacity = doc.defaultView.getComputedStyle(doc.documentElement).getPropertyValue("--opacity-0");
  return {
    innerW: doc.documentElement.clientWidth,
    srcdocLen: (frame.getAttribute("srcdoc") || "").length,
    rootVars: { opacity0: varOpacity },
    section: cs(".why-choose"),
    inner: cs(".inner"),
    ornament: cs(".corner-ornament-tr"),
    bento: cs(".why-bento"),
    cardLive: cs(".card-live"),
    darkContent: cs(".dark-content"),
    darkContent2: cs(".dark-content2"),
    callout: cs(".callout"),
    callout2: cs(".callout2"),
    photo2: cs(".photo-icon2"),
    statStrip: cs(".stat-strip"),
    heading: (() => { const el = q(".why-learners-choose-container"); const c = el && doc.defaultView.getComputedStyle(el); return el ? { h: Math.round(el.getBoundingClientRect().height), fs: c.fontSize, lh: c.lineHeight, text: el.textContent.trim().slice(0, 60) } : null; })(),
    choose: cs(".choose"),
    fonts: { status: doc.fonts.status, playfair: doc.fonts.check('italic 58px "Playfair Display"'), jakarta: doc.fonts.check('700 48px "Plus Jakarta Sans"') },
  };
})()`);
console.log("probe:", JSON.stringify(probe.value, null, 1).slice(0, 5000));

// Hover test: move the real mouse over card 2 in the preview and see if anything animated
const pos = await evalIn(`(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    const card = d && d.querySelector(".card-curriculum");
    if (!card) continue;
    const fr = f.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    return { x: Math.round(fr.x + r.x + r.width / 2), y: Math.round(fr.y + r.y + r.height / 2) };
  }
  return null;
})()`);
console.log("card pos:", JSON.stringify(pos.value));
if (pos.value) {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pos.value.x - 40, y: pos.value.y - 40, buttons: 0 });
  await sleep(200);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pos.value.x, y: pos.value.y, buttons: 0 });
  await sleep(900);
}

const afterHover = await evalIn(`(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    const card = d && d.querySelector(".card-curriculum");
    if (!card) continue;
    const c2 = d.querySelector(".callout2");
    const r = card.getBoundingClientRect();
    const c2r = c2.getBoundingClientRect();
    return { cardW: Math.round(r.width), callout2Bottom: Math.round(c2r.bottom - r.bottom), callout2Opacity: d.defaultView.getComputedStyle(c2).opacity, hovered: card.matches(":hover") };
  }
  return null;
})()`);
console.log("after hover:", JSON.stringify(afterHover.value));

const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("why-preview.png", Buffer.from(shot.result.data, "base64"));
console.log("screenshot: why-preview.png");

await sleep(300);
console.log("events:", events.slice(0, 10).join("\n") || "none");
process.exit(0);
