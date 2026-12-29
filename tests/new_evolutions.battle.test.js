'use strict';
// Deterministic execution of real battle.js through its exported Battle.start/tick/draw.
// Canvas and DOM mocked only. A separate Playwright test exercises the live browser.
const assert = require('node:assert/strict'), vm = require('node:vm');
const fs = require('node:fs'), path = require('node:path');
const D = require('../docs/data.js'), C = require('../docs/core.js'), A = path.join(__dirname, '../docs/assets');
const drawn = new Set(), els = new Map(), noop = () => {};
const signatureTest=process.env.TEST_SIGNATURE_FX==='1';if(signatureTest)for(let i=22;i<=33;i++)D.ASSET_REVISIONS['fx_evo_'+i]||='mock';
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
class ImageMock { constructor(){this.width=512;this.height=512;} set src(v){this._src=v;assert(fs.existsSync(path.join(A,v.replace(/^assets\//,'').split('?')[0]))||/^assets\/evo_(22|23|24|25|26|27|28)\.webp/.test(v)||signatureTest&&/^assets\/fx_evo_(2[2-9]|3[0-3])\.webp(?:\?.*)?$/.test(v),'loaded file exists: '+v);this.onload();} get src(){return this._src;} }
const math=Object.create(Math);math.random=C.rng(34821);
const context={C,D,Math:math,Image:ImageMock,document:{body:el(),getElementById,createElement:el,querySelector:getElementById,querySelectorAll:()=>[],addEventListener:noop,hidden:false},
  innerWidth:390,innerHeight:844,performance:{now:()=>0},location:{search:'?debug'},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout,clearTimeout,console};
context.window=context;
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8').replace('window.Battle = {','window.evoTest={formMake,formStep,eggStep,eggAttach,eggCreate,orbBarrierGuard,reversalCharge,cometSegment,cometStep,beamEcho,unlockHit,vortexMark,vortexCollapse,signatureFx,signatureAssets};window.Battle = {'), context);

(async()=>{
 const Bt=context.Battle,T=context.evoTest,ids=[22,23,24,25,26,27,28];
 const recs=ids.map(i=>D.EVOS[i]);assert.deepEqual(recs.map(e=>e.k),['echoBeam','vortexCore','reversalShield','timeCocoon','prismaticTrail','radiationBeam','neutronStar']);
 const fuseList=keys=>keys.slice(1).reduce((z,k)=>C.fused(z,C.mk(k,3)),C.mk(keys[0],3));
 for(const i of ids){const z=fuseList(D.EVOS[i].els);assert.equal(z.e,i);assert.equal(C.ballImg(z),'evo_'+i);assert(C.spec(z,C.derive(C.newRun('forest',1)))[D.EVOS[i].k]);}
 for(const keys of [['grav','moon','star'],['moon','grav','star'],['grav','star','moon']])assert.equal(fuseList(keys).e,17);
 for(const keys of [['star','moon','grav'],['star','grav','moon']])assert.equal(fuseList(keys).e,28);
 async function start(id,ball=null){
  const r=C.newRun('forest',19);r.balls=[ball||fuseList(D.EVOS[id].els)];r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set:{auto:false,soft:true,shake:false},onEnd:noop,onHud:noop});
  const B=Bt.B;if(signatureTest)B.signatureLog=new Set();while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;
  B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;return B;
 }
 const mk=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;return e;};
 const time=n=>{for(let i=0;i<Math.round(n*60);i++){Bt.tick(1/60);if(signatureTest&&i%7===0)Bt.draw();}};
 const sig=(B,i)=>{if(signatureTest){Bt.draw();assert(B.signatureLog.has(i),'signature event '+i);assert([...drawn].some(x=>x.includes('fx_evo_'+i+'.webp')),'signature draw '+i);}};
 const proj=(B,e)=>({s:B.slots[0].s,slot:B.slots[0],gen:0,x:e.x,y:e.y,vx:7,vy:0,k:1,n:0,t:0,tr:[],bn:10,rot:0,small:false});
 // Actual original reflected path and delayed replay are identical. Moves into the path
 // after firing are struck; the normal contact echo doesn't add another recursive echo.
 {
 const B=await start(22),s=B.slots[0].s,e=mk(5.5,7.5),f=T.formMake(s,-Math.PI/2,null),pts=JSON.stringify(f.pts);
 time(.28);assert(!B.echoBeamN);assert(e.hp<e.max);e.x=8.5;time(.10);const echo=B.fm.find(q=>q.echoReplay);assert(echo);assert.equal(JSON.stringify(echo.pts),pts);assert.equal(echo.mult,.48);assert.equal(B.echoBeamN,1);assert(!echo.s.echoStrike&&!echo.s.orbComet);e.x=5.5;
 const hp=e.hp;time(.28);assert(e.hp<hp);time(.5);assert.equal(B.echoBeamN,1);sig(B,22);Bt.draw();Bt.stop();
 }
 // The vortex records distinct, actually moved/hit targets and only collapses once.
 {
 const B=await start(23),s=B.slots[0].s,e=mk(6.8,8.8),e2=mk(4.3,8.8),f=T.formMake(s,-Math.PI/2,null);
 const before=e.x;time(.4);assert(e.x<before);assert(f.vortexSeen.has(e)&&f.vortexSeen.has(e2));assert(f.vortexSeen.size===2);
 // Direct actual expiry in a test arena with target repositioned in the final circle.
 f.t=f.l-.01;e.x=f.x;e.y=f.y;const hp=e.hp;time(.03);assert.equal(B.vortexBurstN,1);assert.equal(B.vortexLast.n,2);assert(e.hp<hp);time(.1);assert.equal(B.vortexBurstN,1);sig(B,23);Bt.stop();
 }
 // Mirror charges only after actual successful guard / absorbed shots; 3 distinct
 // enemy bullets trigger a real counter attack without decreasing player HP.
 {
 const B=await start(24),s=B.slots[0].s,e=mk(6.5,9.2);B.god=false;B.p.inv=0;const hp=B.hp,eh=e.hp;
 for(let i=0;i<3;i++){B.p.orbBarrier=true;B.p.reversalSource=s;const q={x:B.p.x,y:B.p.y,dead:false};assert(T.orbBarrierGuard(q));assert(q.dead);assert(!T.orbBarrierGuard(q));}
 assert.equal(B.hp,hp);assert.equal(B.reversalChargeN,3);assert.equal(B.reversalBurstN,1);assert(e.hp<eh);assert.equal([...B.reversalCharges.values()][0].n,0);
 // Normal unowned barrier does not charge; an actual deflect absorption does.
 B.p.orbBarrier=true;B.p.reversalSource=null;assert(T.orbBarrierGuard({x:5.5,y:9.5}));assert.equal(B.reversalChargeN,3);
 const shot={x:e.x+.3,y:e.y,vx:0,vy:1,r:.13,t:0,l:5,dmg:8};B.eb.push(shot);T.unlockHit(proj(B,e),e);assert(shot.dead);assert.equal(B.reversalChargeN,4);sig(B,24);Bt.draw();Bt.stop();
 }
 // Time cocoon applies a slow during parasitism, hatches three times once,
 // then the main egg continues and seeks another host on defeat.
 {
 const B=await start(25),s=B.slots[0].s,e=mk(5.5,8.8),next=mk(6.1,8.8),q=T.eggCreate(s,-Math.PI/2,null,1,B.slots[0]);assert(T.eggAttach(q,e));
 time(.8);assert(e.slow>0&&e.slowK<=.55);assert(!B.cocoonHatchN);
 time(1.8);assert.equal(B.cocoonHatchN,1);assert.equal(B.cocoonPulseN,3);assert.equal(q.host,e);assert.equal(B.eggs.length,1);time(.7);assert.equal(B.cocoonHatchN,1);
 e.dead=true;e.hp=0;time(.7);assert.equal(q.host,next);assert.equal(B.eggs.length,1);sig(B,25);Bt.draw();Bt.stop();
 }
 // Physically reflected comet creates progressively stronger and longer tails
 // with cap5; stationary afterglow never recursively generates another tail.
 {
 const B=await start(26),s=B.slots[0].s,e=mk(3.2,4.5),b=proj(B,e);b.slot=B.slots[0];b.x=1.02;b.y=3;b.vx=-7;b.vy=0;
 for(let i=0;i<7;i++){b.x=1.02;b.vx=-7;b.vy=0;Bt.stepBall(b,.03);}
 assert(b.cometReflect>=7);b.x=2.5;b.y=4.5;b.vx=7;b.vy=0;Bt.stepBall(b,.2);const q=B.cometTails.find(q=>q.refl===5);assert(q);assert(Math.abs(q.l-1.85)<1e-9);assert(Math.abs(q.damage-s.dmg*.24*2.25)<1e-9);
 const hp=e.hp,n=B.cometTails.length;T.cometStep();assert(e.hp<hp);assert.equal(B.cometTails.length,n);sig(B,26);Bt.draw();Bt.stop();
 }
 // Hot beam extends actual width and persists, hits targets entering path after
 // the live light, but doesn't apply damage beyond the same path.
 {
 const B=await start(27),s=B.slots[0].s,e=mk(5.5,7.5),late=mk(8.5,7.5),f=T.formMake(s,-Math.PI/2,null);assert(s.burn>0&&s.poison>0);assert(f.l>1.4);
 time(.70);assert(e.hp<e.max);late.x=5.5;const hp=late.hp;time(.42);assert(late.hp<hp);assert(B.radiationN>0);assert.equal(f.pts[0][0],5.5);time(.6);assert(!B.fm.includes(f));sig(B,27);Bt.draw();Bt.stop();
 }
 // Star-only branch really pierces, retains homing/crit, and emits 3 pulses
 // from the impact point rather than another long vacuum.
 {
 const B=await start(28),s=B.slots[0].s,e=mk(5.5,7.8),near=mk(6.2,7.9),far=mk(9.8,7.9);assert(s.home>0&&s.crit>.2&&s.pierce&&!s.eater);
 const hp=near.hp;T.unlockHit(proj(B,e),e);assert(near.hp<hp);assert.equal(far.hp,far.max);T.unlockHit(proj(B,e),e);time(.50);assert.equal(B.neutronPulseN,3);sig(B,28);Bt.draw();Bt.stop();
 }
 // Explicit reverse of a named evolution keeps the chosen wave, with the
 // evolved tornado as color (mini tornado generated by ordinary color hit).
 {
 const z=C.fused(C.mk('wave',3),fuseList(['tornado','grav']));assert.equal(C.els(z)[0],'wave');assert.equal(z.e,23);const B=await start(23,z),s=B.slots[0].s;assert(s.vortexCore&&s.tornC&&s.form==='wave');Bt.stop();
 }
 if(signatureTest){
  const B=await start(22);for(let i=0;i<40;i++)T.signatureFx(22,5,5,1,.3);
  assert.equal(B.fx.filter(q=>q.k==='evoSignature').length,2,'soft visual cap');const n=B.fx.length;T.signatureFx(99,5,5,1,.3);assert.equal(B.fx.length,n,'missing art leaves real effects intact');
  assert.deepEqual(Array.from(T.signatureAssets([{s:{echoBeam:true,eSoulChain:true}}])),['fx_evo_22','fx_evo_33']);Bt.stop();
 }
 console.log('PASS all seven new evolutions mechanics, append-only IDs, selected shape, timed actual hits and bounded recursion');
})().catch(e=>{console.error(e);process.exitCode=1;});
