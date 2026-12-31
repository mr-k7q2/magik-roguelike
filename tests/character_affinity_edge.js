'use strict';
// Real browser (headless isolated local profile), no user saved game or remote requests.
// Run: node tests/character_affinity_edge.js [absolute docs dir] [output JSON file]
// On Windows, install Edge as usual; elsewhere set CHROME_BIN to Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-character-affinity-edge-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const checks=[],errors=[],misses=[],profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-affinity-edge-'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.m4a':'audio/mp4','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),f=url.pathname.replace(/^\/magik-roguelike\//,'').replace(/\/$/,'/index.html')||'index.html';
 if(!/^[\w./-]+$/.test(f)||f.includes('..')){res.writeHead(404);return res.end();}
 const p=path.join(root,f);try{const b=fs.readFileSync(p);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);}catch(_){misses.push(f);res.writeHead(404);res.end();}
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async(fn,n=300)=>{for(let i=0;i<n;i++){const q=await fn();if(q)return q;await sleep(100);}throw Error('timed out');};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/magik-roguelike/';
 const child=cp.spawn(edge,['--headless=new','--disable-gpu','--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--no-default-browser-check','--mute-audio','--remote-debugging-port=0','--user-data-dir='+profile,'--autoplay-policy=no-user-gesture-required','about:blank'],{windowsHide:true,stdio:'ignore'});
 let ws;
 try{
  const port=await until(()=>{try{return fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]}catch(_){return null}});
  const target=await until(async()=>{try{return(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'&&x.webSocketDebuggerUrl)}catch(_){return null}});
  ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',no,{once:true});});
  let id=0,pending=new Map();
  ws.addEventListener('message',e=>{const x=JSON.parse(e.data);if(pending.has(x.id)){const [yes,no]=pending.get(x.id);pending.delete(x.id);x.error?no(Error(JSON.stringify(x.error))):yes(x.result);}else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.text+':'+(x.params.exceptionDetails.exception?.description||''));});
  const cmd=(method,params={})=>new Promise((yes,no)=>{const n=++id;pending.set(n,[yes,no]);ws.send(JSON.stringify({id:n,method,params}));});
  const val=async expression=>{const q=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(q.exceptionDetails)throw Error(q.exceptionDetails.exception?.description||q.exceptionDetails.text);return q.result.value;};
  const wait=expression=>until(()=>val(expression));
  const go=async query=>{const t0=await val('performance.timeOrigin');await cmd('Page.navigate',{url:base+query});await wait('performance.timeOrigin!=='+t0+' && !!window.__g && !!window.RECORDEDBGM && !!document.querySelector("#saveSelect")');};


  await cmd('Page.enable');await cmd('Runtime.enable');
  await cmd('Emulation.setDeviceMetricsOverride',{width:393,height:873,deviceScaleFactor:1,mobile:true});
  await go('?dev=1&debug');
  async function capture(name){const png=(await cmd('Page.captureScreenshot',{format:'png'})).data;fs.writeFileSync(path.join(path.dirname(out),name+'.png'),Buffer.from(png,'base64'));}
  for(const [w,h] of [[320,640],[390,844],[412,780]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});
    await val(`(()=>{const u=__g.UI;Object.assign(u.meta.c,{w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1});u.run=__g.C.configureRun(__g.C.newRun('forest',12),u.meta);u.resume()})()`);
    await wait('!!document.querySelector(".ion-card-wrap")');
    assert.equal(await val('document.querySelectorAll(".chr").length'),10);
    await val('document.querySelector(".char-affinity-wrap .detail-trigger").click()');
    await wait('!!document.querySelector("#detailPopup .affinity-chip")');
    const content=await val('document.querySelector("#detailPopup").innerText');
    assert(content.includes('超得意 +25%')&&content.includes('超苦手 -25%')&&content.includes('得意 +10%')&&content.includes('苦手 -10%'),content);
    assert.equal(await val('document.querySelectorAll("#detailPopup .affinity-chip").length'),10);
    await capture('affinity-detail-'+w);
    await val('document.querySelector("#detailPopup .detail-close").click()');
    assert.equal(await val('document.querySelectorAll(".chr").length'),10);
    await val(`(()=>{const {UI,C}=__g,r=C.newRun('forest',7,true);r.balls=[C.mk('split',2),C.mk('rainbow',3)];r.phase='reward';r.reward={gold:0,cards:[{k:'up',i:0,n:1,r:0},{k:'ball',b:'virus',n:1,r:0},{k:'ball',b:'ice',n:1,r:0}]};UI.run=r;UI.reward()})()`);
    const cards=await val('[...document.querySelectorAll(".card .orb-affinity-badge")].map(e=>e.textContent)');
    assert.deepEqual(cards,['相性・威力125%','相性・威力75%','相性・威力100%']);await capture('affinity-reward-'+w);
    await val('document.querySelector("#bb").click()');await wait('document.querySelectorAll("#modal button.ball").length>=2');
    await val('document.querySelectorAll("#modal button.ball")[0].click()');
    await val('document.querySelectorAll("#modal button.ball")[1].click()');
    const box=await val(`(()=>{const e=document.querySelector('#mixPreview'),b=e.querySelector('.orb-affinity-badge'),p=e.getBoundingClientRect(),q=b.getBoundingClientRect();return {label:b.textContent,top:p.top,bottom:p.bottom,badgeTop:q.top,badgeBottom:q.bottom,width:p.width,badgeWidth:q.width}})()`);
    assert.equal(box.label,'相性・威力137.5%');assert(box.badgeBottom<=box.bottom+.5&&box.badgeTop>=box.top&&box.badgeWidth<=box.width+.5,box);
    await capture('affinity-mix-'+w);checks.push({viewport:[w,h],cards,fusion:box,popup:true});
    await val('__g.UI.title()');
  }
  assert.equal(errors.length,0,errors);assert.equal(misses.filter(x=>x!=='favicon.ico').length,0,misses);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,errors,misses},null,2));console.log(JSON.stringify({ok:true,checks,errors,misses,out},null,2));
 }finally{if(ws)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,errors,misses},null,2));server.closeAllConnections();server.close();process.exit(1);});
