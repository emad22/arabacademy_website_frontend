import fs from "node:fs";
const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "20";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };

const TEST_CSS = `@keyframes fadeUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}
.anim-test {
  animation: fadeUp .8s ease both;
}`;

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") events.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (m.method === "Page.javascriptDialogOpening") { events.push("DIALOG " + m.params.message.slice(0, 80)); send("Page.handleJavaScriptDialog", { accept: true }); }
};
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text + " " + (r.result.exceptionDetails.exception?.description || "") }; return { value: r.result?.result?.value }; };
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
for (let i = 0; i < 120; i++) {
  const r = await evalIn(`(()=>{const t=document.body?document.body.innerText:"";if(location.pathname.includes('signin'))return 'SIGNIN';if(t.includes('Failed to load page'))return 'LOAD_ERROR';if(document.querySelector('.editor-canvas-frame'))return 'READY';return '';})()`);
  state = r.value || ""; if (state) break; await sleep(1000);
}
console.log("state:", state);
if (state !== "READY") { console.log(events.slice(0, 6).join("\n")); process.exit(0); }
await sleep(2000);

// 1. Open Settings tab (left panel)
const settingsClick = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "Settings");
  if (!b) return "missing";
  b.click(); return "clicked";
})()`);
console.log("settings tab:", settingsClick.value);
await sleep(900);

// 2. Fill animations CSS
const fillCss = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const ta = document.querySelector('textarea[placeholder*="@keyframes"], textarea[placeholder*="fadeUp"]') || Array.from(document.querySelectorAll("textarea"))[0];
  if (!ta) return { err: "no textarea" };
  setVal(ta, ${JSON.stringify(TEST_CSS)});
  return { ok: true, labels: Array.from(document.querySelectorAll("label")).map((l) => l.textContent).filter((t) => /anim|css/i.test(t)) };
})()`);
console.log("fill css:", JSON.stringify(fillCss.value));
await sleep(900);

// 3. Chips detected?
const chips = await evalIn(`(() => Array.from(document.querySelectorAll("button")).map((b) => (b.textContent || "").trim()).filter((t) => /anim-test|keyframes|fadeUp/.test(t) || t === "✓ copied").slice(0, 6))()`);
console.log("chips:", JSON.stringify(chips.value));

// 4. Add Heading widget (back to Widgets tab)
await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "Widgets"); if (b) b.click(); return 1; })()`);
await sleep(1000);
const addHeading = await evalIn(`(() => {
  const tile = Array.from(document.querySelectorAll(".widget-card")).find((b) => (b.textContent || "").includes("Heading"));
  if (!tile) return { err: "no heading tile", tiles: Array.from(document.querySelectorAll(".widget-card")).map((t) => (t.textContent || "").trim().slice(0, 20)).slice(0, 15) };
  tile.click(); return "clicked";
})()`);
console.log("add heading:", JSON.stringify(addHeading.value));
await sleep(1500);

// 5. Advanced tab → set CSS classes (select node first if needed)
const advTab = await evalIn(`(() => {
  let b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "Advanced");
  if (!b) {
    const layers = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "Layers");
    if (layers) layers.click();
  }
  return b ? "has tab" : "no selection";
})()`);
console.log("advanced tab:", advTab.value);
if (advTab.value === "no selection") {
  await sleep(800);
  const picked = await evalIn(`(() => {
    const row = Array.from(document.querySelectorAll("div,li,button,span")).find((el) => (el.textContent || "").trim().startsWith("Heading") && el.children.length <= 3 && el.closest('[style*="overflow"]'));
    let el = row;
    if (!el) return "no layer row";
    el.click();
    return "clicked layer";
  })()`);
  console.log("pick layer:", picked.value);
  await sleep(900);
  const adv2 = await evalIn(`(() => {
    const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "Advanced");
    if (!b) return "still missing";
    b.click(); return "clicked";
  })()`);
  console.log("advanced tab 2:", adv2.value);
  await sleep(800);
} else {
  await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "Advanced"); if (b) b.click(); return 1; })()`);
  await sleep(800);
}

