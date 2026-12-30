'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/boss-wave-proof node tests/boss_wave_tell.test.js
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
async function init(co,layer,hard,soft=true){
 const r=C.newRun(co,14,hard);r.layer=layer;r.balls=[C.mk('fire',2,r)];
 await Bt.start({run:r,node:{type:'boss',r:8},P:C.derive(r),seed:8,big:0,set:{auto:false,soft,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;if(B.mirrorTrial)require('./mirror_clone_fixture')(Bt,B,C);else{B.state='play';advance(60);}B.warn=[];B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.god=false;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 B.p.x=5.5;B.p.y=11.5;B.hp=B.P.maxHp;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;
 const e=B.boss;assert(e&&e.boss);e.x=5.5;e.y=5.5;e.born=3;e.spd=0;e.cd=1e6;e.act=null;e.wvC=0;e.sks=[];e.touch=0;e.spN=99;
 if(B.morph)B.morph.wait=1e6;
 return [B,e];
}
(async()=>{
 let count=0;
 for(const co of ['forest','cave','desert','glacier','volcano','space','mirror','overworld'])for(const layer of [2,3])for(const hard of [false,true]){
  const [B,e]=await init(co,layer,hard);const hp=B.hp;
  // Place the boss and player 6 tiles apart. This passes through the harmless ring first.
  advance();assert(B.rw?.length===1,co+' '+layer);const w=B.rw[0];
  const sand=co==='desert'&&layer===2&&!hard, pressure=hard&&co!=='overworld',forest=co==='forest'&&layer===2&&!hard;
  assert.equal(w.x,5.5);assert.equal(w.y,5.5);assert.equal(w.v,pressure?6.6:sand?6.3:forest?5.8:B.T.wave.v);assert.equal(w.th,.55);assert.equal(w.dmg,pressure?27:sand?23:forest?22:14);if(sand)assert.equal(w.maxR,12);
  const v=w.v,ox=w.x,oy=w.y;
  // Boss movement after preview must not move the recorded source.
  e.x=4.5;e.y=4.5;
  for(let i=1;i<60;i++){
   advance();
   assert.equal(w.x,ox);assert.equal(w.y,oy);assert(Math.abs(w.previewR-(.6+w.age*v))<1e-8);
   if(i<59){assert(!w.live);assert(!w.hit);assert.equal(B.hp,hp);assert(!B.hurtN);}
  }
  assert(w.live);assert.equal(e.wvW,0);assert(Math.abs(w.previewR-w.r-v)<1e-8);
  while(w.r<5.4){advance();assert(!w.hit);assert.equal(B.hp,hp);}
  while(!w.hit)advance();
  assert(B.hp<hp);assert.equal(B.hurtN,1);const after=B.hp;advance(30);assert.equal(B.hp,after);assert.equal(B.hurtN,1);
  Bt.stop();count++;
 }
 // A genuine roll during preview must not trigger just-dodge, invulnerability consumption or shield loss.
 {const [B,e]=await init('forest',2,false);B.p.y=8.5;B.p.shield=true;const hp=B.hp;advance(18);const w=B.rw[0];
  assert(Bt.roll(0,0));advance(10);assert(!w.live);assert.equal(B.hp,hp);assert.equal(B.p.shield,true);assert(!B.p.roll?.dg);assert(!B.justN);assert(!B.hurtN);
  advance(32);assert(w.live);while(w.r<2.30)advance();B.p.rollCd=0;assert(Bt.roll(0,0));advance(12);assert(w.hit);assert(B.justN>0);assert.equal(B.hp,hp);assert.equal(B.p.shield,true);Bt.stop();
 }
 // A break before release cancels both stages. Next wave resumes normally.
 {const [B,e]=await init('forest',2,false);advance(30);assert(B.rw.length===1);e.down=B.t+2;advance();assert(!B.rw.length);assert(!e.wvW);e.down=0;e.wvC=0;advance();assert.equal(B.rw.length,1);assert(!B.rw[0].live);Bt.stop();}
 // Native proof: real original terrain & sprites, both phases on pale/dark stages, cluttered player effects.
 if(native&&out)for(const co of ['forest','mirror','overworld']){
  const [B,e]=await init(co,3,false,false);B.m[9][3]=1;B.m[7][7]=2;advance(27);capture(co+'-01-preview');advance(45);capture(co+'-02-double');
  for(let i=0;i<14;i++)B.fx.push({k:'ring',x:2.5+i%7,y:7.5+Math.floor(i/7)*4,t:0,l:.8,col:'#ffffbd',r:2.5});
  capture(co+'-03-over-fx');advance(45);capture(co+'-04-live');Bt.stop();
 }
 console.log('PASS boss shockwaves: '+count+' live boss fights / eight courses / layers 2–3 / normal & hard; same origin and speed; exact one-second lead; unchanged .55 damage halfwidth; inert preview, dodge only on live, cancel on break; '+(native?'actual art/native canvas':'mock canvas'));
})().catch(e=>{console.error(e);process.exitCode=1});
