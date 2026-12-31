// node tests/layer_elites.test.js — real Battle VM; asset requests mocked, not game logic
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
const bgmCalls=[];ctx.MUS={on:true,pace:noop,heat:noop,vol:noop};ctx.RAREBGM={prime:(k)=>{bgmCalls.push(['prime',k]);return Promise.resolve(true)},start:(k)=>{bgmCalls.push(['start',k]);return Promise.resolve(true)},stop:()=>{bgmCalls.push(['stop'])}};
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const bodyClear=(B,e)=>{
 const r=e.br-.025;
 if(e.x-r<1||e.y-r<1||e.x+r>10||e.y+r>16)return false;
 for(let y=Math.floor(e.y-r);y<=Math.floor(e.y+r);y++)for(let x=Math.floor(e.x-r);x<=Math.floor(e.x+r);x++)if(B.m[y][x]){
  const dx=e.x-Math.max(x,Math.min(x+1,e.x)),dy=e.y-Math.max(y,Math.min(y+1,e.y));
  if(dx*dx+dy*dy<r*r-1e-8)return false;
 }return true;
};
(async()=>{
 const Bt=ctx.Battle, rares=D.BOSS_RARE;
 assert.equal(D.RARE_BOSS_RATE,.01);assert.equal(rares.length,4);assert.deepEqual(D.ELITE_LAYERS.map(a=>a.length),[8,8,8]);
 for(const c of D.COURSES){
   for(let l=1;l<=3;l++){const normal=D.BL[c.id][l-1];assert.equal(D.bossPool(c.id,l).length,normal.length+(l===3&&!c.independent?4:0));for(const q of rares)assert(!D.elitePool(c.id,l).some(e=>e.id===q.id));if(l<3)assert.strictEqual(D.pickBoss(c.id,l,.1,0),normal[0]);}
   if(c.independent){assert.equal(D.pickBoss(c.id,3,.1,0),D.BL[c.id][2][0]);continue;}
   for(let i=0;i<4;i++){assert.strictEqual(D.pickBoss(c.id,3,.7,(i+.5)*.01),rares[i]);assert.strictEqual(D.pickBoss(c.id,3,.7,.99,D.BL[c.id][2].length+i),rares[i]);}
   assert.strictEqual(D.pickBoss(c.id,3,.1,.04),D.BL[c.id][2][0]);
   assert.strictEqual(D.pickBoss(c.id,3,.1,0,0),D.BL[c.id][2][0]);
 }
 // Synthetic registry entries avoid prematurely introducing unapproved lore/assets.
 const fixture={...D.BL.overworld[2][0],id:'test_exclusive_hard',name:'test exclusive hard'};
 const ordinary={...D.BL.overworld[2][1],id:'test_exclusive_normal',name:'test exclusive normal'};
 const prior=D.HARD_FINAL_BOSSES.overworld, priorNormal=D.NORMAL_FINAL_BOSSES.overworld;
 D.HARD_FINAL_BOSSES.overworld=fixture;D.NORMAL_FINAL_BOSSES.overworld=ordinary;
 for(const co of D.COURSES)for(let l=1;l<=D.courseFinalLayer(co.id);l++)for(const hard of [false,true]){
  const pool=D.bossPool(co.id,l,hard),exclusive=co.id==='overworld'&&l===4, fixed=hard?fixture:ordinary;
  if(exclusive){assert.deepEqual(pool,[fixed]);assert.strictEqual(D.pickBoss(co.id,l,.95,.01,-1,hard),fixed);assert.strictEqual(D.pickBoss(co.id,l,.95,.01,0,hard),fixed);}
  else{assert(!pool.includes(fixture)&&!pool.includes(ordinary));assert(![ordinary,fixture].includes(D.pickBoss(co.id,l,.95,.01,-1,hard)));}
 }
 for(const hard of [false,true]){
  const r=C.newRun('overworld',321,hard);r.layer=4;r.map=C.makeMap(r.seed,4,'overworld');r.balls=[C.mk('fire',2)];r.hp=70;
  const node=r.map.flat().find(n=>n.type==='boss');r.node=node.id;
  await Bt.start({run:r,node,big:-1,P:C.derive(r),seed:42,set:{auto:false,soft:true},onSeen:noop,onEnd:noop});
  const B=Bt.B;assert.strictEqual(B.waves[0][0].big,hard?fixture:ordinary);for(let j=0;j<180&&!B.boss;j++)Bt.tick(1/30);
  assert.strictEqual(B.boss.big,hard?fixture:ordinary);Bt.stop();
 }
 if(prior)D.HARD_FINAL_BOSSES.overworld=prior;else delete D.HARD_FINAL_BOSSES.overworld;
 if(priorNormal)D.NORMAL_FINAL_BOSSES.overworld=priorNormal;else delete D.NORMAL_FINAL_BOSSES.overworld;
 const hist=new Map(rares.map(q=>[q.id,0]));let total=0;
 for(let seed=0;seed<100000;seed++){const r=C.rng(C.hash(seed,'boss','rare-final-boss',2)),b=D.pickBoss('forest',3,.5,r());if(b.rareBoss){hist.set(b.id,hist.get(b.id)+1);total++;}}
 assert(total>3650&&total<4350,JSON.stringify([...hist]));for(const n of hist.values())assert(n>870&&n<1130);
 let tested=0;
 for(const co of ['forest','mirror'])for(let i=0;i<rares.length;i++){
  const q=rares[i],r=C.newRun(co,77+i);r.layer=3;r.map=C.makeMap(r.seed,3);r.balls=[C.mk('fire',2)];r.hp=70;const node=r.map.flat().find(n=>n.type==='boss');r.node=node.id;
  let seen=[],out=null;bgmCalls.length=0;
  await Bt.start({run:r,node,big:D.BL[co][2].length+i,P:C.derive(r),seed:41+i,set:{auto:false,soft:true},onEnd:r=>out=r,onSeen:k=>seen.push(k)});
  const B=Bt.B;B.god=true;B.manual=true;assert.equal(B.rareBoss,q.id);assert(!B.rare);assert.equal(B.rareBgm,q.bgm);assert(bgmCalls.some(c=>c[0]==='prime'&&c[1]===q.bgm));assert(!bgmCalls.some(c=>c[0]==='start'&&c[1]===q.bgm));
  for(let j=0;j<180&&!B.boss;j++)Bt.tick(1/30);
  const e=B.boss;assert(e?.boss);assert(bgmCalls.some(c=>c[0]==='start'&&c[1]===q.bgm));assert.equal(e.big.id,q.id);assert(seen.includes(q.img));assert.deepEqual(Array.from(e.gims),q.gims);assert.equal(e.sp.t,q.sp.t);
  assert(Math.abs(e.max/(1400*B.sc*q.hp*D.LONG.hp[2]*(B.T?.bigHp||1)*(B.P.hexEliteHp||1))-1)<.01);
  // The exile's first vessel now installs its own six authored moves at spawn,
  // replacing the historical registry's generic clones entry. Require every
  // actual first-vessel move, not merely the original metadata subset.
  const expected=q.id==='l3_exile'?['exile_shed','exile_parry','exile_roll','exile_flint','exile_pan','exile_cursed']:q.pats;
  if(q.id==='l3_exile')assert.deepEqual(Array.from(e.big.pats),expected);
  const noGenericEscort=()=>{
    assert(!B.en.some(m=>!m.dead&&(m.pin||m.ghost)) ,q.id+' generic pin/clone escort');
    assert(!B.warn.some(w=>w.s==='pinata'),q.id+' generic pin summon');
    assert(e.act?.k!=='clones',q.id+' generic clone attack');
  };
  const acts=new Set();let released=0,peak=0,specFrames=0;
  for(let j=0;j<1550;j++){Bt.tick(1/30);assert(Number.isFinite(e.x)&&Number.isFinite(e.y));assert(bodyClear(B,e),co+' '+q.id+' wall');if(e.act)acts.add(e.act.k);assert(B.eb.length<=181);noGenericEscort();}
  for(const pat of expected)assert(acts.has(pat),q.id+' missing '+pat);
  for(const f of [.63,.29]){
    e.hp=e.max*f;e.lastHit=B.t;
    // Storykeeper's final special hands control directly to a real Moon
    // actor, canceling the boss cast. Verify the live new lunar-tide attack
    // rather than waiting for the deliberately interrupted old cast.
    const lunar=q.id==='l3_storykeeper'&&f<.5;
    let lunarReleased=false;
    for(let j=0;j<1100;j++){
      e.lastHit=B.t;Bt.tick(1/30);assert(bodyClear(B,e));noGenericEscort();
      if(e.act?.k==='sp_'+q.sp.t&&e.act.went){specFrames++;peak=Math.max(peak,B.eb.length+B.hz.length);released=Math.max(released,e.spN);}
      if(lunar&&B.en.some(m=>m.cardBeast==='moon'&&!m.dead)&&B.rw?.some(w=>w.lunar&&w.live)){
        lunarReleased=true;specFrames++;peak=Math.max(peak,B.rw.length);released=Math.max(released,e.spN);break;
      }
      if(!lunar&&e.spN>= (f>.5?1:2) && !e.act)break;
    }
    if(lunar)assert(lunarReleased,'mandatory Moon actor released a live lunar tide');
  }
  assert.equal(released,2,q.id);assert(specFrames>10&&peak>0,q.id);
  if(q.id==='l3_towerknight')assert.equal(e.demon,2);
  Bt.force(true);for(let j=0;j<240&&!out;j++)Bt.tick(1/30);
  assert(out?.win&&out.boss&&out.rareBoss===q.id,q.id+' wrong result');
  assert(C.achievementBattle(r,out).some(a=>a[0]==='rare_boss_'+q.id));Bt.stop();assert(bgmCalls.some(c=>c[0]==='stop'));tested++;
 }
 console.log('OK rare boss selection 100000 seeded choices',JSON.stringify([...hist]),'total',total,'; original 7 courses; Overworld exclusive, 8 forced live battle runs, 2 specials each, normal win/achievement/music');
})().catch(e=>{console.error(e);process.exitCode=1;});
