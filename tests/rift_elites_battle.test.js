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


const allMeta=()=>({c:{rift_win:1,...Object.fromEntries(D.COURSES.map(c=>['w_'+c.id,1]))},z:Object.fromEntries(D.RIFT_ELITES.map(e=>[e.originImg,1])),perks:[]});
const clone=o=>JSON.parse(JSON.stringify(o)),open=B=>B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
function fixture(id,layer,hard,rank=0){
 for(let seed=1;seed<10000;seed++){
  const r=C.configureRun(C.newRun('forest',seed,hard),allMeta());while(r.layer<layer)C.nextLayer(r);
  r.riftRank=rank;if(rank)r.arts=['rift_prism'];
  const n=r.map.flat().find(q=>q.type==='rift');if(!n)continue;C.enter(r,n.id);
  if(C.riftEnemy(r)?.id!==id)continue;assert(C.riftAccept(r));return {r,n};
 }throw Error(id+' fixture');
}
async function start(r,n,cb=noop,seen=noop,seed=9){
 // Legacy accepted snapshots have no mob snapshot. Isolate the 19 signature attacks
 // here; new staggered-roster invariants are exercised in rift_swarm.test.js.
 delete r.riftMobEligible;
 await Bt.start({run:r,node:n,P:C.derive(r),seed,combatSeed:seed,set:{auto:false,soft:true,shake:false},big:0,onEnd:cb,onSeen:seen});
 const B=Bt.B;B.manual=true;B.god=true;return B;
}
const soft=new Set(['ring','fan3','fan5','home3','spiral','bouncers','rift_tide','rift_frost','rift_lens','rift_stitch','rift_choir','rift_vault','rift_wrap','rift_wolf','rift_furnace','rift_orbit','rift_mass','rift_jester','rift_reverse']);
(async()=>{
 for(const def of D.RIFT_ELITES)for(const hard of [false,true]){
  let {r,n}=fixture(def.id,def.layer,hard,hard?2:0);const save=clone(r),seen=[];let result;
  let B=await start(r,n,q=>result=q,key=>seen.push(key),13);assert(B.riftElite&&B.riftElite.id===def.id);assert.equal(B.total,1);assert.equal(B.waves.length,1);const spot=B.warn.map(q=>[q.x,q.y]);advance(130);assert(seen.includes(def.img));assert.equal(B.en.length,1);assert(B.boss.big.id===def.id);assert.deepEqual([...B.boss.gims],[def.gim]);assert(Bt.IMG[def.img].width>0);assert(B.boss.max>0);
  open(B);const e=B.boss;e.x=5.5;e.y=6.5;B.p.x=5.5;B.p.y=10.5;e.gT=100;e.goal=[e.x,e.y];e.gf=null;e.cd=-1;e.act=null;e.pi=0;e.gOff=1e9;B.eb=[];B.hz=[];B.trialFractureAt=1e6;let a,preview,shotCount=0,marks=0,beam=0,dash=false,returnShot=false;
  for(let i=0;i<60*8;i++){
    advance();
    if(e.act?.k===def.id){if(a&&e.act!==a)break;a=e.act;
      if(!a.went&&a.t>.35&&!preview){assert(a.w>=1.10);assert((a.riftRays?.length||0)+(a.riftMarks?.length||0)>0,def.id+' has scope');preview=JSON.stringify([a.riftRays,a.riftMarks]);capture(def.id+'-'+(hard?'hard':'normal'));}
      if(a.riftDash&&a.riftDash.progress>.2)dash=true;
      beam+=a.riftRays?.filter(q=>q.kind==='beam'&&a.t-a.w>=q.at&&a.t-a.w<q.at+.32).length||0;
      marks+=B.hz.filter(q=>q.art?.kind==='riftEliteFloor').length;
      if(!a.went&&preview&&a.t<2)assert.equal(JSON.stringify([a.riftRays,a.riftMarks]),preview,'fixed tell');
    }
    shotCount=B.riftSignatureShots||0;
    for(const b of B.eb.filter(q=>q.riftSignature===def.id)){assert.equal(b.bn,0);if(b.riftReturn&&b.rd)returnShot=true;}
    assert.equal(B.en.length,1,'never summon');
  }
  assert(preview,def.id+' actual tell');if(['rift_dune','rift_root','rift_tail'].includes(def.id))assert(marks);else if(def.id==='rift_cinder')assert(beam);else if(def.id==='rift_knot')assert(beam&&shotCount);else if(def.id==='rift_molt')assert(dash&&shotCount);else assert(shotCount);if(def.id==='rift_stitch')assert(returnShot);
  // Genuine victory and deterministic retry from accepted snapshot.
  Bt.stop();r=clone(save);B=await start(r,n,q=>result=q,noop,777);assert.deepEqual(B.warn.map(q=>[q.x,q.y]),spot);advance(130);Bt.hurt(B.boss,1e12,{sub:true,src:C.otherStat('fixture','検証','ic_bomb')});advance(150);assert(result?.win&&!result.boss&&!result.big);assert.equal(C.riftComplete(r),hard?3:1);assert.equal(C.riftComplete(r),null);Bt.stop();
  console.log('PASS',def.id,hard?'HARD':'NORMAL','shots',shotCount,'floor',marks,'beam',beam,'dash',dash,'return',returnShot);
 }
 // Use genuine damage (no god mode), same locked tell and active marked hit for every signature.
 for(const def of D.RIFT_ELITES){
   const {r,n}=fixture(def.id,def.layer,false);const B=await start(r,n);advance(130);open(B);const e=B.boss;
   e.x=5.5;e.y=6.5;B.p.x=5.5;B.p.y=10.5;e.gT=100;e.goal=[e.x,e.y];e.gf=null;e.cd=-1;e.act=null;e.pi=0;e.gOff=1e9;B.eb=[];B.hz=[];B.trialFractureAt=1e6;
   advance(30);const a=e.act;assert(a?.k===def.id&&!a.went);
   const ray=a.riftRays[0],mark=a.riftMarks[0];assert(ray||mark);let x,y;
   if(ray){const d=Math.min(ray.len*.65,2);x=ray.x+Math.cos(ray.angle)*d;y=ray.y+Math.sin(ray.angle)*d;}else{x=mark.x;y=mark.y;}
   B.p.x=x;B.p.y=y;B.hp=B.P.maxHp;B.p.inv=0;B.p.shield=false;B.p.orbBarrier=false;B.p.ward=0;B.god=false;
   const hp=B.hp;while(a.t<a.w-2*dt){advance();assert.equal(B.hp,hp,def.id+' warn no damage');}
   for(let i=0;i<180&&B.hp===hp;i++)advance();
   assert(B.hp<hp,def.id+' actual announced path causes damage');Bt.stop();
 }
 console.log('PASS all nineteen exact announced trajectories/floors cause actual damage only after warning');
 // Walk the player with Battle's real movement input, away from fixed marks (no roll/invulnerability).
 const seg=(x,y,q)=>{const dx=q.x2-q.x,dy=q.y2-q.y,u=Math.max(0,Math.min(1,((x-q.x)*dx+(y-q.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-q.x-u*dx,y-q.y-u*dy);};
 for(const def of D.RIFT_ELITES){
   const {r,n}=fixture(def.id,def.layer,false);const B=await start(r,n);advance(130);for(let i=0;i<120&&B.boss?.born<=1.2;i++)advance();assert(B.state==='play'&&B.boss?.born>1.2,'battle clock and foe age begin only after cut-in');open(B);const e=B.boss;
   e.x=5.5;e.y=6.5;B.p.x=5.5;B.p.y=10.5;e.gT=100;e.goal=[e.x,e.y];e.gf=null;e.cd=-1;e.act=null;e.pi=0;e.gOff=1e9;B.eb=[];B.hz=[];B.trialFractureAt=1e6;
   advance();const a=e.act;assert(a?.k===def.id);
   const rays=a.riftRays||[],marks=a.riftMarks||[],p=B.p,candidates=[];
   for(let x=1.5;x<=9.5;x+=.25)for(let y=7;y<=12.5;y+=.25){const d=Math.hypot(x-p.x,y-p.y);if(d>=.7&&d<=a.w*B.P.spd*.72&&rays.every(q=>seg(x,y,q)>q.width+.43)&&marks.every(q=>Math.hypot(x-q.x,y-q.y)>q.r+.43)&&Math.hypot(x-e.x,y-e.y)>e.r+.65)candidates.push([x,y,d]);}
   candidates.sort((a,b)=>a[2]-b[2]);assert(candidates.length,def.id+' walking escape');const [x,y]=candidates[0];B.bot=(B,move)=>{const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);move(d>.04?[dx/Math.max(d,.45),dy/Math.max(d,.45)]:[0,0]);};
   B.hp=B.P.maxHp;B.p.inv=0;B.p.shield=false;B.p.orbBarrier=false;B.p.ward=0;B.god=false;const hp=B.hp;while(a.t<a.w-dt)advance();assert(Math.hypot(x-p.x,y-p.y)<.2);
   for(let i=0;i<200;i++){advance();if(!e.act){e.cd=1e6;e.gT=1e6;e.goal=[e.x,e.y];e.gf=null;}assert.equal(B.hp,hp,def.id+' actual escape');}Bt.stop();
 }
 console.log('PASS real walking escape against all nineteen signatures without invulnerability');
 const original=[...D.ABYSS_PAIRS[2].map((p,i)=>[2,'old-'+i,p]),...D.ABYSS_PAIRS[3].map((p,i)=>[3,'old-'+i,p])],
  origin=Object.entries(D.RIFT_ORIGIN_PAIRS).map(([course,p],i)=>[i%2?3:2,course,p]),
  mixed=[[2,'mixed-a',['rift_root','rift_orbit']],[3,'mixed-b',['rift_mass','rift_jester']]];
 const targets=[...original,...origin,...mixed];
 const key=pair=>[...pair].sort().join(','),ids=C.riftEligible(allMeta()),seeds=new Map();
 for(const layer of [2,3]){
   const wanted=new Set(targets.filter(t=>t[0]===layer).map(t=>key(t[2])));
   for(let seed=10;seed<60000&&wanted.size;seed++){
     const n=C.makeMap(seed,layer,'forest',true,ids).flat().find(q=>q.type==='abyss');
     if(n&&wanted.has(key(n.abyss.pair))){seeds.set(layer+':'+key(n.abyss.pair),seed);wanted.delete(key(n.abyss.pair));}
   }assert.equal(wanted.size,0,'actual weighted map selects all target pairs');
 }
 for(const [layer,label,pair] of targets)for(const hard of [false,true]){
  let r=C.configureRun(C.newRun('forest',seeds.get(layer+':'+key(pair)),hard),allMeta());while(r.layer<layer)C.nextLayer(r);
  const n=r.map.flat().find(q=>q.type==='abyss'&&key(q.abyss.pair)===key(pair));
  assert(n,label+' actual weighted pair');const parent=r.map.flat().find(q=>q.next.includes(n.id));r.pos=parent.id;C.enter(r,n.id);assert(C.abyssAccept(r));
  let result;const B=await start(r,n,q=>result=q);advance(130);assert.equal(B.abyssEnemies.length,2);assert(B.abyssEnemies.every(e=>e.big.riftElite));assert.equal(B.total,2);const casts=new Set();let overlap=0,major=0,fractures=0;
  for(let i=0;i<60*55;i++){advance();const acts=B.en.filter(e=>e.act);for(const e of acts)if(e.act.k===e.big.id)casts.add(e.big.id);if(acts.length===2){overlap++;assert(acts.every(e=>soft.has(e.act.k)));assert(Math.abs(acts[0].act.abyssBorn-acts[1].act.abyssBorn)>=.69);}if(acts.some(e=>!soft.has(e.act.k)))major++;if(B.hz.some(h=>h.art?.kind==='abyssRift')){assert(acts.every(e=>soft.has(e.act.k)));fractures++;}}
  assert.equal(casts.size,2);assert(B.abyssFlankN>0&&fractures>0&&overlap>0,'each tested pair actually shares ordinary pressure');const [a,b]=B.abyssEnemies;for(let t=0;t<180&&a.gone>B.t;t++)advance();Bt.hurt(a,1e12,{sub:true,src:C.otherStat('fixture','検証','ic_bomb')});assert(!b.dead&&B.state==='play'&&B.abyssDefeated===1);for(let t=0;t<180&&b.gone>B.t;t++)advance();Bt.hurt(b,1e12,{sub:true,src:C.otherStat('fixture','検証','ic_bomb')});advance(150);assert(result?.win&&result.abyssDefeated===2);assert.equal(C.abyssComplete(r,result),'abyss_core');Bt.stop();console.log('PASS abyss',layer,hard,label,'distinct cast',casts.size,'ordinary overlap',overlap,'major frames',major,'fissure frames',fractures);
 }
 // Layer-1 adjustment only; all other elite HP factors are exactly the pre-existing rule.
 let longShots=0,lateEchoFrames=0,trialShared=0,fractureCount=0;
 for(const hard of [false,true])for(const layer of [1,2,3]){
   const id=layer===3?'rift_lens':'rift_frost';const {r,n}=fixture(id,layer,hard,hard?2:0),B=await start(r,n);advance(130);
   const e=B.boss,baseHp=780*e.big.hp*B.sc*(B.P.wrath?1.2:1)*(B.P.wrathI?.88:1)*(B.P.hexEliteHp||1)*(B.T?.bigHp||1)*D.LONG.hp[B.li];
   assert(Math.abs(e.max/baseHp-(layer===1?.70:1))<1e-9,'only first-layer dedicated HP factor');
   const threshold=hard?15:20;let photo=false;
   for(let i=0;i<60*65;i++){advance();
      if(B.t<threshold)assert(!B.riftVolleyShots);
      const a=e.act,q=a?.abyssVolley;
      if(q){assert(B.t-a.t>=threshold-.02&&a.w>=1.05);assert(soft.has(a.k));if(q.delay>0&&!q.done&&a.went){lateEchoFrames++;if(!photo){capture('long-pressure-'+layer+'-'+hard);photo=true;}}}
      for(const b of B.eb)if(b.abyssVolley)assert.equal(b.bn,0);
      const fracture=B.hz.filter(h=>h.trial&&!h.dead);if(fracture.length&&a){assert(soft.has(a.k));assert(B.t>=threshold);trialShared++;}
   }
   longShots+=B.riftVolleyShots||0;fractureCount+=B.trialFractureN||0;
   console.log('PASS long pressure',layer,hard,'shots',B.riftVolleyShots||0,'fractures',B.trialFractureN||0);Bt.stop();
 }
 assert(longShots>0&&lateEchoFrames>0&&trialShared>0&&fractureCount>0);
 console.log('PASS long-pressure actual shots',longShots,'delayed echo frames',lateEchoFrames,'fracture co-existence frames',trialShared);
 for(const hard of [false,true]){
   const r=C.configureRun(C.newRun('forest',1,hard),{c:{},perks:[]});
   const n=r.map.flat().find(q=>q.type==='rift');assert(n);C.enter(r,n.id);assert.equal(C.riftEnemy(r),null);assert(C.riftAccept(r));
   const B=await start(r,n);assert(!B.riftElite&&B.total>1&&B.waves.every(w=>w.every(s=>typeof s==='string')));Bt.stop();
 }
 const expanded={c:{w_forest:1,h_desert:1},perks:[]},origins=new Set([...D.RIFT_ORIGIN_PAIRS.forest,...D.RIFT_ORIGIN_PAIRS.desert]);let found=new Map();
 for(let seed=1;seed<1000&&found.size<4;seed++){const r=C.configureRun(C.newRun('forest',seed,true),expanded),n=r.map.flat().find(q=>q.type==='rift');if(!n)continue;C.enter(r,n.id);const q=C.riftEnemy(r);assert(origins.has(q.id));found.set(q.id,{r,n});}
 assert.equal(found.size,4,'both cleared courses appear in replay forest');const {r:cross,n:crossNode}=found.get(D.RIFT_ORIGIN_PAIRS.desert[0]);assert(C.riftAccept(cross));const crossB=await start(cross,crossNode);assert(crossB.riftElite.id===D.RIFT_ORIGIN_PAIRS.desert[0]);Bt.stop();
 console.log('PASS initial uncleared forest keeps ordinary trials and desert origin appears in replay forest after another course clear');
 for(const hard of [false,true]){
   let r=C.configureRun(C.newRun('forest',1,hard),{c:{[hard?'h_forest':'w_forest']:1},perks:[]});
   const n=r.map.flat().find(q=>q.type==='rift');assert(n);C.enter(r,n.id);
   assert(D.RIFT_ORIGIN_PAIRS.forest.includes(C.riftEnemy(r).id));assert(C.riftAccept(r));const B=await start(r,n);
   assert(B.waves[0].length===1&&D.RIFT_ORIGIN_PAIRS.forest.includes(B.riftElite.id));Bt.stop();
 }
 console.log('PASS forest normal or hard clear enables the same two dedicated origins');
 const {r,n}=fixture('rift_molt',2,false);const unaccepted=clone(r);unaccepted.st={};await assert.rejects(()=>start(unaccepted,n));r.st.riftEncounter.id='invalid';await assert.rejects(()=>start(r,n));console.log('PASS rejects corrupted stored encounter');
})().catch(e=>{console.error(e);process.exitCode=1});
