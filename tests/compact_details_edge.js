'use strict';
// Real browser (headless isolated local profile), no user saved game or remote requests.
// Run: node tests/compact_details_edge.js [absolute docs dir] [output JSON file]
// On Windows, install Edge as usual; elsewhere set CHROME_BIN to Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-compact-details-edge-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const checks=[],errors=[],misses=[],profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-compact-details-edge-'));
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
  await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await go('?dev=1&debug');
  async function capture(name){const png=(await cmd('Page.captureScreenshot',{format:'png'})).data;fs.writeFileSync(path.join(path.dirname(out),name+'.png'),Buffer.from(png,'base64'));}
  async function verify(wrap,face){ await sleep(1000);
    const result=await val(`(()=>{const rows=[...document.querySelectorAll('${wrap}')].filter(e=>e.querySelector(':scope>.detail-slot'));return rows.map(e=>{const f=e.querySelector(':scope>${face}'),t=e.querySelector(':scope>.detail-slot>.detail-trigger'),a=e.getBoundingClientRect(),b=f.getBoundingClientRect(),c=t.getBoundingClientRect();return {w:c.width,h:c.height,x:c.x,y:c.y,face:[b.x,b.y,b.right,b.bottom],wrapHeight:a.height,faceHeight:b.height,inner:!f.contains(t),inFace:c.left>=b.left-.5&&c.right<=b.right+.5&&c.top>=b.top-.5&&c.bottom<=b.bottom+.5}})})()`);
    assert(result.length,wrap);
    for(const q of result){assert(q.w>=43.5&&q.h>=43.5&&q.inner&&q.inFace,JSON.stringify({wrap,q}));if(wrap!=='.ion-card-wrap')assert(q.wrapHeight<=q.faceHeight+7,JSON.stringify({wrap,q}));}
    return result;
  }
  async function tap(sel){
    const xy=await val(`(()=>{const t=document.querySelector('${sel}');t.scrollIntoView({block:'center'});const b=t.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}})()`);
    await sleep(200);
    await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function detail(sel,root='#screen'){
    await val(`document.querySelector('${sel}').scrollIntoView({block:'center'})`);
    await sleep(100);const pos=await val(`document.querySelector('${root}').scrollTop`),old=await val('JSON.stringify(__g.UI.run)');
    await tap(sel);await wait('!!document.querySelector("#detailPopup .detail-dialog")');
    assert.equal(await val('JSON.stringify(__g.UI.run)'),old,'detail must not select');
    await val('document.querySelector("#detailPopup .detail-close").click()');
    assert(Math.abs(await val(`document.querySelector('${root}').scrollTop`)-pos)<3,'scroll preserved');
  }
  for(const [w,h] of [[320,640],[360,740],[390,844],[412,780]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});
    await val(`(()=>{const u=__g.UI;Object.assign(u.meta.c,{w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1});u.run=__g.C.configureRun(__g.C.newRun('forest',12),u.meta);u.run.unlockedOmens=Object.keys(__g.D.OMENS);u.resume()})()`);
    await wait('!!document.querySelector(".ion-card-wrap")');
    const chars=await verify('.char-affinity-wrap','.chr'),ion=await verify('.ion-card-wrap','.chr');
    await detail('.char-affinity-wrap .detail-trigger');await capture('compact-characters-'+w);
    await val('[...document.querySelectorAll(".chr")].find(e=>!e.dataset.ch).click()');
    await wait('!!document.querySelector(".omen-card[data-omen]")');
    const omens=await verify('.omen-card-wrap','.omen-card');assert(omens.length===3);
    await detail('.omen-card-wrap .detail-trigger');await capture('compact-contracts-'+w);
    await val('document.querySelector(".omen-card[data-omen]").click()');
    await wait('!!document.querySelector(".card")||!!document.querySelector(".omen-picked")');
    await val(`(()=>{const {UI,C}=__g,r=C.newRun('forest',7,true);r.balls=[C.mk('laser',2),C.mk('rainbow',3)];r.phase='reward';r.reward={gold:0,cards:[{k:'art',a:'heart',r:1},{k:'up',i:0,n:1,r:0},{k:'bomb',t:'hole',r:2}]};UI.run=r;UI.reward()})()`);
    await wait('!!document.querySelector(".card-wrap>.detail-slot")');
    const rewards=await verify('.card-wrap','.card');await detail('.card-wrap>.detail-slot .detail-trigger');await capture('compact-rewards-'+w);
    await val('document.querySelector("#bb").click()');await wait('!!document.querySelector("#modal .ball-wrap")');
    const orbs=await verify('#modal .ball-wrap','.ball');assert(orbs.every(x=>x.wrapHeight===106));
    await detail('#modal .ball-wrap>.detail-slot .detail-trigger','#modal .box');await capture('compact-orbs-'+w);
    const noNest=await val('!document.querySelector("button button")');assert(noNest);
    assert.equal(await val('document.querySelector("#screen").scrollWidth<=document.querySelector("#screen").clientWidth+2'),true);
    checks.push({viewport:[w,h],chars,ion,omens,rewards,orbs});
    await val("(()=>{const close=document.querySelector('#modal #mClose');if(close)close.click();__g.UI.title()})()");
  }
  assert.equal(errors.length,0,errors);assert.equal(misses.filter(x=>x!=='favicon.ico').length,0,misses);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,errors,misses},null,2));console.log(JSON.stringify({ok:true,checks,errors,misses,out},null,2));
 }finally{if(ws)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,errors,misses},null,2));server.closeAllConnections();server.close();process.exit(1);});
