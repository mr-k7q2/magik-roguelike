// Deterministic integration test for the title loop. Unlike the browser tests,
// this uses a tiny DOM/Canvas test double, so image readiness, every animation
// tick, cancellation and the soft-motion setting are reproducible.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
global.window = {D:require('../docs/data.js')};
global.devicePixelRatio = 1.5;
global.matchMedia = () => ({matches: false}); window.matchMedia = matchMedia;
global.addEventListener = global.removeEventListener = global.dispatchEvent = () => {};
let now = 0, nextRaf, timers = [], sounds = [], flash = null, readyLater = new Map();
global.performance = {now: () => now};
global.requestAnimationFrame = fn => (nextRaf = fn, 1);
global.cancelAnimationFrame = () => { nextRaf = null; };
global.setTimeout = (fn, ms) => { timers.push({fn, at: now + ms}); };
global.SFX = {play: (name, opt) => sounds.push([name, opt?.n, now])}; window.SFX = SFX;
const runTimers = () => { const due = timers.filter(t => t.at <= now); timers = timers.filter(t => t.at > now); due.forEach(t => t.fn()); };
class El {
  constructor(tag = 'div'){ this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.dataset = {}; this.offsetWidth = 200; this.offsetHeight = 140; this.offsetLeft = 0; this.offsetTop = 0; this.isConnected = true; const c = new Set();
    this.classList = {add: k => c.add(k), remove: k => c.delete(k), contains: k => c.has(k)};
    this.style = {setProperty(k,v){ this[k]=v; }, removeProperty(k){ delete this[k]; }};
    this.attributes = {}; this.draws = [];
  }
  appendChild(el){ el.remove(); el.isConnected = true; el.parentNode=this; this.children.push(el); if(el.id==='wflash') flash=el; return el; }
  remove(){ if(this.parentNode){ this.parentNode.children=this.parentNode.children.filter(x=>x!==this); this.parentNode=null; } this.isConnected=false; if(flash===this)flash=null; }
  replaceWith(el){const p=this.parentNode; if(!p)throw Error('replace disconnected'); const i=p.children.indexOf(this); el.remove(); p.children[i]=el; this.parentNode=null; this.isConnected=false; el.parentNode=p; el.isConnected=true;}
  querySelector(s){if(s==='#cast')return this.children.find(x=>x.id==='cast'); if(s==='img')return this.children.find(x=>x.tagName==='IMG'); return null;}
  querySelectorAll(s){return s==='span[data-g]'?this.children.filter(x=>x.dataset.g):[];}
  getBoundingClientRect(){ return {width:this.offsetWidth,height:this.offsetHeight}; }
  setAttribute(k,v){this.attributes[k]=v;}
  getAttribute(k){return this.attributes[k]||null;}
  addEventListener(){}
  getContext(){
    const cvs=this;
    return new Proxy({}, {get(obj,k){
      if(k==='createRadialGradient')return()=>({addColorStop(){}});
      if(k==='drawImage')return (...args)=>cvs.draws.push(args);
      if(k==='clip')return()=>{cvs.clips=(cvs.clips||0)+1;};
      if(k==='getImageData'||k==='putImageData')throw Error('wind must not warp pixels');
      return typeof obj[k]==='undefined'?()=>{}:obj[k];
    }});
  }
}
class Img extends El {
  constructor(){super('img');this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}
  get src(){return this.attributes.src||'';}
  set src(v){this.attributes.src=v; const n=v.split('?')[0].split('/').pop().replace('.webp',''), w=window.RIT.GROUPS.find(g=>g.wait===n||g.wind===n||g.poses.some(([,p])=>p===n)||n.startsWith(g.id+'_wind_')||n.startsWith(g.id+'_pose')); const mid=w&&(n.startsWith(w.id+'_wind_')||n.startsWith(w.id+'_pose'));this.naturalWidth=w?Math.round(w.size[0]*(mid?.65:1))*(n===w.wind||n.startsWith(w.id+'_wind_')?8:1):448;this.naturalHeight=w?Math.round(w.size[1]*(mid?.65:1)):248;this.complete=true;}
  decode(){ const n=this.src.split('?')[0].split('/').pop().replace('.webp',''); return readyLater.get(n)?.p||Promise.resolve(); }
}
global.Image=Img;
global.document={body:new El('body'),createElement:tag=>tag==='img'?new Img():new El(tag),getElementById:id=>id==='wflash'?flash:null};
require('../docs/ritual.js');
const R=window.RIT;assert.equal(R.TITLE_GATE,'title_nevra_gate');assert.equal(R.INTEGRATED_RIFT,true);
for (const [w,h,x,y] of [[390,844,.735,.223],[360,640,.735,.223],[844,390,.754,.238],[1280,720,.754,.238]]){
 R.setFloor(.735,0);const g=R.geometry(w,h);assert.equal(g.c[0],w*x);assert.equal(g.c[1],h*y*g.groundFit);assert.deepEqual(g.c,g.gate);
 for(const [id,[px,py,k]] of Object.entries(g.groups)){const end=R.flightPoint({x:px*w,y:py*h},{x:g.c[0],y:g.c[1]},1,R.GROUPS.findIndex(q=>q.id===id),w);assert.ok(Math.abs(end.x-g.c[0])<1e-9);assert.ok(Math.abs(end.y-g.c[1])<1e-9);assert.equal(end.opacity,0);}
}R.setFloor(1,0);
const assetDir=path.join(__dirname,'../docs/assets/title-motion-v2');
function setup(soft=false){
  now=0; timers=[]; sounds=[]; flash=null;
  const sc=new El(), box=new El(), cv=new El('canvas'), fg=new El('canvas'); box.id='cast';sc.appendChild(box);sc.appendChild(cv);sc.appendChild(fg);
  cv.offsetWidth=fg.offsetWidth=390;cv.offsetHeight=fg.offsetHeight=844;
  const G=R.geometry(390,844);
  for(const q of R.GROUPS){
    const el=new El('span'), im=new Img(); im.src=R.asset(q.wait);el.dataset.g=q.id;el.dataset.pose=q.wait;
    const [x,y,k]=G.groups[q.id];el.offsetLeft=x*390;el.offsetTop=y*844;el.offsetWidth=Math.round(k*q.size[0]);el.offsetHeight=Math.round(k*q.size[1]);el.appendChild(im);box.appendChild(el);
  }
  R.start(cv,{soft,fg}); for(const el of box.children)R.prepare(el,R.GROUPS.find(q=>q.id===el.dataset.g));
  return {sc,box,cv};
}
function tick(t){now=t;const f=nextRaf;nextRaf=null;if(f)f(now);runTimers();}
function advance(a,b,step=16,onFrame=()=>{}){for(let t=a;t<=b;t+=step){tick(t);onFrame(t);}}
function timingBeforeCatch(el,start,t){return t-start<R.broomArrival(R.GROUPS[0]);}
function visible(el){const im=el.querySelector('img');return el.classList.contains('windy')?!!el.children.find(x=>x.className==='wind')?.draws.length:!!im.naturalWidth;}
(async()=>{
 // No forgotten/placeholder files and no reuse of old cached title paths.
 for(const q of R.GROUPS){
   for(const n of [q.wait,q.wind,...q.poses.map(([,n])=>n),...q.poses.flatMap((_,i)=>[1,2].map(j=>'inbetween/'+q.id+'_pose'+i+'_'+j)),...([1,2].map(j=>'inbetween/'+q.id+'_wind_'+j))])assert.ok(fs.statSync(path.join(assetDir,n+'.webp')).size>1000,n);
   assert.ok(R.asset(q.wait).includes('title-motion-v2/'));
 }
 assert.ok(fs.existsSync(path.join(assetDir,'hero_title_broom.webp')));
 // A delayed wind sheet must not replace the original still with a mid-gust.
 let resolveWind;const pendingWind=new Promise(ok=>resolveWind=ok);
 readyLater.set('c_pair_wait_wind_sheet',{p:pendingWind});
 const initial=setup();await Promise.resolve();advance(16,640);
 const initialPair=initial.box.children[1],windCanvas=initialPair.children.find(x=>x.className==='wind');
 assert.equal(initialPair.classList.contains('windy'),false);
 assert.ok(visible(initialPair));resolveWind();await Promise.resolve();tick(672);
 assert.equal(windCanvas.dataset.frame,'0');assert.equal(windCanvas.dataset.inbetween,'0');
 assert.ok(initialPair.classList.contains('windy'));
 // An audio unlock can restart the atmospheric intro at t=0; character
 // phase remains absolute, rather than jumping back to the initial pose.
 advance(688,980);const oldFrame=windCanvas.dataset.frame;
 R.start(initial.cv,{soft:false});tick(996);
 assert.ok(windCanvas.dataset.frame===oldFrame || windCanvas.dataset.frame===String((+oldFrame+1)%8));
 readyLater.clear();
 const {sc,box,cv}=setup();await Promise.resolve();
 const windSets=box.children.map(()=>new Set()), windMids=box.children.map(()=>new Set());
 advance(16,2368,16,()=>box.children.forEach((e,i)=>{assert.ok(visible(e));const c=e.children.find(x=>x.className==='wind');if(c?.dataset.frame!==undefined){windSets[i].add(+c.dataset.frame);windMids[i].add(+c.dataset.inbetween);}}));
 // Hero uses only the gentle wind samples; pair/trio keep their original eight animated drawings.
 assert.deepEqual([...windSets[0]].sort((a,b)=>a-b),[0,1,7]);
 assert.ok(windSets.slice(1).every(s=>s.size===8),JSON.stringify(windSets.map(s=>[...s]))); assert.deepEqual([...windMids[1]],[0],'pair must never use optical-flow mids'); assert([windMids[0],windMids[2]].every(s=>s.has(0)&&s.has(1)&&s.has(2)),JSON.stringify(windMids.map(s=>[...s])));
 assert.ok(box.children.every(e=>e.classList.contains('windy')));
 const lastDraws=box.children.map(e=>e.children.find(x=>x.className==='wind').draws.at(-1));
 for(let i=0;i<3;i++){const [im,sx,sy,sw,sh,dx,dy,dw,dh]=lastDraws[i],q=R.GROUPS[i];assert((q.authoredOnly?[R.asset(q.wind)]:[R.asset(q.wind),R.asset("inbetween/"+q.id+"_wind_1"),R.asset("inbetween/"+q.id+"_wind_2")]).includes(im.src));assert.equal(sx%sw,0);assert.equal(sy,0);assert.equal(sw,im.naturalWidth/8);assert.equal(sh,im.naturalHeight);
   const c=box.children[i].children.find(x=>x.className==='wind'),fit=q.windFit||[1,0,0];
   assert.equal(dx,fit[1]*c.width/q.size[0]);assert.equal(dy,fit[2]*c.height/q.size[1]);assert.equal(dw,c.width*fit[0]);assert.equal(dh,c.height*fit[0]);}
 assert(R.GROUPS[0].period>2&&R.GROUPS[0].dur>=820);
 assert.equal(R.GROUPS[0].broomReach,R.GROUPS[0].poses.find(([,n])=>n==='hero_title_ground_catch')[0]);
 assert.equal(R.broomArrival(R.GROUPS[0]),350+(770-350)*2/3);
 console.log('OK 主人公の穏やかな3コマを固定アンカーで描画、他の2組は8コマの風を維持（画素変形なし）');
 const midSeen=box.children.map(()=>new Set());
 let done=0;R.enter(()=>done++);R.enter(()=>done+=100);const base=now, poses=box.children.map(()=>[]), cams=[], flashes=[],heroXs=[],heroTilts=[];let separate=false, merged=false,approach=false,waited=false,reached=false;
 advance(base+16,base+1952,16,()=>{
   box.children.forEach((e,i)=>{assert.ok(visible(e),'empty '+e.dataset.g);const ps=poses[i];if(ps.at(-1)!==e.dataset.pose)ps.push(e.dataset.pose);if(e.dataset.frame?.includes("inbetween/"))midSeen[i].add(e.dataset.frame);});
   const hero=box.children[0], broom=hero.children.some(x=>x.className==='broom');
   if(timingBeforeCatch(hero,base,now)) assert(!hero.classList.contains('launched'),'hero cannot launch before grounded catch');
   if(hero.classList.contains('launched')){assert(R.hasCaughtBroom({pose:hero.dataset.pose,frame:hero.dataset.frame}),'hero never launches before grasp');heroXs.push(parseFloat(hero.style.left));heroTilts.push(+hero.style.transform.match(/rotate\(([^)]+)deg\)/)[1]);}
   if(broom){separate=true;const br=hero.children.find(x=>x.className==='broom');if(parseFloat(br.style.left)<-hero.offsetLeft)approach=true;}
   if(box.children[1].classList.contains('launched')&&box.children[2].classList.contains('launched')&&!hero.classList.contains('launched'))waited=true;
   if(R.hasCaughtBroom({pose:hero.dataset.pose,frame:hero.dataset.frame})){assert.equal(broom,false,'duplicate broom');merged=true;}else if(hero.dataset.pose==='hero_title_ground_reach'){assert(broom,'separate broom must approach open hand during reach');reached=true;}
   cams.push(+sc.style['--cam']||1);flashes.push(+(flash?.style.opacity||0));
 });
 for(let i=0;i<3;i++)assert.deepEqual(poses[i],[R.GROUPS[i].wait,...R.GROUPS[i].poses.map(([,n])=>n)]);
 for(let i=0;i<3;i++)assert.equal(midSeen[i].size,R.GROUPS[i].authoredOnly?0:R.GROUPS[i].poses.length*2,JSON.stringify([...midSeen[i]]));
 assert.equal(Object.keys(box.children[1]._pre).filter(x=>x.includes('inbetween/')).length,0,'pair must not preload faulty pose morphs');
 assert.ok(separate&&merged&&approach&&waited&&reached);assert.equal(done,1);
 assert(heroXs.length>45&&heroXs.every((v,i)=>!i||v>=heroXs[i-1]-1e-7),'hero must not recoil left during the flight');
 assert(heroTilts.every(x=>Math.abs(x)<=3.5+1e-9),'hero no excessive rotations');assert.deepEqual(sounds.filter(x=>x[0]==='gateStep').map(x=>x[1]),[3,6,0]);assert.equal(sounds.filter(x=>x[0]==='gateLift').length,1);
 assert.ok(sounds.find(x=>x[0]==='gateFinal')[2]>sounds.filter(x=>x[0]==='gateStep').at(-1)[2]);
 assert.ok(cams.every((v,i)=>v<=2.25&&(!i||v>=cams[i-1])));assert.equal(cams.at(-1),2.25);
 assert.ok(flashes.every((v,i)=>!i||v>=flashes[i-1]));assert.equal(flashes.at(-1),1);
 assert.equal(cv.clips||0,0,'Nevra fissure must not draw mirror ripples');
 const geo=R.geometry(390,844);assert(geo.c[0]>390*.7&&geo.c[1]<844*.3,'right upper sky fissure target');
 for(const e of box.children){assert(Math.abs(parseFloat(e.style.left)-geo.c[0])<.001);assert(Math.abs(parseFloat(e.style.top)-geo.c[1])<.001);assert(+e.style.opacity<.05);}
 console.log('OK 全ての姿を順に表示、箒は一重、二重タップ防止、ネヴラ界の裂け目への連続ズーム2.25倍、光は単調増加、組ごとのSE、1.95秒で入場');
 // Callback deliberately leaves title connected. Its original wait pose and wind must recover.
 tick(base+2368);assert.equal(R.state.go,false);assert.ok(box.children.every((e,i)=>e.dataset.pose===R.GROUPS[i].wait&&e.classList.contains('windy')));
 console.log('OK タイトルが残った場合も元の絵と風に復帰');
 // Slow decode: if a frame isn't ready, keep the previous ready pose rather than
 // blank out, and never turn back to a stale image after its scheduled time.
 let resolve;const p=new Promise(ok=>resolve=ok);readyLater.set('c_pair_turn',{p});
 const slow=setup();await Promise.resolve();advance(16,1200);R.enter(()=>{});const b=now;
 advance(b+16,b+450,16,()=>{assert.ok(slow.box.children.every(visible));});
 assert.equal(slow.box.children[1].dataset.pose,'c_pair_rise');
 tick(b+510);assert.equal(slow.box.children[1].dataset.pose,'c_pair_push');resolve();await Promise.resolve();tick(b+610);assert.equal(slow.box.children[1].dataset.pose,'c_pair_leap');
 readyLater.clear();console.log('OK デコード遅延で無表示にならず、遅れて届いた古い姿を出さない');
 // Slow catch art: the approaching broom remains in the reaching hand until
 // a baked-in broom sprite is actually decoded, even after arrival time.
 let resolveCatch;const waitCatch=new Promise(ok=>resolveCatch=ok);readyLater.set('hero_title_ground_catch',{p:waitCatch});
 const slowCatch=setup();await Promise.resolve();advance(16,1200);R.enter(()=>{});const c0=now,g=R.GROUPS[0];
 advance(c0+16,c0+900,16);
 const h=slowCatch.box.children[0], loose=h.children.find(x=>x.className==='broom');
 assert(loose,'catch loading must not hide separate broom');
 assert(h.dataset.pose==='hero_title_ground_reach');assert.equal(R.hasCaughtBroom({pose:h.dataset.pose,frame:h.dataset.frame}),false);
 const target=R.broomPoint(g,R.broomArrival(g),1,100);
 assert.equal(target.u,1);assert(Math.abs(target.x-g.broomTarget.x)<1e-8);assert.equal(target.w,g.broomTarget.w);assert.equal(target.y,g.broomTarget.y);assert.equal(target.tilt,g.broomTarget.tilt);
 resolveCatch();await Promise.resolve();tick(c0+920);
 assert(R.hasCaughtBroom({pose:h.dataset.pose,frame:h.dataset.frame}));assert(!h.children.some(x=>x.className==='broom'));
 readyLater.clear();
 console.log('OK 箒キャッチの読み込み遅延時も飛来箒を保持、握った画に切り替わったフレームだけで消す');
 // Real page replacement: the old canvas disconnects while the cover is fully opaque.
 const landing=setup();await Promise.resolve();advance(16,416);let landed=0;
 R.enter(()=>{assert.equal(flash?.style.opacity,'1');landing.cv.isConnected=false;landed++;});
 const at=now;advance(at+16,at+1968);assert.equal(landed,1);assert.equal(flash?.style.opacity,'1');
 tick(at+2020);assert.equal(flash?.style.opacity,'0');assert.match(flash?.style.transition,/\.56s/);
 tick(at+2612);assert.equal(flash,null);assert.equal(landed,1);
 // Throttled background/repaint path: fallback must cover before callback, and only once.
 const slowLanding=setup();await Promise.resolve();advance(16,320);let skipped=0;
 R.enter(()=>{assert.equal(flash?.style.opacity,'1');slowLanding.cv.isConnected=false;skipped++;});
 now=2600;runTimers();now=2616;runTimers();assert.equal(skipped,1);
 now=2670;runTimers();assert.equal(flash?.style.opacity,'0');
 now=3280;runTimers();assert.equal(flash,null);assert.equal(skipped,1);
 console.log('OK 裂け目の光で覆った状態で画面を交換、短い連続フェード、描画停止時のフォールバックも一度だけ');
 const reduced=setup(true);await Promise.resolve();advance(16,400);
 assert.ok(reduced.box.children.every(el=>!el.children.some(x=>x.className==='wind')));
 let short=0;R.enter(()=>short++);advance(416,752);assert.equal(short,1);assert.deepEqual(sounds.map(x=>x[0]),['gateLift','gateFinal']);
 console.log('OK 動きを減らす設定は描き下ろし風・飛び込みを停止、0.35秒');
 R.stop();
})().catch(e=>{console.error(e);process.exitCode=1;});
