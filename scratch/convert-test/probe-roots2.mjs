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
    const info = roots.map((root, i) => {
      const heading = Array.from(root.querySelectorAll(".builder-text")).find((t) => (t.textContent || "").includes("Online Arabic"));
      return {
        i,
        hasTabsUi: !!root.querySelector(".builder-tabs"),
        roles: root.querySelectorAll("[role=tablist]").length,
        headingCls: heading ? /class=/.test(heading.innerHTML) : null,
        tabsColumn: !!root.querySelector(".tabs.builder-column"),
        textCount: root.querySelectorAll(".builder-text").length,
        buttons: Array.from(root.querySelectorAll("button")).map((b) => (b.textContent || "").trim()).filter((x) => x && x.length < 20 && !["⠿", "⧉", "✕", "⊞ Split"].includes(x)).slice(0, 10),
      };
    });
    return { info, ver: window.__aaConvVersion || null };
  })()`,
  returnByValue: true,
});
console.log(JSON.stringify(r.result?.result?.value, null, 1));
process.exit(0);
