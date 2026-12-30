'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/magma-vent-proof node tests/volcano_magma_vents.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};cv.addEventListener=noop;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;

const dt=1/60, advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(dt)};
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}

async function init(co,layer,hard){
 const r=C.newRun(co,17,hard);r.layer=layer;r.balls=[C.mk('fire',3,r)];
 await Bt.start({run:r,node:{type:layer===4?'boss':'battle',r:3},P:C.derive(r),seed:17,set:{auto:false,soft:true,shake:false},big:0,onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';advance(30);B.warn=[];B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.god=false;B.st=10;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 B.p.x=5.5;B.p.y=8.5;B.p.ldx=1;B.p.ldy=0;B.p.svx=1;B.p.svy=0;B.hp=B.P.maxHp;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;
 const e=layer===4?(B.boss||Bt.addEnemy(B.waves[0][0],5.5,5.5)):Bt.addEnemy('rush',5.5,5.5);
 B.en=[e];B.boss=layer===4?e:null;e.x=5.5;e.y=5.5;e.hp=e.max=1e6;e.frz=1e6;e.touch=0;e.cd=1e6;e.spd=0;e.born=3;e.act=null;e.sks=[];
 if(B.morph)B.morph.wait=1e6;B.owTerrainAt=1e9;B.owWakeAt=0;B.magmaVentAt=0;B.t=8;B.hz=[];B.rw=[];return B;
}
(async()=>{
 for(const layer of [1,2]){
  const B=await init('volcano',layer,false),hp=B.hp;advance();
  const marks=B.hz.filter(h=>h.art?.kind==='magmaVent');
  assert(marks.length>=1&&marks.length<=(layer===2?3:2));assert(marks.every(h=>h.k==='fire'&&h.warn>=1.35&&h.dur>=1.12&&!h.on));
  const fixed=marks.map(h=>[h.x,h.y]);assert.equal(B.magmaVentN,1);
  const safe=[];for(let x=2;x<=8;x++)for(let y=5;y<=11;y++){const px=x+.5,py=y+.5;if(Math.hypot(px-B.p.x,py-B.p.y)<=3&&marks.every(h=>Math.hypot(px-h.x,py-h.y)>h.r+.35))safe.push([px,py]);}
  assert(safe.length,'nearby safe floor remains');
  for(let i=0;i<Math.floor(marks[0].warn*60)-3;i++){advance();assert.equal(B.hp,hp,'warning harmless');assert.deepEqual(marks.map(h=>[h.x,h.y]),fixed);if(i===30&&layer===2)capture('01-fixed-magma-cracks');}
  B.p.x=safe[0][0];B.p.y=safe[0][1];while(!marks[0].on)advance();assert.equal(B.hp,hp,'reachable unmarked floor safe');advance(10);if(layer===2)capture('02-magma-eruption');
  B.p.x=marks[0].x;B.p.y=marks[0].y;B.p.inv=0;advance();assert(B.hp<hp,'actual hot circle damages while erupting');Bt.draw();Bt.stop();
 }
 for(const [co,layer,hard] of [['volcano',1,true],['volcano',2,true],['volcano',3,false],['desert',1,false],['forest',2,false]]){
  const B=await init(co,layer,hard);advance(100);assert(!B.hz.some(h=>h.art?.kind==='magmaVent'));assert(!B.magmaVentN);Bt.stop();
 }
 console.log('PASS normal volcano stage magma: visible fixed and harmless warning, reachable safe floor, active damage, correct scope.');
})().catch(e=>{console.error(e);process.exitCode=1});
