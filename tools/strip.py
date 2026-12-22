# Two frames a second of a film that is still being rendered, a row for every piece: python3 tools/strip.py out/x.parts out/sheet.jpg first count [fps]
import sys, glob, os, subprocess, io
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
d, out, first, count = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); fps = float(sys.argv[5]) if len(sys.argv) > 5 else 30; per = 2 if len(sys.argv) < 7 else float(sys.argv[6])
fs = [f for f in sorted(glob.glob(d + '/*.mp4')) if not f.endswith('.tmp.mp4')][first:first + count]
def strip(f):
    n = int(120 / fps * per); r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-vf', f'fps={per},scale=320:-1,tile={n}x1', '-frames:v', '1', '-q:v', '3', '-f', 'mjpeg', '-'], capture_output=True).stdout; return Image.open(io.BytesIO(r)).convert('RGB')
with ThreadPoolExecutor(3) as p: ims = list(p.map(strip, fs))
W, H = ims[0].size; S = Image.new('RGB', (W + 60, (H + 4) * len(ims))); g = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(fs, ims)): S.paste(im, (60, i * (H + 4))); g.text((4, i * (H + 4) + 80), '%.1f' % (int(os.path.basename(f)[:6]) / fps - 16), fill=(255, 255, 255))
S.save(out, quality=88); print(S.size, os.path.basename(fs[0]), '-', os.path.basename(fs[-1]))
