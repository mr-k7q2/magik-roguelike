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
click('[data-color]','wave');assert(modal.innerHTML.includes('形にした場合')&&modal.innerHTML.includes(D.BALLS.wave.cdesc));assert.equal(JSON.stringify(r),before);
els.get('detailBack').onclick();assert.equal(modal.hidden,true);assert.equal(screen.innerHTML,workshop);assert.equal(screen.scrollTop,210);
click('.room-preview .ball',1);click('.room-preview .ball',1);assert(modal.innerHTML.includes('玉の詳細')&&modal.innerHTML.includes('色：'+D.BALLS.wave.name));els.get('mClose').onclick();
click('[data-color]','ice');click('[data-color]','ice',450);assert.equal(modal.hidden,true,'slow repeated taps should not open');
assert.equal(JSON.stringify(r),before);
ui.balls(noop);click('#modal button.ball',0);assert(modal.innerHTML.includes('もう1つ選択'));click('#modal button.ball',0);assert(modal.innerHTML.includes('玉の詳細'));els.get('detailBack').onclick();assert(modal.innerHTML.includes('もう1つ選択'));
click('#modal button.ball',1);const selected=modal.innerHTML;assert(selected.includes('id="fu"'));
click('#modal button.ball',1,450);click('#modal button.ball',1);assert(modal.innerHTML.includes('玉の詳細'));els.get('detailBack').onclick();assert.equal(modal.innerHTML,selected);
time+=1000;els.get('mixPreview').onclick();time+=100;els.get('mixPreview').onclick();assert(modal.innerHTML.includes('玉の詳細'));els.get('detailBack').onclick();assert.equal(modal.innerHTML,selected);
assert.equal(JSON.stringify(r),before);
console.log('OK actual workshop and fusion selection, re-rendered double tap, preview details, restored selections/scroll, no consume');
