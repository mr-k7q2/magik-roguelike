'use strict';
// Real UI title -> first-run tutorial -> course picker; DOM stub isolates navigation from drawing.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js');
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
const noop=()=>{};
function boot(tut=false,soft=false){
 const store=new Map([['mahoudama.meta',JSON.stringify({c:{},tut})],['mahoudama.set',JSON.stringify({soft})]]);
 const els=new Map(),actions=[],loaded=[];let pending=null;
 const el=()=>{let cl=new Set();return {innerHTML:'',hidden:true,style:{},classList:{add:(...ks)=>ks.forEach(k=>cl.add(k)),remove:(...ks)=>ks.forEach(k=>cl.delete(k)),contains:k=>cl.has(k),toggle:noop},append:noop,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[]};};
 const getElementById=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k);};
 const proxy=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 class Img {set src(s){loaded.push(s)}decode(){return Promise.resolve()}}
 const ctx={C,D,Image:Img,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:{vol:noop,play:noop},MUS:proxy(),ADAPT:proxy(),FX:proxy(),RIT:{MIRROR:'c_mirror_sacred',GROUPS:[],start:noop,enter:cb=>{actions.push('enter');pending=cb;}},Battle:{},setTimeout:noop,console};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 return {els,actions,loaded,complete(){const f=pending;pending=null;f()},ui:ctx.__g.UI};
}
// The title guide and first-run guide share tutorial().
for(const firstRun of [false,true]){
 const t=boot(),screen=t.els.get('screen'),modal=t.els.get('modal');
 if(firstRun){t.els.get('nw').onclick();assert(t.loaded.includes(D.assetUrl('tu_wall')));t.complete();assert.match(screen.innerHTML,/コース選択/);}
 else t.els.get('tu').onclick();
 const titles=['移動・回避','射撃','壁を壊す','合成','探索','アイテム'];
 for(let i=0;i<titles.length;i++){
  assert(!modal.hidden);assert(modal.innerHTML.includes('<b>'+titles[i]+'</b>'),modal.innerHTML);
  assert.equal((modal.innerHTML.match(/<i class="/g)||[]).length,6);
  if(i===2){
   for(const part of ['通常の玉が3回','小玉が6回','爆弾なら一撃','金貨やアイテム','外壁など丈夫な壁は壊せない'])assert(modal.innerHTML.includes(part),part);
   assert(modal.innerHTML.includes(D.assetUrl('tu_wall')));
  }
  t.els.get('nx').onclick();
 }
 assert(modal.hidden);assert(t.ui.meta.tut);
 const r=C.newRun('forest',7);r.phase='start';delete r.char;t.ui.run=r;t.ui.resume();
 assert(screen.innerHTML.includes('data-ch="mocha"'));
 assert(screen.innerHTML.includes('壁を壊すとHPが2回復し'));
 assert(!screen.innerHTML.includes('破壊壁'));
}
assert(!D.CHARS.some(c=>c.tr.includes('破壊壁')));
console.log('PASS actual UI title and first-run help, six pages in order, wall art preload, Mocha character selection wording');
