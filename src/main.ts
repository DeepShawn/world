// The page around the film: choosing the song, playing, seeking, subtitles, picture quality, export.
import './player/ui.css';
import { Film, type Options } from './lamp/film';
import { LOG, TITLE } from './lamp/log';
import { SHOTS } from './lamp/shots';
import { setWords, terminal } from './lamp/terminal';
import { align } from './player/align';
import { Clock, END, START } from './player/clock';
import type { Job } from './player/export';
import { phone, type Quality, SIZES, Tuner } from './player/quality';
import { forget, keep, kept } from './player/store';
import { CHAPTERS, type Key, type Lang, say } from './player/text';
import { chinese, type Cue, fit, now, read, shift } from './player/words';

type Subs = 'off' | 'zh' | 'en' | 'both';
const saved = (k: string): string | null => { try { return localStorage.getItem('lamp.' + k); } catch { return null; } }, remember = (k: string, v: string): void => { try { localStorage.setItem('lamp.' + k, v); } catch { /* private window */ } };
let lang: Lang = (saved('lang') as Lang | null) ?? (navigator.language.startsWith('zh') ? 'zh' : 'en'), subs: Subs = (saved('subs') as Subs | null) ?? 'off', calm = saved('calm') ? saved('calm') === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches, corner = saved('corner') !== '0', nudge = Number(saved('nudge') ?? 0) || 0;
/** Inside somebody else's page a browser refuses downloads, unless that page offers its own way to save a file. */
interface Saver { save(o: { filename: string; data: Blob }): Promise<unknown> }
const framed = ((): boolean => { try { return window.self !== window.top; } catch { return true; } })(), host = (window as unknown as { claude?: { use?(n: string): Promise<Saver | null> } }).claude;
let saver: Saver | null = null, made: { name: string; data: Blob } | null = null;
const L = (k: Key): string => say(lang, k), $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!, app = $('#app');

