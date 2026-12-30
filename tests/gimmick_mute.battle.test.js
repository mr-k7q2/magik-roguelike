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

const elite=(B,g,boss=false,shield=false)=>{B.kind=boss?'boss':'elite';const d={...D.ELITES[0],gim:g,gims:[g],shield:shield?1:0};const e=Bt.addEnemy({big:d,img:'el_knight',boss},5.5,7);e.hp=e.max=1000;e.born=5;e.cd=999;e.spd=0;e.phC=e.barC=0;return e;};
const blast=(B,e)=>{const s=B.slots[0].s;return {s,slot:B.slots[0],x:e.x,y:e.y,vx:0,vy:-4,bn:5,k:1,ret:false,t:0,n:0,tr:[],hit:new Set()};};
(async()=>{
 for(const via of ['mask','seal'])for(const g of Object.keys(D.GIM)){
  const B=await fresh({curses:via==='mask'?['mask']:[],items:via==='seal'?[{p:'seal'}]:[]});
  const e=elite(B,g,false,g==='front');
  if(via==='seal'){if(g==='reflect')e.bar=B.t+5;if(g==='phase')e.gone=B.t+5;if(g==='guard')e.gd=[{a:0,ok:true,x:5,y:9,t:0}];if(g==='enrage'){e.gimRage=true;e.rage=true;e.spd=1.45;}Bt.useItem(0,'use');assert.equal(B.run.items.length,0);}
  assert(e.gOff>B.t);
  const shot=blast(B,e);
  switch(g){
   case 'armor':case 'front':case 'reflect':Bt.hurt(e,100,{b:shot});assert.equal(e.hp,900,via+' '+g);break;
   case 'split':Bt.hurt(e,600,{b:shot});assert.equal(e.hp,400);assert(!e.split);assert.equal(B.en.length,1);break;
   case 'thorns':e.th=4;Bt.hurt(e,10,{b:shot});assert.equal(e.th,4);assert.equal(B.eb.length,0);break;
   case 'regen':e.hp=500;B.t=10;e.gOff=B.t+8;step(10);assert.equal(e.hp,500);break;
   case 'phase':step(10);assert(!(e.gone>B.t));break;
   case 'enrage':e.hp=450;step(10);assert(!e.rage);break;
   case 'trail':step(10);assert.equal(B.hz.length,0);break;
   case 'guard':if(!e.gd)e.gd=[{a:0,ok:true,x:5,y:9,t:0}];shot.x=5;shot.y=9;Bt.stepBall(shot,1/60);assert(e.gd[0].ok);assert(shot.vy<0);break;
  }
  Bt.stop();
 }
 // Gimmick resumes after expiration; intrinsic boss front shield & ordinary shield unaffected.
 {const B=await fresh({items:[{p:'seal'}]}),e=elite(B,'armor');Bt.useItem(0,'use');const b=blast(B,e);Bt.hurt(e,100,{b});assert.equal(e.hp,900);B.t=e.gOff+.01;Bt.hurt(e,100,{b});assert.equal(e.hp,850);Bt.stop();}
 {const B=await fresh({items:[{p:'seal'}]}),e=elite(B,'front',true,true);Bt.useItem(0,'use');Bt.hurt(e,100,{b:blast(B,e)});assert.equal(e.hp,945);Bt.stop();}
 {const B=await fresh();const e=enemy(5.5,7.5,1000);e.shieldF=true;e.gOff=B.t+8;Bt.hurt(e,100,{b:blast(B,e)});assert.equal(e.hp,945);Bt.stop();}
 for(const mob of D.RIFT_MOBS.filter(d=>d.role==='shot')){
  for(const pending of [false,true]){
   const B=await fresh({items:[{p:'mist'}]});B.riftSwarm={spawned:0,killed:0,cancelled:true,plan:[]};const e=Bt.addEnemy({riftMob:mob},5.5,7);e.hp=e.max=1000;e.born=3;e.cd=0;e.spd=0;
   if(pending){e.riftTell={x:e.x,y:e.y,t:.89,w:.9,rays:[{angle:Math.PI/2,len:5.5}]};}
   Bt.useItem(0,'throw');assert(e.mute>B.t);
   step(20);assert(!B.riftMobShotN,mob.id+' cannot fire muted');assert(!e.riftTell,mob.id+' pending shot cancelled');assert.equal(B.eb.length,0);B.t=e.mute+.01;e.cd=0;step(65);assert(B.riftMobShotN,mob.id+' fires again after mute');Bt.stop();
  }
 }
 {const B=await fresh({items:[{p:'mist'}]});B.riftSwarm={spawned:0,killed:0,cancelled:true,plan:[]};const e=Bt.addEnemy({riftMob:D.RIFT_MOBS.find(d=>d.role==='rush')},5.5,7);e.born=3;Bt.useItem(0,'throw');assert(e.mute>B.t);B.p.x=e.x;B.p.y=e.y+.2;B.p.inv=0;B.god=false;const hp=B.hp;step(1);assert(B.hp<hp,'muted melee contact still dangerous');Bt.stop();}
 console.log('PASS white mask/seal all ten gimmicks, existing guard/phase/rage, reactivation, intrinsic/front shields and muted all rift ranged mobs');
})().catch(e=>{console.error(e);process.exitCode=1;});
