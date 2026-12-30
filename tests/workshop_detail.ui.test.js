'use strict';
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js');
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8')
.replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
.replace("return {pause, title, map,","return {workshop,balls,pause, title, map,");
const noop=()=>{}, mem=new Map(), els=new Map(), listeners=new Map(), box={scrollTop:0};
const el=()=>({innerHTML:'',hidden:false,scrollTop:0,classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,append:noop,querySelector:()=>box});
const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
const doc={getElementById,addEventListener:noop,createElement:el,querySelectorAll:s=>{
 const html=getElementById(s.includes('#modal')?'modal':'screen').innerHTML;
 const entries=s==='[data-color]'?[...html.matchAll(/data-color="([^"]+)"/g)].map(m=>({color:m[1]})):
 s==='[data-at]'?[...html.matchAll(/data-at="([^"]+)"/g)].map(m=>({at:m[1]})):
 s==='.room-preview .ball'?(html.includes('room-preview')?[{},{}]:[]):
 s==='.balls:not(.room-preview) .ball'||s==='#modal button.ball'?[{},{}]:[];
 const nodes=entries.map((dataset,i)=>({dataset, addEventListener:(kind,fn)=>listeners.set(s+':'+(dataset.color||dataset.at||i),fn)}));return nodes;
}};
let time=0;class Clock extends Date{static now(){return time;}}
const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
const ctx={D,C,Date:Clock,localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},document:doc,addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:stub(),MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(src,ctx);
const ui=ctx.__g.UI, screen=getElementById('screen'),modal=getElementById('modal');
const r=C.newRun('forest',1);r.balls=[C.mk('fire',3),C.mk('wave',3)];r.phase='map';const n=r.map.flat().find(q=>q.type==='workshop'); C.enter(r,n.id);ui.run=r;
ui.meta.z.b_ice=1;
const before=JSON.stringify(r);
const click=(s,k,dt=80)=>{time+=dt; const f=listeners.get(s+':'+k);assert(f,s+':'+k);f();};
ui.workshop();screen.scrollTop=210;click('.balls:not(.room-preview) .ball',0);
assert(screen.innerHTML.includes('加工する色'));assert.equal(screen.scrollTop,210);assert(screen.innerHTML.includes('data-color="ice"'));assert(screen.innerHTML.includes('data-color="wave"'));assert(!screen.innerHTML.includes('data-color="mirror"'));assert(!screen.innerHTML.includes('data-color="egg"'));assert(!screen.innerHTML.includes('data-color="virus"'));assert(!screen.innerHTML.includes('data-color="seal"'));assert(!screen.innerHTML.includes('data-color="comet"'));assert(!C.workshopPreview(r.balls[0],1,'mirror',r,C.workshopKnown(r,ui.meta)));
click('[data-color]','wave');assert(screen.innerHTML.includes('加工前 → 加工後'));assert(!modal.innerHTML);
const workshop=screen.innerHTML;
assert(workshop.includes('形にした場合')&&workshop.replace(/<br>/g,'').includes(D.BALLS.wave.cdesc));
assert(workshop.includes('detail-trigger')&&workshop.includes('detail-content'));
assert.equal(JSON.stringify(r),before);
ui.balls(noop);box.scrollTop=245;click('#modal button.ball',0);assert.equal(box.scrollTop,245);assert(modal.innerHTML.includes('もう1つ選ぶ'));
click('#modal button.ball',1);const selected=modal.innerHTML;assert(selected.includes('id="fu"'));
assert(selected.includes('id="mixPreview"'));assert(selected.includes('detail-trigger'));
assert(selected.includes('fusion-mix'));assert(selected.includes('fusion-grid'));
click('#modal button.ball',1);assert(modal.innerHTML.includes('もう1つ選ぶ'));
click('#modal button.ball',1);assert.equal(modal.innerHTML,selected);
assert.equal(JSON.stringify(r),before);
// Existing color and spare slot must be separately actionable.
r.balls[0]={...C.mk('fire',3),c:'ice',growthXP:123};ui.workshop();click('.balls:not(.room-preview) .ball',0);assert(screen.innerHTML.includes('氷を交換'));assert(screen.innerHTML.includes('色を追加'));click('[data-at]','2');click('[data-color]','wave');assert(screen.innerHTML.includes('加工前 → 加工後'));assert.equal(r.balls[0].growthXP,123);
const aura={...C.mk('aura',3),c:'mirror'};assert(C.ballDesc(aura).includes('最大3発'));assert(!C.ballDesc(aura).includes('敵弾は防がない'));assert(C.ballDesc(C.mk('aura',3)).includes('敵弾は防がない'));assert(C.ballDesc(aura).includes('攻撃の有効範囲に触れた敵弾を消す'));assert(C.colDesc('mirror',C.mk('fire',3)).includes('接触した敵弾を消す'));
console.log('OK actual workshop and fusion selection, independent popup buttons and inert templates, no consume');
// Curse reversal and catalyst must appear in the actual preview, not only after fusion.
r.char='curse';r.curses=['shackle'];r.fuseUp=1;r.balls=[C.mk('fire',3),C.mk('wave',3)];
ui.balls(noop);click('#modal button.ball',0);click('#modal button.ball',1);
const preview=modal.innerHTML.match(/id="mixPreview"[^]*?<\/div>/)[0];assert.match(preview,/Lv5/);
const copy=JSON.parse(JSON.stringify(r)),plan=C.fusionPreview(r,r.balls[0],r.balls[1]);assert.equal(plan.orb.lv,5);assert.deepEqual(C.fuse(copy,0,1),plan.orb);assert.equal(copy.fuseUp,0);assert.equal(r.fuseUp,1);
// Direct evolution card must identify the actual replaced item and inherited level.
r.balls=[C.mk('bomb',3),C.mk('fire',5)];const idx=D.EVOS.findIndex(e=>e.a==='fire'&&e.b==='bomb'),ev={k:'evo',e:idx,r:3};
assert.match(C.cardInfo(r,ev).tag,/炎玉 Lv5 → 進化 Lv5/);C.apply(r,ev,{});assert.equal(r.balls.length,2);assert.equal(r.balls[1].e,idx);assert.equal(r.balls[1].lv,5);
console.log('PASS exact fusion preview and direct evolution replacement level');
