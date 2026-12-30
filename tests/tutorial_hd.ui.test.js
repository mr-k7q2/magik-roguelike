'use strict';
// Real title tutorial entry + next handlers, source image paths and natural dimensions. DOM stub; not a browser screenshot.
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
const fsPath=require('node:path');
function sizeWebp(name){
 const b=fs.readFileSync(fsPath.resolve(__dirname,'../docs/assets/'+name+'.webp'));
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
 if(b.toString('ascii',12,16)==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
 if(b.toString('ascii',12,16)==='VP8 '){assert.equal(b.readUIntLE(23,3),0x2a019d);return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];}
 throw new Error('Unexpected WebP chunk: '+name);
}
const guide=['tu_move','tu_fire','tu_fuse','tu_map','tu_item','tu_wall'];
for(const n of guide){assert.deepEqual(sizeWebp(n),[1536,1024]);assert(D.assetUrl(n).includes('?v='));}
assert.deepEqual(sizeWebp('ic_bottle'),[192,256]); // preserved gameplay icon
const p=boot(false),modal=p.els.get('modal');p.els.get('tu').onclick();
const observed=[];assert.match(modal.innerHTML,/移動・回避/);assert.match(modal.innerHTML,/<b>画面をすばやく2回タップ<\/b>/);assert.match(modal.innerHTML,/移動中は別の指で2回タップ/);assert.match(modal.innerHTML,/右下の回避ボタン/);assert.match(modal.innerHTML,/回避中は無敵/);assert.match(modal.innerHTML,/ジャスト回避で反撃/);assert.match(modal.innerHTML,/Shift・R・ダブルクリック/);
for(let i=0;i<7&&!modal.hidden;i++){
 const match=modal.innerHTML.match(/<img class="tut" src="([^"]+)" width="1536" height="1024" alt="">/);
 assert(match,modal.innerHTML);const n=match[1].match(/assets\/(tu_\w+)\.webp/)[1];
 assert.equal(match[1],D.assetUrl(n));assert(guide.includes(n));observed.push(n);p.els.get('nx').onclick();
}
assert(modal.hidden);assert(p.ui.meta.tut);
assert.deepEqual(observed.filter(n=>n!=='tu_wall'),guide.slice(0,5));
assert.equal(new Set(observed).size,observed.length);
const f=boot(false);f.els.get('nw').onclick();
for(const n of guide)assert(f.loaded.includes(D.assetUrl(n)),'preloaded '+n);
const css=fs.readFileSync(require.resolve('../docs/style.css'),'utf8');
assert.match(css,/\.tut\{[^}]*width:min\(100%,450px,54dvh\);height:auto;aspect-ratio:3\/2;object-fit:contain/);
for(const [w,h] of [[320,640],[390,844],[412,915],[844,390],[1080,1920]]){
 const box=Math.min(480,w-28),inner=box-40,iw=Math.min(inner,450,.54*h),ih=iw*2/3;
 assert(iw<=inner&&ih<=.36*h+1&&1536/iw>=3.4);
 console.log('layout bounds',w,h,iw.toFixed(1),ih.toFixed(1),'source px per CSS px=',(1536/iw).toFixed(2));
}
console.log('OK actual title -> guide -> all next pages -> close: '+observed.join(', ')+', all six native HD assets and content hashes; first-run preload complete.');
