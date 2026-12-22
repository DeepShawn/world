# A plain click-and-drone track for judging timing before the listener's own song file is added.
# It is synthesised here from the film's timeline and does not quote or imitate the song.  python3 tools/guide.py out/guide.wav
import sys, re, json, wave, base64, numpy as np
SR = 44100; root = __file__.rsplit('/tools', 1)[0]; tl = open(root + '/src/core/timeline.ts').read()
T0, DUR = 0.298, 211.907; BEAT = 60 / 130; BAR = 4 * BEAT; at = lambda b: T0 + b * BAR
hits = {k: [float(x) for x in v.split(',')] for k, v in re.findall(r'(\w+): \[([\d., -]+)\],', tl[tl.index('export const HITS'):tl.index('as const')])}
raw = re.search(r'const RAW = "([^"]+)"', open(root + '/src/core/energy.ts').read()).group(1); E = np.frombuffer(base64.b64decode(raw), np.uint8).reshape(-1, 5) / 255
N = int(DUR * SR) + SR; L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(7)
def en(k, t): i = min(int(t * 30), len(E) - 1); return float(E[max(0, i - 2):i + 6, k].mean())
def add(t, x, g=1.0, pan=0.0):
    i = int(t * SR); 
    if i < 0 or i >= N: return
    x = x[:N - i] * g; L[i:i + len(x)] += x * min(1, 1 - pan); R[i:i + len(x)] += x * min(1, 1 + pan)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def kick(): t = np.arange(int(.32 * SR)) / SR; return np.sin(2 * np.pi * (46 * t + 9.5 * (1 - np.exp(-t * 34)))) * np.exp(-t * 11)
def hat(d=.03): n = int(.09 * SR); x = rng.standard_normal(n); x = np.diff(np.diff(x, prepend=0), prepend=0); return x * env(n, .0005, d) * .16
def snare(): n = int(.2 * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); x = x - np.convolve(x, np.ones(14) / 14, 'same'); return (x * np.exp(-t * 24) * .4 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * .5)
def boom(): n = int(1.6 * SR); t = np.arange(n) / SR; x = np.convolve(rng.standard_normal(n), np.ones(60) / 60, 'same') * 3; return np.sin(2 * np.pi * (34 * t + 5 * (1 - np.exp(-t * 9)))) * np.exp(-t * 2.6) * .9 + x * np.exp(-t * 5) * .5
K, S, H, B = kick(), snare(), hat(), boom()
for b in range(int((DUR - T0) / BEAT)):
    t = T0 + b * BEAT; d = en(1, t)
    if d > .10: add(t, K, .75 * min(1, .4 + d))
    if d > .16 and b % 2: add(t, S, .32)
    if d > .08:
        for k in range(4): add(t + k * BEAT / 4, H, .5 if k == 2 else .24, (-1) ** k * .35)
for v in hits.values():
    for h in v: add(at(h), B, .55)
roots = [45, 41, 48, 43]; f = lambda m: 440 * 2 ** ((m - 69) / 12) # a slow four-chord drone
for b in range(0, 112, 2):
    t0 = at(b); n = int(2 * BAR * SR * 1.25); t = np.arange(n) / SR; m = roots[(b // 2) % 4]; e = np.minimum(1, t / .5) * np.minimum(1, np.maximum(0, (n / SR - t) / .9)); g = .03 + .05 * en(0, t0 + 1)
    for q, p in ((m, 0), (m + 7, -.4), (m + 12, .4), (m + 15, .2), (m + 19, -.2)):
        x = sum(np.sin(2 * np.pi * f(q) * (1 + d) * t + p * 9) / 2 for d in (-.0016, .0016)); x += .3 * np.sin(4 * np.pi * f(q) * t); add(t0, x * e, g, p)
x = np.stack([L, R], 1)[:int(DUR * SR)]; x = np.tanh(x * 1.15) * .82; fade = int(.8 * SR); x[-fade:] *= np.linspace(1, 0, fade)[:, None]
w = wave.open(sys.argv[1] if len(sys.argv) > 1 else root + '/out/guide.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close(); print('guide track', round(len(x) / SR, 3), 's, peak', round(float(abs(x).max()), 2))
