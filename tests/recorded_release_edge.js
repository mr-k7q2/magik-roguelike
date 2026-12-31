'use strict';
// Real browser (headless isolated local profile), no user saved game or remote requests.
// Run: node tests/recorded_release_edge.js [absolute docs dir] [output JSON file]
// On Windows, install Edge as usual; elsewhere set CHROME_BIN to Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-recorded-release-edge-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'audio/musa/release-manifest.json'),'utf8')),entries=new Map(manifest.tracks.map(t=>[t.key,t]));
const requests=[],checks=[],errors=[],profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-recorded-edge-'));
let blocked=null;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.m4a':'audio/mp4','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),f=url.pathname.replace(/^\/+/,'').replace(/\/$/,'/index.html')||'index.html';
 if(f.startsWith('audio/musa/')){requests.push({path:f,query:url.search,blocked:f===blocked});if(f===blocked){res.writeHead(503);return res.end();}}
 if(!/^[\w./-]+$/.test(f)||f.includes('..')){res.writeHead(404);return res.end();}
 const p=path.join(root,f);try{const b=fs.readFileSync(p);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);}catch(_){res.writeHead(404);res.end();}
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async(fn,n=300)=>{for(let i=0;i<n;i++){const q=await fn();if(q)return q;await sleep(100);}throw Error('timed out');};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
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
  const proof=async key=>{
   const e=entries.get(key);await wait("RECORDEDBGM.active==="+JSON.stringify(key)+"&&RECORDEDBGM.mode==='buffer'&&MUS.pos()!==null");
   const q=await val(`(async()=>{const x=window.recordedLoops.at(-1);const sr=x.buffer.sampleRate,n=Math.round(x.end*sr),N=1024,a=new OfflineAudioContext(2,2*N,sr),s=a.createBufferSource();s.buffer=x.buffer;s.loop=true;s.loopStart=x.start;s.loopEnd=x.end;s.connect(a.destination);s.start(0,(n-N)/sr);const z=await a.startRendering();let max=0;for(let c=0;c<2;c++){const d=x.buffer.getChannelData(c),w=z.getChannelData(c);for(let i=0;i<2*N;i++)max=Math.max(max,Math.abs(w[i]-d[i<N?n-N+i:i-N]));}return {sampleRate:sr,frames:n,bufferFrames:x.buffer.length,first:Math.round(x.start*sr),boundaryError:max,fetch:performance.getEntriesByType('resource').filter(e=>e.name.includes('/audio/musa/')).at(-1)?.name};})()`);
   assert.equal(q.first,0);const expected=Math.round(e.entry.loopEndFrame*q.sampleRate/e.entry.sourceRate);assert(q.bufferFrames>=expected-1);assert.equal(q.frames,Math.min(expected,q.bufferFrames));q.resampleRoundingFrames=expected-q.frames;assert(q.boundaryError<.001,q);
   assert(requests.some(v=>v.path===e.entry.src&&v.query==='?v='+e.entry.revision),key+' exact fetch');
   checks.push({key,...q});return q;
  };
  await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await go('?debug');assert(await val('MUS.recordedEnabled&&RECORDEDBGM.keys().length===33'));assert.equal(requests.length,0);
  await val("localStorage.setItem('mahoudama.dev.opt',JSON.stringify({recorded:false}))");await go('?debug');assert(await val('MUS.recordedEnabled'));assert.equal(requests.length,0);
  // Tap the app's first-interaction screen if it exists, then unlock the real shared context.
  if(await val("!!document.querySelector('#tap')"))await val("document.querySelector('#tap').click()");
  await val("SFX.ctx().resume()");await wait("SFX.ctx().state==='running'");
  await val(`(()=>{window.recordedLoops=[];const orig=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(this.loop&&this.loopEnd>0&&this.buffer&&this.buffer.duration>20)window.recordedLoops.push({buffer:this.buffer,start:this.loopStart,end:this.loopEnd});return orig.apply(this,arguments);};const {UI,C}=__g,r=C.newRun('forest',5);r.char='mocha';r.phase='map';r.layer=1;r.balls=[C.mk('seed',2)];r.items=[];r.hp=20;UI.run=r;UI.enter(r.map.flat().find(n=>n.type==='battle').id)})()`);
  await wait("__g.Battle.B&&__g.Battle.B.state==='play'");await proof('battle_forest@1');assert.equal(requests.length,1);
  await val("__g.Battle.paused=true;MUS.playBattle('forest',1,'battle')");await sleep(150);assert.equal(requests.length,1);
  // Peak protection: old effect sound functions still run; check actual shared output live.
  const peak=await val(`(async()=>{const a=SFX.ctx(),n=a.createAnalyser();n.fftSize=2048;SFX.mixDestination(a).connect(n);SFX.vol(1);MUS.vol(1);const d=new Float32Array(n.fftSize);let max=0;for(let i=0;i<20;i++){for(const k of ['bomb','crit','hurt','kill','chain','mikiri','boss','clear'])SFX.play(k,{n:8});await new Promise(r=>setTimeout(r,35));n.getFloatTimeDomainData(d);for(const x of d)max=Math.max(max,Math.abs(x));}SFX.mixDestination(a).disconnect(n);return max;})()`);
  assert(peak>0&&peak<1,peak);checks.push({liveMixPeak:peak});
  // Representative new masters, layer 4 boss, and same-route pause/resume.
  await val("MUS.playBattle('glacier',1,'battle')");await proof('battle_glacier@1');
  await val("MUS.playBattle('cave',2,'elite')");await proof('elite_cave');
  await val("MUS.playBattle('overworld',4,'boss')");await proof('battle_overworld@4');
  await val("MUS.pause()");assert(await val("MUS.pos()===null"));await val("MUS.resume()");await wait("MUS.pos()!==null");
  await val("MUS.on=false");assert(await val("!MUS.playing()&&RECORDEDBGM.active===null&&RECORDEDBGM.pending===null&&RECORDEDBGM.memory===0"));
  await val("MUS.on=true;MUS.playBattle('forest',3,'battle');MUS.play('title')");await sleep(500);assert(await val("MUS.cur==='title'&&RECORDEDBGM.active===null&&RECORDEDBGM.pending===null"));
  // HTTP failures fall back safely. This is the padded track, so native media cannot masquerade as exact full-file looping.
  blocked=entries.get('battle_space@2').entry.src;await val("MUS.playBattle('space',2,'battle')");await wait("MUS.cur==='battle_space'&&RECORDEDBGM.pending===null&&RECORDEDBGM.active===null");
  assert(requests.some(v=>v.path===blocked&&v.blocked));blocked=null;
  await go('?dev=1&debug');assert(await val('!MUS.recordedEnabled'));await val("localStorage.removeItem('mahoudama.dev.opt')");await go('?dev=1&debug');assert(await val('MUS.recordedEnabled'));
  const before=requests.length;await sleep(200);assert.equal(requests.length,before);assert.equal(errors.length,0,errors);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,requests,errors},null,2));console.log(JSON.stringify({ok:true,checks,requests:requests.length,out},null,2));
 }finally{if(ws)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,requests,errors},null,2));server.closeAllConnections();server.close();process.exit(1);});
