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
 for(const k of Object.keys(D.BOMBS)){
 const B=await fresh({bomb:k,items:[{p:'barrel'}]});const a=enemy(5.5,7.4);const before=B.bombs_left;
 Bt.useItem(0,'use');assert.equal(B.run.items.length,0);assert.equal(B.bombs[0].type,null);
 step(119);assert.equal(a.hp,1e6,k+' before 2s');assert.equal(B.bombs.length,1);
 step(3);assert.equal(a.hp,1e6-48,k+' large blast');assert.equal(B.bombs.length,0);assert.equal(B.hp,20);assert.equal(B.bombs_left,before);assert.equal(B.stopT||0,0);assert.equal(B.barT||0,0);step(75);assert.equal(a.hp,1e6-48,k+' no inherited secondary');
 assert.equal(B.weaponStats['other:barrel'].damage,48);Bt.stop();
 }
 for(const n of [1,2,3,4]){
 const B=await fresh({char:'neko'}),targets=Array.from({length:n},(_,i)=>enemy(5.5+i*.8,9.5));
 B.p.inv=0;B.eb.push({x:B.p.x+.4,y:B.p.y,vx:0,vy:0,t:0,l:10,dmg:10,r:.13,bn:0});
 assert(Bt.roll(0,0));step(30);
 const s=B.weaponStats['other:trait_neko'];assert.equal(s.hits,3,'three actual strikes for '+n+' enemies');assert.equal(s.damage,78);assert.equal(B.trN,1);Bt.stop();
 }
 // Mid-sequence target dies to another effect: remaining strikes retarget the surviving original candidate.
 const B=await fresh({char:'neko'}),a=enemy(5.5,9.5),b=enemy(6.5,9.5);
 B.eb.push({x:B.p.x+.4,y:B.p.y,vx:0,vy:0,t:0,l:10,dmg:10,r:.13,bn:0});Bt.roll(0,0);step(8);a.dead=true;step(22);
 assert.equal(B.weaponStats['other:trait_neko'].hits,3);Bt.stop();
 console.log('PASS 15 equipped bomb variants: powder barrel remains independent 2s wide explosion; Nero 3 total actual hits for 1-4 targets and safe retarget');
})().catch(e=>{console.error(e);process.exitCode=1;});
