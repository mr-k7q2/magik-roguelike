'use strict';
// Real browser (headless isolated local profile), no user saved game or remote requests.
// Run: node tests/music_map_edge.js [absolute docs dir] [output JSON file]
// On Windows, install Edge as usual; elsewhere set CHROME_BIN to Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-music-map-edge-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'audio/musa/release-manifest.json'),'utf8')),entries=new Map(manifest.tracks.map(t=>[t.key,t]));
const requests=[],checks=[],errors=[],profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-map-edge-'));
let blocked=null;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.m4a':'audio/mp4','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),f=url.pathname.replace(/^\/magik-roguelike\//,'').replace(/\/$/,'/index.html')||'index.html';
 if(f.startsWith('audio/musa/')){requests.push({path:f,query:url.search,blocked:f===blocked});if(f===blocked){res.writeHead(503);return res.end();}}
 if(!url.pathname.startsWith('/magik-roguelike/')||!/^[\w./-]+$/.test(f)||f.includes('..')){res.writeHead(404);return res.end();}
 const p=path.join(root,f);try{const b=fs.readFileSync(p);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);}catch(_){res.writeHead(404);res.end();}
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
  const go=async query=>{const t0=await val('performance.timeOrigin');await cmd('Page.navigate',{url:base+query});await wait('performance.timeOrigin!=='+t0+' && !!window.__g && !!window.RECORDEDBGM && !!document.querySelector(".title")');};
  const playback=key=>wait('RECORDEDBGM.active==='+JSON.stringify(key)+'&&RECORDEDBGM.mode==="buffer"&&MUS.transport.phase==="recorded"&&MUS.pos()!==null');
  const snapshot=()=>val('({key:RECORDEDBGM.active,clock:MUS.pos(),starts:window.recordedStarts,phase:MUS.transport.phase})');
  const unlockAudio=async()=>{
   if(await val("!!document.querySelector('#tap')"))await val("document.querySelector('#tap').click()");
   await val('SFX.ctx().resume()');await wait("SFX.ctx().state==='running'");
   await val(`(()=>{window.recordedStarts=0;const orig=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(this.loop&&this.loopEnd>0&&this.buffer?.duration>20)window.recordedStarts++;return orig.apply(this,arguments);};})()`);
  };
  await cmd('Page.enable');await cmd('Runtime.enable');
  await cmd('Emulation.setDeviceMetricsOverride',{width:393,height:873,deviceScaleFactor:2.75,mobile:true});
  await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await cmd('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (Linux; Android 15; Xiaomi 15 Ultra) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',platform:'Android'});
  await go('play/?debug');assert(await val('MUS.recordedEnabled && RECORDEDBGM.keys().length===33 && location.pathname.endsWith("/play/")'));assert.equal(requests.length,0);
  // Old normal save: forest full clear, desert reached second layer and unique forest elite seen.
  await val(`localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{w_forest:1,boss_desert_2:1},z:{el_forest_boar:1},snd:{bgm_battle_forest:1}}));localStorage.setItem('mahoudama.set',JSON.stringify({soft:true,sound:false,music:true}));localStorage.setItem('mahoudama.dev.opt',JSON.stringify({recorded:false,dex:true}))`);
  await go('play/?debug');assert(await val('MUS.recordedEnabled'));
  await unlockAudio();
  await val(`(()=>{__g.UI.dex(0);[...document.querySelectorAll('button[data-tab]')].find(b=>b.textContent.trim()==='BGM').click();})()`);
  const dex=await val(`({text:document.querySelector('.snd').innerText,count:document.querySelector('.dh').innerText,masterCount:[...document.querySelectorAll('#screen p.say')].find(x=>x.textContent.startsWith('新音源 '))?.textContent,forest:[...document.querySelectorAll('.sf[data-s="battle_forest"]')].map(b=>b.textContent),desert:[...document.querySelectorAll('.sf[data-s="battle_desert"]')].map(b=>b.textContent),future:!!document.querySelector('[data-s="battle_overworld"]'),elite:!!document.querySelector('[data-s="elite_forest"]')})`);
  assert.equal(dex.forest.length,3);assert.equal(dex.desert.length,2);assert(dex.elite&&!dex.future);assert(dex.masterCount?.includes('6/33'));assert(!/V[0-9]|MUSA|Little Hexes|\.mp3/i.test(dex.text));assert(dex.forest[0].includes('木漏れ日の悪戯'));
  await val(`document.querySelector('.sf[data-s="battle_forest"][data-f="3"]').click()`);await playback('battle_forest@3');
  assert(await val('document.querySelector("#bgmStatus").textContent.includes("録音BGMを再生中")'));checks.push({dex});
  await val('document.querySelector("#bk").click()');
  // Use actual normal map and room handlers, not direct transport simulations.
  await val(`(()=>{const {UI,C}=__g,r=C.newRun('forest',812);r.char='mocha';r.phase='map';r.balls=[C.mk('seed',3)];const n=C.node(r,C.choices(r)[0]);n.type='battle';window.testNode=n.id;UI.run=r;UI.map();})()`);
  await playback('battle_forest@1');const before=await snapshot(),beforeRequests=requests.length;
  await val(`document.querySelector('button.nd[data-n="'+testNode+'"]').click()`);
  await wait("__g.Battle.B&&__g.Battle.B.state==='play'");await playback('battle_forest@1');const after=await snapshot();
  assert.equal(requests.length,beforeRequests);assert.equal(after.starts,before.starts);assert(after.clock>=before.clock);checks.push({continuity:{before,after,requests:beforeRequests}});
  await val('__g.Battle.stop();__g.UI.run.phase="map";__g.UI.run.node=null;__g.UI.map()');await playback('battle_forest@1');
  // Layer 2 changes the map track; an actual elite node switches to the elite master.
  await val(`(()=>{const {UI,C}=__g,r=C.newRun('forest',813);r.char='mocha';r.phase='map';r.layer=2;r.map=C.makeMap(r.seed,r.layer,r.course);r.balls=[C.mk('seed',3)];const n=C.node(r,C.choices(r)[0]);n.type='elite';window.testNode=n.id;UI.run=r;UI.map();})()`);
  await playback('battle_forest@2');await val(`document.querySelector('button.nd[data-n="'+testNode+'"]').click()`);await playback('elite_forest');
  await val('__g.Battle.stop();__g.UI.run.phase="map";__g.UI.run.node=null;__g.UI.map()');await playback('battle_forest@2');
  checks.push({layer2AndElite:true});
  // Intentional legacy boss remains distinct; route does not reuse layer master.
  await val("MUS.playBattle('forest',2,'boss')");assert(await val('MUS.transport.phase==="legacy" && MUS.cur==="boss_forest" && !RECORDEDBGM.active'));checks.push({bossLegacy:true});
  // DEV namespace can explicitly opt out, while normal always enables.
  await go('dev/?dev=1&debug');assert(await val('!MUS.recordedEnabled && location.pathname.endsWith("/dev/")'));
  await unlockAudio();await val(`(()=>{const {UI,C}=__g,r=C.newRun('forest',812);r.char='mocha';r.phase='map';r.balls=[C.mk('seed',3)];UI.run=r;UI.map()})()`);
  assert(await val('MUS.cur==="map" && !RECORDEDBGM.active'));await val('localStorage.removeItem("mahoudama.dev.opt")');
  await go('dev/?dev=1&debug');assert(await val('MUS.recordedEnabled'));
  await unlockAudio();await val('__g.UI.map()');await playback('battle_forest@1');checks.push({devOptOutAndDefault:true});
  assert.equal(errors.length,0,errors);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,requests,errors},null,2));console.log(JSON.stringify({ok:true,checks,requests:requests.length,out},null,2));
 }finally{if(ws)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,requests,errors},null,2));server.closeAllConnections();server.close();process.exit(1);});
