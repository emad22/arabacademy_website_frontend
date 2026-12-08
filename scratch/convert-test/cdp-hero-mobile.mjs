const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "1";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };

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
    events.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(" ").slice(0, 1200)}`);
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
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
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

// Seed copy CSS that only exists inside the iframe so preview inherits look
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
    return "selected hero";
  })()`);
  if (select.value === "selected hero") break;
  await sleep(500);
}
console.log("select:", JSON.stringify(select));
await sleep(1500);

const btn = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML"));
  return b ? { found: true } : { found: false };
})()`);
console.log("convert button:", JSON.stringify(btn.value));

if (btn.value?.found) {
  await evalIn(`(() => {
    const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML"));
    b.click();
    return "clicked";
  })()`);
  await sleep(7000);
}

// Enter preview mode
const preview = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Preview"));
  if (!b) return "no preview button";
  b.click();
  return "preview clicked";
})()`);
console.log("preview:", JSON.stringify(preview));
await sleep(3000);

const measure = await evalIn(`(() => {
  const container = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  const q = (sel) => container.querySelector(sel);
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const copy = q(".copy");
  const kids = copy ? Array.from(copy.children).map((c) => ({ cls: (c.className || "").toString().slice(0, 40), ...rect(c) })) : null;
  const iframes = Array.from(container.querySelectorAll("iframe")).map((f) => ({ src: (f.getAttribute("srcdoc") || "").slice(0, 60), ...rect(f) }));
  const strip = q(".partner-strip");
  const ctas = q(".ctas");
  const fontOf = (sel) => { const el = q(sel); if (!el) return null; const cs = getComputedStyle(el); return { size: cs.fontSize, family: cs.fontFamily.slice(0, 30), color: cs.color, weight: cs.fontWeight, lh: cs.lineHeight }; };
  const h2 = q(".headline2");
  let h2lines = null;
  if (h2 && h2.firstChild) { try { const rg = document.createRange(); rg.selectNodeContents(h2); h2lines = Array.from(rg.getClientRects()).filter((r) => r.width > 2).length; } catch (e) {} }
  const canvas = document.createElement("canvas").getContext("2d");
  const widthOf = (font, txt) => { canvas.font = font; return Math.round(canvas.measureText(txt).width); };
  const fontCheck = (f) => { try { return document.fonts.check(f); } catch (e) { return "ERR"; } };
  const fontInfo = {
    jakarta64: fontCheck('800 64px "Plus Jakarta Sans"'),
    widthJakarta: widthOf('800 64px "Plus Jakarta Sans"', "Learn Arabic online"),
    widthArial: widthOf('800 64px Arial', "Learn Arabic online"),
    h2width: h2 ? Math.round(h2.getBoundingClientRect().width) : null,
    h2lines,
    h2count: container.querySelectorAll(".headline2").length,
    h2all: Array.from(container.querySelectorAll(".headline2")).map((el) => {
      const cs = container.defaultView.getComputedStyle(el);
      let rects = [];
      try { const rg = container.createRange(); rg.selectNodeContents(el); rects = Array.from(rg.getClientRects()).map((x) => ({ w: Math.round(x.width), y: Math.round(x.y) })); } catch (e) {}
      return { w: Math.round(el.getBoundingClientRect().width), ws: cs.whiteSpace, size: cs.fontSize, html: el.innerHTML.slice(0, 40), rects };
    }),
  };
  const rot = Array.from(container.querySelectorAll("iframe")).find((f) => { try { return f.contentDocument && f.contentDocument.querySelector(".word-rotator"); } catch (e) { return false; } });
  let rotFont = null;
  if (rot) { try { const w = rot.contentDocument.querySelector(".word"); const cs = rot.contentDocument.defaultView.getComputedStyle(w); rotFont = { size: cs.fontSize, family: cs.fontFamily.slice(0, 30), color: cs.color, lh: cs.lineHeight }; } catch (e) { rotFont = "ERR"; } }
  return {
    fonts: { headline2: fontOf(".headline2"), subhead: fontOf(".subhead"), eyebrow: fontOf(".online-courses"), rotator: rotFont, fontInfo },
    heroRow: rect(q(".hero-row")),
    showcase: rect(q(".hero-showcase")),
    copy: rect(copy),
    copyDisplay: copy ? { display: getComputedStyle(copy).display, dir: getComputedStyle(copy).flexDirection, justify: getComputedStyle(copy).justifyContent, gap: getComputedStyle(copy).gap, alignSelf: getComputedStyle(copy).alignSelf, height: getComputedStyle(copy).height } : null,
    copyKids: kids,
    ctas: rect(ctas),
    ctasKids: ctas ? Array.from(ctas.children).map((c) => ({ tag: c.tagName, cls: (c.className || "").toString().slice(0, 50), text: (c.textContent || "").trim().slice(0, 30), ...rect(c) })) : null,
    iframes,
    strip: rect(strip),
    stripPos: strip ? { position: getComputedStyle(strip).position, bottom: getComputedStyle(strip).bottom, left: getComputedStyle(strip).left, zIndex: getComputedStyle(strip).zIndex } : null,
    section: rect(q(".hero")),
  };
})()`);
console.log("measure:", JSON.stringify(measure.value, null, 1).slice(0, 4000));

