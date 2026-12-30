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
 const ctx={C,D,Image:Img,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:{vol:noop,play:noop},MUS:proxy(),ADAPT:proxy(),FX:proxy(),RIT:{TITLE_GATE:'title_nevra_gate',MIRROR:'c_mirror_sacred',GROUPS:[],start:noop,enter:cb=>{actions.push('enter');pending=cb;}},Battle:{},setTimeout:noop,console};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 return {els,actions,loaded,complete(){const f=pending;pending=null;f()},ui:ctx.__g.UI};
}
const first=boot();
const screen=first.els.get('screen'),modal=first.els.get('modal');
assert.match(screen.innerHTML,/title_nevra_gate/);assert(!screen.innerHTML.includes('c_mirror_sacred'));
first.els.get('nw').onclick();first.els.get('nw').onclick();
assert.equal(first.actions.length,1);assert(screen.classList.contains('busy'));assert(first.loaded.includes(D.assetUrl('tu_move')));
first.complete();assert.match(screen.innerHTML,/class="page entry-arrive"/);assert.match(screen.innerHTML,/コース選択/);
assert(!screen.classList.contains('busy'));assert(!modal.hidden);assert.match(modal.innerHTML,/遊び方/);
assert.match(modal.innerHTML,/移動・回避/);assert.match(modal.innerHTML,/<b>画面をすばやく2回タップ<\/b>/);
for(let i=0;i<6;i++){assert(!modal.hidden);first.els.get('nx').onclick();}
assert(modal.hidden);assert.match(screen.innerHTML,/コース選択/);assert(first.ui.meta.tut);
const normal=boot(true);normal.els.get('nw').onclick();normal.complete();assert.match(normal.els.get('screen').innerHTML,/コース選択/);assert(normal.els.get('modal').hidden);
const reduced=boot(true,true);reduced.els.get('nw').onclick();reduced.complete();assert.match(reduced.els.get('screen').innerHTML,/entry-arrive entry-soft/);
console.log('OK 1回目の遊び方はコース選択上で表示、2度押し抑止、先読み、演出軽減、再開後は通常の選択へ');
