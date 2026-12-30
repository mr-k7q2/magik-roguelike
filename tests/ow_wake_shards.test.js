'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/ow-wake-shards-proof node tests/ow_wake_shards.test.js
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
 B.p.x=5.5;B.p.y=8.5;B.p.ldx=1;B.p.ldy=0;B.hp=B.P.maxHp;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;
 const e=layer===4?(B.boss||Bt.addEnemy(B.waves[0][0],5.5,5.5)):Bt.addEnemy('rush',5.5,5.5);
 B.en=[e];B.boss=layer===4?e:null;e.x=5.5;e.y=5.5;e.hp=e.max=1e6;e.frz=1e6;e.touch=0;e.cd=1e6;e.spd=0;e.born=3;e.act=null;e.sks=[];
 if(B.morph)B.morph.wait=1e6;B.owTerrainAt=1e9;B.owWakeAt=0;B.t=8;B.hz=[];B.rw=[];return B;
}
const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
(async()=>{
 for(const layer of [3,4]){
  const B=await init('overworld',layer,false),hp=B.hp;advance();
  const marks=B.hz.filter(h=>!h.mine),h=marks.find(h=>h.art?.kind==='owWakeShards');
  assert(h);assert.equal(marks.filter(q=>q.art?.kind==='owWakeShards').length,1);assert.equal(h.art.angles.length,8);assert.equal(h.dur,layer===4?1:.9);assert(h.warn>=1.2);
  const angles=[...h.art.angles],safe=[];
  for(let x=3;x<=8;x++)for(let y=6;y<=11;y++){const px=x+.5,py=y+.5,d=Math.hypot(px-h.x,py-h.y),a=Math.atan2(py-h.y,px-h.x);if(d<=3&&marks.every(m=>Math.hypot(px-m.x,py-m.y)>m.r+.45)&&angles.every(t=>Math.abs(Math.sin(a-t)*d)>.42||Math.cos(a-t)<0))safe.push([px,py]);}
  assert(safe.length>0,'visible marks leave an unobstructed safe ray gap');B.p.x=safe[0][0];B.p.y=safe[0][1];
  for(let i=0;i<Math.floor(h.warn*60)-3;i++){advance();assert.equal(B.hp,hp);assert(!B.eb.length);assert.deepEqual([...h.art.angles],angles);if(i===30){Bt.draw();if(layer===3)capture('01-fixed-eight-shard-tell');}}
  while(!h.on)advance();assert.equal(B.eb.length,8);assert.equal(B.owWakeShardN,1);
  for(let i=0;i<8;i++)assert(Math.abs(norm(Math.atan2(B.eb[i].vy,B.eb[i].vx)-angles[i]))<1e-8);
  advance(14);Bt.draw();if(layer===3)capture('02-active-floor-shards');assert.equal(B.hp,hp);assert.equal(B.owWakeShardN,1);
  // Triggered by first actual floor activation, not by its harmless warning.
  B.eb=[];for(let i=0;i<20&&!B.owWakeEchoN;i++)advance();
  const echo=B.hz.filter(q=>q.art?.kind==='owWakeEcho');assert(echo.length>=1&&echo.length<=2);assert.equal(B.owWakeEchoN,1);assert(echo.every(q=>q.warn>=1.25&&!q.on));
  const fixed=echo.map(q=>[q.x,q.y]);const escape=[];
  for(let x=2;x<=8;x++)for(let y=3;y<=13;y++){const px=x+.5,py=y+.5;if(Math.hypot(px-B.p.x,py-B.p.y)<=3&&B.hz.every(q=>q.mine||Math.hypot(px-q.x,py-q.y)>q.r+.45))escape.push([px,py]);}
  assert(escape.length);B.p.x=escape[0][0];B.p.y=escape[0][1];const before=B.hp;
  for(let i=0;i<Math.floor(echo[0].warn*60)-3;i++){advance();assert.equal(B.hp,before);assert.deepEqual(echo.map(q=>[q.x,q.y]),fixed);if(i===30&&layer===3)capture('03-delayed-second-tell');}
  while(!echo[0].on)advance();assert(h.dead||!B.hz.includes(h),'first impact has finished before the second');assert.equal(B.hp,before);Bt.draw();Bt.stop();
 }
 for(const [co,layer,hard,r,dur] of [['overworld',2,false,1.25,.76],['overworld',2,true,1.45,.44],['overworld',3,true,1.45,.44],['overworld',4,true,1.6,.52],['forest',3,false,null,null],['overworld',1,false,null,null]]){
  const B=await init(co,layer,hard);advance();if(r!==null){assert(B.hz.some(h=>h.r===r&&h.dur===dur));}else assert(!B.hz.length);assert(!B.hz.some(h=>h.art?.kind==='owWakeShards'));if(hard&&r!==null){advance(85);assert(!B.owWakeEchoAt&&!B.owWakeEchoN);}Bt.stop();
 }
 console.log('PASS normal OW causal wake: early persistent floor, late exact eight-direction projectile tell/release, true safe gap, fixed damage warning and hard/other-course scope.');
})().catch(e=>{console.error(e);process.exitCode=1});
