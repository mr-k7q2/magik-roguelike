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




const runRare=async(id)=>{
 const run=C.newRun('forest',33);run.layer=3;run.balls=[C.mk('mirror',4)];run.node='boss';
 await Bt.start({run,node:{type:'boss',r:9},big:D.BL.forest[2].length+D.BOSS_RARE.findIndex(q=>q.id===id),P:C.derive(run),seed:18,combatSeed:38,set:{soft:true,auto:false,shake:false},onEnd:noop});
 const B=Bt.B;B.god=true;B.manual=true;
 for(let i=0;i<240&&B.state==='intro';i++)Bt.tick(1/60);
 assert.equal(B.state,'play');return B;
};
(async()=>{
 let B=await runRare('l3_exile');
 assert.equal(B.exileVessels.pts.length,3);assert.equal(B.en.filter(q=>!q.dead).length,1);
 let speeds=[],pats=[],hps=[],kills=B.kills,initial=JSON.stringify(B.exileVessels.pts);
 for(let stage=0;stage<3;stage++){
  const e=B.boss;assert(e&&!e.dead);assert.equal(e.exileStage,stage);speeds.push(e.spd);pats.push(e.big.pats.join(','));hps.push(e.max);
  assert.equal(B.exileVessels.index,stage);
  if(stage===1){
   Bt.PAT.exile_turret.go(e);const bow=B.en.find(q=>q.exileBow);assert(bow&&bow.img==='rare_exile_turret'&&bow.spd===0);
   bow.cd=-1;for(let i=0;i<40;i++)Bt.tick(1/60);
   assert(B.eb.some(q=>q.exileArrow&&q.physical&&q.bow===bow),'bow arrows reflectable');
   Bt.hurt(bow,1e9);assert(bow.dead);kills=B.kills;
  }
  Bt.hurt(e,1e9);
  if(stage<2){
   assert.equal(B.state,'phaseChange');assert(B.phaseChange.exile);
   assert.equal(B.kills,kills,'vessel revival is not a separate kill/reward');assert(B.en.every(q=>q.dead)||B.en.length===0);
   const clock=B.t;for(let i=0;i<150&&B.state==='phaseChange';i++){Bt.tick(1/60);if(B.state==='phaseChange')assert.equal(B.t,clock);}
   assert.equal(B.state,'play');assert.equal(B.boss.x,B.exileVessels.pts[stage+1][0]);assert.equal(B.boss.y,B.exileVessels.pts[stage+1][1]);
  }else assert(e.dead);
 }
 assert(speeds[0]<speeds[1]&&speeds[1]<speeds[2]);assert.equal(new Set(pats).size,3);assert(hps[0]>hps[1]&&hps[1]>hps[2]);Bt.stop();
 B=await runRare('l3_storykeeper');const e=B.boss, beasts=B.en.filter(q=>q.cardBeast);
 assert.equal(beasts.length,4);assert.equal(new Set(beasts.map(q=>q.cardBeast)).size,4);assert(beasts.every(q=>q.max>0&&q.img.startsWith('rare_beast_')));
 const h=e.hp,stats=JSON.stringify(B.weaponStats);Bt.hurt(e,1e9);Bt.hurt(e,500,{dot:true});assert.equal(e.hp,h);assert.equal(JSON.stringify(B.weaponStats),stats);
 for(let j=0;j<45;j++)Bt.tick(1/60);
 for(let i=0;i<beasts.length;i++){Bt.hurt(beasts[i],1e9);assert(beasts[i].dead);if(i<beasts.length-1){Bt.hurt(e,1e9);assert.equal(e.hp,h);}}
 Bt.hurt(e,25);assert(e.hp<h,'vulnerability after final beast');Bt.PAT.cabin_beasts.go(e);assert(B.en.some(q=>q.cardBeast&&!q.dead));const h2=e.hp;Bt.hurt(e,1e9);assert.equal(e.hp,h2);
 Bt.force(true);for(let i=0;i<200&&B.state==='play';i++)Bt.tick(1/60);assert(B.state==='win'||B.done);Bt.stop();
 console.log('PASS two actual revivals, unique stage attacks/speed, bow projectile data and kill, real creature card shield and post-summon vulnerability.');
})().catch(e=>{console.error(e);process.exitCode=1;});