const ICON: Record<string, string> = {
  play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>', subs: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 14.500h5M15 14.500h2M7 11h3M13 11h4"/>', gear: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', sound: '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 0 1 0 6"/>', mute: '<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>',
};
const svg = (k: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
app.innerHTML = `
<div id="stage"><canvas></canvas><div id="subs" aria-live="off"></div></div>
<section id="gate"><div>
  <h1>${TITLE.zh}<span>${TITLE.en}</span></h1><p data-t="what"></p>
  <label class="file first" id="pickSong"><i></i><span><b data-t="song"></b><small data-t="songHint"></small></span><input type="file" accept="audio/*,.mp3,.m4a,.flac,.wav,.ogg,.aac,.opus"></label>
  <label class="file" id="pickWords"><i></i><span><b data-t="words"></b><small data-t="wordsHint"></small></span><input type="file" accept=".lrc,.srt,.vtt,.json,.txt"></label>
  <p class="hint" data-t="local"></p>
  <div class="go"><button class="switch" id="go" disabled></button><div><strong id="goText"></strong><small id="goHint"></small><div class="meter"><b id="ready"></b></div></div></div>
  <label class="check hint"><input type="checkbox" id="calm0"><span data-t="calm"></span></label><p class="hint" style="margin-top:0" data-t="dizzy"></p>
</div></section>
<div id="end"><button data-t="again" id="again"></button></div>
<div id="bar"><div id="seek" role="slider" tabindex="0" aria-valuemin="0"><div class="done"></div><div class="knob"></div><div class="tip"></div></div>
  <div class="row"><button class="icon" id="toggle"></button><button class="icon" id="mute"></button><input id="vol" type="range" min="0" max="1" step="0.01"><span class="time"></span><span class="name"></span><button class="icon" id="cc">${svg('subs')}</button><button class="icon" id="gear">${svg('gear')}</button><button class="icon" id="full">${svg('full')}</button></div></div>
<aside id="panel" aria-hidden="true"></aside><div class="lang" role="group" aria-label="Language"><button data-lang="zh" lang="zh">中文</button><button data-lang="en" lang="en">EN</button></div><div id="say" role="status"></div>`;

const canvas = $<HTMLCanvasElement>('#stage canvas'), stageBox = $('#stage'), gate = $('#gate'), panel = $('#panel'), clock = new Clock();
let film: Film | null = null, tuner: Tuner | null = null, ready = 0, busy = true, dirty = true, started = false, songName = '', like = 1, cues: Cue[] = [], wordsName = '', saving: AbortController | null = null, sayUntil = 0;
const note = (s: string, ms = 5000): void => { $('#say').textContent = s; $('#say').classList.add('on'); sayUntil = performance.now() + ms; };
const options = (): Options => ({ text: corner, calm }), clockText = (t: number): string => { const s = Math.max(0, Math.floor(t - START)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, chapter = (t: number): number => { let i = 0; CHAPTERS.forEach((c, k) => { if (t >= c[0] - 1e-6) i = k; }); return i; }, chapterName = (i: number): string => CHAPTERS[i]![lang === 'zh' ? 1 : 2];

// ── files ───────────────────────────────────────────────────────────────────
async function takeSong(name: string, data: ArrayBuffer, store = true): Promise<void> {
  const box = $('#pickSong'), small = box.querySelector('small')!; small.textContent = L('reading') + ' …';
  try { const b = await clock.decode(data), m = align(b); like = m.like; clock.sound.song = b; clock.sound.offset = m.offset + nudge / 1000; songName = name; if (m.like < 0.45) { clock.sound.offset = nudge / 1000; note(L('other'), 9000); } if (store) void keep('song', { name, data }); await clock.refresh(); } catch { note(L('badSong')); }
  texts();
}
function takeWords(name: string, s: string, store = true): void {
  try { const c = read(s), d = shift(c); cues = c.map((x) => ({ ...x, from: x.from - d, to: x.to - d })); wordsName = name; setWords(fit(cues)); if (store) void keep('words', { name, data: new TextEncoder().encode(s).buffer as ArrayBuffer }); dirty = true; } catch { note(L('badWords')); }
  texts();
}
async function takeFiles(list: Iterable<File>): Promise<void> { for (const f of list) { if (/\.(lrc|srt|vtt|json|txt)$/i.test(f.name)) takeWords(f.name, await f.text()); else await takeSong(f.name, await f.arrayBuffer()); } }
for (const id of ['#pickSong', '#pickWords']) $(id).querySelector('input')!.addEventListener('change', (e) => { const i = e.target as HTMLInputElement; void takeFiles([...(i.files ?? [])]); i.value = ''; });
window.addEventListener('dragover', (e: DragEvent) => { e.preventDefault(); app.classList.add('drop'); }); window.addEventListener('dragleave', (e: DragEvent) => { if (!e.relatedTarget) app.classList.remove('drop'); }); window.addEventListener('drop', (e: DragEvent) => { e.preventDefault(); app.classList.remove('drop'); void takeFiles([...(e.dataTransfer?.files ?? [])]); });

// ── playing ─────────────────────────────────────────────────────────────────
let lock: { release(): Promise<void> } | null = null;
const awake = async (on: boolean): Promise<void> => { try { if (on) lock = await (navigator as unknown as { wakeLock?: { request(k: string): Promise<typeof lock> } }).wakeLock?.request('screen') ?? null; else { await lock?.release(); lock = null; } } catch { /* not allowed: the screen may dim */ } };
async function play(): Promise<void> { if (busy || !film) return; $('#end').classList.remove('on'); tuner!.again(); await clock.play(); void awake(true); wake(); icons(); }
function pause(): void { clock.pause(); void awake(false); wake(); icons(); }
async function seek(t: number): Promise<void> { $('#end').classList.remove('on'); await clock.seek(t); dirty = true; tuner?.again(); wake(); }
async function begin(): Promise<void> { if (busy || !film) return; started = true; $('#go').classList.add('on'); gate.classList.add('gone'); gate.inert = true; $('.lang').style.display = 'none'; await clock.seek(START); await play(); }
const toggle = (): void => { if (!started) void begin(); else if (clock.playing) pause(); else void play(); };
async function fullscreen(): Promise<void> { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await app.requestFullscreen(); await (screen.orientation as unknown as { lock?(k: string): Promise<void> }).lock?.('landscape'); } } catch { /* not on this device */ } }
$('#go').onclick = () => void begin(); $('#again').onclick = () => { void clock.seek(START).then(play); }; $('#toggle').onclick = toggle; $('#full').onclick = () => void fullscreen(); $('#cc').onclick = () => { subs = subs === 'off' ? (lang === 'zh' ? 'zh' : 'en') : 'off'; remember('subs', subs); texts(); }; $('#gear').onclick = () => open(!panel.classList.contains('open'));
$('#mute').onclick = () => { clock.volume = clock.volume > 0 ? 0 : 1; $<HTMLInputElement>('#vol').value = String(clock.volume); icons(); }; $<HTMLInputElement>('#vol').value = '1'; $('#vol').oninput = (e) => { clock.volume = Number((e.target as HTMLInputElement).value); icons(); };
let still = 0; function wake(): void { still = performance.now(); if (started && !app.classList.contains('bar')) { app.classList.add('bar'); dirty = true; } app.classList.remove('idle'); }
for (const k of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.addEventListener(k, wake, { passive: true });
stageBox.addEventListener('click', () => { if (panel.classList.contains('open')) open(false); else if (started && matchMedia('(hover: hover)').matches) toggle(); }); stageBox.addEventListener('dblclick', () => void fullscreen());
window.addEventListener('keydown', (e: KeyboardEvent) => { if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.metaKey || e.ctrlKey || e.altKey || !started) return; const k = e.key.toLowerCase(), hit: Record<string, () => void> = { ' ': toggle, k: toggle, arrowleft: () => void seek(clock.time - 5), arrowright: () => void seek(clock.time + 5), f: () => void fullscreen(), c: () => $('#cc').click(), m: () => $('#mute').click(), escape: () => open(false), home: () => void seek(START), end: () => void seek(END - 5) }; if (hit[k] && !(k === ' ' && e.target instanceof HTMLButtonElement)) { e.preventDefault(); hit[k]!(); } });
const bar_ = $('#seek'), tip = bar_.querySelector<HTMLElement>('.tip')!, where = (e: PointerEvent): number => { const r = bar_.getBoundingClientRect(); return START + (END - START) * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
CHAPTERS.slice(1).forEach((c) => { const m = document.createElement('div'); m.className = 'mark'; m.style.left = `${((c[0] - START) / (END - START)) * 100}%`; bar_.insertBefore(m, bar_.firstChild); });
bar_.addEventListener('pointerdown', (e) => { bar_.setPointerCapture(e.pointerId); bar_.classList.add('drag'); void seek(where(e)); }); bar_.addEventListener('pointermove', (e) => { const t = where(e); tip.textContent = `${clockText(t)}　${chapterName(chapter(t))}`; tip.style.left = `${Math.min(92, Math.max(8, ((t - START) / (END - START)) * 100))}%`; if (bar_.hasPointerCapture(e.pointerId)) void seek(t); }); bar_.addEventListener('pointerup', () => bar_.classList.remove('drag'));

// ── subtitles: the song's lines from the listener's file, and what the lamp's program says ───────────────────
function lines(t: number): string[] {
  if (subs === 'off' || !started) return []; const c = now(cues, t), l = c ? undefined : LOG.filter((x) => x[0] <= t && t < x[0] + 3.4).pop(), out: string[] = [], zh = c ? (chinese(c.text) ? c.text : c.more && chinese(c.more) ? c.more : '') : (l?.[3].replace(/^\$ /, '') ?? ''), en = c ? (chinese(c.text) ? (c.more ?? '') : c.text) : l ? (l[1].startsWith('#') ? TITLE.last : l[1].replace(/^\$ /, '')) : '';
  if (subs !== 'en' && zh) out.push(zh); if (subs !== 'zh' && en && en !== zh) out.push(en);
  if (!out.length && (zh || en)) out.push(zh || en); /* a file in one language: better that than nothing */ return out;
}

// ── the panel ───────────────────────────────────────────────────────────────
function open(on: boolean): void { panel.classList.toggle('open', on); panel.setAttribute('aria-hidden', String(!on)); panel.inert = !on; if (on) panel.querySelector('button')?.focus(); }
let job: { h: Exclude<Quality, 'auto'>; fps: number } = { h: '1080', fps: 60 };
function pick<T extends string>(label: Key, all: readonly (readonly [T, string])[], value: T, on: (v: T) => void): HTMLElement { const d = document.createElement('div'); d.innerHTML = `<h3></h3><div class="pick" role="group"></div>`; d.querySelector('h3')!.textContent = L(label); d.querySelector('.pick')!.setAttribute('aria-label', L(label)); for (const [v, name] of all) { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', String(v === value)); b.onclick = () => { on(v); texts(); }; d.querySelector('.pick')!.append(b); } return d; }
const make = (html: string): HTMLElement => { const d = document.createElement('div'); d.innerHTML = html; return d; };
function drawPanel(): void {
  const at = panel.scrollTop, f = (document.activeElement as HTMLElement | null)?.textContent, inside = panel.contains(document.activeElement); panel.replaceChildren();
  const head = make(`<header><h2>${L('settings')}</h2><button class="icon" aria-label="${L('close')}">${svg('close')}</button></header>`); head.querySelector('button')!.onclick = () => { open(false); $('#gear').focus(); }; panel.append(head);
  panel.append(pick<Quality>('quality', [['auto', L('auto')], ...Object.entries(SIZES).map(([k, v]) => [k as Quality, v[2]] as const)], tuner?.quality ?? 'auto', (v) => { if (!tuner) return; tuner.quality = v; remember('quality', v); fitCanvas(); }), make('<p class="note" id="drawn"></p>'));
  panel.append(pick<Subs>('subs', [['off', L('off')], ['zh', L('zh')], ['en', L('en')], ['both', L('both')]], subs, (v) => { subs = v; remember('subs', v); }));
  if (cues.length && !cues.some((c) => chinese(c.text) || (c.more && chinese(c.more)))) panel.append(make(`<p class="note">${L('onlyEnglish')}</p>`));
  const c = make(`<label class="check"><input type="checkbox" ${corner ? 'checked' : ''}><span>${L('corner')}</span></label><br><label class="check"><input type="checkbox" ${calm ? 'checked' : ''}><span>${L('calm')}</span></label>`), [a, b] = [...c.querySelectorAll('input')]; a!.onchange = () => { corner = a!.checked; remember('corner', corner ? '1' : '0'); dirty = true; }; b!.onchange = () => { setCalm(b!.checked); }; c.style.marginTop = '14px'; panel.append(c);
  const s = make(`<h3>${L('shift')}</h3><div class="steps"><button class="icon" aria-label="−10 ms">−</button><output>${nudge >= 0 ? '+' : '−'}${Math.abs(nudge)} ms</output><button class="icon" aria-label="+10 ms">＋</button></div><p class="note">${L('shiftHint')}</p>`), [m, p] = [...s.querySelectorAll('button')], move = (d: number): void => { nudge += d; remember('nudge', String(nudge)); clock.sound.offset += d / 1000; void clock.refresh(); texts(); }; m!.onclick = () => move(-10); p!.onclick = () => move(10); panel.append(s);
  if (framed && !saver) panel.append(make(`<h3>${L('export')}</h3><p class="note" style="margin-top:0">${L('framed')}</p>`)); else {
  const x = make(`<h3>${L('export')}</h3><p class="note" style="margin-top:0">${songName ? L('exportHint') : L('noSong')}</p>`); x.append(pick<Exclude<Quality, 'auto'>>('quality', Object.entries(SIZES).map(([k, v]) => [k as Exclude<Quality, 'auto'>, v[2]] as const), job.h, (v) => { job.h = v; }), pick<string>('export', [['30', '30 fps'], ['60', '60 fps']], String(job.fps), (v) => { job.fps = Number(v); })); x.querySelectorAll('h3').forEach((h, i) => { if (i) h.remove(); }); x.querySelectorAll<HTMLElement>('.pick').forEach((e) => { e.style.marginTop = '8px'; });
  const go = document.createElement('button'); go.className = 'main'; go.id = 'export'; go.textContent = saving ? L('stop') : L('start'); go.onclick = () => { if (saving) saving.abort(); else void run(); }; if (made && !saving) { const k = document.createElement('button'); k.className = 'main'; k.id = 'keep'; k.textContent = `${L('keep')} · ${Math.max(1, Math.round(made.data.size / 1e6))} MB`; k.onclick = () => void hand(); go.className = 'plain'; x.append(k); }
  x.append(go, make('<p class="note" id="exporting" role="status"></p>')); panel.append(x);
  }
  const z = make(`<h3>${L('source')}</h3><p class="note" style="margin-top:0">AGPL-3.0 · <a href="https://github.com/DeepShawn/world" target="_blank" rel="noopener" style="color:inherit">github.com/DeepShawn/world</a></p><p class="note">${L('keys')}</p>`), w = document.createElement('button'); w.className = 'plain'; w.textContent = L('forget'); w.onclick = () => { void forget().then(() => note(L('forgotten'))); }; z.append(w); panel.append(z); panel.scrollTop = at; if (inside) [...panel.querySelectorAll('button')].find((b2) => b2.textContent === f)?.focus();
}
function setCalm(v: boolean): void { calm = v; remember('calm', v ? '1' : '0'); $<HTMLInputElement>('#calm0').checked = v; dirty = true; } $<HTMLInputElement>('#calm0').onchange = (e) => { setCalm((e.target as HTMLInputElement).checked); drawPanel(); };
async function hand(): Promise<void> {
  if (!made || !saver) return; const said: Partial<Record<string, Key>> = { declined: 'declined', too_large: 'tooLarge', rate_limited: 'wait', host_unavailable: 'noSave' };
  try { await saver.save({ filename: made.name, data: made.data }); note(L('kept')); } catch (e) { const c = (e as { code?: string }).code ?? ''; if (!said[c]) console.warn(e); note(L(said[c] ?? 'noSave')); }
}
void (async () => { try { saver = (await host?.use?.('downloads')) ?? null; if (saver) drawPanel(); } catch { /* it stays unavailable */ } })();
async function run(some: Partial<Job> = {}): Promise<void> {
  if (!film || saving) return; pause(); saving = new AbortController(); busy = true; drawPanel(); const [width, height] = SIZES[job.h], spec: Job = { width, height, fps: job.fps, draw: options(), ...some }, name = `leave-a-light-on-${spec.height}p${spec.fps}.mp4`, back = clock.time; made = null;
  try { await clock.open(); const { save } = await import('./player/export'), r = await save(film, clock.sound, spec, name, (k, left) => { const e = document.querySelector('#exporting'); if (e) e.textContent = `${(k * 100).toFixed(1)}%　${lang === 'zh' ? `${L('left')} ${Math.ceil(left / 60)} ${L('minutes')}` : `${L('left')} ${Math.ceil(left / 60)} ${L('minutes')}`}`; }, saving.signal); if (r.file && saver) made = { name, data: r.file }; else if (r.file) { const a = document.createElement('a'); a.href = URL.createObjectURL(r.file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } note(L(made ? 'doneKeep' : 'done')); } catch (e) { const m = e as Error; if (m.name !== 'AbortError') { console.error(m); note(m.message === 'no-encoder' ? L('noEncoder') : L('failed')); } } finally { saving = null; busy = false; fitCanvas(); await seek(back); drawPanel(); }
}

// ── texts, sizes, frames ────────────────────────────────────────────────────
const icons = (): void => { $('#toggle').innerHTML = svg(clock.playing ? 'pause' : 'play'); $('#toggle').setAttribute('aria-label', L(clock.playing ? 'pause' : 'resume')); $('#mute').innerHTML = svg(clock.volume > 0 ? 'sound' : 'mute'); };
function texts(): void {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; document.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => { e.textContent = L(e.dataset.t as Key); }); document.querySelectorAll<HTMLElement>('[data-lang]').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.lang === lang)));
  const song = $('#pickSong'), words = $('#pickWords'); song.classList.toggle('ok', !!songName); words.classList.toggle('ok', !!wordsName); if (songName) { song.querySelector('b')!.textContent = songName; song.querySelector('small')!.textContent = like < 0.45 ? L('other') : `${L('aligned')} · ${clock.sound.offset >= 0 ? '+' : '−'}${Math.abs(clock.sound.offset).toFixed(3)} s`; } if (wordsName) { words.querySelector('b')!.textContent = wordsName; words.querySelector('small')!.textContent = `${cues.length} ${L('lines')}`; }
  $('#goText').textContent = busy && !saving ? L('getting') : songName ? L('play') : L('silent'); $('#goHint').textContent = busy && !saving ? `${Math.round(ready * 100)}%` : songName ? 'world.execute(me);' : ''; $('#ready').style.width = `${ready * 100}%`; $<HTMLButtonElement>('#go').disabled = busy; $('#go').setAttribute('aria-label', songName ? L('play') : L('silent')); $('#calm0').setAttribute('aria-label', L('calm'));
  for (const [id, k] of [['#mute', 'volume'], ['#vol', 'volume'], ['#cc', 'subs'], ['#gear', 'settings'], ['#full', 'full'], ['#seek', 'seek']] as const) $(id).setAttribute('aria-label', L(k)); $('#cc').classList.toggle('lit', subs !== 'off'); $<HTMLInputElement>('#calm0').checked = calm; icons(); drawPanel(); dirty = true;
}
document.querySelectorAll<HTMLElement>('[data-lang]').forEach((b) => { b.onclick = () => { lang = b.dataset.lang as Lang; remember('lang', lang); texts(); }; });
function fitCanvas(): void { if (!film || !tuner || busy) return; const r = stageBox.getBoundingClientRect(), [w, h] = tuner.size(r.height * Math.min(devicePixelRatio, phone() ? 2 : 3)); film.stage.resize(w, h); if (tuner.quality !== 'auto') film.stage.deep = h; tuner.again(); dirty = true; }
let sized = 0; window.addEventListener('resize', () => { clearTimeout(sized); sized = window.setTimeout(fitCanvas, 160); });
let shown = '';
function frame(): void {
  requestAnimationFrame(frame); const p = performance.now(); if (sayUntil && p > sayUntil) { $('#say').classList.remove('on'); sayUntil = 0; } if (busy || !film || !tuner) return; const t = clock.time;
  if (clock.playing && t >= END - 0.03) { clock.finish(); void awake(false); $('#end').classList.add('on'); wake(); icons(); }
  if (clock.playing || dirty) { const f = film; tuner.before(t); tuner.draw(() => f.draw(started ? t : -12.4, { ...options(), text: started && corner && !app.classList.contains('bar') })); dirty = false; }
  if (!started) return; const list = lines(t), key = list.join('\n'); if (key !== shown) { shown = key; const s = $('#subs'); s.replaceChildren(...list.map((x, i) => { const e = document.createElement(i ? 'small' : 'div'); e.textContent = x; return e; })); }
  if (clock.playing && p - still > 2600 && !panel.classList.contains('open') && !bar_.classList.contains('drag')) { app.classList.remove('bar'); app.classList.add('idle'); }
  if (app.classList.contains('bar')) { const k = ((t - START) / (END - START)) * 100; bar_.querySelector<HTMLElement>('.done')!.style.width = `${k}%`; bar_.querySelector<HTMLElement>('.knob')!.style.left = `${k}%`; const s = `${clockText(t)} / ${clockText(END)}`, e = $('.time'); if (e.textContent !== s) { e.textContent = s; bar_.setAttribute('aria-valuemax', String(Math.round(END - START))); bar_.setAttribute('aria-valuenow', String(Math.round(t - START))); bar_.setAttribute('aria-valuetext', `${clockText(t)} ${chapterName(chapter(t))}`); $('.name').textContent = chapterName(chapter(t)); if (panel.classList.contains('open')) $('#drawn').textContent = `${film.stage.w} × ${film.stage.h}　${L('drawn')} ${Math.min(film.stage.deep, film.stage.h)}P　${clock.playing ? Math.round(tuner.fps) + ' fps' : ''}`; } }
}

// ── start ───────────────────────────────────────────────────────────────────
open(false); texts(); void (async () => {
  const [s, w] = await Promise.all([kept('song'), kept('words')]); if (w) takeWords(w.name, new TextDecoder().decode(w.data), false); if (s) await takeSong(s.name, s.data, false);
})();
void (async () => {
  try { film = new Film(canvas, SHOTS); } catch (e) { console.error(e); note(L('noGl'), 1e9); return; }
  film.overlay = terminal; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); clock.pause(); note(L('lost'), 1e9); });
  try { await film.prepare((k) => { ready = k; $('#ready').style.width = `${k * 100}%`; $('#goHint').textContent = `${Math.round(k * 100)}%`; }); } catch (e) { console.error(e); note(L('lost') + ' ' + (e as Error).message.slice(0, 200), 1e9); return; }
  tuner = new Tuner(film); const q = saved('quality') as Quality | null; if (q && (q === 'auto' || q in SIZES)) tuner.quality = q; busy = false; ready = 1; fitCanvas(); texts(); stageBox.classList.add('seen'); requestAnimationFrame(frame);
})();
if (location.hash === '#test') (window as unknown as Record<string, unknown>).lamp = { clock, get film() { return film; }, get tuner() { return tuner; }, get cues() { return cues; }, seek, play, pause, begin, run, takeWords, takeSong, get busy() { return busy; }, get like() { return like; }, save: async (o: Partial<Job>) => { const { save } = await import('./player/export'); busy = true; try { await clock.open(); return await save(film!, clock.sound, { width: 640, height: 360, fps: 30, draw: options(), ...o }, 'test.mp4', () => undefined, new AbortController().signal); } finally { busy = false; } } };
