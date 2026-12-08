const PORT = 9444;
const tabs = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = tabs.find((t) => t.url.includes("builder"));
if (!target) { console.log("no builder tab"); process.exit(0); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((resolve) => { const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text + " " + (r.result.exceptionDetails.exception?.description || "") };
  return { value: r.result?.result?.value };
};

const probe = await evalIn(`(() => {
  const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
  const sections = shells.filter((s) => { const p = s.parentElement; return p && (p.classList.contains("editor-canvas-frame") || p.closest(".editor-canvas-frame")); });
  const frame = document.querySelector(".editor-canvas-frame");
  const top = frame ? Array.from(frame.children) : [];
  return {
    url: location.href,
    shellCount: shells.length,
    tablist: document.querySelectorAll('[role="tablist"]').length,
    builderTabs: document.querySelectorAll(".builder-tabs").length,
    frameChildren: top.map((c) => ({ cls: String(c.className).slice(0, 60), text: (c.innerText || "").trim().slice(0, 50) })),
    srcdocs: Array.from(frame ? frame.querySelectorAll("iframe") : []).map((f) => (f.getAttribute("srcdoc") || "").length),
    lastTexts: Array.from(document.querySelectorAll(".builder-text")).map((t) => (t.textContent || "").trim().slice(0, 30)).slice(-12),
    errorTexts: Array.from(document.querySelectorAll("div")).filter((d) => (d.textContent || "").includes("Unknown widget")).map((d) => d.textContent.slice(0, 80)).slice(0, 3),
  };
})()`);
console.log(JSON.stringify(probe.value, null, 1));
process.exit(0);
