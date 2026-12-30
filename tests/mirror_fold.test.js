'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/mirror-fold-proof node tests/mirror_fold.test.js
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
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;document.fonts={load:()=>Promise.resolve([1])};if(native){nc.GlobalFonts.registerFromPath(path.join(base,'font/nevra-script.ttf'),'Nevra');nc.GlobalFonts.registerFromPath(path.join(base,'font/mirror-nevra.ttf'),'MirrorNevra');}vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.foldTest={foldConnected,foldGrid,foldBody,foldInside,foldValidate,foldPlan,foldKey};window.Battle = {'),ctx);
const Bt=ctx.Battle;


const F=ctx.foldTest,copy=o=>JSON.parse(JSON.stringify(o)),tick=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(1/60)},src=C.otherStat('fixture','検証','ic_bomb');
const until=(f,cap=1800)=>{for(let i=0;i<cap;i++){if(f())return;tick();}assert(f(),'timed out')};
async function start(seed,soft=false,co='mirror',fold=true){
 const r=C.newRun(co,seed,true);r.layer=3;r.map=C.makeMap(seed,3);r.node=r.map.flat().find(n=>n.type==='boss').id;r.balls=[C.mk('fire',4)];r.hp=70;r.char='yuki';
 const node=r.map.flat().find(n=>n.type==='boss');await Bt.start({run:r,node,P:C.derive(r),seed,combatSeed:seed,big:0,bossKey:co==='mirror'?'boss_mirror_0':null,set:{auto:false,soft,shake:false,mirrorFold:fold},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;require('./mirror_clone_fixture')(Bt,B,C);if(co!=='mirror')until(()=>B.boss);return B;
}
const count=B=>B.m.flat().reduce((a,v)=>(a[v]=(a[v]||0)+1,a),{});
function capture(name){if(native&&out){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
function isolate(B){const e=B.boss;e.frz=1e9;e.act=null;e.touch=0;e.gOff=1e9;e.cd=1e9;B.pT=B.kT=1e9;B.warn=[];B.eb=[];B.hz=[];B.grw=[];B.p.inv=0;B.god=false;B.hp=70;B.p.shield=false;B.p.orbBarrier=false;B.p.ward=0;}
(async()=>{
 let total=0;for(let seed=1;seed<=18;seed++){
  const B=await start(seed,seed%2===0);assert(B.mirrorFold);isolate(B);const f=B.mirrorFold;
  for(let cycle=0;cycle<3;cycle++){
   until(()=>f.pending,1200);const q=f.pending,pre=copy(B.m),ct=count(B);assert.equal(q.chant.n,'ish mel ka');
   assert.equal(q.cells.length,13);assert(new Set(q.cells.map(c=>c.tx+','+c.ty)).size===13);assert(F.foldValidate(q));
   // A pre-damaged breakable wall must carry its exact HP to its destination.
   const hpCell=q.cells.find(c=>B.m[c.y][c.x]===2&&(c.x!==c.tx||c.y!==c.ty));if(hpCell)B.hpB[F.foldKey(hpCell.x,hpCell.y)]=2.3;
   const expected=copy(F.foldGrid(q));if(seed===1&&cycle===0)capture('01-warning');
   until(()=>B.state==='mirrorFold',120);const t=B.t,p=copy(B.p),hp=B.hp,bomb=B.bombs_left,oldCount=f.committed;
   tick(Math.ceil(q.dur*60*.5));assert.equal(B.state,'mirrorFold');assert.equal(B.t,t);assert.equal(B.hp,hp);assert.deepEqual([B.p.x,B.p.y],[p.x,p.y]);assert.deepEqual(copy(B.m),pre);
   Bt.bomb();assert.equal(B.bombs_left,bomb);assert.equal(Bt.roll(1,0),false);if(seed===1&&cycle===0)capture('02-moving');
   until(()=>B.state==='play',120);assert.equal(f.committed,oldCount+1);assert.equal(B.t,t);assert.equal(B.hp,hp);assert.deepEqual(copy(B.m),expected);assert.deepEqual(copy(count(B)),copy(ct));assert(F.foldConnected(B.m,B.p));assert(F.foldBody(B.m,B.p,.27));
   assert(B.en.every(e=>e.dead||F.foldBody(B.m,e,e.br)));if(hpCell)assert.equal(B.hpB[F.foldKey(hpCell.tx,hpCell.ty)],2.3);
   if(seed===1&&cycle===0)capture('03-after');total++;
  }
  Bt.stop();
 }
 // Entering the actual warned irregular panel cancels it, with no collision,
 // teleport or damage. The start position is scripted; commit uses real tick.
 const B=await start(51,false);isolate(B);const f=B.mirrorFold;until(()=>f.pending,1200);const q=f.pending,c=q.cells.find(c=>B.m[c.y][c.x]===0),old=copy(B.m),skip=f.skipped;
 B.p.x=c.x+.5;B.p.y=c.y+.5;B.p.inv=0;const hp=B.hp;until(()=>!f.pending,120);assert.equal(f.skipped,skip+1);assert.equal(B.state,'play');assert.deepEqual(copy(B.m),old);assert.deepEqual([B.p.x,B.p.y],[c.x+.5,c.y+.5]);assert.equal(B.hp,hp);assert(F.foldBody(B.m,B.p,.27));capture('04-cancel');Bt.stop();
 const A=await start(1,false,'mirror',false);assert(!A.mirrorFold);assert(A.morph);Bt.stop();
 const OW=await start(1,false,'overworld',true);assert(!OW.mirrorFold);assert(OW.morph.overworld);Bt.stop();
 console.log('PASS',total,'actual committed folds across 18 seeded arenas, no crush, 13-cell irregular permutation, connected floor, intact wall counts/HP, paused combat clock, player overlap cancellation, normal mirror and OW unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});
