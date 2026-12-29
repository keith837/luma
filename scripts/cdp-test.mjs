// Test helper: evaluate JS / capture screenshot of the running Luma window.
import fs from 'node:fs';
const PORT = process.env.LUMA_CDP_PORT || 9335;
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const t = list.find(p => p.type === 'page' && p.url.includes('index.html')) || list.find(p => p.type === 'page');
if (!t) { console.error('no page target'); process.exit(1); }
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const cmd = process.argv[2];
if (cmd === 'eval') {
  const r = await send('Runtime.evaluate', { expression: process.argv[3], returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) { console.error(JSON.stringify(r.result.exceptionDetails).slice(0, 900)); process.exit(1); }
  const v = r.result?.result?.value; console.log(typeof v === 'string' ? v : JSON.stringify(v));
} else if (cmd === 'shot') {
  const full = process.argv[4] === 'full';
  let params = { format: 'png' };
  if (full) { const m = await send('Page.getLayoutMetrics'); const s = m.result.cssContentSize; params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: s.width, height: Math.min(s.height, 6000), scale: 1 } }; }
  const r = await send('Page.captureScreenshot', params);
  fs.writeFileSync(process.argv[3], Buffer.from(r.result.data, 'base64')); console.log('saved', process.argv[3]);
}
ws.close(); process.exit(0);
