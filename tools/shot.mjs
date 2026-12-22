// Stills: node tools/shot.mjs <times in seconds, or b<bar>> [--w 960] [--h 540] [--ss 1] [--n 1] [--scene id] [--out dir/name] [--d key=1,key2=3]
import fs from 'node:fs'; import path from 'node:path'; import { open } from './host.mjs';
const a = process.argv.slice(2), get = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const T = a[0].split(',').map((x) => x[0] === 'b' ? 0.298 + parseFloat(x.slice(1)) * (240 / 130) : parseFloat(x));
const w = +get('w', 960), h = +get('h', 540), ss = +get('ss', 1), n = +get('n', 1), scene = get('scene'), out = get('out', 'out/shot/f'), dbg = Object.fromEntries((get('d', '') || '').split(',').filter(Boolean).map((k) => { const [x, y] = k.split('='); return [x, y === undefined ? 1 : +y]; }));
fs.mkdirSync(path.dirname(out), { recursive: true });
const s = await open(); const ids = scene ? [scene] : await s.page.evaluate((T) => [...new Set(T.map((t) => window.MV.film.sceneAt(t)))], T);
const t0 = Date.now(); await s.page.evaluate((i) => window.MV.open(i), ids); const prep = Date.now() - t0, ms = [];
for (let i = 0; i < T.length; i++) { ms.push(Math.round(await s.page.evaluate(([t, w, h, ss, o, d]) => window.MV.shot(t, w, h, ss, o, d), [T[i], w, h, ss, { samples: n, scene, hud: true }, dbg]))); fs.writeFileSync(`${out}${i}.jpg`, Buffer.from((await s.page.evaluate(() => window.MV.jpeg())).split(',')[1], 'base64')); }
console.log(`prepare ${prep} ms, frames ${ms.join(' ')} ms`); await s.close(); if (s.errors.length) process.exitCode = 1;
