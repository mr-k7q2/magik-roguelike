// node tests/layer_elites.test.js — real Battle VM; asset requests mocked, not game logic
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const bodyClear=(B,e)=>{
 const r=e.br-.025;
 if(e.x-r<1||e.y-r<1||e.x+r>10||e.y+r>16)return false;
 for(let y=Math.floor(e.y-r);y<=Math.floor(e.y+r);y++)for(let x=Math.floor(e.x-r);x<=Math.floor(e.x+r);x++)if(B.m[y][x]){
  const dx=e.x-Math.max(x,Math.min(x+1,e.x)),dy=e.y-Math.max(y,Math.min(y+1,e.y));
  if(dx*dx+dy*dy<r*r-1e-8)return false;
 }return true;
};
(async()=>{
 const Bt=ctx.Battle, common=D.ELITE_LAYERS.flat(), sigs=new Set(common.slice(8).map(e=>e.pats[0]));
 assert.deepEqual(D.ELITE_LAYERS.map(x=>x.length),[8,8,8]);assert.equal(new Set(common.map(e=>e.id)).size,24); assert.equal(sigs.size,16);
 assert(D.ELITES.every(e=>e.layer===1));
 const original=[1.1,.9,.95,1,1.25,.85,.9,1];D.ELITES.forEach((e,i)=>assert(Math.abs(e.hp/original[i]-1.1)<.001));
 for(const e of common){assert(e.pats.every(p=>Bt.PAT[p]));assert(D.NOTE[e.img]);assert(D.GIM[e.gim]);for(const g of e.gims||[])assert(D.GIM[g]);if(e.gim2)assert(D.GIM[e.gim2]);}
 const expectedC=new Set(Object.values(D.ELITE_C).flat().map(e=>e.id));
 for(const co of D.COURSES)for(let l=1;l<=3;l++){
  const pool=D.elitePool(co.id,l);
  if(co.strictDepth){assert.deepEqual(pool.map(e=>e.id),D.ELITE_C.overworld.filter(e=>e.layer===l).map(e=>e.id));assert.equal(pool.length,2);continue;}
  assert.deepEqual(pool.filter(e=>!e.course).map(e=>e.id),D.ELITE_LAYERS[l-1].map(e=>e.id));
  assert.deepEqual(pool.slice(D.ELITE_LAYERS[l-1].length).map(e=>e.id),D.ELITE_C[co.id].filter(e=>e.layer<=l).map(e=>e.id));
  assert(pool.every(e=>!Object.values(D.RARE).some(r=>r.id===e.id)));
 }
 let runs=0, effects=0;const got=new Set(), actualSig=new Set(), diagnostics=[];
 // All common elites are created by actual layer-aware start/spawn. Exercise full attacks (3 cycles).
 for(const co of ['forest','mirror'])for(let l=1;l<=3;l++)for(let i=0;i<D.ELITE_LAYERS[l-1].length;i++){
  const r=C.newRun(co,5);r.layer=l;r.map=C.makeMap(r.seed,l);r.balls=[C.mk('fire',2)];r.hp=70;
  let seen=[];await Bt.start({run:r,node:r.map.flat().find(x=>x.type==='elite'),big:i,P:C.derive(r),seed:41+i,set:{auto:false,soft:true},onEnd:()=>{},onSeen:k=>seen.push(k)});
  const B=Bt.B;B.god=true;B.manual=true;assert.equal(B.waves[0][0].big.id,D.ELITE_LAYERS[l-1][i].id);
  assert(Bt.IMG[B.waves[0][0].img],'sprite requested by actual preload');
  for(let j=0;j<180&&!B.boss;j++)Bt.tick(1/30);
  const e=B.boss;assert(e,'elite spawned');got.add(e.big.id);assert(seen.includes(e.img));assert.equal(e.big.layer,l);
  assert.equal(e.touch,11,'no direct-hit damage boost');
  if(l===3)assert.deepEqual(Array.from(e.gims),e.big.gims);
  if(l===2&&co==='mirror')assert.deepEqual(Array.from(e.gims),[e.big.gim,e.big.gim2]);
  let patterns=new Set(),peak=0,activeFrames=0;
  for(let j=0;j<1050;j++){
   Bt.tick(1/30);assert(Number.isFinite(e.x)&&Number.isFinite(e.y));assert(bodyClear(B,e),co+' '+e.big.id+' intersects a wall: '+e.x+','+e.y);
   if(e.act){patterns.add(e.act.k);if(e.act.k===e.big.pats[0]&&e.act.went){activeFrames++;peak=Math.max(peak,B.eb.length+B.hz.length);}}
   assert(B.eb.length<=181);
  }
  for(const p of e.big.pats)assert(patterns.has(p),e.big.id+' did not execute '+p);
  if(l>1){assert(activeFrames>0);actualSig.add(e.big.pats[0]);if(peak>0)effects++;diagnostics.push([co,e.big.id,peak]);}
  Bt.stop();runs++;
 }
 assert.equal(got.size,24);assert.equal(actualSig.size,16);assert(effects>=28,'signature attacks generate actual attack objects');
 // Verify rare replacement still wins when explicitly forced and course-specific remains available.
 for(const [l,id] of [[1,'maskbook'],[2,'eyemage']]){const r=C.newRun('forest',6);r.layer=l;r.forceRare=id;r.balls=[C.mk('fire',2)];await Bt.start({run:r,node:r.map.flat().find(x=>x.type==='elite'),big:0,P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:()=>{}});assert.equal(Bt.B.rare,id);assert.equal(Bt.B.waves[0][0].big.id,id);Bt.stop();}
 // Transformed Ascension elite nodes keep the rare roll tied to actual elite slots.
 for(const [l,id] of [[1,'maskbook'],[2,'eyemage']]){
  const nd={id:'trial-test',r:3,type:'elite'};
  let seed=1;while(C.rng(C.hash(seed,nd.id,'rare',l-1))()>=D.RARE[id].p)seed++;
  for(const [trial,forced] of [[false,false],[true,false],[true,true]]){
   const r=C.newRun('forest',seed);r.layer=l;r.node=nd.id;r.balls=[C.mk('fire',2)];if(forced)r.forceRare=id;
   await Bt.start({run:r,node:{...nd,trialElite:trial},big:-1,P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:()=>{}});
   assert.equal(Bt.B.rare||null,trial&&!forced?null:id);Bt.stop();
  }
 }
 const r=C.newRun('forest',5);r.layer=3;r.balls=[C.mk('fire',2)];await Bt.start({run:r,node:r.map.flat().find(x=>x.type==='elite'),big:D.ELITE_LAYERS[2].length,P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:()=>{}});assert(expectedC.has(Bt.B.waves[0][0].big.id));Bt.stop();
 console.log('OK '+runs+' real Battle VM runs, 24 common elites, 16 signature attacks, '+effects+' signature effect checks, exact layer pools across 8 courses, clear wall bounds, rare/course spawns, existing HP +10%');console.log(JSON.stringify(diagnostics));
})().catch(e=>{console.error(e);process.exitCode=1;});
