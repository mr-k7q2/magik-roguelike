'use strict';
// Native Chromium/Edge browser, isolated profile. Does not modify installed apps or real saves.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-pwa-scope-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-pwa-scope-'));
const checks=[],errors=[],misses=[];
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.m4a':'audio/mp4','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const f=url.pathname.replace(/^\/magik-roguelike\//,'').replace(/\/$/,'/index.html')||'index.html';
 if(!url.pathname.startsWith('/magik-roguelike/')||!/^[\w./-]+$/.test(f)||f.includes('..')){res.writeHead(404);return res.end();}
 try{const b=fs.readFileSync(path.join(root,f));res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);}
 catch(_){misses.push(f);res.writeHead(404);res.end();}
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async(fn,n=200)=>{for(let i=0;i<n;i++){try{const q=await fn();if(q)return q;}catch(_){}await sleep(100);}throw Error('timed out');};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/magik-roguelike/';
 const child=cp.spawn(edge,['--headless=new','--disable-gpu','--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--no-default-browser-check','--mute-audio','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
 const sockets=[];
 try{
  const port=await until(()=>fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);
  const list=()=>fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json());
  const target=await until(async()=>(await list()).find(x=>x.type==='page'&&x.webSocketDebuggerUrl));
  const connect=async target=>{
   const ws=new WebSocket(target.webSocketDebuggerUrl);sockets.push(ws);await new Promise((ok,no)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',no,{once:true});});
   let id=0,pending=new Map();ws.addEventListener('message',e=>{const x=JSON.parse(e.data);if(pending.has(x.id)){const [yes,no]=pending.get(x.id);pending.delete(x.id);x.error?no(Error(JSON.stringify(x.error))):yes(x.result);}else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.text+':'+(x.params.exceptionDetails.exception?.description||''));});
   const cmd=(method,params={})=>new Promise((yes,no)=>{const n=++id;pending.set(n,[yes,no]);ws.send(JSON.stringify({id:n,method,params}));});
   const val=async expression=>{const q=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(q.exceptionDetails)throw Error(q.exceptionDetails.exception?.description||q.exceptionDetails.text);return q.result.value;};
   await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:393,height:873,deviceScaleFactor:1,mobile:true});
   return {cmd,val};
  };
  const a=await connect(target);
  async function go(conn,suffix,variant){await conn.cmd('Page.navigate',{url:base+suffix});await until(()=>conn.val('!!window.__g && !!document.querySelector("#saveSelect") && location.pathname.endsWith("/'+variant+'/")'));return conn.val('location.href');}
  for(const [suffix,variant] of [['?debug&v=0.37.0','play'],['?dev=1&debug&mirrorfold=1','dev'],['play/?debug','play'],['dev/?debug','dev'],['play/?debug&dev=1','dev'],['dev/?debug&dev=0','dev']]){
   const href=await go(a,suffix,variant);assert.equal(await a.val('document.baseURI'),base);assert.equal(await a.val('!!document.querySelector("#labEntry")'),variant==='dev');
   if(suffix.includes('mirrorfold'))assert(href.includes('mirrorfold=1'));
   const manifestURL=await a.val('document.querySelector("link[rel=manifest]").href');
   assert(manifestURL.startsWith(base+(variant==='dev'?'manifest-dev.webmanifest':'manifest.webmanifest')));
   const live=await a.cmd('Page.getAppManifest');assert.equal(live.url,manifestURL);assert(!(live.errors||[]).some(x=>x.critical),live);
   const m=JSON.parse(live.data);assert.equal(m.id,variant==='dev'?'./?dev=1':'./');assert.equal(m.scope,'./'+variant+'/');
   assert.equal(new URL(m.start_url,manifestURL).href,base+variant+'/'+(variant==='dev'?'?dev=1':''));
   checks.push({href,variant,manifestURL,id:m.id,scope:m.scope,errors:live.errors});
  }
  await go(a,'play/?debug','play');
  await a.val(`(()=>{for(const [p,hp] of [['mahoudama.',51],['mahoudama.dev.',63]]) {const r=__g.C.newRun('cave',222);r.char='yuki';r.balls=[__g.C.mk('ice',3)];r.phase='map';r.hp=hp;localStorage.setItem(p+'run',JSON.stringify(r));localStorage.setItem(p+'meta',JSON.stringify({tut:true,c:{w_forest:1},z:{b_ice:1}}));localStorage.setItem(p+'set',JSON.stringify({soft:true,sound:false,music:false}));}})()`);
  await a.cmd('Page.reload');await until(()=>a.val('window.__g?.UI.run?.hp===51'));
  const newPage=await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'}).then(r=>r.json());
  const b=await connect(newPage);await go(b,'dev/?debug','dev');assert.equal(await b.val('__g.UI.run.hp'),63);assert.equal(await a.val('__g.UI.run.hp'),51);
  checks.push({normalHP:51,devHP:63,simultaneousPages:true});
  assert.equal(errors.length,0,errors);assert.equal(misses.length,0,misses);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,errors,misses},null,2));console.log(JSON.stringify({ok:true,checks},null,2));
 }finally{for(const ws of sockets)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,errors,misses},null,2));server.closeAllConnections();server.close();process.exit(1);});
