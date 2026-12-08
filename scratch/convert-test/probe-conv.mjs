import fs from "node:fs";

const PORT = 9444;
const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?http://localhost:3000/en`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const logs = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === "Runtime.exceptionThrown") logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text + " " + (r.result.exceptionDetails.exception?.description || "") }; return { value: r.result?.result?.value }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Runtime.enable");
await send("Page.enable");
await send("Page.navigate", { url: "http://localhost:3000/en" });
await sleep(4000);

const BUNDLE = fs.readFileSync("conv-bundle.js", "utf8");
const HTML = fs.readFileSync("courses-html2.txt", "utf8");
const CSS = fs.readFileSync("courses-css2.txt", "utf8");
const GLOBAL = fs.readFileSync("courses-global-full.txt", "utf8");

await evalIn(`(() => { var s = document.createElement("script"); s.textContent = ${JSON.stringify(BUNDLE)}; document.documentElement.appendChild(s); return typeof AAConv; })()`);
const out = await evalIn(`(() => {
  const nodes = AAConv.convertHtmlToBuilderNodes(${JSON.stringify(HTML)}, ${JSON.stringify(CSS)}, ${JSON.stringify(GLOBAL)});
  const strip = (n) => ({ type: n.type, name: n.name, props: Object.keys(n.props || {}), children: (n.children || []).map(strip) });
  const find = (n, pred, acc = []) => { if (pred(n)) acc.push(n); (n.children || []).forEach((c) => find(c, pred, acc)); return acc; };
  const tabNodes = nodes.flatMap((n) => find(n, (x) => x.type === "tabs"));
  const richNodes = nodes.flatMap((n) => find(n, (x) => x.type === "text" && (x.name || "").includes("Rich Text")));
  return {
    sectionCount: nodes.length,
    tree: nodes.map(strip),
    tabs: tabNodes.map((t) => ({ name: t.name, props: t.props })),
    rich: richNodes.map((r) => ({ name: r.name, html: String(r.props.html).slice(0, 220) })),
  };
})()`);
console.log("bundle type:", typeof out);
if (out.error) console.log("ERR:", out.error);
else {
  const v = out.value;
  console.log("sections:", v.sectionCount);
  console.log("tabs count:", v.tabs.length);
  console.log("tabs:", JSON.stringify(v.tabs, null, 1).slice(0, 2500));
  console.log("rich:", JSON.stringify(v.rich, null, 1).slice(0, 1200));
  const dup = JSON.stringify(v.tree).match(/Group \(tabs\)|Group \(tab-eca\)|Tabs \(tabs\)/g);
  console.log("tab-related node names:", dup ? dup.slice(0, 10) : "none");
}
if (logs.length) console.log("page exceptions:", logs.slice(0, 3));
process.exit(0);
