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
class ImageMock { constructor(){this.width=512;this.height=512;} set src(v){this._src=v;const exists=fs.existsSync(path.join(A,v.replace(/^assets\//,'').split('?')[0])); assert(exists || process.env.ALLOW_PENDING_ORB_ART==='1' && /^assets\/b_(echo|clock|deflect|comet|seal|resonance)\.webp$/.test(v),'loaded file exists: '+v);this.onload();} get src(){return this._src;} }
const math=Object.create(Math);math.random=C.rng(34821);
const context={C,D,Math:math,Image:ImageMock,document:{body:el(),getElementById,createElement:el,querySelector:getElementById,querySelectorAll:()=>[],addEventListener:noop,hidden:false},
  innerWidth:390,innerHeight:844,performance:{now:()=>0},location:{search:'?debug'},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout,clearTimeout,console};
context.window=context;
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'), context);

(async()=>{
 const Bt=context.Battle, report={};
 for(const k of Object.keys(D.BALL_UNLOCKS)){
  const r=C.newRun('forest',19), set={auto:false,soft:true,shake:false}; r.unlockedBalls=[k];r.balls=[C.mk(k,3),C.mk('fire',3)];r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop,onHud:noop});
  const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;
  const e=Bt.addEnemy('rush',5.5,5.5);e.hp=e.max=1e6;e.frz=999;e.born=3; const s=B.slots[0].s, b={s,slot:B.slots[0],gen:0,x:e.x,y:e.y,vx:7,vy:0,t:0,tr:[],bn:20,ret:false,k:1,n:0,rot:0,small:false};
  if(k==='echo'){
   Bt.strike(b,e);let hp=e.hp;for(let i=0;i<26;i++)Bt.tick(1/60);assert(e.hp<hp-1);assert(B.unlockN.echo===1);const st=B.weaponStats[s.stat.key];assert(st.damage>0);
  } else if(k==='clock'||k==='deflect'){
   e.frz=0; e.spd=0;const q={x:6,y:5.5,vx:2,vy:0,r:.13,dmg:7,t:0,l:8,bn:0}; B.eb.push(q);
   Bt.strike(b,e);
   if(k==='deflect'){assert(q.dead);assert(B.unlockN.deflect===1);} else {assert(q.clockUntil>B.t); const x=q.x;Bt.tick(.2);assert(Math.abs(q.x-x-.18)<.001);assert(B.unlockN.clock===1);assert.equal(e.frz,0);}
  } else if(k==='comet'){
   b.x=1.02;b.y=3;b.vx=-7;b.vy=0;for(let i=0;i<5;i++){b.x=1.02;b.vx=-Math.hypot(b.vx,b.vy);b.vy=0;Bt.stepBall(b,.03);}
   assert.equal(b.n,5);assert.equal(b.k,1);assert(Math.abs(Math.hypot(b.vx,b.vy)-7)<1e-9);
   b.x=2.5;b.y=4.5;b.vx=7;b.vy=0;Bt.stepBall(b,.2);assert(B.cometTails.length);assert(B.cometTails.some(q=>q.bx>q.ax));
   e.x=3;e.y=4.5;const hp=e.hp;Bt.tick(1/60);assert(e.hp<hp);assert(B.weaponStats[s.stat.key].damage>0);assert.equal(B.unlockN.comet,1);const next=e.hp;Bt.tick(1/60);assert.equal(e.hp,next);

  } else if(k==='seal'){
   e.cd=0;Bt.strike(b,e);assert(Math.abs(e.orbSealUntil-B.t-.9)<.001);assert(e.cd>=.9);const until=e.orbSealUntil;Bt.strike(b,e);assert.equal(e.orbSealUntil,until);assert.equal(B.unlockN.seal,1);
   const big=Bt.addEnemy({big:D.ELITES[0],img:'el_'+D.ELITES[0].id},6.5,4.5);big.hp=big.max=1e6;Bt.strike(b,big);assert(Math.abs(big.orbSealUntil-B.t-.4)<.001);assert(Math.abs(big.orbSealNext-B.t-4.5)<.001);
  } else if(k==='resonance'){
   const other=B.slots[1];other.ready=false;other.reT=3;Bt.strike(b,e);assert(Math.abs(other.reT-2.3)<.001);Bt.strike(b,e);assert(Math.abs(other.reT-2.3)<.001);assert.equal(B.unlockN.resonance,1);
  }
  Bt.draw();Bt.stop();report[k]='passed';
 }
 // Lightning remains a chain. Thunderbolt as a fusion color creates a local,
 // independently cooldown-limited lightning strike instead of another chain.
 for(const key of ['thunder','bolt']){
  const r=C.newRun('forest',23);r.balls=[C.mk('wave',3),C.mk(key,3)];C.fuse(r,0,1);await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:23,set:{auto:false,soft:true},onEnd:noop,onHud:noop});
  const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.en=[];B.warn=[];B.wave=B.waves.length;B.wT=1e9;B.god=true;
  const mk=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;return e;};
  const hit=mk(5.5,5.5),near=mk(6.3,5.5),far=mk(8.7,5.5);
  const s=B.slots[0].s,b={s,slot:B.slots[0],gen:0,x:hit.x,y:hit.y,vx:7,vy:0,k:1,n:0,t:0,tr:[],small:false};Bt.strike(b,hit);
  assert(near.hp<near.max,key+' attacks nearby');
  if(key==='bolt'){assert(s.boltColor&&!s.chain);assert.equal(far.hp,far.max);assert.equal(B.unlockN.bolt,1);const hp=near.hp;Bt.strike(b,hit);assert.equal(near.hp,hp,'global cooldown prevents duplicate bolt');}
  else {assert(s.chain&&!s.boltColor);assert(far.hp<far.max,'chain can reach further via neighbors');}
  Bt.draw();Bt.stop();
 }
 console.log('OK all real achievement orb battle effects:',report);
})().catch(e=>{console.error(e);process.exitCode=1;});
