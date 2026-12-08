const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "1";

async function httpJson(path, method = "GET") {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}`, { method });
  return res.json();
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => resolve(ws);
    ws.onerror = reject;
  });
}

const { webSocketDebuggerUrl } = await httpJson("/json/new?about:blank", "PUT");
const ws = await connect(webSocketDebuggerUrl);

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
    const frames = (d.stackTrace?.callFrames || []).map((f) => `    at ${f.functionName || "(anon)"} ${f.url}:${f.lineNumber + 1}:${f.columnNumber + 1}`).join("\n");
    events.push(`EXCEPTION: ${d.exception?.className || ""} ${d.exception?.description || d.text}\n${frames}`);
  }
  if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
    events.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(" ").slice(0, 1500)}`);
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
  if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text + " " + (r.result.exceptionDetails.exception?.description || "") };
  return { value: r.result?.result?.value };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Runtime.enable");
await send("Page.enable");

// 1) Set token on the origin
await send("Page.navigate", { url: "http://localhost:3000/" });
await sleep(1500);
await evalIn(`localStorage.setItem("aa_token", ${JSON.stringify(TOKEN)}); document.cookie = "aa_token=" + encodeURIComponent(${JSON.stringify(TOKEN)}) + "; path=/; SameSite=Lax"; "ok"`);

// 2) Open builder
await send("Page.navigate", { url: `http://localhost:3000/en/admin/pages/${PAGE_ID}/builder` });

// Wait for canvas or error screen
let state = "";
for (let i = 0; i < 60; i++) {
  const r = await evalIn(`(() => {
    const t = document.body ? document.body.innerText : "";
    if (t.includes("Failed to load page")) return "LOAD_ERROR:" + t.slice(0, 300);
    if (document.querySelector(".editor-canvas-frame")) return "READY";
    return "";
  })()`);
  state = r.value || "";
  if (state) break;
  await sleep(500);
}
console.log("builder state:", state.slice(0, 300));

if (state === "READY") {
  // Stub confirm (replace path = true)
  await evalIn(`window.confirm = () => true; "stubbed"`);

  // Find shells containing iframes (custom-html widgets)
  const find = await evalIn(`(() => {
    const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
    return { shells: shells.length, iframes: document.querySelectorAll(".editor-canvas-frame iframe").length };
  })()`);
  console.log("canvas:", JSON.stringify(find));

  // Click the shell that directly contains an iframe
  const click = await evalIn(`(() => {
    const ifr = document.querySelector(".editor-canvas-frame iframe");
    if (!ifr) return "no-iframe";
    let el = ifr.parentElement;
    while (el && !el.classList.contains("builder-node-shell")) el = el.parentElement;
    if (!el) return "no-shell";
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    return "clicked";
  })()`);
  console.log("select custom-html:", JSON.stringify(click));
  await sleep(1200);

  // Wait for inspector convert button
  let btnInfo = null;
  for (let i = 0; i < 20; i++) {
    btnInfo = await evalIn(`(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const b = btns.find((x) => (x.textContent || "").includes("Convert HTML"));
      return b ? { found: true, text: b.textContent.trim() } : { found: false, panel: (document.body.innerText.match(/Custom HTML|Widget Settings/) || []).join(",") };
    })()`);
    if (btnInfo.value?.found) break;
    await sleep(400);
  }
  console.log("convert button:", JSON.stringify(btnInfo));

  if (btnInfo.value?.found) {
    const clicked = await evalIn(`(() => {
      const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML"));
      if (!b) return "gone";
      b.click();
      return "clicked";
    })()`);
    console.log("click convert:", JSON.stringify(clicked));
    await sleep(5000);
    const after = await evalIn(`(() => ({
      shells: document.querySelectorAll(".builder-node-shell").length,
      iframes: document.querySelectorAll(".editor-canvas-frame iframe").length,
      bodyText: document.body.innerText.slice(0, 400).replace(/\\n+/g, " | ")
    }))()`);
    console.log("after:", JSON.stringify(after).slice(0, 1200));
  }
}

console.log("\n--- runtime events ---");
console.log(events.join("\n---\n") || "(none)");
process.exit(0);
