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
    const frames = (d.stackTrace?.callFrames || [])
      .slice(0, 12)
      .map((f) => `    at ${f.functionName || "(anon)"} ${f.url}:${f.lineNumber + 1}:${f.columnNumber + 1}`)
      .join("\n");
    events.push(`EXCEPTION: ${d.exception?.className || ""} ${d.exception?.description || d.text}\n${frames}`);
  }
  if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
    events.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(" ").slice(0, 2500)}`);
  }
  if (msg.method === "Page.javascriptDialogOpening") {
    send("Page.handleJavaScriptDialog", { accept: true });
    events.push(`DIALOG (${msg.params.type}): ${msg.params.message.slice(0, 200)} -> accepted`);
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

// Block PUT saves so the live page is not polluted by this test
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

const inv = await evalIn(`(() => {
  const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
  return shells.map((s, i) => ({ i, hasIframe: !!s.querySelector("iframe"), text: (s.innerText || "").slice(0, 60) }));
})()`);
console.log("shells:", JSON.stringify(inv.value));

// Select the HERO custom-html shell (its iframe document contains .hero)
const select = await evalIn(`(() => {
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

const after = await evalIn(`(() => {
  const text = document.body.innerText;
  const heroSection = Array.from(document.querySelectorAll(".builder-node-shell")).find((s) => (s.innerText || "").includes("Section (hero)"));
  let rowCheck = null;
  const copy = document.querySelector(".hero-row .copy");
  const heroRow = document.querySelector(".hero-row");
  if (heroRow) {
    const kids = Array.from(heroRow.children).map((c) => {
      const r = c.getBoundingClientRect();
      return { cls: c.className.slice(0, 60), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    });
    rowCheck = { display: getComputedStyle(heroRow).flexDirection, kids };
  }
  return {
    shells: document.querySelectorAll(".builder-node-shell").length,
    heroSection: !!heroSection,
    headingInDom: text.includes("Learn Arabic online"),
    rowCheck,
    status: (document.querySelector("[class*=status]")?.innerText || "").slice(0, 200),
  };
})()`);
console.log("after:", JSON.stringify(after.value, null, 1).slice(0, 2500));

// Scroll the hero section into view and screenshot
await evalIn(`(() => {
  const shell = Array.from(document.querySelectorAll(".builder-node-shell")).find((s) => (s.innerText || "").includes("Section (hero)"));
  if (shell) { shell.scrollIntoView({ block: "start" }); window.__scrolled = true; return "scrolled"; }
  return "not found";
})()`);
await sleep(1500);
const shot = await send("Page.captureScreenshot", { format: "png" });
const { writeFileSync } = await import("node:fs");
writeFileSync("hero-converted-v2.png", Buffer.from(shot.result.data, "base64"));
console.log("screenshot saved: hero-converted-v2.png");

// Preview mode renders without editor shells — closest to the public page
const preview = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Preview"));
  if (!b) return "no preview button";
  b.click();
  return "preview clicked";
})()`);
console.log("preview:", JSON.stringify(preview));
await sleep(2500);
const previewInfo = await evalIn(`(() => {
  const iframe = document.querySelector("iframe[src*='preview'], .editor-preview iframe, iframe");
  return { hasIframe: !!iframe, text: document.body.innerText.slice(0, 120).replace(/\\n+/g, " | ") };
})()`);
console.log("preview info:", JSON.stringify(previewInfo.value));
const shot2 = await send("Page.captureScreenshot", { format: "png" });
writeFileSync("hero-preview.png", Buffer.from(shot2.result.data, "base64"));
console.log("screenshot saved: hero-preview.png");

console.log("\n--- runtime events ---");
console.log(events.join("\n---\n") || "(none)");
process.exit(0);
