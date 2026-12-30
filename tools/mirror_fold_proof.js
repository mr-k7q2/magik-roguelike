'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/mirror-fold-proof node tests/mirror_fold.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=true,nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT||'/tmp/mirror-fold-motion';
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.foldTest={foldConnected,foldGrid,foldBody,foldInside,foldValidate,foldPlan,foldKey};window.Battle = {'),ctx);
const Bt=ctx.Battle;


const F=ctx.foldTest,copy=o=>JSON.parse(JSON.stringify(o)),tick=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(1/60)},src=C.otherStat('fixture','検証','ic_bomb');
const until=(f,cap=1800)=>{for(let i=0;i<cap;i++){if(f())return;tick();}assert(f(),'timed out')};
async function start(seed,soft=false,co='mirror',fold=true){
 const r=C.newRun(co,seed,true);r.layer=3;r.map=C.makeMap(seed,3);r.node=r.map.flat().find(n=>n.type==='boss').id;r.balls=[C.mk('fire',4)];r.hp=70;r.char='yuki';
 const node=r.map.flat().find(n=>n.type==='boss');await Bt.start({run:r,node,P:C.derive(r),seed,combatSeed:seed,big:0,bossKey:co==='mirror'?'boss_mirror_0':null,set:{auto:false,soft,shake:false,mirrorFold:fold},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;require('../tests/mirror_clone_fixture')(Bt,B,C);if(co!=='mirror')until(()=>B.boss);return B;
}
const count=B=>B.m.flat().reduce((a,v)=>(a[v]=(a[v]||0)+1,a),{});
function capture(name){if(native&&out){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
function isolate(B){const e=B.boss;e.frz=1e9;e.act=null;e.touch=0;e.gOff=1e9;e.cd=1e9;B.pT=B.kT=1e9;B.warn=[];B.eb=[];B.hz=[];B.grw=[];B.p.inv=0;B.god=false;B.hp=70;B.p.shield=false;B.p.orbBarrier=false;B.p.ward=0;}

(async()=>{
 const B=await start(1,false);isolate(B);const f=B.mirrorFold; fs.mkdirSync(out,{recursive:true});let frame=0;
 function cap(){Bt.draw();fs.writeFileSync(path.join(out,String(frame++).padStart(4,'0')+'.png'),cv.toBuffer('image/png'));}
 until(()=>f.wait<.23);
 for(let i=0;i<40;i++){tick(5);cap();}
 assert(f.committed>0);console.log('Native 390x844 actual engine fold, scripted safe boss fixture; frames',frame);
})().catch(e=>{console.error(e);process.exit(1)});
