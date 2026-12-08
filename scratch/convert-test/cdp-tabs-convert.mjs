import fs from "node:fs";

const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "1";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };

const HTML = fs.readFileSync("courses-html2.txt", "utf8");
const CSS = fs.readFileSync("courses-css2.txt", "utf8");
const GLOBAL = fs.readFileSync("courses-global-full.txt", "utf8");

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
  if (msg.method === "Page.javascriptDialogOpening") {
    send("Page.handleJavaScriptDialog", { accept: true });
    events.push(`DIALOG: ${msg.params.message.slice(0, 160)} -> accepted`);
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
await send("Network.setCacheDisabled", { cacheDisabled: true });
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
      return Promise.reject(new Error("blocked by conversion test"));
    }
    return _fetch.apply(this, arguments);
  };
  return "guarded";
})()`);

// 1) Select the existing custom-html widget (iframe with .hero inside)
let select = { value: "no hero shell" };
for (let i = 0; i < 30; i++) {
  select = await evalIn(`(() => {
    const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
    const target = shells.find((s) => {
      const fr = s.querySelector("iframe");
      if (!fr) return false;
      try { return fr.contentDocument && fr.contentDocument.querySelector(".hero"); } catch (e) { return false; }
    });
    if (!target) return "no hero shell";
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    return "selected";
  })()`);
  if (select.value === "selected") break;
  await sleep(500);
}
console.log("select:", JSON.stringify(select));
if (select.value !== "selected") process.exit(0);
await sleep(1500);

// 2) Fill Desktop HTML / CSS
const fillDesk = await evalIn(`(() => {
  const setVal = (el, v) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
    setter.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const byLabel = (needle) => Array.from(document.querySelectorAll("textarea")).find((t) => {
    const label = t.closest("div") && t.closest("div").querySelector("label");
    return label && (label.textContent || "").includes(needle);
  });
  const html = byLabel("Desktop HTML");
  const css = byLabel("Desktop CSS");
  if (!html || !css) return { err: "desk textareas missing", labels: Array.from(document.querySelectorAll("label")).map(l => l.textContent).slice(0, 12) };
  setVal(html, ${JSON.stringify(HTML)});
  setVal(css, ${JSON.stringify(CSS)});
  return { ok: true };
})()`);
console.log("fill desk:", JSON.stringify(fillDesk.value));
await sleep(1200);

// 3) Global CSS tab
const globalTab = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim().includes("CSS") && (x.textContent || "").includes("🌐"));
  if (!b) return "no global tab";
  b.click();
  return "opened";
})()`);
console.log("global tab:", JSON.stringify(globalTab.value));
await sleep(800);

const fillGlobal = await evalIn(`(() => {
  const setVal = (el, v) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
    setter.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const ta = Array.from(document.querySelectorAll("textarea")).find((t) => {
    const label = t.closest("div") && t.closest("div").querySelector("label");
    return label && (label.textContent || "").includes("Global CSS");
  });
  if (!ta) return "global textarea missing";
  setVal(ta, ${JSON.stringify(GLOBAL)});
  return "filled";
})()`);
console.log("fill global:", JSON.stringify(fillGlobal.value));
await sleep(1000);

