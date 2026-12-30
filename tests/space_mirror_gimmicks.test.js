'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/space-mirror-gimmicks-proof node tests/space_mirror_gimmicks.test.js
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
async function init(co,hard=false,depth=1,kind='battle'){
 const r=C.newRun(co,14,hard);r.layer=depth;r.char='';r.balls=[C.mk('fire',2,r)];
 await Bt.start({run:r,node:{type:kind,r:kind==='boss'?8:2},P:C.derive(r),seed:8,big:0,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;if(B.mirrorTrial)require('./mirror_clone_fixture')(Bt,B,C);B.state='play';B.t=B.st=0;B.god=false;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===B.m[0].length-1||y===B.m.length-1?1:0));
 B.warn=[];B.en=[];B.eb=[];B.hz=[];B.rw=[];B.small=[];B.grw=[];B.q=[];B.wT=1e9;B.wave=B.waves.length;B.boss=null;
 B.p.x=3.5;B.p.y=8.5;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;B.p.svx=B.p.svy=0;B.p.roll=null;B.p.rollCd=0;B.hp=B.P.maxHp;
 if(B.morph)B.morph.wait=1e6;
 const e=Bt.addEnemy('rush',8.5,2.5);e.hp=e.max=1e6;e.born=3;e.frz=1e6;e.touch=0;
 return [B,e];
}
const near=(a,b,eps=.01)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
(async()=>{
 for(const hard of [false]){
  const [B,e]=await init('space',hard);B.t=6;const x=B.p.x,y=B.p.y,hp=B.hp,ehp=e.hp;B.shLog={};
  advance();const f=B.smStage;assert(f&&f.kind==='gravity'&&f.sign===1);near(f.x,x+.92);near(f.y,y);
  advance(75);near(B.p.x,x);near(B.p.y,y);assert.equal(B.hp,hp);Bt.draw();assert(B.shLog.warning_patch&&B.shLog.warning_gravity&&B.shLog.fx_clay_spark&&!B.shLog.fx_ring_sheet);if(!hard)capture('space-gravity-preview');
  advance(40);assert(B.p.x>x+.10);assert(B.smGravityMoved>0&&B.smGravityMoved<(hard?.90:.75)*.75);assert.equal(B.hp,hp);assert.equal(e.hp,ehp);if(!hard)capture('space-gravity-active');
  // Roll ignores gravity; no HP or involuntary displacement from the field.
  const px=B.p.x,py=B.p.y,moved=B.smGravityMoved;assert(Bt.roll(0,0));advance(10);near(B.p.x,px);near(B.p.y,py);near(B.smGravityMoved,moved);
  // Input can always oppose the gravity field. Momentum starts already at
  // full speed to measure the maximum actual reduction.
  B.p.roll=null;B.p.inv=0;B.p.svx=-1;B.bot=(_,go)=>go([-1,0]);const startX=B.p.x;advance(12);assert(startX-B.p.x>B.P.spd*.20*.78);assert.equal(B.hp,hp);
  B.bot=null;B.p.svx=B.p.svy=0;B.p.x=x;B.p.y=y;advance(130);assert(!B.smStage);B.smStageNext=0;advance();const q=B.smStage;assert(q&&q.sign===-1);const ay=B.p.y;advance(120);assert(B.p.y<ay-.10);if(!hard)capture('space-repel-active');Bt.stop();
 }
 // HARD-only space fields are centered at the player's exact position
 // during the warning. Both successive fields pull inward: no positional
 // boost forward on spawn, no opposite repulsive movement on the next cast.
 {const [B,e]=await init('space',true);B.t=6;B.p.svx=1;B.bot=(_,go)=>go([1,0]);advance();const f=B.smStage;assert(f&&f.sign===1);near(f.x,B.p.x);near(f.y,B.p.y);B.bot=null;B.p.svx=B.p.svy=0;
  const hp=B.hp;B.p.x=f.x+.90;B.p.y=f.y;advance(75);near(B.p.x,f.x+.90);near(B.p.y,f.y);assert.equal(B.hp,hp);capture('space-hard-centered-preview');
  advance(33);assert(B.p.x<f.x+.80);assert(B.smGravityMoved>0&&B.smGravityMoved<=.90*.60);assert.equal(B.hp,hp);assert.equal(e.hp,1e6);capture('space-hard-inward-active');
  const x=B.p.x,y=B.p.y,moved=B.smGravityMoved;assert(Bt.roll(0,0));advance(10);near(B.p.x,x);near(B.p.y,y);near(B.smGravityMoved,moved);
  B.p.roll=null;B.p.inv=0;B.p.svx=1;B.bot=(_,go)=>go([1,0]);const ox=B.p.x;advance(12);assert(B.p.x-ox>B.P.spd*.20*.78);assert.equal(B.hp,hp);B.bot=null;B.p.svx=B.p.svy=0;
  advance(125);assert(!B.smStage);B.smStageNext=0;advance();assert(B.smStage&&B.smStage.sign===1);near(B.smStage.x,B.p.x);near(B.smStage.y,B.p.y);Bt.stop();
 }
 for(const hard of [false,true]){
  // The blue original is safe even when the reflected tile bursts.
  let [B,e]=await init('mirror',hard);B.t=8;const hp=B.hp;B.shLog={};advance();let f=B.smStage;assert(f&&f.kind==='mirror'&&f.h.art.kind==='stageMirror');near(f.x,11-f.sx);near(f.y,f.sy);assert.equal(f.h.warn,1.85);assert.equal(f.h.dmg,hard?5:4);assert.equal(B.hz.length,1);
  advance(70);assert.equal(B.hp,hp);Bt.draw();assert(B.shLog.warning_patch&&B.shLog.fx_quake_sheet&&B.shLog.fx_clay_spark&&!B.shLog.fx_warn_sheet&&!B.shLog.fx_ring_sheet);if(!hard)capture('mirror-preview');advance(80);assert.equal(B.hp,hp);assert(!B.smStage);Bt.stop();
  // Walking onto the reflected mark gives exactly one small hit after the full warning.
  [B,e]=await init('mirror',hard);B.t=8;const initial=B.hp;advance();f=B.smStage;B.p.x=f.x;B.p.y=f.y;advance(100);assert.equal(B.hp,initial);
  advance(25);assert(B.hp<initial&&initial-B.hp<=8);assert.equal(B.hurtN,1);assert.equal(e.hp,1e6);if(!hard)capture('mirror-active');advance(20);assert.equal(B.hurtN,1);Bt.stop();
  // A wall that matures under the hazard kills its pulse, not the player.
  [B,e]=await init('mirror',hard);B.t=8;advance();f=B.smStage;B.m[Math.floor(f.y)][Math.floor(f.x)]=1;advance();assert(!B.smStage);assert.equal(B.hz.length,0);Bt.stop();
 }
 // Existing warning takes precedence; a truly closed floor has no qualifying
 // escape segment, so no additional field can be scheduled under the player.
 for(const co of ['space','mirror']){
  const [B]=await init(co);B.t=10;B.hz=[{x:B.p.x,y:B.p.y,r:1.2,t:0,warn:3,dur:.2,dmg:7,k:'dark'}];advance();assert(!B.smStage);
  B.hz=[];B.smStageNext=0;B.m=B.m.map((row,y)=>row.map((v,x)=>x===3&&y===8?0:1));advance();assert(!B.smStage);Bt.stop();
 }
 for(const [co,l,kind] of [['forest',1,'battle'],['glacier',3,'battle'],['mirror',3,'boss']]){
  const [B]=await init(co,false,l,kind);B.t=9;advance();assert(!B.smStage);if(co==='mirror')assert(B.morph);Bt.stop();
 }
 console.log('PASS stage gravity pull/repel, full preview, movement/roll/HP, low mirror single hit, safe blue origin, wall and overlapping warning cancellation, existing ??? exclusion, actual draw');
})().catch(e=>{console.error(e);process.exitCode=1});
