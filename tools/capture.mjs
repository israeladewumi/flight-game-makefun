// Screenshot capture: serve game/, load each ?shot=N stage in headless
// Chrome over CDP, and write 1280x720 JPEGs into screenshots/.
// Run: node tools/capture.mjs [shot numbers...]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const CHROME = process.env.CHROME_BIN
  || join(process.env.HOME, 'workspace/tools/browsers/headless-shell/chrome-headless-shell-linux64/chrome-headless-shell');
const HTTP_PORT = 18951, CDP_PORT = 18952;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const SHOTS = [
  { n: 1, name: '1-cover.jpg' }, { n: 2, name: '2-landing.jpg' },
  { n: 3, name: '3-atlas.jpg' }, { n: 4, name: '4-finale.jpg' },
];
const wanted = process.argv.slice(2).map(Number);
const shots = wanted.length ? SHOTS.filter((s) => wanted.includes(s.n)) : SHOTS;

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
});
const cdp = (method, params = {}) => new Promise((resolve) => {
  const id = nextId++;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await cdp('Page.enable');
await cdp('Runtime.enable');
for (const shot of shots) {
  await cdp('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/index.html?shot=${shot.n}` });
  await sleep(1500);
  const res = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  const data = res.result?.data;
  if (!data) { console.log(`FAIL no screenshot data for shot ${shot.n}`); process.exit(1); }
  const buf = Buffer.from(data, 'base64');
  writeFileSync(join(here, 'screenshots', shot.name), buf);
  console.log(`${shot.name} ${buf.length} bytes`);
}
if (errors.length) console.log(`page errors: ${errors.join(' | ')}`);
else console.log('ok zero page errors');
ws.close(); chrome.kill('SIGKILL'); server.close();
process.exit(errors.length ? 1 : 0);
