const PORT = 9444;
const TOKEN = process.argv[2];
const PAGE_ID = process.argv[3] || "1";
const USER = { id: 1, name: "Arab Academy Admin", email: "admin@arabacademy.com", avatar: null, role: "super_admin", roles: ["super_admin"], permissions: [] };

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => resolve(ws);
    ws.onerror = reject;
  });
}

const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = await connect(tab.webSocketDebuggerUrl);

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
    const frames = (d.stackTrace?.callFrames || [])
      .slice(0, 12)
      .map((f) => `    at ${f.functionName || "(anon)"} ${f.url}:${f.lineNumber + 1}:${f.columnNumber + 1}`)
      .join("\n");
    events.push(`EXCEPTION: ${d.exception?.className || ""} ${d.exception?.description || d.text}\n${frames}`);
  }
  if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) {
    events.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(" ").slice(0, 2500)}`);
  }
  if (msg.method === "Page.javascriptDialogOpening") {
    send("Page.handleJavaScriptDialog", { accept: true });
    events.push(`DIALOG (${msg.params.type}): ${msg.params.message.slice(0, 200)} -> accepted`);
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
  if (r.result?.exceptionDetails) {
    return { error: (r.result.exceptionDetails.text || "") + " " + (r.result.exceptionDetails.exception?.description || "") };
  }
  return { value: r.result?.result?.value };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Network.enable");
await send("Page.enable");
await send("Runtime.enable");
await send("Network.setCookie", { name: "aa_token", value: TOKEN, url: "http://localhost:3000/" });
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try{localStorage.setItem("aa_token",${JSON.stringify(TOKEN)});localStorage.setItem("aa_user",${JSON.stringify(JSON.stringify(USER))});localStorage.setItem("aa_auth_mode","admin");}catch(e){}`,
});
await send("Page.navigate", { url: `http://localhost:3000/en/admin/pages/${PAGE_ID}/builder` });

let state = "";
for (let i = 0; i < 180; i++) {
  const r = await evalIn(`(()=>{const t=document.body?document.body.innerText:"";if(location.pathname.includes('signin'))return 'SIGNIN';if(t.includes('Failed to load page'))return 'LOAD_ERROR:'+t.slice(0,300);if(document.querySelector('.editor-canvas-frame'))return 'READY';return '';})()`);
  state = r.value || "";
  if (state) break;
  await sleep(1000);
}
console.log("state:", String(state).slice(0, 300));
if (state !== "READY") {
  console.log(events.join("\n---\n"));
  process.exit(0);
}

// Block PUT saves so the live page is not polluted by this test
const guard = await evalIn(`(() => {
  const _fetch = window.fetch;
  window.fetch = function(input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    if (method === "PUT" && url.includes("/api/v1/cms/pages/")) {
      return Promise.reject(new Error("blocked by conversion test"));
    }
    return _fetch.apply(this, arguments);
  };
  return "guarded";
})()`);
console.log("save guard:", JSON.stringify(guard));

const inv = await evalIn(`(() => {
  const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
  return shells.map((s, i) => ({ i, hasIframe: !!s.querySelector("iframe"), text: (s.innerText || "").slice(0, 60) }));
})()`);
console.log("shells:", JSON.stringify(inv.value));

// Select first shell that contains an iframe (the custom-html widget)
const select = await evalIn(`(() => {
  const shells = Array.from(document.querySelectorAll(".builder-node-shell"));
  const target = shells.find((s) => s.querySelector("iframe"));
  if (!target) return "no custom-html shell";
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  return "selected";
})()`);
console.log("select:", JSON.stringify(select));
await sleep(1500);

let btn = { value: { found: false } };
for (let i = 0; i < 20; i++) {
  btn = await evalIn(`(() => {
    const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML"));
    return b ? { found: true } : { found: false, texts: Array.from(document.querySelectorAll("button")).map((x) => (x.textContent || "").trim()).filter((t) => t.length > 3 && t.length < 40).slice(0, 25) };
  })()`);
  if (btn.value?.found) break;
  await sleep(500);
}
console.log("convert button:", JSON.stringify(btn.value).slice(0, 800));

if (btn.value?.found) {
  const clickRes = await evalIn(`(() => {
    const b = Array.from(document.querySelectorAll("button")).find((x) => (x.textContent || "").includes("Convert HTML"));
    b.click();
    return "clicked";
  })()`);
  console.log("click:", JSON.stringify(clickRes));
  await sleep(6000);
  const after = await evalIn(`(() => ({
    shells: document.querySelectorAll(".builder-node-shell").length,
    iframes: document.querySelectorAll(".editor-canvas-frame iframe").length,
    overlay: !!document.querySelector("nextjs-portal"),
    text: document.body.innerText.slice(0, 300).replace(/\\n+/g, " | "),
  }))()`);
  console.log("after:", JSON.stringify(after.value).slice(0, 800));
}

await sleep(1000);
console.log("\n--- runtime events ---");
console.log(events.join("\n---\n") || "(none)");
process.exit(0);
