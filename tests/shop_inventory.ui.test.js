'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},mem=new Map(),els=new Map(),goods=new Map();
const el=()=>({innerHTML:'',hidden:true,style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},querySelectorAll:()=>[],querySelector:()=>null,append:noop,addEventListener:noop});
const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
const screen=getElementById('screen'),modal=getElementById('modal');
screen.querySelectorAll=sel=>sel==='.good'?[...screen.innerHTML.matchAll(/<button class="good[^"]*" data-id="([^"]+)"/g)].map(m=>{const n=el();n.dataset.id=m[1];goods.set(m[1],n);return n;}):[];
const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
const ctx={D,C,document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el,body:el()},addEventListener:noop,localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:stub(),MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{active:false},setTimeout:noop,console};ctx.window=ctx;
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8').replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;").replace('return {pause, title, map,','return {shop,pause, title, map,');
vm.createContext(ctx);vm.runInContext(src,ctx);const ui=ctx.__g.UI;
const r=C.newRun('forest',1);r.char='';r.gold=1000;r.balls=['wind','star','moon','fire','ice'].map(k=>C.mk(k,3));r.phase='map';C.enter(r,r.map.flat().find(n=>n.type==='shop').id);
r.st={cs:{ball:[{k:'ball',b:'wave',n:2,r:0},{k:'ball',b:'laser',n:2,r:0},{k:'evo',e:D.EVOS.findIndex(e=>!r.balls.some(b=>b.b===e.a||b.b===e.b)),r:3}],item:[],art:[]},sold:[],healed:false,sale:1};ui.run=r;
ui.shop();goods.get('ball0').onclick();assert(!modal.innerHTML.includes('id="buy" disabled'));getElementById('buy').onclick();
assert.equal(r.balls.length,C.slots(r));const gold=r.gold;assert.equal(gold,960);
assert.match(screen.innerHTML,/class="good r0 poor" data-id="ball1"/);
goods.get('ball1').onclick();assert.match(modal.innerHTML,/id="buy" disabled>玉の枠に空きがない/);assert.equal(r.gold,gold);assert(!r.st.sold.includes('ball1'));
const e=r.st.cs.ball[2];assert(e.e>=0);goods.get('ball2').onclick();assert.match(modal.innerHTML,/id="buy" disabled>玉の枠に空きがない/);
// The actual stale shop-upgrade crash: opening a fixed shelf after fusing away index5.
assert.equal(r.balls[5].lv,1);const growth={};C.recordDamage(growth,C.ballStat(r.balls[5],5),30);for(let v=0;v<3;v++)C.mergeFightStats(r,{win:true,weaponStats:growth});const merged=C.fuse(r,4,5);assert(merged);r.st.cs.ball.push({k:'up',i:5,img:'b_wave',n:1,r:1});ui.shop();
assert.match(screen.innerHTML,/class="good r1 poor" data-id="ball3"/);goods.get('ball3').onclick();assert.match(modal.innerHTML,/id="buy" disabled>強化対象の玉がありません/);
assert.equal(r.gold,gold);assert(!r.st.sold.includes('ball3'));
// Buying a now-capped basic orb or obsolete index is unavailable, not a no-op purchase.
r.balls[0].lv=C.levelCap(r);assert.equal(C.shopBlockReason(r,{k:'ball',b:r.balls[0].b,n:1,r:0}),'玉のレベルが上限');
assert.equal(C.cardInfo(r,r.st.cs.ball[3]).tag,'強化対象の玉がありません');
const reloaded=JSON.parse(mem.get('mahoudama.run'));assert.equal(reloaded.gold,gold);
console.log('PASS real shop purchase: stale new/evolution inventory caps and fused-away upgrade no charge or crash');
