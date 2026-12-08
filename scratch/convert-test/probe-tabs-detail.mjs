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
    const tablist = document.querySelector('[role="tablist"]');
    if (!tablist) return { err: "no tablist" };
    const section = (() => { let s = tablist; while (s && s.parentElement && !s.parentElement.classList.contains("editor-canvas-frame")) s = s.parentElement; return s; })();
    const head = Array.from(section.querySelectorAll(".builder-text")).find((t) => (t.textContent || "").includes("Online Arabic"));
    const btns = Array.from(tablist.querySelectorAll("button"));
    const inline = btns.map((b) => ({ label: b.textContent.trim(), styleAttr: b.getAttribute("style"), color: getComputedStyle(b).color }));
    const barStyle = tablist.getAttribute("style");
    return {
      inline,
      barStyle,
      sectionHeadingHtml: head ? head.innerHTML.slice(0, 500) : null,
      sectionHeadingCls: head ? /class=/.test(head.innerHTML) : null,
      allHeadings: Array.from(document.querySelectorAll(".builder-text")).filter(t => (t.textContent||"").includes("Online Arabic")).map(t => ({ clsAttr: /class=/.test(t.innerHTML), html: t.innerHTML.slice(0,120) })),
    };
  })()`,
  returnByValue: true,
});
console.log(JSON.stringify(r.result?.result?.value, null, 1));
process.exit(0);
