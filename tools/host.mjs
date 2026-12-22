// Serves the offline build and drives it in a headless browser on Mesa's software renderer (or a real GPU when there is one).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
export const ROOT = path.join(import.meta.dirname, '..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
function playwright() { for (const base of [path.join(ROOT, 'package.json'), '/opt/node22/lib/node_modules/']) { try { return createRequire(base)('playwright'); } catch { /* try the next place */ } } throw new Error('playwright is needed: npm i -D playwright'); }
export async function open({ dir = path.join(ROOT, 'out/offline'), page = 'offline.html', onFrame, threads, wait = 'window.MV', phone = false } = {}) {
  const srv = http.createServer((q, s) => {
    if (q.method === 'POST') { const ch = []; q.on('data', (d) => ch.push(d)); q.on('end', async () => { await onFrame?.(Buffer.concat(ch), q.url); s.end(); }); return; }
    const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.statusCode = 404; return s.end(); }
    s.setHeader('content-type', TYPES[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(s);
  }).listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
  const gpu = process.env.MV_GPU ? [] : ['--use-gl=angle', '--use-angle=gl-egl'];
  const b = await playwright().chromium.launch({ args: [...gpu, '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog', '--js-flags=--max-old-space-size=6000', '--autoplay-policy=no-user-gesture-required'], env: { ...process.env, ...(process.env.MV_GPU ? {} : { LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' }), ...(threads ? { LP_NUM_THREADS: String(threads) } : {}) } });
  const p = await b.newPage(phone ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, locale: 'zh-CN' } : { viewport: { width: 1280, height: 720 }, locale: 'zh-CN' }); const errors = []; p.on('pageerror', (e) => { errors.push(e.message); console.error('[page error]', e.message.slice(0, 600)); }); p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || t.startsWith('!')) { errors.push(t); console.error('[page]', t.slice(0, 1800)); } });
  p.setDefaultTimeout(0); const url = `http://127.0.0.1:${srv.address().port}/`; await p.goto(url + page); await p.waitForFunction(wait); const own = path.join(ROOT, 'media/lyrics.json'); if (wait === 'window.MV' && fs.existsSync(own)) await p.evaluate((w) => window.MV.words(w), JSON.parse(fs.readFileSync(own, 'utf8')).lines.map((l) => l.text)); // the listener's own words, if there are any
  return { page: p, url, errors, close: async () => { await b.close(); srv.close(); } };
}
