'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/space-skill-proof node tests/space_skill.test.js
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
 for(const [layer,kind,raw] of [[1,'boss',28],[2,'elite',28],[1,'battle',16],[2,'battle',16]])for(const hard of [false,true]){
   const [B,e]=await init('space',layer,kind,hard);const hp=B.hp;
   advance();assert.equal(B.rw.length,1);const w=B.rw[0];assert(w.space);assert.equal(w.dmg,raw);assert.equal(w.th,.55);assert.equal(w.x,5.5);assert.equal(w.y,5.5);
   e.cd=0;
   for(let i=1;i<60;i++){advance();assert.equal(w.x,5.5);assert.equal(w.y,5.5);if(i<59){assert(!w.live);assert.equal(B.hp,hp);assert(!e.act);assert(!e.wind);}if(i===30&&layer===1&&kind==='battle'&&!hard)capture('01-orbit-preview');}
   assert(w.live);assert(e.waveClear>B.t+2);assert(!e.act);assert(!e.wind);
   while(w.r<4.65)advance();if(layer===1&&kind==='battle'&&!hard)capture('02-orbit-live');B.p.rollCd=0;assert(Bt.roll(0,0));while(!w.hit)advance();
   assert.equal(B.hp,hp);assert(B.justN>0);assert(!e.act);assert(!e.wind);
   Bt.stop();
 }
 // A player who ignores the announced wave takes a meaningful hit, not an instant KO from full HP.
 {const [B,e]=await init('space',1,'battle');const hp=B.hp;advance();const w=B.rw[0];while(!w.hit)advance();assert(B.hp>0&&B.hp<hp);assert.equal(B.hurtN,1);assert.equal(B.justN||0,0);Bt.stop();}
 // A second living caster cannot start a concurrent pulse, and stopping the caster during preview cancels it.
 {const [B,e]=await init('space',1,'battle');const other=Bt.addEnemy('shot',7.5,5.5);other.wvC=0;other.born=3;other.cd=1e6;other.spd=0;advance(30);assert.equal(B.rw.length,1);assert.equal(B.rw[0].owner,e);e.down=B.t+2;advance();assert.equal(B.rw.length,0);Bt.stop();}
 // Layer 3 and unrelated courses keep old behavior: no Space-specific pulse or spread.
 for(const [co,layer,kind] of [['space',3,'elite'],['space',3,'battle'],['volcano',1,'boss'],['forest',3,'elite'],['volcano',1,'battle']]){
   const [B,e]=await init(co,layer,kind);advance(3);assert(!B.rw?.length);Bt.stop();
 }
 // Forest-only early tuning: all five locked launch vectors share the existing
 // visible .62-second tell. Cave stays at three, first/third layers and hard retain existing rules.
 for(const [co,layer,kind,raw] of [['forest',1,'battle',15],['forest',2,'battle',18],['forest',1,'boss',22],['forest',2,'boss',22],['forest',2,'elite',22],['cave',1,'battle',10],['cave',2,'battle',12]]){
   const [B,e]=await init(co,layer,kind);const hp=B.hp;advance();assert(B.rw?.length===1);const w=B.rw[0];assert.equal(w.dmg,raw);assert.equal(w.v,5.8);
   for(let i=1;i<59;i++){advance();assert(!w.live);assert.equal(B.hp,hp);}
   advance();assert(w.live);while(w.r<4.65)advance();B.p.rollCd=0;assert(Bt.roll(0,0));while(!w.hit)advance();assert.equal(B.hp,hp);Bt.stop();
 }
 for(const [co,layer,count] of [['forest',1,5],['forest',2,5],['cave',1,3],['forest',3,1]]){
   const [B,e]=await init(co,layer,'battle');e.wvC=1e6;e.cd=0;advance();assert(e.wind>0);const ang=e.entryAim;
   if(count>1){assert(Number.isFinite(ang));assert.equal(e.wind,.62);B.p.x=6.5;advance(20);assert.equal(e.entryAim,ang);assert(!B.eb.length);Bt.draw();}
   for(let i=0;i<50&&!B.eb.length;i++)advance();
   assert.equal(B.eb.length,count);
   if(count>1){const offsets=count===5?[-.64,-.32,0,.32,.64]:[-.4,0,.4];for(let j=0;j<count;j++)assert(Math.abs(Math.atan2(B.eb[j].vy,B.eb[j].vx)-ang-offsets[j])<1e-8);}
   Bt.stop();
 }
 // Three locked launch directions are previewed for .62s and all are actual visible bullets.
 for(const [co,layer,count] of [['space',1,3],['space',2,3],['space',3,1],['volcano',1,1]]){
   const [B,e]=await init(co,layer,'battle');e.wvC=1e6;e.cd=0;advance();assert(e.wind>0);
   const ang=e.spaceAim;if(count===3){assert(Number.isFinite(ang));assert.equal(e.wind,.62);B.p.x=6.5;advance(20);assert.equal(e.spaceAim,ang);assert(!B.eb.length);Bt.draw();if(layer===1)capture('03-volley-preview');assert(e.wind>0);}
   for(let i=0;i<50&&!B.eb.length;i++)advance();
   assert.equal(B.eb.length,count);if(count===3){const [left,mid,right]=B.eb;
     assert(mid.home>0);assert.equal(left.home,0);assert.equal(right.home,0);assert.equal(left.r,.13);assert.equal(mid.r,.16);
     const angle=b=>Math.atan2(b.vy,b.vx);assert(Math.abs(angle(left)-ang+.44)<1e-8);assert(Math.abs(angle(right)-ang-.44)<1e-8);
     assert(!Number.isFinite(e.spaceAim));if(layer===1){advance(23);capture('04-volley-live');}
   }Bt.stop();
 }
 console.log('PASS Space L1/L2 rings and volley: identical warning/hit geometry, no overlapping casts, genuine dodge/counter, one caster at a time, three locked separated launch vectors, normal+hard, no L3 or other-course changes.');
})().catch(e=>{console.error(e);process.exitCode=1});
