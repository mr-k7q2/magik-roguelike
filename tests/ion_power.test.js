'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/ion-proof node tests/ion_power.test.js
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
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;

const near=(a,b)=>assert(Math.abs(a-b)<1e-7, a+' != '+b);
const run=C.newRun('forest',19);run.char='ion';run.ionMode='power';run.bomb='hole';
assert.equal(C.slots(run),10);assert.equal(C.slots({...run,ionMode:'normal',room:2,arts:['bag','pouch']}),15);assert.equal(C.slots(C.newRun('forest',19)),6);
const other={...C.newRun('forest',19),char:'',bomb:'hole'}; const normal={...C.newRun('forest',19),char:'ion',ionMode:'normal',bomb:'hole'};
const pi=C.derive(run),pn=C.derive(other);const nI=C.derive(normal);near(nI.spd/pn.spd,1);assert(!C.ionPower(normal));assert(!C.ionPower({...normal,ionMode:undefined}));assert(C.initialBallChoices(normal).every(c=>c.n===1));near(pi.spd/pn.spd,1.5);
const affinity=(x,P)=>C.weaponAffinity(x,P.trait,P.ionPower?'power':'normal').multiplier; // Innate multiplier is independent of new weapon affinities.
for(const k of D.ELS){const q=C.mk(k,3,run),a=C.spec(q,pn),b=C.spec(q,pi);near((b.dmg/affinity(q,pi))/(a.dmg/affinity(q,pn)),2);near(b.spd/a.spd,1.5);near(b.rangeScale/a.rangeScale,1.6);near(b.r/a.r,1.6);}
const f=C.fused(C.mk('fire',3,run),C.mk('ice',3,run));near((C.spec(f,pi).dmg/affinity(f,pi))/(C.spec(f,pn).dmg/affinity(f,pn)),2*1.08);near((C.spec(f,nI).dmg/affinity(f,nI))/(C.spec(f,pn).dmg/affinity(f,pn)),1.08);
assert(C.initialBallChoices(run).every(c=>c.n===3));assert(C.chooseInitialBall(run,C.initialBallChoices(run)[0].b));assert.equal(run.balls[0].lv,3);
for(const q of [{k:'ball',b:'egg',n:1,r:0},{k:'evo',e:0,r:3},{k:'ball',b:'egg',n:2,r:0,duplicate:true}]){C.apply(run,q,{});assert(run.balls.every(b=>b.lv>=3));}
const meta=C.normalizeMeta({c:{w_forest:1},ascBest:4,ascRecords:{forest:4}}),before=JSON.stringify(meta);run.ascension=D.ASCENSION.map(q=>q.id);run.hard=true;
 assert(C.recordAscClear(meta,run).excluded);assert.equal(JSON.stringify(meta),before);assert(C.achievementClear(run).every(([k])=>!k.startsWith('asc_')));assert(C.achievementClear(run).some(([k])=>k==='allclear'));assert(C.achievementClear(run).some(([k])=>k==='charhard_ion'));run.ascension=[];run.hard=false;normal.ascension=['move','hp'];const oldMeta=C.normalizeMeta({c:{}});assert.equal(C.recordAscClear(oldMeta,normal).pts,C.ascPts(normal.ascension));assert(C.achievementClear(normal).some(([k])=>k==='asc_mod_hp'));normal.ascension=[];
