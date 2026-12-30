'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/abyss-battle-proof node tests/abyss_battle.test.js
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

const dt=1/60, advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(dt)};
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}

function fixture(layer,hard,index=0){
 // Exact 0.36.3 legacy map seeds, before the nineteen-entry weighted draw.
 const seed=({2:[462,302],3:[117,276]})[layer][index];
 const r=C.configureRun(C.newRun('forest',seed,hard),{c:{rift_win:1,...Object.fromEntries(D.COURSES.map(c=>['w_'+c.id,1]))},z:Object.fromEntries(D.RIFT_ELITES.map(e=>[e.originImg,1])),perks:[]});while(r.layer<layer)C.nextLayer(r);
 const n=r.map.flat().find(q=>q.type==='abyss');assert(n);
 n.abyss.pair=D.LEGACY_ABYSS_PAIRS[layer][index].slice();r.riftEligible=null; // legacy save predates eligibility snapshot
 const parent=r.map.flat().find(q=>q.next.includes(n.id));assert(parent);r.pos=parent.id;C.enter(r,n.id);r.balls=[C.mk('fire',3,r),C.mk('aura',3,r)];assert(C.abyssAccept(r));return {r,n};
}
async function start(run,node,cb=noop,seed=9){await Bt.start({run,node,P:C.derive(run),seed,combatSeed:seed,set:{auto:false,soft:true,shake:false},big:0,onEnd:cb});const B=Bt.B;B.manual=true;B.god=true;return B;}
const open=B=>B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
const alive=B=>B.abyssEnemies.filter(e=>e&&!e.dead);
function stopMotion(B){for(const e of B.en){e.frz=1e6;e.touch=0;e.act=null;e.gOff=1e9;e.hp=Math.max(1,e.hp);}}
(async()=>{
 let overlapFixtures=0,fractureOverlapFrames=0,volleyFrames=0,volleyShotCount=0,flankAngles=[];
 for(const layer of [2,3])for(const hard of [false,true])for(let index=0;index<2;index++){
  let {r,n}=fixture(layer,hard,index),save=JSON.parse(JSON.stringify(r)),result=null;
  const unaccepted=JSON.parse(JSON.stringify(r));unaccepted.st.abyssAccepted=false;await assert.rejects(()=>start(unaccepted,n));
  let B=await start(r,n,x=>result=x,111);assert(B.abyss);assert.equal(B.kind,'abyss');assert.equal(B.waves.length,1);assert.equal(B.waves[0].length,2);
  assert.deepEqual([...B.waves[0].map(q=>q.big.id)],n.abyss.pair);const spots=B.warn.map(w=>[w.x,w.y]);assert(Math.hypot(spots[0][0]-spots[1][0],spots[0][1]-spots[1][1])>=3,'separated arena spawn');assert(B.waves[0].every(w=>Bt.IMG[w.img]?.width));
  Bt.draw();if(layer===3&&hard&&index===0){advance(20);capture('01-duo-introduction');advance(90);}else advance(110);assert.equal(alive(B).length,2);assert.equal(B.abyssDefeated,0);const pairHp=B.abyssEnemies.map(e=>e.max);
  assert.equal(els.get('bossSecond').hidden,false);assert(els.get('bossName').textContent.includes(B.abyssPair[0].name));assert(els.get('bossPhaseLabel').textContent.includes(B.abyssPair[1].name));
  // Both actual AIs take turns, neither pair member begins a simultaneous major attack.
  const turns=new Set(),ordinary=new Set(['ring','fan3','fan5','home3','spiral','bouncers','bell_echo','compass_rose','door_hunger','eye_lights','organ_chord']);let overlapped=false,liveCapture=false,volleyCapture=false;const locked=new Map();for(let i=0;i<60*44;i++){advance();const acts=alive(B).filter(e=>e.act);if(acts.length===2){overlapped=true;assert(acts.every(e=>ordinary.has(e.act.k)),'major moves overlap');assert(Math.abs(acts[0].act.abyssBorn-acts[1].act.abyssBorn)>=.69,'ordinary starts staggered');}for(const e of acts){turns.add(e.abyssIndex);const a=e.act,q=a.abyssVolley;if(q){assert(a.abyssBorn>=(hard?15:20),'long barrage only');assert(a.w>=.95);assert(ordinary.has(a.k));const signature=JSON.stringify(q);assert(!locked.has(a)||locked.get(a)===signature,'fixed supplemental tell');locked.set(a,signature);if(!a.went){volleyFrames++;if(native&&!volleyCapture&&layer===3&&hard&&index===0&&a.t>.3){capture('05-long-volley-tell');volleyCapture=true;}}}}
   for(const b of B.eb)if(b.abyssVolley){assert.equal(b.bn,0,'supplement cannot bounce past tell');assert(b.l<=7/(3.4*B.P.ebul*B.asc.bullet*(B.T?.ebs||1))+.01);}
   const [a,b]=alive(B);if(a&&b&&a.abyssFlankGoal&&b.abyssFlankGoal&&i%60===0){const dx=a.abyssFlankGoal[0]-B.p.x,dy=a.abyssFlankGoal[1]-B.p.y,ex=b.abyssFlankGoal[0]-B.p.x,ey=b.abyssFlankGoal[1]-B.p.y;flankAngles.push((dx*ex+dy*ey)/(Math.hypot(dx,dy)*Math.hypot(ex,ey)||1));}
   if(B.hz.some(h=>h.art?.kind==='abyssRift')){assert(acts.every(e=>ordinary.has(e.act.k)),'major action overlaps fracture');if(acts.length)fractureOverlapFrames++;if(!liveCapture&&layer===3&&hard&&index===0&&B.hz.find(h=>h.art?.kind==='abyssRift')?.t>.6){capture('04-live-fracture');liveCapture=true;}}}if(overlapped)overlapFixtures++;volleyShotCount+=B.abyssVolleyShots||0;assert(B.abyssFlankN>0,'both use normal flanking goals');console.log('ordinary overlapping in fixture:',layer,hard,index,overlapped,'new shots',B.abyssVolleyShots||0);
  assert.equal(turns.size,2,'both elites actually attack');assert(B.abyssActN>=2);assert(B.abyssFissureN>=1,'fracture occurs in actual full combat');
  // Saved deterministic retry uses stored seed regardless of caller seed.
  Bt.stop();r=JSON.parse(JSON.stringify(save));B=await start(r,n,x=>result=x,777);assert.deepEqual(B.warn.map(w=>[w.x,w.y]),spots);advance(110);assert.deepEqual(B.abyssEnemies.map(e=>e.max),pairHp);
  // Same normal elite at the same layer/row and stats gives precise HP multiplier.
  const actual=[...B.abyssEnemies.map(e=>e.max)],defs=[...B.abyssPair];Bt.stop();for(let j=0;j<2;j++){
   const cmp=JSON.parse(JSON.stringify(save)),pool=D.elitePool(cmp.course,layer);await Bt.start({run:cmp,node:{type:'elite',r:n.r},P:C.derive(cmp),seed:11,set:{auto:false,soft:true},big:pool.findIndex(q=>q.id===defs[j].id),onEnd:noop});advance(110);assert(Math.abs(actual[j]/Bt.B.boss.max-(hard?D.ABYSS_RULES.hpHard:D.ABYSS_RULES.hpNormal))<1e-9);Bt.stop();
  }
  // Fixed exact warning and active damage. An escape remains; move there, then step deliberately into hot zone.
  r=JSON.parse(JSON.stringify(save));B=await start(r,n,x=>result=x);advance(110);open(B);stopMotion(B);B.hz=[];B.eb=[];B.p.x=5.5;B.p.y=9.5;B.p.inv=0;B.god=false;B.p.shield=false;B.p.orbBarrier=false;B.p.ward=0;B.hp=B.P.maxHp;B.abyssFissureAt=0;advance();let marks=B.hz.filter(h=>h.art?.kind==='abyssRift');assert(marks.length>=1);assert(marks.every(h=>h.warn>=1.2&&h.dur===D.ABYSS_RULES.duration));const fixed=marks.map(h=>[h.x,h.y]),hp=B.hp;
  const safe=[];for(let x=3;x<=7;x++)for(let y=7;y<=12;y++){const px=x+.5,py=y+.5;if(Math.hypot(px-B.p.x,py-B.p.y)<=3&&marks.every(h=>Math.hypot(px-h.x,py-h.y)>h.r+.36)&&alive(B).every(e=>Math.hypot(px-e.x,py-e.y)>e.r+.45))safe.push([px,py]);}assert(safe.length);
  for(let i=0;i<Math.floor(marks[0].warn*60)-3;i++){advance();assert.equal(B.hp,hp);assert.deepEqual(marks.map(h=>[h.x,h.y]),fixed);if(layer===3&&hard&&index===0&&i===35)capture('02-fracture-warning');}
  B.p.x=safe[0][0];B.p.y=safe[0][1];while(!marks[0].on)advance();assert.equal(B.hp,hp);advance(10);if(layer===3&&hard&&index===0)capture('03-fracture-active');
  B.p.x=marks[0].x;B.p.y=marks[0].y;B.p.inv=0;advance();assert(B.hp<hp,'actual marked circle damages');
  // First real defeat preserves second enemy, pending hostile shots, all ability state, and still plays.
  const [a,b]=B.abyssEnemies;B.p.inv=20;B.god=true;const eb=B.eb,hz=B.hz;eb.push({x:4.5,y:2.5,vx:0,vy:0,r:.15,dmg:1,t:0,l:30});const front=hz.length;
  Bt.hurt(a,1e12,{sub:true,src:C.otherStat('test','検証','ic_bomb')});assert.equal(B.abyssDefeated,1);assert(!b.dead);assert.equal(B.state,'play');assert.equal(B.eb,eb);assert.equal(B.eb.length,1);assert.equal(B.hz,hz);assert.equal(B.hz.length,front);assert.equal(B.boss,b);assert.equal(els.get('bossMask').style.width,'62%');assert.equal(els.get('bossSecondFill').style.width,'100%');advance(10);assert(!result);Bt.draw();
  B.eb=[];B.hz=[];B.abyssFissureAt=0;advance();marks=B.hz.filter(h=>h.art?.kind==='abyssRift');assert(marks.length>=1&&marks.length<=3);assert(B.abyssFissureAt-B.t<=D.ABYSS_RULES.interval*.74,'release accelerates fissures');
  Bt.hurt(b,1e12,{sub:true,src:C.otherStat('test','検証','ic_bomb')});advance(180);assert(result?.win&&result.abyss&&result.abyssDefeated===2&&!result.boss&&!result.forcedWin);assert.equal(C.abyssComplete(r,result),'abyss_core');assert(r.arts.includes('abyss_core'));assert.equal(C.abyssComplete(r,result),null);Bt.stop();
  console.log('OK pair',layer,hard,index,'spawn/HP/turns/warning/first defeat/retry/result');
 }
 assert(overlapFixtures>0,'actual ordinary attacks overlap');assert(fractureOverlapFrames>0,'ordinary barrage shares actual fracture');assert(volleyFrames>0&&volleyShotCount>0,'actual warned long supplemental volley emitted');assert(flankAngles.length>0&&flankAngles.filter(v=>v<0).length>flankAngles.length*.5,'separate intended attack directions');console.log('Overlap fixtures',overlapFixtures,'fracture overlap frames',fractureOverlapFrames,'supplement shots',volleyShotCount,'opposite goal samples',flankAngles.filter(v=>v<0).length,'/',flankAngles.length);
 // Artifact: trigger through real slot and an actual aura form launched into an enemy by Battle.tick.
 const run=C.newRun('forest',711,false);run.arts=['abyss_core'];run.balls=[C.mk('fire',3,run),C.mk('ice',3,run),C.mk('aura',4,run)];let B=await start(run,{type:'battle',r:1});assert(B.P.abyssCore);advance(110);open(B);B.en=[];B.warn=[];B.wave=B.waves.length;B.p.x=5.5;B.p.y=8.5;B.god=true;B.small=[];
 const e=Bt.addEnemy('rush',6.2,8.5);e.hp=e.max=1e6;e.frz=1e6;e.touch=0;
 const extras=Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5,z=Bt.addEnemy('rush',6.2+Math.cos(a)*1.3,8.5+Math.sin(a)*1.3);z.hp=z.max=1e6;z.frz=1e6;z.touch=0;return z;});
 function direct(idx,e,opts={}){const slot=B.slots[idx];Bt.strike({s:slot.s,slot,x:e.x,y:e.y,vx:1,vy:0,k:1,n:0,tr:[],...opts},e);}
 direct(0,e);direct(1,e);assert(!B.abyssCoreN,'different colors of same shape do not trigger');direct(2,e,{small:true});assert(!B.abyssCoreN,'child strike excluded');Bt.hurt(e,7,{dot:true,src:B.slots[2].s.stat});assert(!B.abyssCoreN,'DOT excluded');
 B.q.push(B.slots[2]);for(let i=0;i<45&&!B.abyssCoreN;i++)advance();assert.equal(B.abyssCoreN,1,'actual aura hit on same enemy triggers');const stat=Object.values(B.weaponStats).find(x=>x.name==='深淵の共鳴核');assert(stat,JSON.stringify(B.weaponStats));assert.equal(stat.dmg??stat.damage,4*(24+4*4),'4-target cap and level scale');
 direct(0,e);assert.equal(B.abyssCoreN,1,'global cool down prevents repeats');
 advance(181);B.fm=[];B.balls=[];for(const z of B.en)z.abyssCoreHits?.clear();direct(0,e);advance(115);B.q.push(B.slots[2]);advance(25);assert.equal(B.abyssCoreN,1,'1.8 second hit window enforced');
 Bt.stop();console.log('OK abyss resonance primary same enemy, same-shape/minis/DOT excluded, four-target cap, level scaling, cooldown/window');
})().catch(e=>{console.error(e);process.exitCode=1});
