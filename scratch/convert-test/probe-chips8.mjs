const PORT = 9444;
const targetId = process.argv[2];
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = targets.find((t) => t.id === targetId);
if (!target) { console.log("target not found"); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const mid = ++id; pending.set(mid, r); ws.send(JSON.stringify({ id: mid, method, params })); });
await send("Runtime.enable");

async function ev(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true });
  if (r.result?.exceptionDetails) return "ERR: " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text || "").slice(0, 500);
  return r.result?.result?.value;
}

const find = `(() => {
  const root = document.querySelector("iframe[src*='preview']")?.contentDocument || document;
  for (const f of Array.from(root.querySelectorAll("iframe"))) {
    let d; try { d = f.contentDocument; } catch (e) { continue; }
    const band = d && d.querySelector(".marquee-topic-chips");
    if (band) return f;
  }
  return null;
})()`;

const info = await ev(`(() => {
  const f = ${find};
  if (!f) return "no marquee iframe";
  const d = f.contentDocument;
  const band = d.querySelector(".marquee-topic-chips");
  const track = band.querySelector(".track");
  const copy = band.querySelector(".copy-a");
  const chip = copy.children[0];
  const cs = (el) => { const c = d.defaultView.getComputedStyle(el); return c.position + "|w=" + c.width + "|ws=" + c.whiteSpace + "|flex=" + c.flex + "|disp=" + c.display + "|ov=" + c.overflow; };
  const outline = (el, depth) => depth === 0 ? "" : Array.from(el.children).map((c) => "  ".repeat(3 - depth) + c.tagName + "." + (c.className || "")).join("\\n");
  return [
    "innerW=" + d.documentElement.clientWidth,
    "band.class=" + band.className + " " + cs(band),
    "bandHTMLstart=" + band.outerHTML.slice(0, 240),
    "track.class=" + track.className + " inline=" + (track.getAttribute("style") || "none"),
    "track: " + cs(track) + " rectW=" + Math.round(track.getBoundingClientRect().width),
    "copy.inline=" + (copy.getAttribute("style") || "none"),
    "copy: " + cs(copy) + " rectW=" + Math.round(copy.getBoundingClientRect().width) + " kids=" + copy.children.length,
    "chip: " + cs(chip) + " rectW=" + Math.round(chip.getBoundingClientRect().width) + " scrollW=" + chip.scrollWidth,
    "chipInline=" + (chip.getAttribute("style") || "none"),
    "chipTag=" + chip.tagName + " class=" + chip.className,
    "bodyClass=" + d.body.className + " bodyStyle=" + (d.body.getAttribute("style") || "none"),
    "htmlStyle=" + (d.documentElement.getAttribute("style") || "none"),
  ].join("\\n");
})()`);
console.log(info);

const fix = await ev(`(() => {
  const f = ${find};
  if (!f) return "none";
  const d = f.contentDocument;
  const band = d.querySelector(".marquee-topic-chips");
  const track = band.querySelector(".track");
  track.style.setProperty("width", "max-content", "important");
  const chip = band.querySelector(".copy-a").children[0];
  return "after force: trackW=" + Math.round(track.getBoundingClientRect().width) + " chipW=" + Math.round(chip.getBoundingClientRect().width) + " computed=" + d.defaultView.getComputedStyle(track).width;
})()`);
console.log(fix);
process.exit(0);