// 4) Convert (dialog auto-accepted -> replace origin widget)
const conv = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML to Editable"));
  if (!b) return "no convert button";
  b.click();
  return "clicked";
})()`);
console.log("convert:", JSON.stringify(conv.value));
await sleep(6000);

// 5) Probe tab strip widget
const tabProbe = await evalIn(`(() => {
  const tablist = document.querySelector('[role="tablist"]');
  if (!tablist) return { err: "no tablist in canvas" };
  const buttons = Array.from(tablist.querySelectorAll('button'));
  const info = (b) => {
    const cs = getComputedStyle(b); const r = b.getBoundingClientRect();
    return { label: (b.textContent || "").trim(), sel: b.getAttribute("aria-selected"), bg: cs.backgroundColor, color: cs.color, radius: cs.borderRadius, pad: cs.padding, weight: cs.fontWeight, w: Math.round(r.width), h: Math.round(r.height), font: cs.fontSize };
  };
  const bar = tablist; const bcs = getComputedStyle(bar); const br = bar.getBoundingClientRect();
  return {
    bar: { display: bcs.display, gap: bcs.gap, bg: bcs.backgroundColor, radius: bcs.borderRadius, border: bcs.border, padding: bcs.padding, w: Math.round(br.width), h: Math.round(br.height) },
    buttons: buttons.map(info),
    textWidgets: Array.from(document.querySelectorAll(".builder-text")).map((t) => (t.textContent || "").trim().slice(0, 40)).filter(Boolean).slice(0, 12),
  };
})()`);
console.log("tabs probe:", JSON.stringify(tabProbe.value, null, 1));
const rect = await evalIn(`(() => { const t = document.querySelector('[role="tablist"]'); if (!t) return null; const s = t.closest('.builder-node-shell'); const r = (s || t).getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })()`);
console.log("tabrect:", JSON.stringify(rect.value));

// 6) Click second tab, verify active styling moves
await evalIn(`(() => { const b = document.querySelectorAll('[role="tablist"] button')[1]; if (b) b.click(); return "clicked"; })()`);
await sleep(600);
const afterClick = await evalIn(`(() => {
  return Array.from(document.querySelectorAll('[role="tablist"] button')).map((b) => {
    const cs = getComputedStyle(b);
    return { label: (b.textContent || "").trim(), sel: b.getAttribute("aria-selected"), bg: cs.backgroundColor, color: cs.color };
  });
})()`);
console.log("after click tab2:", JSON.stringify(afterClick.value));

// 7) Rich text check: heading inside the section that owns the new tabs widget
const rich = await evalIn(`(() => {
  const tablist = document.querySelector('[role="tablist"]');
  if (!tablist) return { err: "no tablist" };
  let section = tablist;
  while (section && section.parentElement && !section.parentElement.classList.contains("editor-canvas-frame")) section = section.parentElement;
  const el = Array.from((section || document).querySelectorAll(".builder-text")).find((t) => (t.textContent || "").includes("Online Arabic"));
  if (!el) return { err: "heading text widget not found in tabs section" };
  const shell = el.closest(".builder-node-shell");
  shell.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  return { html: el.innerHTML.slice(0, 400), hasClassAttr: /class=/.test(el.innerHTML) };
})()`);
console.log("rich widget:", JSON.stringify(rich.value, null, 1));
await sleep(1000);

const inspector = await evalIn(`(() => {
  const ce = Array.from(document.querySelectorAll('[contenteditable="true"]')).find((el) => (el.textContent || "").includes("Online Arabic"));
  const inputs = Array.from(document.querySelectorAll("input")).map((i) => i.value).filter(Boolean).slice(0, 10);
  return { contentEditable: !!ce, ceHtml: ce ? ce.innerHTML.slice(0, 240) : null, inputs };
})()`);
console.log("inspector:", JSON.stringify(inspector.value, null, 1));

// 8) Screenshot around the tabs section
if (rect.value) {
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: Math.max(0, rect.value.x - 20), y: Math.max(0, rect.value.y - 140), width: Math.min(1400, rect.value.w + 40), height: rect.value.h + 260, scale: 1 } });
  fs.writeFileSync("tabs-converted.png", Buffer.from(shot.result.data, "base64"));
  console.log("screenshot: tabs-converted.png");
}

const errs = await evalIn(`(() => Array.from(document.querySelectorAll("[role=tablist] button")).length)()`);
console.log("tab button count:", JSON.stringify(errs.value));
console.log("\n--- events ---\n" + (events.slice(0, 12).join("\n---\n") || "(none)"));
process.exit(0);
