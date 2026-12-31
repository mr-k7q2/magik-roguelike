'use strict';
// Deterministic execution of real battle.js through its exported Battle.start/tick/draw.
// Canvas and DOM mocked only. A separate Playwright test exercises the live browser.
const assert = require('node:assert/strict'), vm = require('node:vm');
const fs = require('node:fs'), path = require('node:path');
const D = require('../docs/data.js'), C = require('../docs/core.js'), A = path.join(__dirname, '../docs/assets');
const drawn = new Set(), els = new Map(), noop = () => {};
const grad = () => ({addColorStop: noop,setTransform:noop});
function el(){
  const o = {width:390,height:844,style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop},src:'',addEventListener:noop,querySelectorAll:()=>[]};
  let ctx; ctx = new Proxy({canvas:o,drawImage(im,...args){
    assert(im && im.width > 0 && im.height > 0, 'drawImage receives existing image');
    assert(args.every(Number.isFinite), 'drawImage receives finite coordinates');
    if(im.src) drawn.add(im.src);
  },createRadialGradient:grad,createLinearGradient:grad,createPattern:grad,
  measureText:t=>({width:String(t).length*16}),getImageData:()=>({data:new Uint8ClampedArray(16*16*4)})},{
    get(t,k){return k in t?t[k]:noop;}
  });o.getContext=()=>ctx;return o;
}
const getElementById = id => { if(!els.has(id))els.set(id,el());return els.get(id); };
class ImageMock { constructor(){this.width=512;this.height=512;} set src(v){this._src=v;assert(fs.existsSync(path.join(A,v.replace(/^assets\//,'').split('?')[0])),'loaded file exists: '+v);this.onload();} get src(){return this._src;} }
const math=Object.create(Math);math.random=C.rng(34821);
const context={C,D,Math:math,Image:ImageMock,document:{body:el(),getElementById,createElement:el,querySelector:getElementById,querySelectorAll:()=>[],addEventListener:noop,hidden:false},
  innerWidth:390,innerHeight:844,performance:{now:()=>0},location:{search:'?debug'},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout,clearTimeout,console};
context.window=context;
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'), context);

(async()=>{
 const Bt=context.Battle;let checked=0;
 for(const rank of [1,2,3]){
  const r=C.newRun('forest',19),set={auto:false,soft:true,shake:false};r.balls=[{...C.mk('barrier',3),fr:rank},{...C.mk('fire',3),c:'barrier'}];r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop,onHud:noop});const B=Bt.B;
  while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((r,y)=>r.map((_,x)=>x===0||y===0||x===r.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];
  const e=Bt.addEnemy('rush',2.5,3.5);e.hp=e.max=1e6;e.frz=999;e.born=3;
  B.p.shield=false;B.p.ward=0;B.p.inv=0;B.p.orbBarrier=false;
  const arm=(slot=0)=>{B.q=[B.slots[slot]];B.qT=0;B.balls=[];B.slots[slot].ready=true;B.slots[slot].cd=0;Bt.tick(1/60);B.q=[];B.balls=[];};
  const bullet=(physical=false)=>{B.p.inv=0;B.stop=0;B.eb.push({x:B.p.x,y:B.p.y,vx:0,vy:0,r:.13,dmg:7,t:0,l:8,bn:0,physical});Bt.tick(1/60);};
  arm();assert.equal(B.p.orbBarrierRank,rank);assert.equal(B.p.orbBarrierCharges,rank===3?2:1);
  let hp=B.hp;Bt.damage(3,e,true);
  assert.equal(B.hp===hp,rank>1,'contact blocked exclusively by evolved shield');
  // Enemy source without an explicit marker is magic, even if the caster has hc.
  B.p.inv=0;B.stop=0;hp=B.hp;Bt.damage(3,e);assert(B.hp<hp);assert(B.p.orbBarrier);B.p.inv=0;B.stop=0;
  hp=B.hp;Bt.damage(2,null);assert(B.hp<hp);assert(B.p.orbBarrier,'environment bypasses barrier');
  if(rank>1){
   B.p.inv=0;B.stop=0;hp=B.hp;Bt.damage(2,{physical:true});assert.equal(B.hp,hp);assert.equal(B.p.orbBarrierCharges,rank===3?2:1);
   // Genuine enemy contact through stepEnemy() rather than only damage API.
   e.frz=0;e.x=B.p.x;e.y=B.p.y;e.touch=8;e.born=3;Bt.tick(1/60);assert.equal(B.hp,hp,'real enemy contact');
   e.x=2.5;e.y=3.5;e.frz=999;
   // Authored physical slam hazard: actual PAT registration and hazard tick.
   Bt.PAT.slam.wind(e,{});const impact=B.hz.at(-1);assert.equal(impact.physical,true);
   impact.x=B.p.x;impact.y=B.p.y;impact.warn=0;impact.t=0;impact.dur=.2;B.p.inv=0;Bt.tick(1/60);assert.equal(B.hp,hp,'physical slam');B.hz=[];

   const old=B.p.orbBarrierCharges;bullet(true);assert.equal(B.hp,hp);assert.equal(B.eb.length,0);assert.equal(B.p.orbBarrierCharges,old);
   arm(1);assert.equal(B.p.orbBarrierRank,rank,'ordinary colored barrier cannot downgrade rank');assert.equal(B.p.orbBarrierCharges,old);
  }
  B.p.inv=0;B.stop=0;hp=B.hp;bullet();assert.equal(B.hp,hp,'magic projectile blocked');assert.equal(B.p.orbBarrier,rank===3);
  if(rank===3){assert.equal(B.p.orbBarrierCharges,1);bullet();assert.equal(B.hp,hp);assert(!B.p.orbBarrier);}
  bullet();assert(B.hp<hp,'no global immunity after depleted');
  B.p.inv=0;B.stop=0;arm();assert.equal(B.p.orbBarrierCharges,rank===3?2:1);arm();assert.equal(B.p.orbBarrierCharges,rank===3?2:1,'refresh no stacking');
  Bt.draw();Bt.stop();checked++;
 }
 // Real basic and evolved shield retain same underlying single color multiplier.
 const r=C.newRun('forest',19);r.char='luna';r.balls=[C.mk('barrier',3),C.mk('barrier',3)];
 const p=C.derive(r),base=C.spec(r.balls[0],p),z=C.fuse(r,0,1);
 assert.equal(C.formRank(z),2);assert.equal(C.spec(z,p).dmg,base.dmg);assert.equal(C.weaponAffinity(z,'luna').multiplier,1.1);
 r.balls.push(C.mk('barrier',3));const third=C.fuse(r,0,1);assert.equal(C.formRank(third),3);assert(C.formDexKey(third)==='evoform_barrier_3');
 assert(C.ballDesc(third).includes('魔法弾2発'));assert.equal(C.ballImg(third),'b_barrier');
 assert(!C.canFuse(r,third,C.mk('barrier',3)));
 console.log('OK '+checked+' real shield ranks: explicitly physical contact/projectile nullified without consumption, magic and stage damage bypass, magic shots consume, refresh and color non-downgrade; same-orb fusion and affinity unchanged');
})().catch(e=>{console.error(e);process.exitCode=1;});
