'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hole-proof node tests/black_hole_visual.test.js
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
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;

const run=C.newRun('forest',19);run.char='ion';run.ionMode='power';run.bomb='hole';run.balls=[C.mk('fire',3)];
let videoFrame=0,videoTicks=0;
const advance=n=>{for(let i=0;i<n;i++){Bt.tick(1/60);
 if(native&&process.env.VIDEO&&out&&++videoTicks%5===0){
   const dir=path.join(out,'frames');fs.mkdirSync(dir,{recursive:true});Bt.draw();
   fs.writeFileSync(path.join(dir,String(videoFrame++).padStart(4,'0')+'.png'),cv.toBuffer('image/png'));
 }
}};
const bullet=(x,y)=>({x,y,vx:0,vy:0,t:0,l:10,dmg:10,r:.13,bn:0});
const states={};let B;
function state(){return {t:B.t,hp:B.hp,p:[B.p.x,B.p.y,B.p.inv],bombs:B.bombs.map(b=>({...b})),en:B.en.map(e=>[e.x,e.y,e.hp,e.dead]),eb:B.eb.map(e=>[e.x,e.y,e.vx,e.vy,e.r,e.dmg,e.dead]),hz:B.hz.map(h=>[h.x,h.y,h.r,h.t,h.warn,h.dmg]),walls:B.m,bombsLeft:B.bombs_left,absorbed:B.ionAbsorbed||0};}
function scene(name){const before=JSON.stringify(state());B.shLog={};Bt.draw();assert.equal(JSON.stringify(state()),before);states[name]=JSON.parse(before);
 if(!process.env.BATTLE_SRC){if(B.bombs.length){assert(B.shLog.hole_cosmos?.size,'full cosmos layer is drawn');assert(B.shLog.hole_lens_generated?.size,'generated clay lens preferred to procedural fallback');assert(B.shLog.fx_clay_spark?.size);assert(B.shLog.warning_patch?.size,'hazard stays visible');}else assert(!B.shLog.hole_cosmos,'cosmos only while actual bomb exists');}
 if(native&&out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
(async()=>{
 await Bt.start({run,node:{type:'battle',r:0},P:C.derive(run),seed:8,combatSeed:44,set:{auto:false,soft:process.env.SOFT==='1',shake:false},onEnd:noop});
 B=Bt.B;B.manual=true;B.state='play';B.st=10;B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.p.x=3.2;B.p.y=8.1;B.p.inv=0;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.m[8][7]=2;B.hpB['7,8']=6;
 const e=Bt.addEnemy('rush',9,13);e.hp=e.max=1e6;e.frz=999;e.born=3;
 const near=Bt.addEnemy('rush',5.7,8.1);near.hp=near.max=1e6;near.frz=999;near.born=3;
 B.hz=[{x:7.9,y:5.8,r:1.25,warn:4,t:0,dmg:10,dur:1.6,k:'dark'}];
 scene('00-before-placement');Bt.bomb();assert.equal(B.bombs[0].type,'hole');assert.equal(B.bombs[0].x,3.2);advance(18);scene('01-opening');
 B.p.x=5.9;B.p.y=11.1;const fresh=bullet(6.5,8.1),far=bullet(9.6,2.5);B.eb.push(fresh,far);advance(30);scene('02-suction');assert(!far.dead);
 advance(11);scene('03-before-real-pull');const oldX=near.x,oldY=near.y,farX=e.x,farY=e.y;advance(2);assert(B.bombs[0].pulled);assert(Math.hypot(near.x-3.2,near.y-8.1)<Math.hypot(oldX-3.2,oldY-8.1));assert.equal(e.x,farX);assert.equal(e.y,farY);scene('04-real-pull');if(!process.env.BATTLE_SRC&&process.env.SOFT!=='1')assert(B.shLog.hole_real_pull_trail?.size);advance(19);scene('05-after-pull');advance(54);scene('06-held');advance(55);assert(!B.bombs.length);scene('07-restored');Bt.stop();
 if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'states.json'),JSON.stringify(states,null,2));}
 console.log('PASS actual Ion bomb, off-center pull, world returns, enemy warnings and unchanged draw state');
})().catch(e=>{console.error(e);process.exitCode=1;});
