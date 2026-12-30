'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hole-proof node tests/black_hole_visual.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;




const step=n=>{for(let i=0;i<n;i++)Bt.tick(1/60);};
const fresh=async(opts={})=>{const run=C.newRun('forest',19);Object.assign(run,{balls:[C.mk('fire',3)],items:[],hp:20},opts);await Bt.start({run,node:{type:'battle',r:0},P:C.derive(run),seed:8,combatSeed:44,set:{auto:false,soft:true,shake:false},onEnd:noop});const B=Bt.B;B.state='play';B.st=10;B.t=2;B.god=true;B.en=[];B.warn=[];B.wave=B.waves.length;B.small=[];B.wT=1e9;B.m=B.m.map((r,y)=>r.map((v,x)=>x===0||y===0||x===r.length-1||y===B.m.length-1?1:0));B.p.x=5.5;B.p.y=10.5;B.p.inv=0;B.aim=-Math.PI/2;return B;};
const enemy=(x,y,hp=1e6)=>{const e=Bt.addEnemy('rush',x,y);e.frz=999;e.hp=e.max=hp;return e;};

(async()=>{
 for(const kind of ['seed','fire','laser']){
   const B=await fresh({char:'mocha',balls:[C.mk(kind,3)]});
   B.p.x=5.5;B.p.y=12.5;B.p.inv=0;const e=enemy(5.5,7,1e6);
   const originalDamage=B.slots[0].s.dmg;
   B.m[10][5]=2;Bt.crack(5,10,99);
   assert.equal(B.hp,22);assert.equal(B.balls.length,1);
   const b=B.balls[0];assert(b.small&&b.s.seed>0);assert.equal(b.s.img,'b_seed');assert.equal(b.s.dmg,originalDamage*.38);
   // Seed is functional, not merely a changed sprite.
   B.combatRng=()=>.01;Bt.strike(b,e);assert(B.tur?.length,'seed grows a live flower');
   Bt.stop();
 }
 {const B=await fresh({char:'mocha',balls:[C.mk('fire',3)]});enemy(5.5,7);
  B.mcH=19;B.hp=20;B.m[10][5]=2;Bt.crack(5,10,99);assert.equal(B.hp,21);assert.equal(B.mcH,20);
  B.m[10][6]=2;Bt.crack(6,10,99);assert.equal(B.hp,21);assert.equal(B.mcH,20);assert.equal(B.balls.length,2);Bt.stop();}
 {const B=await fresh({char:'mocha',balls:[C.mk('fire',3)]});enemy(1.5,1.5);
  B.m[14][5]=2;Bt.crack(5,14,99);assert.equal(B.hp,22);assert.equal(B.balls.length,0);Bt.stop();}

 {const B=await fresh({char:'',balls:[C.mk('fire',3)]}),e=enemy(5.5,7),src=B.slots[0].s.stat;
  B.cb=9;Bt.hurt(e,5,{src});assert.equal(B.trN,1);assert.equal(B.balls.length,3);
  B.t+=.2;B.cb=19;Bt.hurt(e,5,{src});assert.equal(B.trN,1);assert.equal(B.balls.length,3);
  B.t+=1.21;B.cb=29;Bt.hurt(e,5,{src});assert.equal(B.trN,2);assert.equal(B.balls.length,6);Bt.stop();}
 // Confirm actual haste multipliers, not solely the copy.
 const speeds=[];
 for(const haste of [false,true]){
  const B=await fresh({balls:[C.mk('fire',3)],items:haste?[{p:'haste'}]:[]});enemy(5.5,7);
  if(haste)Bt.useItem(0,'drink');B.q.push(B.slots[0]);B.qT=0;B.bot=(B,set)=>set([1,0]);const x=B.p.x;step(12);
  const b=B.balls[0];speeds.push([B.p.x-x,Math.hypot(b.vx,b.vy)]);Bt.stop();
 }
 assert(Math.abs(speeds[1][0]/speeds[0][0]-1.35)<1e-6);
 assert(Math.abs(speeds[1][1]/speeds[0][1]-1.30)<1e-6);
 for(const quick of [false,true]){
  const B=await fresh({balls:[C.mk('fire',3)],items:quick?[{p:'quick'}]:[]});enemy(5.5,2);
  if(quick)Bt.useItem(0,'use');B.q.push(B.slots[0]);B.qT=0;step(65);
  assert.equal(!!B.balls[0]?.ret,quick,'early return only with feather');Bt.stop();
 }
 assert.match(D.CHARS.find(c=>c.id==='').tr,/1.2秒/);
 assert.match(D.CHARS.find(c=>c.id==='mocha').tr,/1戦最大20/);
 assert.match(D.POTIONS.haste.drink,/移動速度 \+35%.*丸い玉の速度 \+30%/);
 assert.match(D.ITEMS.quick.desc,/1秒.*丸い玉.*帰還/);
 console.log('PASS Mocha seed with/without original seed or non-spherical fallback, actual flower activation, exact max heal and no far-target projectile; truthful item/trait copy');
})().catch(e=>{console.error(e);process.exitCode=1;});
