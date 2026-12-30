'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hard-pressure-proof node tests/hard_pressure.test.js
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
 const B=Bt.B;B.manual=true;B.god=true;if(B.mirrorTrial)require('./mirror_clone_fixture')(Bt,B,C);else{B.state='play';advance(60);}B.warn=[];B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.god=false;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===B.m[0].length-1||y===B.m.length-1?1:0));
 B.p.x=5.5;B.p.y=11.5;B.hp=B.P.maxHp;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;
 const e=kind==='boss'?B.boss:kind==='elite'?B.en.find(q=>q.big):Bt.addEnemy('shot',5.5,5.5);
 assert(e);B.en=[e];e.x=5.5;e.y=5.5;e.born=3;e.spd=0;e.cd=1e6;e.act=null;e.wind=0;e.wvC=0;e.sks=[];e.touch=0;e.spN=99;
 if(B.morph)B.morph.wait=1e6;return [B,e];
}

(async()=>{
 const courses=['forest','cave','desert','glacier','volcano','space','mirror'];
 for(const co of courses)for(const layer of [1,2,3])for(const kind of ['battle','elite','boss']){
   const [B,e]=await init(co,layer,kind,true);advance();assert.equal(B.rw?.length,1,co+' '+layer+' '+kind);const w=B.rw[0];assert(w.pressure||w.space); assert.equal(w.th,.55);assert.equal(w.dmg,w.space?(kind==='battle'?16:28):kind==='battle'?20:27);
   const hp=B.hp;e.cd=0;for(let i=1;i<60;i++){advance();if(i<59){assert(!w.live);assert.equal(B.hp,hp);assert(!e.act);assert(!e.wind);}if(i===30&&co==='forest'&&layer===1&&kind==='battle')capture('01-forest-hard-warning');}
   assert(w.live);assert(e.waveClear>B.t+2);assert(!e.act);assert(!e.wind);
   while(w.r<4.65)advance();if(co==='forest'&&layer===1&&kind==='battle')capture('02-forest-hard-ring');
   B.p.rollCd=0;assert(Bt.roll(0,0));while(!w.hit)advance();assert.equal(B.hp,hp);assert(B.justN>0);Bt.stop();
 }
 // Another caster cannot start a parallel shock-wave; a break cancels the unlaunched wave.
 {const [B,e]=await init('forest',1,'battle',true);const other=Bt.addEnemy('shot',7.5,5.5);other.wvC=0;other.born=3;other.cd=1e6;other.spd=0;advance(30);assert.equal(B.rw.length,1);e.down=B.t+2;advance();assert.equal(B.rw.length,0);Bt.stop();}
 // OW normal/hard untouched by the hard pressure extension, other normal routes unaffected.
 for(const co of [...courses,'overworld'])for(const hard of co==='overworld'?[false,true]:[false]){
  const [B,e]=await init(co,3,'battle',hard);advance(2);assert(!B.rw?.length);assert(!e.hardAim);Bt.stop();
 }
 for(const co of courses){
  const [B,e]=await init(co,3,'battle',true);e.wvC=1e6;e.cd=0;advance();assert(e.wind>0);assert.equal(e.wind,.62);const ang=e.hardAim;assert(Number.isFinite(ang));B.p.x=6.5;advance(20);assert.equal(e.hardAim,ang);assert(!B.eb.length);
  if(co==='forest')capture('03-forest-hard-volley-warning');
  for(let i=0;i<50&&!B.eb.length;i++)advance();const shots=B.eb.slice(0,4);assert.equal(shots.length,4);
  for(let i=0;i<4;i++){const b=shots[i],off=[-.67,-.335,.335,.67][i],d=Math.atan2(Math.sin(Math.atan2(b.vy,b.vx)-ang-off),Math.cos(Math.atan2(b.vy,b.vx)-ang-off));assert(Math.abs(d)<1e-8);if(co==='cave')assert(b.bn>0);if(co==='glacier')assert(b.slow);}
  if(co==='forest'){advance(20);capture('04-forest-hard-volley-live');}
  assert(!Number.isFinite(e.hardAim));Bt.stop();
 }
 console.log('PASS hard-only pressure in 63 layer/course/room combinations; no OW or normal change; full warning, no overlap, cancellation, actual dodge, locked flank vectors, course-native effects.');
})().catch(e=>{console.error(e);process.exitCode=1});
