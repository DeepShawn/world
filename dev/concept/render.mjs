// Renders the composition concepts: node dev/concept/render.mjs q5,q7 (all frames when no name is given).
// Needs dev/concept/ref/fig_{front,side,back,34}.png (placeholder cut-outs) and dev/concept/nsc.ttf (Noto Serif SC Bold), neither of which is committed.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module';
const require=createRequire('/opt/node22/lib/node_modules/'); const {chromium}=require('playwright'); const D=import.meta.dirname,ROOT=path.join(D,'..','..');
const srv=http.createServer((q,s)=>{ const p=q.url.split('?')[0]; const f=p.startsWith('/ref/')?path.join(D,'ref',path.basename(p)):p.startsWith('/node_modules/')?path.join(ROOT,p):path.join(D,path.basename(p)); if(!fs.existsSync(f)){s.statusCode=404;return s.end();} s.setHeader('content-type',f.endsWith('.js')?'text/javascript':f.endsWith('.png')?'image/png':'text/html'); fs.createReadStream(f).pipe(s);}).listen(0,'127.0.0.1');
await new Promise(r=>srv.once('listening',r)); const want=process.argv[2]?.split(',');
const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const pg=await b.newPage(); pg.on('pageerror',e=>console.log('[err]',e.message)); pg.on('console',m=>{if(m.type()==='error')console.log('[page]',m.text().slice(0,300));});
await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await pg.waitForFunction('window.ready',null,{timeout:60000});
for(const k of want??await pg.evaluate('window.keys')){ const t=Date.now(); const u=await pg.evaluate(k=>window.shot(k),k); fs.writeFileSync(path.join(D,`f_${k}.png`),Buffer.from(u.split(',')[1],'base64')); console.log(k,Date.now()-t,'ms'); }
await b.close(); srv.close();
