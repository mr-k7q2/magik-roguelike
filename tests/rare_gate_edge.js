'use strict';
// Real browser (headless isolated local profile), no user saved game or remote requests.
// Run: node tests/rare_gate_edge.js [absolute docs dir] [output JSON file]
// On Windows, install Edge as usual; elsewhere set CHROME_BIN to Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-rare-gate-edge-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const checks=[],errors=[],misses=[],profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-rare-gate-edge-'));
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
  await val(`(()=>{const {UI,C}=__g,r=C.newRun('forest',19);r.char='';r.gold=50;r.balls=[C.mk('fire',3)];r.phase='map';C.enter(r,r.map.flat().find(n=>n.type==='shop').id);r.st={cs:{ball:C.cards(r,C.rng(12),5,{min:1}).filter(x=>x.k==='ball'),item:[{k:'item',it:{p:'heal'},r:1},{k:'item',it:{p:'ward'},r:1},{k:'item',it:{p:'scope'},r:1}],art:[{k:'art',a:'heart',r:1},{k:'art',a:'key',r:1}]},sold:[],healed:false,sale:.25};r.items=[{p:'heal'},{p:'ward'},{p:'scope'}];UI.meta.tut=true;UI.run=r;UI.resume();})()`);
  await wait('!!document.querySelector("#buyRareGateKey")');
  assert(await val('document.querySelector("#buyRareGateKey").textContent.includes("10")'));
  assert(await val('document.querySelector(".rare-key-shelf")===Array.from(document.querySelectorAll(".shelf")).at(-1)'));
  await val('document.querySelector("#buyRareGateKey").scrollIntoView({block:"center"})');await sleep(800);const scroll=await val('document.querySelector("#screen").scrollTop'),keyY=await val('document.querySelector("#buyRareGateKey").getBoundingClientRect().top');await capture('rare-key-shop');
  await val(`document.querySelector('#buyRareGateKey').addEventListener('pointerdown',e=>{window.keyTapY=e.currentTarget.getBoundingClientRect().top;},{once:true})`);const buyPoint=await val(`(()=>{const r=document.querySelector('#buyRareGateKey').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[buyPoint]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait('__g.UI.run.rareGateKey===true');assert.equal(await val('__g.UI.run.gold'),40);assert.equal(await val('__g.UI.run.items.length'),3);assert(await val('document.querySelector("#buyRareGateKey").disabled'));
  const scrollAfter=await val('document.querySelector("#screen").scrollTop');const keyYAfter=await val('document.querySelector("#buyRareGateKey").getBoundingClientRect().top');await sleep(160);const keyClickY=await val('window.keyTapY'),keySettledY=await val('document.querySelector("#buyRareGateKey").getBoundingClientRect().top');assert(Math.abs(keyClickY-keySettledY)<2,JSON.stringify({keyClickY,keySettledY,scroll,scrollAfter}));
  await val(`(()=>{const {UI,C}=__g,r=UI.run;r.layer=3;r.map=C.makeMap(r.seed,3,'forest');r.phase='map';r.node=null;r.pos=r.map.at(-2).find(n=>n.next.includes('boss')).id;r.path=[r.pos];r.st={};UI.run=r;UI.map();})()`);
  await wait('!!document.querySelector(".rare-gate-node.can")');await tap('.rare-gate-node.can');await wait('document.querySelectorAll("[data-rare-door]").length===4');
  assert(await val('__g.UI.run.rareGateKey'));assert(await val('document.querySelector("#rareGateEnter").disabled'));
  await sleep(500);await capture('rare-key-walkable-field');
  const rects=await val('[...document.querySelectorAll("[data-rare-door]")].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,w:r.width,y:r.y,h:r.height}})');assert(rects.every(r=>r.w>65&&r.x>=0&&r.x+r.w<=393.5));
  assert(await val('!!document.querySelector("#rareGateField")&&getComputedStyle(document.querySelector("#rareGateField")).backgroundImage.includes(Object.hasOwn(__g.D.ASSET_REVISIONS,"rare_gate_ruined_floor")?"rare_gate_ruined_floor":"terrain_forest_L3")&&!document.querySelector(".rare-gates,.rare-field-portrait,.rare-field-door b")'));
  const startPos=await val('document.querySelector("#rareGatePlayer").style.left+","+document.querySelector("#rareGatePlayer").style.top');
  const field=await val('(()=>{const r=document.querySelector("#rareGateField").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()');
  const point=(x,y)=>({x:field.x+field.w*x,y:field.y+field.h*y});
  await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(.50,.87)]});
  await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(.69,.79)]});
  await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(.79,.74)]});
  await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert(await val('document.querySelector("#rareGateEnter").disabled'));
  await sleep(120);const movingPos=await val('document.querySelector("#rareGatePlayer").style.left+","+document.querySelector("#rareGatePlayer").style.top');assert.notEqual(movingPos,startPos);
  await wait('document.querySelector("[data-rare-door=l3_storykeeper]").getAttribute("aria-pressed")==="true"&&!document.querySelector("#rareGateEnter").disabled');await capture('rare-key-first-door');
  assert(await val('__g.UI.run.rareGateKey'));
  // Tap the other portal without changing the page scroll; approach is required before entry.
  const other=await val('(()=>{const r=document.querySelector("[data-rare-door=l3_nighthunter]").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
  await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[other]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert(await val('document.querySelector("#rareGateEnter").disabled'));await sleep(150);await capture('rare-key-moving');
  await wait('document.querySelector("[data-rare-door=l3_nighthunter]").getAttribute("aria-pressed")==="true"&&!document.querySelector("#rareGateEnter").disabled');
  assert(await val('__g.UI.run.rareGateKey'));await capture('rare-key-arrived');
  await tap('#rareGateEnter');await wait('__g.Battle.B?.rareBoss==="l3_nighthunter"&&__g.Battle.B.ready');
  assert(!(await val('__g.UI.run.rareGateKey')));assert.equal(await val('__g.UI.run.rareGateFight.bossId'),'l3_nighthunter');
  assert(await val('RAREBGM.current===null&&__g.Battle.B.state==="intro"'));await wait('RAREBGM.current==="rare_nighthunter"&&RAREBGM.clock()!==null');
  const start=await val('({state:__g.Battle.B.state,t:__g.Battle.B.t,clock:RAREBGM.clock(),st:__g.Battle.B.st})');assert.equal(start.state,'intro');assert.equal(start.t,0);
  await sleep(1800);assert(await val('__g.Battle.B.state==="intro"&&__g.Battle.B.t===0'));
  await wait('__g.Battle.B.state==="play"&&__g.Battle.B.boss?.big?.id==="l3_nighthunter"');
  const finish=await val('({clock:RAREBGM.clock(),hp:__g.Battle.B.hp,shots:__g.Battle.B.shots||0})');assert(finish.clock.pos*finish.clock.step>=2.85,'actual three-second music standoff');
  checks.push({rects,scroll,scrollAfter,keyY,keyYAfter,keyClickY,keySettledY,startPos,movingPos,start,finish,gate:'l3_nighthunter'});
  assert.equal(errors.length,0,errors);assert.equal(misses.filter(x=>!x.includes('favicon')).length,0,misses);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,errors,misses},null,2));console.log(JSON.stringify({ok:true,checks,errors,misses,out},null,2));
 }finally{if(ws)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,errors,misses},null,2));server.closeAllConnections();server.close();process.exit(1);});
