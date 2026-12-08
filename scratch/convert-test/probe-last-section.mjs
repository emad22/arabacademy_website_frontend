import fs from "node:fs";
const PORT = 9444;
const tabId = fs.readFileSync("last-tab-id.txt", "utf8").trim();
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/devtools/page/${tabId}`);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pend.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const r = await send("Runtime.evaluate", {
  expression: `(() => {
    const frame = document.querySelector(".editor-canvas-frame");
    const roots = Array.from(frame.children).filter((c) => c.classList.contains("builder-node-shell"));
    const last = roots[roots.length - 1];
    const skeleton = (el, depth, out) => {
      if (depth > 14) return;
      const cls = String(el.className || "").split(" ").filter((c) => c && c !== "builder-node-shell" && !c.startsWith("is-")).join(".");
      out.push("  ".repeat(depth) + el.tagName.toLowerCase() + (cls ? "." + cls : "") + (el.tagName === "IFRAME" ? " (srcdoc " + (el.getAttribute("srcdoc") || "").length + ")" : ""));
      if (el.tagName === "IFRAME") return;
      Array.from(el.children).forEach((c) => { if (!c.classList.contains("builder-node-shell")) skeleton(c, depth + 1, out); else skeleton(c, depth + 1, out); });
    };
    const out = [];
    if (last) skeleton(last, 0, out);
    return {
      rootCount: roots.length,
      lastText: last ? (last.innerText || "").replace(/\\s+/g, " ").slice(0, 200) : null,
      builderTabsInLast: last ? last.querySelectorAll(".builder-tabs").length : 0,
      textsInLast: last ? Array.from(last.querySelectorAll(".builder-text")).map((t) => ({ text: (t.textContent || "").trim().slice(0, 30), cls: /class=/.test(t.innerHTML) })) : [],
      skeleton: out.slice(0, 120),
    };
  })()`,
  returnByValue: true,
});
console.log(JSON.stringify(r.result?.result?.value, null, 1).slice(0, 8000));
process.exit(0);
