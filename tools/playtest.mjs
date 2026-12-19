// Headless-browser playtest: serve game/, load it in chrome-headless-shell
// over the DevTools protocol, fly with dispatched keys, and report the
// aircraft state plus any page errors. Run: node tools/playtest.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const CHROME = process.env.CHROME_BIN
  || join(process.env.HOME, 'workspace/tools/browsers/headless-shell/chrome-headless-shell-linux64/chrome-headless-shell');
const HTTP_PORT = 18941, CDP_PORT = 18942;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  try {
    const body = readFileSync(join(here, 'game', path === '/' ? 'index.html' : path));
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(HTTP_PORT, r));
const chrome = spawn(CHROME, [
  '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${CDP_PORT}`, '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } });

let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
    wsUrl = targets.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch { /* not up yet */ }
  if (!wsUrl) await new Promise((r) => setTimeout(r, 250));
}
if (!wsUrl) { console.log('FAIL chrome CDP never came up'); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1;
const pending = new Map();
const errors = [];
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.text || 'exception');
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
  }
});
const cdp = (method, params = {}) => new Promise((resolve) => {
  const id = nextId++;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const res = await cdp('Runtime.evaluate', { expression, returnByValue: true });
  return res.result?.result?.value;
};
const key = async (k, code, vk) => {
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk });
};
const keyUp = async (k, code, vk) => {
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
await sleep(1600);
const start = await evaluate(`(() => { const g = window.__updraft; return g ? {
  course: g.courseId, mode: g.modeKey, x: g.aircraft.x, z: g.aircraft.z,
  speed: g.aircraft.speedKt, charge: g.aircraft.charge } : null; })()`);
console.log('start', JSON.stringify(start));
// Dive for two seconds: charge should rise, speed should build.
await key('ArrowDown', 'ArrowDown', 40);
await sleep(2000);
await keyUp('ArrowDown', 'ArrowDown', 40);
const dived = await evaluate(`(() => { const a = window.__updraft.aircraft;
  return { speed: Math.round(a.speedKt), charge: Math.round(a.charge), altFt: a.altitudeFt }; })()`);
console.log('after 2s dive', JSON.stringify(dived));
// Bank right and climb, then open and close the atlas, swap livery, pause.
await key('ArrowRight', 'ArrowRight', 39);
await key('ArrowUp', 'ArrowUp', 38);
await sleep(1500);
await keyUp('ArrowRight', 'ArrowRight', 39);
await keyUp('ArrowUp', 'ArrowUp', 38);
for (const [k, code, vk] of [['c', 'KeyC', 67], ['c', 'KeyC', 67], ['l', 'KeyL', 76],
  ['2', 'Digit2', 50], ['3', 'Digit3', 51], ['1', 'Digit1', 49], ['p', 'KeyP', 80], ['p', 'KeyP', 80]]) {
  await key(k, code, vk); await keyUp(k, code, vk); await sleep(320);
}
const end = await evaluate(`(() => { const g = window.__updraft; return {
  course: g.courseId, mode: g.modeKey, livery: g.liveryIndex,
  heading: Math.round(g.aircraft.heading * 180 / Math.PI),
  speed: Math.round(g.aircraft.speedKt), rings: g.ringsHit,
  elapsed: Math.round(g.elapsed) }; })()`);
console.log('end', JSON.stringify(end));
let failures = 0;
if (!start) { console.log('FAIL game never booted'); failures++; }
if (dived && start && dived.charge <= start.charge) { console.log('FAIL dive did not charge'); failures++; }
if (errors.length) { console.log(`FAIL page errors: ${errors.join(' | ')}`); failures++; }
else console.log('ok zero page errors');
console.log(failures === 0 ? 'PLAYTEST PASS' : `${failures} FAILURES`);
ws.close(); chrome.kill('SIGKILL'); server.close();
process.exit(failures === 0 ? 0 : 1);
