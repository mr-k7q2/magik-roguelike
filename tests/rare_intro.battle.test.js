'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hole-proof node tests/black_hole_visual.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
if(native){for(const [file,family] of [['nevra-script.ttf','Nevra'],['mirror-nevra.ttf','MirrorNevra'],['outside-script.ttf','OutsideScript']])nc.GlobalFonts.registerFromPath(path.join(base,'font',file),family);}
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



const names=['maskbook','eyemage','wanderer',...D.BOSS_RARE.map(q=>q.id)];
const snap=B=>JSON.stringify({t:B.t,hp:B.hp,warn:B.warn.map(w=>[w.t,w.x,w.y]),shots:B.shots||0,balls:B.balls.length,eb:B.eb.length,en:B.en.map(x=>[x.hp,x.x,x.y]),p:[B.p.x,B.p.y,B.p.inv]});
const eb=async(id,soft)=>{
 const run=C.newRun('forest',42),rare=D.RARE[id];
 run.layer=rare?.layer||3;run.balls=[C.mk('fire',2)];run.forceRare=rare?id:undefined; run.node='test';
 const type=rare?.at||'boss',big=rare?-1:D.BL.forest[2].length+D.BOSS_RARE.findIndex(q=>q.id===id);
 await Bt.start({run,node:{type,r:1},big,P:C.derive(run),seed:23,combatSeed:42,set:{soft,auto:false,shake:false},onEnd:noop}); const B=Bt.B;B.god=true;B.manual=true;
 if(id==='wanderer'){
  for(let i=0;i<600&&B.state!=='rareIntro';i++){Bt.tick(1/60);for(const e of B.en)if(!e.dead)Bt.hurt(e,1e9);}
  assert.equal(B.state,'rareIntro');B.p.x=3.5;B.p.y=11.5;
 }else assert.equal(B.state,'intro');
 return B;
};
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 for(const id of names.filter(n=>!process.env.ONLY||process.env.ONLY.split(",").includes(n))){
  for(const [soft,skip] of [[false,false],[true,false],[false,true]]){
   const B=await eb(id,soft),mode=B.state,start=snap(B),entry=B.rareEntry,initialT=B.t,initialHp=B.hp,initialKills=B.kills;let n=0;
   assert(entry&&entry.id===id);assert(B.warn.some(w=>w.x===entry.x&&w.y===entry.y));
   if(id==='l3_nighthunter'){assert(entry.crowd.length>=100);assert.equal(new Set(entry.crowd.map(m=>m.x+','+m.y)).size,entry.crowd.length);assert(entry.crowd.every(m=>B.m[Math.floor(m.y)][Math.floor(m.x)]===0));}
   if(id==='l3_exile')assert.equal(B.exileVessels.pts.length,3);
   while(B.state===mode&&n++<900){
     if(skip&&B.st>.35)handlers.pointerdown({preventDefault:noop,pointerId:1,pointerType:'touch',clientX:200,clientY:200});
     if(!soft&&!skip&&(process.env.VIDEO==='1'?n%5===1:[15,45,95,150,200].includes(n))){Bt.draw();if(native&&out)fs.writeFileSync(path.join(out,id+'-'+(process.env.VIDEO==='1'?String((n-1)/5).padStart(3,'0'):n)+'.png'),cv.toBuffer('image/png'));}
     Bt.tick(1/60);if(B.state===mode)assert.equal(snap(B),start,id+' combat clocks unchanged');
   }
   assert.equal(B.state,'play',id+' returns to play');assert(entry.musicRequested&&Number.isFinite(entry.musicAt));assert(n>=180,'three second game-clock stare');
   assert.equal(B.t,initialT,id+' combat begins at exact time');assert.equal(B.hp,initialHp);assert.equal(B.kills,initialKills);assert.equal(B.boss?.x,entry.x);assert.equal(B.boss?.y,entry.y);assert.equal(B.warn.length,0);
   for(let j=0;j<70;j++)Bt.tick(1/60);
   assert(B.en.some(e=>!e.dead),id+' spawned enemy');
   if(id==='wanderer'){assert(B.rareE?.peace);assert(B.gate?.open);}
   Bt.stop();
  }
 }
 console.log('PASS all 7 entrances, normal/reduced-motion/skip, no combat progression and safe wanderer appearance.');
})().catch(e=>{console.error(e);process.exitCode=1;});