const old={...run,balls:[C.mk('fire',1),C.mk('ice',6)]};assert(C.normalizeIonBalls(old));assert(!C.normalizeIonBalls(old));assert.deepEqual(old.balls.map(b=>b.lv),[3,6]);assert.equal(C.mk('fire',1,other).lv,1);
async function init(r,shape='fire'){r.balls=[C.mk(shape,3)];await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});const B=Bt.B;B.manual=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.p.x=5.5;B.p.y=8.5;B.p.inv=0;B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));const e=Bt.addEnemy('rush',9,13);e.hp=e.max=1e6;e.frz=999;e.born=3;return B}
const advance=n=>{for(let i=0;i<n;i++)Bt.tick(1/60)};
const bullet=(x,y)=>({x,y,vx:0,vy:0,t:0,l:10,dmg:10,r:.13,bn:0});
(async()=>{
 let B=await init(run),hp=B.hp;assert.equal(B.hk,'hero_ion');B.q=[B.slots[0]];B.qT=0;advance(1);assert.equal(B.balls.length,2);assert(B.balls.some(b=>b.small&&b.dv===3));assert.equal(B.ionEchoN,1);assert(B.p.orbBarrier);assert(Bt.IMG.fx_barrier_active);Bt.damage(10);assert.equal(B.hp,hp);assert.equal(B.p.orbBarrier,false);assert.equal(B.orbBlocks,1);assert(B.p.ionBarrierAt>B.t+1.4);advance(50);assert(!B.p.orbBarrier);Bt.damage(5);assert(B.hp<hp);advance(65);assert(B.p.orbBarrier);
 // Projectile removal calls the same sole shield charge; no stacking.
 const q=bullet(B.p.x,B.p.y);B.eb.push(q);advance(1);assert(q.dead);assert.equal(B.orbBlocks,2);assert(!B.p.orbBarrier);
 advance(95);assert(B.p.orbBarrier);Bt.draw();
 // Actual placement blank, then fresh bullets outside the center move and vanish.
 B.eb=[bullet(8.5,8.5)];Bt.bomb();assert(B.eb[0].dead);assert.equal(B.bombs[0].type,'hole');let fresh=bullet(9.1,8.5),far=bullet(5.5,1.1);B.eb.push(fresh,far);advance(3);assert(fresh.x<9.1&&!fresh.dead);Bt.draw();advance(45);assert(fresh.dead&&B.ionAbsorbed>=1);assert(!far.dead);
 advance(75);assert(B.bombs.length);const late=bullet(7.5,8.5);B.eb.push(late);advance(15);assert(late.dead);advance(100);assert(!B.bombs.length);
 Bt.stop();
 // Moving forms use the 1.5 tempo factor and widened real geometry; not just stat text.
 for(const shape of ['blade','wave','tornado','quake','chain','virus','sat']){
   const measure=async r=>{const b=await init(r,shape);b.p.x=3.5;b.p.y=8.5;b.aim=0;b.q=[b.slots[0]];b.qT=0;advance(1);const f=b.fm.find(q=>!q.mini);assert(f);const field=shape==='quake'?'rad':shape==='wave'?'d':shape==='sat'?'o':shape==='virus'?'travel':'x';const before=f[field]||0;advance(4);const speed=f[field]-before,range=f.range;Bt.draw();Bt.stop();return{speed,range}};
   const a=await measure(other),b=await measure(run);near(b.speed/a.speed,1.5);near(b.range/a.range,1.6);
 }
 B=await init(normal);assert.equal(B.hk,'hero_ion_young');assert(Bt.IMG.hero_ion_young);assert.equal(D.heroImg('ion','_cheer','normal'),'hero_ion_young');B.p.hurt=.2;Bt.draw();B.state='lose';Bt.draw();B.state='win';Bt.draw();B.state='play';B.p.hurt=0;hp=B.hp;B.q=[B.slots[0]];B.qT=0;advance(1);assert.equal(B.balls.length,1);assert(!B.ionEchoN);assert(!B.p.orbBarrier);Bt.damage(10);assert(B.hp<hp);Bt.bomb();const regular=bullet(9.1,8.5);B.eb.push(regular);advance(20);assert.equal(regular.x,9.1);assert(!regular.dead);Bt.stop();
 console.log('PASS Ion exact orb stats all attributes, level floor and legacy migration, one regenerating shield contact/projectile, real placed bomb blank + new projectile suction until detonation, non-Ion unchanged');
})().catch(e=>{console.error(e);process.exitCode=1;});
