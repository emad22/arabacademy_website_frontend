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
    let section = tablist;
    while (section && section.parentElement && !section.parentElement.classList.contains("editor-canvas-frame")) section = section.parentElement;
    const texts = Array.from(section.querySelectorAll(".builder-text")).map((t) => (t.textContent || "").trim());
    const rawMarkupTexts = texts.filter((t) => /<[a-z][^>]*>/i.test(t));
    return {
      tablistWidget: !!tablist.closest(".builder-tabs"),
      rowCount: section.querySelectorAll(".builder-row").length,
      colCount: section.querySelectorAll(".builder-column").length,
      textCount: texts.length,
      rawMarkupTexts,
      cardTitles: texts.filter((t) => /MSA 10|MSA 20/.test(t)).slice(0, 6),
      hasCourseCardClass: !!section.querySelector(".course-card-v2"),
      buttonWidgets: Array.from(section.querySelectorAll("a")).map(a => (a.textContent||"").trim()).filter(x => x && x.length < 20).slice(0, 8),
    };
  })()`,
  returnByValue: true,
});
console.log(JSON.stringify(r.result?.result?.value, null, 1));
process.exit(0);
