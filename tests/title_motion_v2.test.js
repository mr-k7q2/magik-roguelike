// Deterministic integration test for the title loop. Unlike the browser tests,
// this uses a tiny DOM/Canvas test double, so image readiness, every animation
// tick, cancellation and the soft-motion setting are reproducible.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
global.window = {};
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
      if(k==='getImageData'||k==='putImageData')throw Error('wind must not warp pixels');
      return typeof obj[k]==='undefined'?()=>{}:obj[k];
    }});
  }
}
class Img extends El {
  constructor(){super('img');this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}
  get src(){return this.attributes.src||'';}
  set src(v){this.attributes.src=v; const n=v.split('/').pop().replace('.webp',''), w=window.RIT.GROUPS.find(g=>g.wait===n||g.wind===n||g.poses.some(([,p])=>p===n)||n.startsWith(g.id+'_wind_')||n.startsWith(g.id+'_pose')); const mid=w&&(n.startsWith(w.id+'_wind_')||n.startsWith(w.id+'_pose'));this.naturalWidth=w?Math.round(w.size[0]*(mid?.65:1))*(n===w.wind||n.startsWith(w.id+'_wind_')?8:1):448;this.naturalHeight=w?Math.round(w.size[1]*(mid?.65:1)):248;this.complete=true;}
  decode(){ const n=this.src.split('/').pop().replace('.webp',''); return readyLater.get(n)?.p||Promise.resolve(); }
}
global.Image=Img;
global.document={body:new El('body'),createElement:tag=>tag==='img'?new Img():new El(tag),getElementById:id=>id==='wflash'?flash:null};
require('../docs/ritual.js');
const R=window.RIT, assetDir=path.join(__dirname,'../docs/assets/title-motion-v2');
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
 const {sc,box}=setup();await Promise.resolve();
 const windSets=box.children.map(()=>new Set()), windMids=box.children.map(()=>new Set());
 advance(16,2368,16,()=>box.children.forEach((e,i)=>{assert.ok(visible(e));const c=e.children.find(x=>x.className==='wind');if(c?.dataset.frame!==undefined){windSets[i].add(+c.dataset.frame);windMids[i].add(+c.dataset.inbetween);}}));
 // Hero uses only the gentle wind samples; pair/trio keep their original eight animated drawings.
 assert.deepEqual([...windSets[0]].sort((a,b)=>a-b),[0,1,7]);
 assert.ok(windSets.slice(1).every(s=>s.size===8),JSON.stringify(windSets.map(s=>[...s]))); assert(windMids.every(s=>s.has(0)&&s.has(1)&&s.has(2)),JSON.stringify(windMids.map(s=>[...s])));
 assert.ok(box.children.every(e=>e.classList.contains('windy')));
 const lastDraws=box.children.map(e=>e.children.find(x=>x.className==='wind').draws.at(-1));
 for(let i=0;i<3;i++){const [im,sx,sy,sw,sh,dx,dy,dw,dh]=lastDraws[i],q=R.GROUPS[i];assert([R.asset(q.wind),R.asset("inbetween/"+q.id+"_wind_1"),R.asset("inbetween/"+q.id+"_wind_2")].includes(im.src));assert.equal(sx%sw,0);assert.equal(sy,0);assert.equal(sw,im.naturalWidth/8);assert.equal(sh,im.naturalHeight);
   const c=box.children[i].children.find(x=>x.className==='wind'),fit=q.windFit||[1,0,0];
   assert.equal(dx,fit[1]*c.width/q.size[0]);assert.equal(dy,fit[2]*c.height/q.size[1]);assert.equal(dw,c.width*fit[0]);assert.equal(dh,c.height*fit[0]);}
 assert(R.GROUPS[0].period>2&&R.GROUPS[0].dur>=820);
 assert.equal(R.GROUPS[0].broomReach,R.GROUPS[0].poses.find(([,n])=>n==='hero_title_ground_catch')[0]);
 assert.equal(R.broomArrival(R.GROUPS[0]),350+(770-350)*2/3);
 console.log('OK 主人公の穏やかな3コマを固定アンカーで描画、他の2組は8コマの風を維持（画素変形なし）');
 // Start now preserves the waiting silhouettes, size, floor anchors and actual wind.
 for(const e of box.children)assert.deepEqual(Object.keys(e._pre),[R.GROUPS.find(q=>q.id===e.dataset.g).wait]);
 const positions=box.children.map(e=>[e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight,e.querySelector('img').src]);
 const oldDraws=box.children.map(e=>e.children.find(x=>x.className==='wind').draws.length);
 let done=0;R.enter(()=>done++);R.enter(()=>done+=100);const base=now,flashes=[];
 advance(base+16,base+432,16,()=>{
   box.children.forEach((e,i)=>{
     assert.ok(visible(e),'empty '+e.dataset.g);assert.equal(e.dataset.pose,R.GROUPS[i].wait);
     assert(!e.classList.contains('launched'));assert(!e.children.some(x=>x.className==='broom'));
     assert.deepEqual([e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight,e.querySelector('img').src],positions[i]);
     assert.equal(e.style.left,undefined);assert.equal(e.style.top,undefined);assert.equal(e.style.transform,undefined);assert.equal(e.style.opacity,undefined);
   });
   assert(!box.classList.contains('diving'));
   assert.equal(sc.style['--cam'],undefined);assert.equal(sc.style['--rush'],undefined);assert.equal(sc.style['--suck'],undefined);
   flashes.push(+(flash?.style.opacity||0));
 });
 assert.equal(done,1);assert.ok(box.children.some((e,i)=>e.children.find(x=>x.className==='wind').draws.length>oldDraws[i]));
 assert.ok(flashes.every((v,i)=>!i||v>=flashes[i-1]));assert.equal(flashes.at(-1),1);
 assert(!sounds.some(x=>['gateLift','gateStep','gateFinal'].includes(x[0])));
 console.log('OK 地上の全員・位置・風を維持し、鏡への飛行/箒/ズーム/門SEなし。均一フェード、二重タップ防止');
 // Callback deliberately leaves title connected: layout resumes without reloading or moving the cast.
 advance(base+448,base+896,16);assert.equal(R.state.go,false);assert.ok(box.children.every((e,i)=>e.dataset.pose===R.GROUPS[i].wait&&e.classList.contains('windy')));assert.equal(done,1);
 // Slow wind decode during the transition retains the grounded still, then starts at frame zero.
 let resolve;const p=new Promise(ok=>resolve=ok);readyLater.set('c_pair_wait_wind_sheet',{p});
 const slow=setup();await Promise.resolve();advance(16,320);const pair=slow.box.children[1];assert(!pair.classList.contains('windy'));
 R.enter(()=>{});const atSlow=now;advance(atSlow+16,atSlow+144,16,()=>assert.ok(slow.box.children.every(visible)));
 resolve();await Promise.resolve();tick(atSlow+160);assert.equal(pair.children.find(x=>x.className==='wind').dataset.frame,'0');assert.equal(pair.dataset.pose,'c_pair_wait');readyLater.clear();
 // Real page replacement: old canvas disconnects while the neutral cover is fully opaque.
 const landing=setup();await Promise.resolve();advance(16,416);let landed=0;
 R.enter(()=>{assert.equal(flash?.style.opacity,'1');landing.cv.isConnected=false;landed++;});
 const at=now;advance(at+16,at+432);assert.equal(landed,1);assert.equal(flash?.style.opacity,'1');
 tick(at+480);assert.equal(flash?.style.opacity,'0');assert.match(flash?.style.transition,/\.32s/);
 tick(at+832);assert.equal(flash,null);assert.equal(landed,1);
 // Throttled background/repaint path: fallback covers before callback, once only.
 const slowLanding=setup();await Promise.resolve();advance(16,320);let skipped=0;
 R.enter(()=>{assert.equal(flash?.style.opacity,'1');slowLanding.cv.isConnected=false;skipped++;});
 now=1200;runTimers();now=1216;runTimers();assert.equal(skipped,1);
 now=1250;runTimers();assert.equal(flash?.style.opacity,'0');
 now=1610;runTimers();assert.equal(flash,null);assert.equal(skipped,1);
 console.log('OK 画面交換中も均一色で覆い、短いフェードで開く。描画停止時のフォールバックは一度だけ');
 const reduced=setup(true);await Promise.resolve();advance(16,400);assert.ok(reduced.box.children.every(el=>!el.children.some(x=>x.className==='wind')));
 let short=0;R.enter(()=>short++);advance(416,544);assert.equal(short,1);assert.equal(flash,null);assert(!sounds.some(x=>['gateLift','gateStep','gateFinal'].includes(x[0])));
 console.log('OK 動きを減らす設定は風の静止・120msの切替、門SEなし');
 // Swappable future asset accepts the existing anchor and never changes geometry.
 const vm=require('node:vm'),code=fs.readFileSync(require.resolve('../docs/ritual.js'),'utf8'),ctx={window:{D:{ASSET_REVISIONS:{title_nevra_gate:'test'}}}};vm.runInNewContext(code,ctx);
 assert.equal(R.TITLE_GATE,'c_mirror_sacred');assert.equal(ctx.window.RIT.TITLE_GATE,'title_nevra_gate');
 for(const q of R.GROUPS)assert.deepEqual(JSON.parse(JSON.stringify(ctx.window.RIT.geometry(390,844).groups[q.id])),R.geometry(390,844).groups[q.id]);
 console.log('OK 新ネヴラ門の素材IDを登録すると同じ位置/倍率で切替可能');
 R.stop();
})().catch(e=>{console.error(e);process.exitCode=1;});
