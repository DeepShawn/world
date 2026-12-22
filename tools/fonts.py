"""Turns the bundled fonts into outline data, so the film never depends on the viewer's own fonts.

python3 tools/fonts.py <Geist-Variable.woff2> <JetBrainsMono-Regular.woff2> <JetBrainsMono-SemiBold.woff2> [Noto Serif SC]
Writes src/type/{geist,mono,han}.json: per weight, each glyph's advance and outline (1000 units per em, y up), and kerning pairs."""
import io, json, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.recordingPen import DecomposingRecordingPen

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ASCII = ''.join(map(chr, range(32, 127))); LATIN = ''.join(chr(c) for c in range(0xC0, 0x180) if c not in (0xD7, 0xF7)) + '’‘“”–—…·×−°¿¡'
MATH = 'πθλωφαβγδεμστΔΣΩ∑∫∂∞√≈≠≤≥→←↑↓∃∀∈∅±÷¬∎│─┌┐└┘├┤█▌'

def glyph(font, gs, name):
    pen = DecomposingRecordingPen(gs); gs[name].draw(pen); k = 1000 / font['head'].unitsPerEm; n = lambda p: f'{round(p[0] * k)} {round(p[1] * k)}'; out = []
    for op, a in pen.value:
        if op == 'moveTo': out.append('M' + n(a[0]))
        elif op == 'lineTo': out.append('L' + n(a[0]))
        elif op == 'curveTo': out.append('C' + ' '.join(map(n, a)))
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None: pts = pts[:-1]; s = ((pts[-1][0] + pts[0][0]) / 2, (pts[-1][1] + pts[0][1]) / 2); out.append('M' + n(s)); pts.append(s)
            for i in range(len(pts) - 1):
                c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2); out.append('Q' + n(c) + ' ' + n(e))
        elif op in ('closePath', 'endPath'): out.append('Z')
    return ''.join(out)

def kerning(font, cmap, chars):
    if 'GPOS' not in font: return {}
    t = font['GPOS'].table; idx = sorted({i for f in t.FeatureList.FeatureRecord if f.FeatureTag == 'kern' for i in f.Feature.LookupListIndex}); k = 1000 / font['head'].unitsPerEm; names = [(c, cmap[ord(c)]) for c in chars if ord(c) in cmap]; got = {}
    for i in idx:
        subs = [s.ExtSubTable if s.LookupType == 9 else s for s in t.LookupList.Lookup[i].SubTable]; seen = set()
        for s in subs:
            if s.LookupType != 2: continue
            cov = {g: j for j, g in enumerate(s.Coverage.glyphs)}
            for a, ga in names:
                if ga not in cov: continue
                for b, gb in names:
                    if (a, b) in seen: continue
                    v = None
                    if s.Format == 1:
                        r = [r for r in s.PairSet[cov[ga]].PairValueRecord if r.SecondGlyph == gb]
                        if r: v = r[0].Value1
                    else: v = s.Class1Record[s.ClassDef1.classDefs.get(ga, 0)].Class2Record[s.ClassDef2.classDefs.get(gb, 0)].Value1
                    if v is None: continue
                    x = round(getattr(v, 'XAdvance', 0) * k)
                    if x or s.Format == 1: seen.add((a, b))
                    if x: got[a + b] = got.get(a + b, 0) + x
    return got

def pack(font, chars, kern_chars):
    cmap, gs, k = font.getBestCmap(), font.getGlyphSet(), 1000 / font['head'].unitsPerEm; os2 = font['OS/2']
    return {'cap': round(os2.sCapHeight * k), 'x': round(os2.sxHeight * k), 'asc': round(font['hhea'].ascent * k), 'desc': round(font['hhea'].descent * k), 'g': {c: [round(font['hmtx'][cmap[ord(c)]][0] * k), glyph(font, gs, cmap[ord(c)])] for c in chars if ord(c) in cmap}, 'k': kerning(font, cmap, kern_chars)}

geist, regular, semi = sys.argv[1:4]; out = {}
if len(sys.argv) > 4:  # a CJK serif for the title and one closing remark; only the characters that are used
    HAN = '留灯门开着，你才算回来。非官方作品全部画面由代码绘制'
    json.dump({'400': pack(TTFont(sys.argv[4]), HAN, '')}, open(f'{ROOT}/src/type/han.json', 'w'), ensure_ascii=False, separators=(',', ':'))

for w in (300, 600):
    f = instancer.instantiateVariableFont(TTFont(geist), {'wght': w}); b = io.BytesIO(); f.flavor = None; f.save(b); b.seek(0); out[str(w)] = pack(TTFont(b), ASCII + LATIN + MATH, ASCII)
json.dump(out, open(f'{ROOT}/src/type/geist.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({'400': pack(TTFont(regular), ASCII + LATIN + MATH, ''), '600': pack(TTFont(semi), ASCII + LATIN + MATH, '')}, open(f'{ROOT}/src/type/mono.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for n in ('geist', 'mono'):
    d = json.load(open(f'{ROOT}/src/type/{n}.json')); print(n, os.path.getsize(f'{ROOT}/src/type/{n}.json') // 1024, 'KB', {w: (len(v['g']), 'glyphs', len(v['k']), 'pairs', 'cap', v['cap']) for w, v in d.items()})
