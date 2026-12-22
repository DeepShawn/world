// Stills: node tools/shot.mjs <seconds, comma separated> [--w 960] [--h 540] [--out dir/name] [--trails 0]
import fs from 'node:fs'; import path from 'node:path'; import { open } from './host.mjs';
const a = process.argv.slice(2), get = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, T = a[0].split(',').map(Number), w = +get('w', 960), h = +get('h', 540), out = get('out', 'out/shot/f'); fs.mkdirSync(path.dirname(out), { recursive: true });
const s = await open(), ms = []; await s.page.evaluate(() => window.MV.open());
for (let i = 0; i < T.length; i++) { ms.push(Math.round(await s.page.evaluate(([t, w, h, o]) => window.MV.shot(t, w, h, o), [T[i], w, h, { trails: get('trails', '1') !== '0' }]))); fs.writeFileSync(`${out}${i}.jpg`, Buffer.from((await s.page.evaluate(() => window.MV.jpeg())).split(',')[1], 'base64')); }
console.log(`frames ${ms.join(' ')} ms`); await s.close(); if (s.errors.length) process.exitCode = 1;
