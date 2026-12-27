// Dev helper: node tools/shot.mjs <url> <out.png> [width] [height] [js-file-to-run-first] [scale]
// Prints page errors, runs the optional script (may be async, return value printed), then takes a picture.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [url, out, w = 1200, h = 720, script, scale = 1] = process.argv.slice(2);
const dir = mkdtempSync(join(tmpdir(), 'shot-'));
const ch = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const quit = (code) => { ch.kill(); setTimeout(() => { try { rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(code); }, 200); };
setTimeout(() => { console.log('TIMEOUT'); quit(1); }, 55000);
const port = await new Promise((ok) => { let s = ''; ch.stderr.on('data', (d) => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); });
const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = {};
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d.result ?? d.error); else if (d.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR', d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') console.log('CONSOLE', d.params.args.map((a) => a.value ?? a.description).join(' ')); };
const cmd = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => { const r = await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) console.log('SCRIPT ERROR', r.exceptionDetails.exception?.description); return r.result?.value; };
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: +scale, mobile: +w < 600 });
await cmd('Page.navigate', { url });
for (let i = 0; i < 160; i++) { if ((await ev('document.title')) === 'ready' || (await ev('window.__ready===true'))) break; await new Promise((r) => setTimeout(r, 100)); }
if (script && script !== '-') { const v = await ev(readFileSync(script, 'utf8')); if (v !== undefined) console.log('RESULT', typeof v === 'string' ? v : JSON.stringify(v)); }
writeFileSync(out, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
console.log('saved', out); quit(0);