const chipProbe = await evalIn(`(() => {
  const root = document.querySelector("iframe[src*=preview]")?.contentDocument || document;
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    const band = d && d.querySelector(".marquee-topic-chips");
    if (!band) continue;
    const chip = band.querySelector(".modern-standard-arabic");
    const label = chip && chip.querySelector(".institutions");
    const cs = (el) => { if (!el) return null; const c = d.defaultView.getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), sw: el.scrollWidth, font: c.fontSize + "/" + c.fontFamily.split(",")[0], ws: c.whiteSpace, flex: c.flex, minW: c.minWidth, txtAlign: c.textAlign }; };
    const fr = f.getBoundingClientRect();
    return JSON.stringify({ wrapW: Math.round(fr.width), wrapH: Math.round(fr.height), attrStyle: f.getAttribute("style"), innerW: d.documentElement.clientWidth, fonts: { status: d.fonts.status, outfit600: d.fonts.check("600 18px Outfit") }, band: cs(band), track: cs(band.querySelector(".track")), copy: cs(band.querySelector(".copy-a")), chip: cs(chip), label: cs(label), labelText: label ? (label.textContent||"").trim() : null, chipCount: band.querySelectorAll(".modern-standard-arabic").length, srcdocLen: (f.getAttribute("srcdoc")||"").length, copyW: Math.round(band.querySelector(".copy-a").getBoundingClientRect().width), chipsSum: Array.from(band.querySelectorAll(".copy-a")[0].children).reduce((a,c)=>a+c.getBoundingClientRect().width,0) });
  }
  return null;
})()`);
console.log("chip probe:", chipProbe.value);

const scroll = await evalIn(`(() => { const d = document.querySelector("iframe[src*='preview']")?.contentDocument || document; d.querySelector(".hero")?.scrollIntoView({ block: "start" }); return "scrolled"; })()`);
console.log("scroll:", JSON.stringify(scroll));
await sleep(1200);

const visRect = await evalIn(`(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  const off = root === document ? { x: 0, y: 0 } : (() => { const pf = document.querySelector("iframe[src*='preview']"); const r = pf.getBoundingClientRect(); return { x: r.x, y: r.y }; })();
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    if (!d || !d.querySelector(".marquee-topic-chips")) continue;
    const r = f.getBoundingClientRect();
    const band = d.querySelector(".marquee-topic-chips").getBoundingClientRect();
    const visual = d.querySelector(".visual").getBoundingClientRect();
    const photo = d.querySelector(".photo").getBoundingClientRect();
    return { x: r.x + off.x + root.defaultView.scrollX, y: r.y + off.y + root.defaultView.scrollY, w: r.width, h: r.height, bandTop: Math.round(band.top - visual.top), bandH: Math.round(band.height), photoH: Math.round(photo.height), photoBottom: Math.round(photo.bottom - visual.top) };
  }
  return null;
})()`);
console.log("visual fragment:", JSON.stringify(visRect.value));
if (visRect.value) {
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: visRect.value.x, y: visRect.value.y, width: visRect.value.w, height: visRect.value.h, scale: 1 } });
  const { writeFileSync } = await import("node:fs");
  writeFileSync("hero-mobile-fragment.png", Buffer.from(shot.result.data, "base64"));
  console.log("saved hero-mobile-fragment.png");
}

const shot = await send("Page.captureScreenshot", { format: "png" });
const { writeFileSync } = await import("node:fs");
writeFileSync("hero-mobile-preview.png", Buffer.from(shot.result.data, "base64"));
console.log("screenshot saved: hero-mobile-preview.png");

console.log("\n--- runtime events ---");
console.log(events.join("\n---\n") || "(none)");
process.exit(0);
