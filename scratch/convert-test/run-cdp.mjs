const PORT = 9444;

async function httpJson(path, method = "GET") {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}`, { method });
  return res.json();
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => resolve(ws);
    ws.onerror = (e) => reject(e);
  });
}

const { webSocketDebuggerUrl } = await httpJson("/json/new?http://127.0.0.1:8095/", "PUT");
const ws = await connect(webSocketDebuggerUrl);

let id = 0;
const pending = new Map();
const logs = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
  if (msg.method === "Runtime.exceptionThrown") {
    logs.push("EXCEPTION: " + JSON.stringify(msg.params.exceptionDetails).slice(0, 2000));
  }
  if (msg.method === "Runtime.consoleAPICalled") {
    logs.push("console." + msg.params.type + ": " + msg.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  }
};

function send(method, params = {}) {
  return new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}

await send("Runtime.enable");
await send("Page.enable");

const deadline = Date.now() + 20000;
let text = "";
while (Date.now() < deadline) {
  const r = await send("Runtime.evaluate", {
    expression: `window.__done ? document.getElementById('out').textContent : null`,
    returnByValue: true,
  });
  text = r.result?.result?.value || "";
  if (text) break;
  await new Promise((r) => setTimeout(r, 300));
}

console.log(text || "(timeout, page never finished)");
if (logs.length) console.log("\n--- logs ---\n" + logs.join("\n"));
process.exit(0);
