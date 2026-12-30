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



const tests=[
 ['incoming',.65,0,-4,0,false,false,true],
 ['contact stationary',.40,0,0,0,false,false,true],
 ['near miss incoming',.60,.32,-4,0,false,false,true],
 ['departing',.65,0,4,0,false,false,false],
 ['far parallel',.65,0,0,4,false,false,false],
 ['inside wall',.65,0,-4,0,true,false,false],
 ['time stopped',.40,0,-4,0,false,true,false],
];
(async()=>{
 for(const [label,dx,dy,vx,vy,wall,stopped,expected] of tests){
  const run=C.newRun('forest',19);run.balls=[C.mk('fire',3)];
  await Bt.start({run,node:{type:'battle',r:0},P:C.derive(run),seed:8,combatSeed:44,set:{auto:false,soft:true,shake:false},onEnd:noop});
  const B=Bt.B;B.state='play';B.st=10;B.t=2;B.en=[];B.warn=[];B.wave=B.waves.length;B.small=[];B.wT=1e9;
  B.m=B.m.map((r,y)=>r.map((v,x)=>x===0||y===0||x===r.length-1||y===B.m.length-1?1:0));
  B.p.x=wall?4.7:5.5;B.p.y=8.5;B.p.inv=0;if(wall)B.m[8][5]=1;if(stopped)B.stopT=2;
  const enemy=Bt.addEnemy('rush',5.5,5.5);enemy.frz=999;enemy.hp=enemy.max=1e6;
  const hp=B.hp;B.eb=[{x:B.p.x+dx,y:B.p.y+dy,vx,vy,t:0,l:10,dmg:10,r:.15,bn:0}];
  assert(Bt.roll(0,0));Bt.tick(1/60);
  assert.equal(!!B.justN,expected,label);assert.equal(B.hp,hp,label+' roll immunity unchanged');Bt.stop();
 }
 console.log('PASS imminent/near/contact dodge, reject false outgoing/parallel/blocked/frozen, no immunity changes');
})().catch(e=>{console.error(e);process.exitCode=1});
