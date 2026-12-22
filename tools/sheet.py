"""Contact sheet: python3 tools/sheet.py out.jpg columns width file..."""
import sys
from PIL import Image
out, cols, W, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]; h = round(W * ims[0].height / ims[0].width); rows = -(-len(ims) // cols)
S = Image.new('RGB', (cols * (W + 6) + 6, rows * (h + 6) + 6), (60, 60, 60))
for i, im in enumerate(ims): S.paste(im.resize((W, h), Image.LANCZOS), (6 + (i % cols) * (W + 6), 6 + (i // cols) * (h + 6)))
S.save(out, quality=88)
