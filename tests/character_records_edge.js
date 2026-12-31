'use strict';
// Real browser (headless isolated local profile), no user saved game or remote requests.
// Run: node tests/character_records_edge.js [absolute docs dir] [output JSON file]
// On Windows, install Edge as usual; elsewhere set CHROME_BIN to Chromium executable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),out=path.resolve(process.argv[3]||path.join(os.tmpdir(),'little-hexes-character-records-edge-proof.json'));
const edge=process.env.CHROME_BIN||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'/usr/bin/chromium');
const checks=[],errors=[],misses=[],profile=fs.mkdtempSync(path.join(os.tmpdir(),'little-hexes-records-edge-'));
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
  await go('?debug');
  // This browser has an isolated temporary profile. Test-only fixture data, no real save touched.
  await val(`(()=>{const m={c:{charrecord_hero:60,record_hit:5000,record_streak:50,record_combo_dps:1000},perks:[],tut:true,characterRecords:{hero:{battles:7,wins:6,kills:60,taken:99,noDamage:50,maxCombo:320,maxComboDamage:7800,maxComboDps:1200.5,completedRuns:3,maxRunKills:51,maxRunDamage:54321,weapons:{}}}};
    const a=__g.C.ballStat(__g.C.mk('ice',2));m.characterRecords.hero.weapons[a.key]={name:a.name,img:a.img,max:5000,battle:9876,run:25432};
    for(let i=0;i<21;i++){const a=__g.C.ballStat(__g.C.mk(__g.D.ELS[i],1));m.characterRecords.hero.weapons[a.key]={name:a.name,img:a.img,max:2000-i,battle:3000+i,run:10000+i};}
    const top=__g.C.ballStat(__g.C.mk('fire',2));m.characterRecords.hero.weapons[top.key]={name:top.name,img:top.img,max:5000,battle:9876,run:25432};
    localStorage.setItem('mahoudama.meta',JSON.stringify(m));localStorage.setItem('mahoudama.set',JSON.stringify({sound:false,music:false,soft:true}));})()`);
  await go('?debug');
  async function capture(name){const png=(await cmd('Page.captureScreenshot',{format:'png'})).data;fs.writeFileSync(path.join(path.dirname(out),name+'.png'),Buffer.from(png,'base64'));}
  // Actual title's dex button id is stable; find by visible caption if old HTML differs.
  await val(`(()=>{const d=document.querySelector('#zu')||[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='図鑑');if(!d)throw Error('dex entry not found');d.click();})()`);
  await wait('[...document.querySelectorAll(".tabs button")].some(e=>e.textContent==="戦績")');
  await val('[...document.querySelectorAll(".tabs button")].find(e=>e.textContent==="戦績").click()');
  await wait('!!document.querySelector(".character-records")');
  for(const [w,h] of [[393,873],[360,740]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});
    const summary=await val(`(()=>{const e=document.querySelector('.character-records'),s=document.querySelector('#screen');return {text:e.innerText,width:e.getBoundingClientRect().width,scroll:e.scrollWidth,screenWidth:s.clientWidth,screenScroll:s.scrollWidth,chars:[...document.querySelector('#recordChar').options].map(o=>o.value)}})()`);
    assert(summary.width<=w&&summary.scroll<=summary.width+2&&summary.screenScroll<=summary.screenWidth+2,summary);
    assert(summary.text.includes('累計撃破')&&summary.text.includes('1,200')&&summary.text.includes('5,000')&&summary.text.includes('54,321')&&summary.text.includes('25,432')&&summary.text.includes('1ランの最高撃破'),summary.text);
    assert(!summary.chars.includes('ion')&&!summary.chars.includes('curse'));await capture('character-record-'+w);
    await val('document.querySelector("#recordWeapons").click()');await wait('!!document.querySelector(".record-weapons")');
    assert.equal(await val('document.querySelectorAll(".record-weapon").length'),10);
    const page1=await val('document.querySelector(".record-page-buttons").innerText');
    assert(page1.includes('1 / 3'));await capture('character-weapons-'+w);
    await val('document.querySelector("#recordNext").click()');assert((await val('document.querySelector(".record-page-buttons").innerText')).includes('2 / 3'));
    await val('document.querySelector("#recordNext").click()');assert((await val('document.querySelector(".record-page-buttons").innerText')).includes('3 / 3'));
    assert.equal(await val('document.querySelector("#recordNext").disabled'),true);
    await val('(()=>{const e=document.querySelector("#recordSort");e.value="battle";e.dispatchEvent(new Event("change"));})()');assert((await val('document.querySelector(".record-page-buttons").innerText')).includes('1 / 3'));
    await val('(()=>{const e=document.querySelector("#recordSort");e.value="run";e.dispatchEvent(new Event("change"));})()');assert((await val('document.querySelector(".record-weapon").innerText')).includes('25,432'));await capture('character-run-weapons-'+w);
    await val('document.querySelector("#mClose").click()');
    await val('document.querySelector("#recordHow").click()');assert((await val('document.querySelector(".record-rules").innerText')).includes('1秒以上'));await val('document.querySelector("#mClose").click()');
    await val('(()=>{const e=document.querySelector("#recordChar");e.value="yuki";e.dispatchEvent(new Event("change"));})()');assert((await val('document.querySelector(".character-records").innerText')).includes('記録はこれから'));
    await val('(()=>{const e=document.querySelector("#recordChar");e.value="hero";e.dispatchEvent(new Event("change"));})()');
    checks.push({viewport:[w,h],summary,pagination:true,explanation:true,lockedHidden:true});
  }
  await val('document.querySelector("#bk").click()');await wait('!!document.querySelector("#ac")');
  await val('document.querySelector("#ac").click()');await wait('!!document.querySelector("#achGroup")');
  assert(await val('!!document.querySelector("[data-perk=record_hit]") && !!document.querySelector("[data-perk=record_combo_dps]") && !!document.querySelector("[data-perk=charrecord_hero]")'));
  assert.equal(await val('!!document.querySelector("[data-perk=charrecord_ion_young]")'),false);
  checks.push({achievementCards:true});
  assert.equal(errors.length,0,errors);assert.equal(misses.filter(x=>x!=='favicon.ico').length,0,misses);
  fs.writeFileSync(out,JSON.stringify({ok:true,checks,errors,misses},null,2));console.log(JSON.stringify({ok:true,checks,errors,misses,out},null,2));
 }finally{if(ws)ws.close();child.kill();server.closeAllConnections();server.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);fs.writeFileSync(out,JSON.stringify({ok:false,error:String(e),checks,errors,misses},null,2));server.closeAllConnections();server.close();process.exit(1);});
