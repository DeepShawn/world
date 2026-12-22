// Film renderer: node tools/render.mjs --from 0 --to 211.907 --out out/film.mp4 [--w 1920 --h 1080 --ss 1 --n 4 --fps 30 --jobs 2 --crf 16 --scene id]
// The range is cut into pieces that are rendered side by side; finished pieces are kept, so an interrupted run continues where it stopped.
import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process'; import { open, ROOT } from './host.mjs';
const a = process.argv.slice(2), get = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, bar = (x) => String(x)[0] === 'b' ? 0.298 + parseFloat(String(x).slice(1)) * (240 / 130) : parseFloat(x);
const fps = +get('fps', 30), w = +get('w', 1920), h = +get('h', 1080), ss = +get('ss', 1), n = +get('n', 4), jobs = +get('jobs', 2), crf = get('crf', '16'), scene = get('scene'), out = path.resolve(ROOT, get('out', 'out/film.mp4')), audio = get('audio');
const F0 = Math.round(bar(get('from', 0)) * fps), F1 = Math.round(bar(get('to', 211.907)) * fps), piece = +get('piece', 90), dir = out.replace(/\.mp4$/, '') + '.parts'; fs.mkdirSync(dir, { recursive: true });
const app = path.join(dir, 'app'); if (!fs.existsSync(app)) fs.cpSync(path.join(ROOT, 'out/offline'), app, { recursive: true }); // the run keeps its own copy of the program
const todo = []; for (let f = F0; f < F1; f += piece) { const e = Math.min(F1, f + piece), file = path.join(dir, `${String(f).padStart(6, '0')}-${e}.mp4`); todo.push({ f, e, file }); }
const left = todo.filter((p) => !fs.existsSync(p.file)), total = left.reduce((s, p) => s + p.e - p.f, 0); let done = 0; const t0 = Date.now();
async function worker() {
  let ff = null; const s = await open({ dir: app, threads: +get('threads', 0) || undefined, onFrame: (b) => new Promise((r) => { if (b.length !== w * h * 4) throw new Error('short frame'); ff.stdin.write(b, r); }) });
  await s.page.evaluate((id) => window.MV.open(id), scene ? [scene] : undefined);
  for (let p; (p = left.shift());) {
    const tmp = p.file + '.tmp.mp4'; ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-', '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-g', String(fps * 2), tmp], { stdio: ['pipe', 'inherit', 'inherit'], detached: false });
    const end = new Promise((r, j) => ff.on('close', (c) => c ? j(new Error('ffmpeg ' + c)) : r()));
    for (let f = p.f; f < p.e; f++) { await s.page.evaluate(async ([t, w, h, ss, o, u]) => { const M = window.MV; M.film.stage.resize(w, h, ss); M.film.draw(t, o); await M.send(u); }, [f / fps, w, h, ss, { samples: n, fps, scene, hud: true }, s.url + 'frame']); done++; }
    ff.stdin.end(); await end; fs.renameSync(tmp, p.file); const el = (Date.now() - t0) / 1000; console.log(`${done}/${total} frames, ${(el / done).toFixed(2)} s each, about ${Math.round((el / done) * (total - done) / 60)} min left`);
    if (s.errors.length) throw new Error(s.errors[0]);
  }
  await s.close();
}
await Promise.all(Array.from({ length: Math.min(jobs, left.length) }, worker));
fs.writeFileSync(path.join(dir, 'list.txt'), todo.map((p) => `file '${p.file}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), ...(audio ? ['-ss', String(F0 / fps), '-i', path.resolve(ROOT, audio), '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-c:v', 'copy', '-movflags', '+faststart', out]);
console.log('wrote', out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
