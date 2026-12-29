'use strict';
// Real UI fusion screen and localStorage path, with stub DOM. No new production test hooks.
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const C=require('../docs/core.js'), D=require('../docs/data.js'), src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8')
.replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
.replace("return {pause, title, map,","return {balls, dexTabs, pause, title, map,");
const mem=new Map(), noop=()=>{}, localStorage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
const boot=()=>{
 const els=new Map(), sounds=[];
 const el=()=>({innerHTML:'',hidden:false,classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,append:noop});
 const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 const ctx={D,C,localStorage,document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:{vol:noop,play:k=>sounds.push(k)},MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};ctx.window=ctx;
 vm.createContext(ctx);vm.runInContext(src,ctx);return {ui:ctx.__g.UI,els,sounds};
};
function run(){const r=C.newRun('forest',1);r.balls=['laser','mirror','split'].map(k=>C.mk(k,3));C.fuse(r,0,1);r.phase='map';return r;}
const k='jackpot_prism', group=u=>u.dexTabs().find(g=>g[0]==='玉')[1].find(g=>g[0]==='合成大成功')[1].find(x=>x.k===k);
{
 let {ui,els,sounds}=boot();ui.run=run();assert(!group(ui).ok);
 ui.balls(noop,[0,1]);assert(!els.get('modal').innerHTML.includes('万華鏡光線'));assert(!els.get('modal').innerHTML.includes('大成功'));
 els.get('fu').onclick();assert(els.get('modal').innerHTML.includes('合成大成功！'));assert(els.get('modal').innerHTML.includes('万華鏡光線'));assert(sounds.includes('jackpot'));
 assert(group(ui).ok);assert.equal(JSON.parse(mem.get('mahoudama.run')).balls[0].j,'prism');assert(JSON.parse(mem.get('mahoudama.meta')).z[k]);
}
{
 const {ui,els,sounds}=boot();assert(group(ui).ok);assert.equal(ui.run.balls[0].j,'prism');
 ui.run=run();ui.balls(noop,[0,1]);assert(els.get('modal').innerHTML.includes('万華鏡光線'));
 els.get('fu').onclick();assert(!els.get('modal').innerHTML.includes('合成大成功！'));assert(!sounds.includes('jackpot'));
}
console.log('OK real fusion UI hidden recipe, discovery animation once, persistent encyclopedia and known preview after reload');

{
 const {ui,els}=boot();const r=C.newRun('forest',7);r.phase='map';r.balls=[C.mk('wave',2),C.mk('wave',3)];ui.run=r;
 ui.balls(noop,[0,1]);assert.match(els.get('modal').innerHTML,/形Ⅱに進化/);assert.match(els.get('modal').innerHTML,/まだ見たことのない玉/);assert(!els.get('modal').innerHTML.includes('evoform_wave_2.webp'));assert.match(els.get('modal').innerHTML,/形を進化させる/);
 els.get('fu').onclick();assert.match(els.get('modal').innerHTML,/形の進化成功/);assert.equal(C.formRank(ui.run.balls[0]),2);
 const saved=JSON.parse(mem.get('mahoudama.run'));assert.equal(saved.balls[0].fr,2);assert(JSON.parse(mem.get('mahoudama.meta')).z.evoform_wave_2);
 const entry=ui.dexTabs().find(g=>g[0]==='玉')[1].find(g=>g[0]==='形の進化')[1].find(x=>x.k==='evoform_wave_2');assert(entry.ok);
 console.log('OK real shape fusion preview, saved rank and encyclopedia');
}

{
 const {ui,els,sounds}=boot();const r=C.newRun('forest',7);r.phase='map';r.balls=[{...C.mk('aura',3),fr:2},C.mk('aura',2)];ui.run=r;
 for(const sel of [[0,1],[1,0]]){ui.balls(noop,sel);assert.match(els.get('modal').innerHTML,/形Ⅲに進化/);assert.match(els.get('modal').innerHTML,/形を進化させる/);assert(!els.get('modal').innerHTML.includes('同じ段階'));}
 els.get('fu').onclick();assert.match(els.get('modal').innerHTML,/形の進化成功/);assert(sounds.includes('evolve'));assert.equal(ui.run.balls.length,1);assert.equal(C.formRank(ui.run.balls[0]),3);
 const saved=JSON.parse(mem.get('mahoudama.run'));assert.equal(saved.balls[0].fr,3);assert(JSON.parse(mem.get('mahoudama.meta')).z.evoform_aura_3);
 assert(ui.dexTabs().find(g=>g[0]==='玉')[1].find(g=>g[0]==='形の進化')[1].find(x=>x.k==='evoform_aura_3').ok);
 console.log('OK aura II + I actual fusion UI both selection orders, rank III discovery and saved result');
}
