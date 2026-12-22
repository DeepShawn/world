#!/bin/sh
# Close views of the protagonist for checking the drawing: tools/face.sh  (front, 3/4, side, front without build)
cd "$(dirname "$0")/.." && MV_OFFLINE=1 npx vite build --logLevel error && rm -f out/shot/fc*.jpg
node tools/shot.mjs 1 --scene sheet --w 640 --h 640 --ss 2 --d face=0,size=1.75,y=15.2 --out out/shot/fc_a &
node tools/shot.mjs 1 --scene sheet --w 640 --h 640 --ss 2 --d face=0.6,size=1.75,y=15.2 --out out/shot/fc_b &
node tools/shot.mjs 1 --scene sheet --w 640 --h 640 --ss 2 --d face=-1.2,size=1.75,y=15.2 --out out/shot/fc_c &
wait; python3 tools/sheet.py out/shot/face.jpg 3 640 out/shot/fc_a0.jpg out/shot/fc_b0.jpg out/shot/fc_c0.jpg
