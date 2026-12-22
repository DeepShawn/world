// Contact sheet of figure attitudes: node tools/poses.mjs '<json items>' [cols] [out.jpg]
import fs from 'node:fs'; import { open } from './host.mjs';
const [items, cols = '4', out = 'out/shot/poses.jpg'] = process.argv.slice(2), s = await open(); await s.page.evaluate(() => window.MV.open()); await s.page.evaluate(([a, c]) => window.MV.poses(a, c, 1920, 1080), [JSON.parse(items), +cols]); fs.writeFileSync(out, Buffer.from((await s.page.evaluate(() => window.MV.jpeg())).split(',')[1], 'base64')); await s.close(); if (s.errors.length) process.exitCode = 1;
