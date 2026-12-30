'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/entry-spread-proof node tests/entry_spread.test.js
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
async function init(co,layer,kind,hard=false){
 const r=C.newRun(co,14,hard);r.layer=layer;r.balls=[C.mk('fire',2,r)];
 await Bt.start({run:r,node:{type:kind,r:kind==='boss'?8:2},P:C.derive(r),seed:8,big:0,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';advance(60);B.warn=[];B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.god=false;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===B.m[0].length-1||y===B.m.length-1?1:0));
 B.p.x=5.5;B.p.y=11.5;B.hp=B.P.maxHp;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;
 const e=kind==='boss'?B.boss:kind==='elite'?B.en.find(q=>q.big):Bt.addEnemy('shot',5.5,5.5);
 assert(e);B.en=[e];e.x=5.5;e.y=5.5;e.born=3;e.spd=0;e.cd=1e6;e.act=null;e.wind=0;e.wvC=0;e.sks=[];e.touch=0;e.spN=99;
 if(B.morph)B.morph.wait=1e6;return [B,e];
}


(async()=>{
 for(const co of ['forest','cave'])for(const L of [1,2])for(const row of [1,3]){
   const [B,e]=await init(co,L,'battle',false);B.row=row;e.wvC=1e6;e.cd=0;const hp=B.hp;advance();assert.equal(e.wind,.62);const a=e.entryAim;assert(Number.isFinite(a));
   B.p.x+=1;advance(20);assert.equal(e.entryAim,a);assert.equal(B.hp,hp);assert.equal(B.eb.length,0);
   if(co==='cave'&&L===1&&row===1)capture('cave-preview');
   const angles=co==='forest'?[-.64,-.32,0,.32,.64]:[-.40,0,.40];for(let i=0;i<50&&!B.eb.length;i++)advance();assert.equal(B.eb.length,angles.length);
   for(let j=0;j<angles.length;j++){const b=B.eb[j],d=angles[j];assert(Math.abs(Math.atan2(Math.sin(Math.atan2(b.vy,b.vx)-a-d),Math.cos(Math.atan2(b.vy,b.vx)-a-d)))<1e-8);assert.equal(b.dmg,d===0?9:6);assert.equal(b.bn,co==='cave'?(d===0?2:1):0);}
   if(co==='cave'&&L===1&&row===1){advance(20);capture('cave-active');}
   assert(!Number.isFinite(e.entryAim));Bt.stop();
 }
 for(const co of ['forest','cave'])for(const [L,row,hard] of [[1,0,false],[2,0,false],[3,2,false],[1,2,true]]){
  const [B,e]=await init(co,L,'battle',hard);B.row=row;e.cd=0;e.wvC=1e6;advance();assert(!Number.isFinite(e.entryAim));for(let i=0;i<50&&!B.eb.length;i++)advance();assert.equal(B.eb.length,hard?5:1);Bt.stop();
 }
 // First boss learns a mild, infrequent wave, with a full one-second preview.
 for(const co of ['forest','cave'])for(const [L,kind] of [[1,'boss'],[1,'battle'],[2,'battle']]){
  const [B,e]=await init(co,L,kind,false);advance();const w=B.rw[0];assert(w.entry);assert.equal(w.v,5.8);assert.equal(w.dmg,co==='forest'?(kind==='battle'?(L===1?15:18):22):(kind==='battle'?(L===1?10:12):16));assert.equal(w.th,.55);const hp=B.hp;e.cd=0;
  for(let i=1;i<60;i++){advance();if(i<59){assert(!w.live);assert.equal(hp,B.hp);assert(!e.act);}if(i===30&&co==='forest'&&kind==='boss')capture('forest-boss-preview');}
  assert(w.live);assert(e.waveClear>B.t+2);while(w.r<4.65)advance();if(co==='forest'&&kind==='boss')capture('forest-boss-active');
  B.p.rollCd=0;assert(Bt.roll(0,0));while(!w.hit)advance();assert.equal(hp,B.hp);assert(B.justN>0);Bt.stop();
 }
 console.log('PASS normal Forest five-way/Cave three-way casters with exact locked .62s preview, softer flank shots, ricochet, no starting battle/L3/hard changes.');
})().catch(e=>{console.error(e);process.exitCode=1});