const setClass = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const inp = Array.from(document.querySelectorAll("input")).find((i) => (i.placeholder || "").includes("shadow-lg custom-hero"));
  if (!inp) return { err: "no class input", inputs: Array.from(document.querySelectorAll("input")).map((i) => i.placeholder).slice(0, 10) };
  setVal(inp, "anim-test");
  return { ok: true, value: inp.value };
})()`);
console.log("set class:", JSON.stringify(setClass.value));
await sleep(1000);

// 6. Check animation applied in canvas
const animCheck = await evalIn(`(() => {
  const el = document.querySelector(".editor-canvas-frame .anim-test");
  if (!el) return { err: "no .anim-test in canvas" };
  const cs = getComputedStyle(el);
  return { animationName: cs.animationName, duration: cs.animationDuration, classes: el.className };
})()`);
console.log("anim check:", JSON.stringify(animCheck.value));

// 7. Motion tab preset "Fade In Up"
const motionTab = await evalIn(`(() => {
  const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "Motion");
  if (!b) return "missing";
  b.click(); return "clicked";
})()`);
console.log("motion tab:", motionTab.value);
await sleep(800);

const setMotion = await evalIn(`(() => {
  const setSel = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("change", { bubbles: true })); };
  const sel = Array.from(document.querySelectorAll("select")).find((s) => Array.from(s.options).some((o) => o.value === "fade-up"));
  if (!sel) return { err: "no motion select" };
  setSel(sel, "fade-up");
  return { ok: true, value: sel.value };
})()`);
console.log("set motion:", JSON.stringify(setMotion.value));
await sleep(1200);

const motionCheck = await evalIn(`(() => {
  const el = document.querySelector(".editor-canvas-frame .anim-test");
  if (!el) return { err: "no node" };
  const cs = getComputedStyle(el);
  return { classes: el.className, animationName: cs.animationName, animationDuration: cs.animationDuration };
})()`);
console.log("motion check:", JSON.stringify(motionCheck.value));

const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("anim-test-canvas.png", Buffer.from(shot.result.data, "base64"));

// 8. Manual save + verify persistence
const saveClick = await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Save") && !x.textContent.includes("Settings")); if (!b) return "missing"; b.click(); return "clicked"; })()`);
console.log("save click:", saveClick.value);
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  const st = await evalIn(`(() => (document.body.innerText.includes("Saved ✓") ? "SAVED" : document.body.innerText.includes("Save error") ? "ERROR" : "WAIT"))()`);
  if (st.value !== "WAIT") { console.log("save status:", st.value); break; }
}

const persisted = await evalIn(`(async () => {
  const res = await fetch("http://127.0.0.1:8000/api/v1/cms/pages/${PAGE_ID}/builder", { headers: { Authorization: "Bearer " + localStorage.getItem("aa_token"), Accept: "application/json" } });
  const json = await res.json();
  const doc = json.data?.doc || {};
  const flat = [];
  const walk = (ns) => ns && ns.forEach((n) => { flat.push(n); walk(n.children || n.ch); });
  walk(doc.tree || doc.root || []);
  const withMeta = flat.filter((n) => n.className || n.motion);
  return {
    status: res.status,
    customCssLen: (doc.settings?.customCss || "").length,
    hasKeyframes: (doc.settings?.customCss || "").includes("@keyframes fadeUp"),
    nodesWithMeta: withMeta.map((n) => ({ type: n.type, className: n.className, motion: n.motion })),
  };
})()`);
console.log("persisted:", JSON.stringify(persisted.value));

fs.writeFileSync("last-tab-id.txt", tab.id);
console.log("events:", events.slice(0, 6).join(" | ") || "none");
process.exit(0);
