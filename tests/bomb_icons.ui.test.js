'use strict';
// Actual encyclopedia rendering, preserving distinct bomb discovery keys and art.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js'),src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8')
.replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
.replace("return {pause, title, map,","return {dexTabs, pause, title, map,");
const els=new Map(),mem=new Map(),noop=()=>{},el=()=>({innerHTML:'',hidden:false,classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,append:noop,querySelectorAll:()=>[]});
const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
const ctx={D,C,document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:{vol:noop,play:noop},MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../docs/chant.js'),'utf8'),ctx);vm.runInContext(src,ctx);
const ui=ctx.__g.UI,tabs=ui.dexTabs(),ids=groups=>Array.from(groups.flatMap(g=>g[1]).map(x=>x.k));

const i=tabs.findIndex(t=>t[0]==='アーティファクト'), bombs=tabs[i][1].find(g=>g[0]==='爆弾')[1];
assert.equal(bombs.length,Object.keys(D.BOMBS).length);
assert.equal(new Set(bombs.map(b=>b.im)).size,bombs.length);
for(const [k,b] of Object.entries(D.BOMBS)){
 const id='bo_'+k,row=bombs.find(x=>x.k===id);
 assert(row&&row.im===id&&row.n===b.name&&row.t.includes(b.desc));
}
ui.meta.z=Object.fromEntries(Object.keys(D.BOMBS).map(k=>['bo_'+k,1]));
ui.dex(i);const html=els.get('screen').innerHTML;
for(const k of Object.keys(D.BOMBS)){
 const id='bo_'+k;
 assert(html.includes('data-k="'+id+'"'),id+' is openable');
 assert(html.includes(D.assetUrl(id)),id+' is shown in the actual encyclopedia');
}
console.log('OK all 14 dedicated and distinct bomb pictures rendered by encyclopedia UI');
