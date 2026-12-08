import fs from "node:fs";
const PORT = 9444;
const TOKEN = process.argv[2];
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") events.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 250));
  if (m.method === "Page.javascriptDialogOpening") { events.push("DIALOG " + m.params.message.slice(0, 80)); send("Page.handleJavaScriptDialog", { accept: true }); }
};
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
await send("Page.navigate", { url: "http://localhost:3000/admin/pages" });

let state = "";
for (let i = 0; i < 90; i++) {
  const r = await evalIn(`(()=>{const t=document.body?document.body.innerText:"";if(location.pathname.includes('signin'))return 'SIGNIN';if(t.includes('New Page'))return 'READY';return '';})()`);
  state = r.value || ""; if (state) break; await sleep(1000);
}
console.log("state:", state);
if (state !== "READY") { console.log(events.slice(0, 5).join("\n")); process.exit(0); }
await sleep(1500);

// Row actions: single edit control?
const rowActions = await evalIn(`(() => {
  const labels = Array.from(document.querySelectorAll("table tbody tr")).slice(0, 3).map((tr) =>
    Array.from(tr.querySelectorAll("a,button")).map((b) => (b.textContent || "").trim()).filter(Boolean)
  );
  const editPage = Array.from(document.querySelectorAll("table tbody tr a")).filter((a) => (a.textContent || "").includes("Edit Page")).length;
  const editContent = Array.from(document.querySelectorAll("table tbody tr button")).filter((b) => (b.textContent || "").includes("Edit Content")).length;
  const builderV4 = Array.from(document.querySelectorAll("table tbody tr a")).filter((a) => (a.textContent || "").includes("Builder V4")).length;
  return { editPage, editContent, builderV4, sample: labels[0] };
})()`);
console.log("row actions:", JSON.stringify(rowActions.value));

// Create page via UI
const openModal = await evalIn(`(() => { const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").trim() === "New Page"); if (!b) return "missing"; b.click(); return "clicked"; })()`);
console.log("new page:", openModal.value);
await sleep(800);

const fillCreate = await evalIn(`(() => {
  const setVal = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const title = document.querySelector('input[placeholder*="About Our Academy"]');
  const slug = Array.from(document.querySelectorAll("input")).find((i) => (i.placeholder || "") === "about-us");
  if (!title) return { err: "no title input" };
  setVal(title, "QA Single Builder");
  if (slug) setVal(slug, "qa-single-builder");
  const create = Array.from(document.querySelectorAll("button")).find((b) => (b.textContent || "").trim().startsWith("Create"));
  if (!create) return { err: "no create button", buttons: Array.from(document.querySelectorAll("button")).map((b) => (b.textContent || "").trim()).slice(0, 25) };
  create.click();
  return { ok: true };
})()`);
console.log("fill create:", JSON.stringify(fillCreate.value));

let landed = null;
for (let i = 0; i < 60; i++) {
  await sleep(1000);
  const r = await evalIn(`(() => ({ path: location.pathname, canvas: !!document.querySelector(".editor-canvas-frame"), title: (document.querySelector("header")?.innerText || "").slice(0, 60) }))()`);
  const v = r.value || {};
  if (v.path && v.path.includes("/builder")) { landed = v; break; }
}
console.log("landed:", JSON.stringify(landed));
await sleep(2500);
const editor = await evalIn(`(() => ({ canvas: !!document.querySelector(".editor-canvas-frame"), backBtn: Array.from(document.querySelectorAll("button")).some((b) => (b.textContent || "").includes("Back")), widgets: Array.from(document.querySelectorAll(".widget-card")).length }))()`);
console.log("editor:", JSON.stringify(editor.value));

const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync("create-to-builder.png", Buffer.from(shot.result.data, "base64"));
console.log("events:", events.slice(0, 5).join(" | ") || "none");
process.exit(0);
