'use strict';
// The actual battle entry point + renderer. Optional native Canvas/WebP pixels
// (NATIVE_CANVAS=1 OUT=/tmp/bullet-proof). BATTLE_SRC can render the old baseline.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT,baseline=!!process.env.BATTLE_SRC;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};cv.addEventListener=noop;cv.style={};
const el=()=>({width:320,height:320,style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);
const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
let source=fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8');
source=source.replace('window.Battle = {',`window.testBullet={project:b=>[X(b.x),Y(b.y-LIFT*.6),T*b.r]${baseline?'':',stamp:enemyBulletStamp,cache:enemyBulletStamps'}}; window.Battle = {`);
vm.runInContext(source,ctx);
const Bt=ctx.Battle, Art=ctx.testBullet;
(async()=>{
const samples=[...D.COURSES.map(c=>[c.id,false]),['forest',true],['glacier',true],['overworld',true]];
for(const [course,soft] of samples){
 const r=C.newRun(course,14,true);r.layer=3;r.char='luna';r.balls=[C.mk('fire',4,r),C.mk('thunder',4,r)];
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.t=1.7;
 B.p.x=5.65;B.p.y=8.6;B.aim=.3;
 for(const [x,y] of [[3,6],[8,9],[3.6,11.5],[7,6.5]]){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;}
 const points=[[2.25,4.3],[4,5.5],[6.3,3.1],[7.88,4.6],[3.3,8.75],[5.05,10.7],[7.1,8.5],[8.7,7.6],[2.4,12.35],[5.7,12.1],[8.65,11.3],[8.1,13.9]];
 for(const [i,[x,y]] of points.entries())B.eb.push({x,y,vx:Math.cos(i*.6)*2,vy:Math.sin(i*.6)*2,r:i%4===0?.15:.13,dmg:9,bn:0,t:.3,l:8});
 B.balls.push({x:5.95,y:10.25,vx:.7,vy:1,s:B.slots[0].s,tr:[],rot:.2,k:1,sq:0});
 // Same location as one hostile bullet: large ally effect must not cover it.
 B.fx.push({k:'boom',x:7.1,y:8.5,t:.18,l:.8,r:1.1,col:'#ffe6a0'});
 const orig=JSON.stringify(B.eb),project=B.eb.map(b=>Art.project(b));
 B.shLog={};Bt.draw();
 assert(B.shLog['eb_'+course]?.size>0,'actual course clay art is drawn '+course);
 assert.equal(JSON.stringify(B.eb),orig,'draw must not modify physics or damage');
 if(native&&!baseline){
   const g=cv.getContext('2d');
   // The core remains bright, including over ally FX and in soft mode.
   for(const [x,y,r] of project){
    let best=0,min=255;for(let j=-Math.ceil(r);j<=Math.ceil(r);j++)for(let i=-Math.ceil(r);i<=Math.ceil(r);i++){
     if(Math.hypot(i,j)>r*1.35)continue;
     const p=g.getImageData(Math.round(x+i),Math.round(y+j),1,1).data, l=(p[0]*.2126+p[1]*.7152+p[2]*.0722);best=Math.max(best,l);min=Math.min(min,l);
    }
    assert(best>195 && min<120,[course,soft,x,y,best,min]);
   }
 }
 if(native&&out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,course+(soft?'-soft':'')+'.png'),cv.toBuffer('image/png'));}
 if(!baseline){
  const col=B.co.bul;
  const a=Art.stamp('eb_'+course,0,soft,false,col),again=Art.stamp('eb_'+course,0,soft,false,col);
  assert.equal(a,again,'cache per frame');assert(Art.cache.size<=96);
  if(native){const x=a.getContext('2d');const center=x.getImageData(48,48,1,1).data,edge=x.getImageData(95,48,1,1).data;assert(center[0]>235&&center[1]>225&&center[2]>175,center);assert.equal(edge[3],0,'halo is bounded');}
 }
 Bt.stop();
}
console.log('PASS eight courses, three reduced-motion examples, foreground normal bullets over player effects, original sprites, no physics mutation, cached bounded halo');
})().catch(e=>{console.error(e);process.exitCode=1});
