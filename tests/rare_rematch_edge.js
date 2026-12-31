'use strict';
// Real browser (headless isolated local profile), no user saved game or remote requests.
// Run: node tests/rare_rematch_edge.js [absolute docs dir] [output JSON file]
// On Windows, install Edge as usual; elsewhere set CHROME_BIN to Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-rare-rematch-edge-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const checks=[],errors=[],misses=[],profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-rare-rematch-edge-'));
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
  await cmd('Emulation.setDeviceMetricsOverride',{width:393,height:873,deviceScaleFactor:2,mobile:true});
  await go('play/?debug');
  async function capture(name){const png=(await cmd('Page.captureScreenshot',{format:'png'})).data;fs.writeFileSync(path.join(path.dirname(out),name+'.png'),Buffer.from(png,'base64'))}
  async function tap(sel){await val(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center'})`);await sleep(250);const p=await val(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  if(await val("!!document.querySelector('#tap')"))await val("document.querySelector('#tap').click()");
  await val('SFX.ctx().resume()');await wait("SFX.ctx().state==='running'");
  await val(`(()=>{const {UI,C,D}=__g,r=C.newRun('cave',19);r.char='yuki';r.gold=50;r.balls=[C.mk('ice',3),C.mk('fire',4)];r.phase='map';r.hp=40;r.items=[{p:'heal'}];r.rareGateKey=true;UI.meta.tut=true;UI.meta.z||={};for(const q of D.BOSS_RARE.slice(0,3))UI.meta.z[q.img]=1;UI.run=r;UI.title();})()`);
  await tap('#zu');await wait('[...document.querySelectorAll(".tabs button")].some(e=>e.textContent.trim()==="ボス")');
  await val('[...document.querySelectorAll(".tabs button")].find(e=>e.textContent.trim()==="ボス").id="nativeBossTab"');await tap('#nativeBossTab');
  const bossTarget='[data-k="el_l3_nighthunter"]';
  await wait('!!document.querySelector('+JSON.stringify(bossTarget)+')');
  assert.equal(await val('!!document.querySelector("[data-k=el_l3_storykeeper]")'),false);
  await tap(bossTarget);await wait('!!document.querySelector("#dexRareRematch")');
  const storage=await val('JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))'),run=await val('JSON.stringify(__g.UI.run)'),meta=await val('JSON.stringify(__g.UI.meta)');
  await capture('rare-rematch-dex');await tap('#dexRareRematch');await wait('!!document.querySelector("#practiceStart")');await capture('rare-rematch-setup');
  const bounds=await val('(()=>{const b=document.querySelector("#screen");return {w:b.clientWidth,sw:b.scrollWidth}})()');assert(bounds.sw<=bounds.w+2);
  await tap('#practiceStart');await wait('__g.Battle.B?.ready&&__g.Battle.B?.rareBoss==="l3_nighthunter"');await wait('__g.Battle.B?.state==="play"');assert(await val('__g.Battle.B.run!==__g.UI.run&&!__g.Battle.B.god&&__g.Battle.B.run.hp===__g.Battle.B.P.maxHp'));
  await capture('rare-rematch-combat');await tap('#btnPause');await wait('!!document.querySelector("#practiceRetry")');await capture('rare-rematch-pause');
  await tap('#practiceRetry');await wait('__g.Battle.B?.ready&&__g.Battle.B?.state==="intro"');
  await wait('__g.Battle.B?.state==="play"');await val('(()=>{const B=__g.Battle.B;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;B.run.items=[];B.run.arts=[];__g.Battle.damage(1e7)})()');await wait('!!document.querySelector("#practiceLeave")&&!__g.Battle.B');await capture('rare-rematch-result');
  assert(await val('document.querySelector("#screen").innerText.includes("再戦・敗北")'));await tap('#practiceLeave');await wait('!!document.querySelector("#dexRareRematch")');
  assert.equal(await val('JSON.stringify(__g.UI.run)'),run);assert.equal(await val('JSON.stringify(__g.UI.meta)'),meta);assert.equal(await val('JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))'),storage);
  checks.push({bounds,exactBoss:'l3_nighthunter',currentLoadout:true,retry:true,defeat:true,storageUnchanged:true,lockedHidden:true});
  assert.equal(errors.length,0,errors);assert.equal(misses.filter(x=>!x.includes('favicon')).length,0,misses);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,errors,misses},null,2));console.log(JSON.stringify({ok:true,checks,errors,misses,out},null,2));
 }finally{if(ws)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,errors,misses},null,2));server.closeAllConnections();server.close();process.exit(1);});
