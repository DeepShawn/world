// Checks the picture itself: node tools/verify.mjs [part parts] [--w 384 --h 216]
// 1. the first and last frame of every shot, the frames on both sides of its edges and one from its middle can be drawn, without errors
// 2. drawn again in a shuffled order they are the same to the last bit: no frame depends on the one before
// 3. every output size is what was asked for (part 0 only)
import { open } from './host.mjs';
const a = process.argv.slice(2), get = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : Number(a[i + 1]); }, part = Number(a[0]?.[0] === '-' ? 0 : a[0] ?? 0), parts = Number(a[1]?.[0] === '-' ? 1 : a[1] ?? 1), W = get('w', 384), H = get('h', 216), FPS = 60;
const s = await open({ threads: get('threads', 2) }), shots = await s.page.evaluate(() => window.MV.list()), END = 233.915, times = [];
for (const [i, x] of shots.entries()) { if (i % parts !== part) continue; const to = Math.min(x.to, END), f0 = Math.ceil(x.from * FPS - 1e-6), f1 = Math.ceil(to * FPS - 1e-6) - 1; for (const f of [f0 - 1, f0, f0 + 1, Math.round(f0 + (f1 - f0) * 0.37), f1 - 1, f1]) if (f / FPS >= -16 && f / FPS < END) times.push([x.id, f / FPS]); }
const one = (t) => s.page.evaluate(([t, W, H]) => { const M = window.MV; M.shot(t, W, H, { text: true }); const p = M.pixels(); let sum = 0, dark = 0, light = 0; for (let i = 0; i < p.length; i += 4) { const y = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; sum += y; if (y < 4) dark++; if (y > 251) light++; } const n = p.length / 4; return [M.print(), sum / n, dark / n, light / n, M.film.stage.gl.getError()]; }, [t, W, H]);
const first = []; for (const [, t] of times) first.push(await one(t));
// a fixed shuffle, so that a failure can be repeated
const order = times.map((_, i) => i); let r = 0x2f6e2b1; for (let i = order.length - 1; i > 0; i--) { r = Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) >>> 0; const j = r % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
let bad = 0; for (const i of order) { const b = await one(times[i][1]); if (b[0] !== first[i][0]) { bad++; console.log('DIFFERENT', times[i][0], times[i][1].toFixed(3), first[i][1].toFixed(2), b[1].toFixed(2)); } }
const gl = first.filter((x) => x[4]).length, black = times.filter((_, i) => first[i][2] > 0.995).map(([id, t]) => `${id} ${t.toFixed(2)}`), white = times.filter((_, i) => first[i][3] > 0.6).map(([id, t]) => `${id} ${t.toFixed(2)}`);
console.log(`part ${part}: ${times.length} frames drawn twice, ${bad} different, ${gl} with graphics errors, ${s.errors.length} page errors ${s.errors[0] ?? ''}\n  black: ${black.join(', ') || 'none'}\n  white: ${white.join(', ') || 'none'}`);
if (part === 0) for (const [w, h] of [[1280, 720], [1920, 1080], [2560, 1440], [3840, 2160]]) { const got = await s.page.evaluate(([w, h]) => { window.MV.shot(8.6, w, h, {}); return [window.MV.film.stage.w, window.MV.film.stage.h, window.MV.pixels().length / 4]; }, [w, h]); console.log(`  ${w}x${h}:`, got[0] === w && got[1] === h && got[2] === w * h ? 'right size' : 'WRONG ' + got); }
await s.close(); process.exitCode = bad || gl || s.errors.length ? 1 : 0;
