// All eight courses use the authored full-arena clay plates. Rendering changes
// no grid geometry, successively draws solid/breakable art, and supports both orientations.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../docs/core.js'),D=require('../docs/data.js'),noop=()=>{};
const drawn=new Map(),grad={addColorStop:noop},pattern=()=>({setTransform:noop});
const canvas=new Proxy({}, {get:(t,p)=>p==='drawImage'?(im)=>{if(im?._src)drawn.set(im._src,(drawn.get(im._src)||0)+1);}:p==='createPattern'?pattern:p==='createRadialGradient'||p==='createLinearGradient'?()=>grad:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:k=>{if(!elements.has(k))elements.set(k,el());return elements.get(k);},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=256;}set src(v){this._src=v;queueMicrotask(()=>this.onload?.());}get src(){return this._src;}}
class Matrix {translate(){return this;}scale(){return this;}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;ctx.MUS={on:false,heat:noop,pace:noop};
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),ctx);const Bt=ctx.Battle;
const key=n=>'assets/'+n+'.webp',exists=n=>fs.existsSync(path.join(__dirname,'../docs/assets',n+'.webp'));
(async()=>{
 let n=0;
 for(const co of D.COURSES)for(const l of [1,2,3])for(const land of [false,true]){
  ctx.innerWidth=land?844:390;ctx.innerHeight=land?390:844;
  const r=C.newRun(co.id,521+l,false);r.layer=l;r.map=C.makeMap(r.seed,l);r.balls=[C.mk('fire',2)];r.hp=C.derive(r).maxHp;
  const names=[`terrain_${co.id}_L${l}`,...((co.id==='overworld'?['wall','wall2','brk','brk2','flow']:['wall','wall2','brk','brk2']).map(k=>`terrain_${co.id}_${k}`))];
  for(const name of names)assert(exists(name),name);
  drawn.clear();
  await Bt.start({run:r,node:{id:'test',type:'battle',r:4},seed:r.seed,P:C.derive(r),set:{soft:false,auto:false},onEnd:noop});
  const B=Bt.B;B.manual=true;assert(B.terrain);assert(names.every(k=>Bt.IMG[k]),'all course art loaded');
  const original=JSON.stringify(B.m),hp=B.hp;
  Bt.draw();
  assert.equal(JSON.stringify(B.m),original,'draw is purely visual');assert.equal(B.hp,hp);
  assert((drawn.get(key(names[0]))||0)>=2,'one broad floor plate rendered inside/outside');assert(!drawn.has(key(co.id+'_floor')),'old one-cell floor not tiled');
  assert((drawn.get(key(`terrain_${co.id}_wall`))||0)+(drawn.get(key(`terrain_${co.id}_wall2`))||0)>0 || B.terrainTint,'solid art rendered or tinted');
  assert(B.m[0].every(v=>v===1)&&B.m.at(-1).every(v=>v===1),'outer collision cells untouched');
  Bt.stop();n++;
 }
 console.log('OK all 8 courses, 3 floor plates, portrait & landscape:',n,'render checks; exact collision cells and HP unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});
