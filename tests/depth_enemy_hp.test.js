'use strict';
// The old spawn path is identical except for the single depth adjustment call.
// Compare the real Battle.start/addEnemy output with that call disabled, under
// identical seeded combat/world state. Covers each course, depth, difficulty.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../docs/core'),D=require('../docs/data'),base=path.resolve(__dirname,'../docs');
const noop=()=>{},gradient={addColorStop:noop,setTransform:noop};
const code=fs.readFileSync(path.join(base,'battle.js'),'utf8');
const marker='  depthEnemyBalance(e,s,minion);';
assert.equal(code.split(marker).length,2);
function context(src){
  const canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
  const els=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
  const document={getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:()=>el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
  class Img{constructor(){this.width=256;this.height=256}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])),s);queueMicrotask(()=>this.onload?.())}}
  class Matrix{translate(){return this}scale(){return this}}
  const math=Object.create(Math);math.random=C.rng(99);
  const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
  ctx.window=ctx;vm.runInContext(src,ctx);return ctx.Battle;
}
const old=context(code.replace(marker,'')),now=context(code);
const mobHp={forest:[1,1.65,2.2],cave:[1,1.65,2.2],desert:[1,1.8,2.4],glacier:[1,1.5,1.75],volcano:[1,1.75,2.3],space:[1,1.3,1.5],mirror:[1,1.35,1.5],overworld:[1,1.35,1.65]};
const roleWeight={swarm:.65,tank:.65,shield:.75,split:.75,bomber:.70};
const close=(a,b,k)=>assert(Math.abs(a-b)<Math.max(1e-8,Math.abs(b)*1e-9),k+': '+a+' != '+b);
const simple=e=>({hp:e.hp,max:e.max,cd:e.cd,touch:e.touch,spd:e.spd,role:e.role||null,heavy:!!e.heavy,brute:!!e.brute,img:e.img,r:e.r,br:e.br,x:e.x,y:e.y});
const run=(co,layer,hard)=>{const r=C.newRun(co,77,hard);r.layer=layer;r.balls=[C.mk('fire',2)];r.hp=C.derive(r).maxHp;return r;};
async function begin(bt,co,layer,hard,kind,want){
  const r=run(co,layer,hard);if(want)r.forceRare=want;
  await bt.start({run:r,node:{id:'balance-fixture',type:kind,r:kind==='boss'?8:2},P:C.derive(r),seed:21,combatSeed:59,big:0,set:{auto:false,soft:true},onEnd:noop});
  return bt.B;
}
function unchanged(a,b,name){for(const k of ['touch','spd','role','heavy','brute','img','r','br','x','y'])assert.equal(b[k],a[k],name+' '+k)}
function compareEnemy(a,b,hp,cd,name){unchanged(a,b,name);close(b.max,a.max*hp,name+' max');close(b.hp,a.hp*hp,name+' hp');close(b.cd,a.cd*cd,name+' cd');}
(async()=>{
 let n=0,rtests=0;
 for(const co of D.COURSES)for(const layer of [1,2,3])for(const hard of [false,true]){
  const [a,b]=await Promise.all([begin(old,co.id,layer,hard,'battle'),begin(now,co.id,layer,hard,'battle')]);
  assert.equal(JSON.stringify(a.waves),JSON.stringify(b.waves));assert.equal(a.total,b.total);close(b.dmg,a.dmg,'no damage multiplier');close(b.sc,a.sc,'base shared HP untouched');
  assert.equal(JSON.stringify(a.m),JSON.stringify(b.m),'arena unaltered');
  const eligible=(D.EXTRA[co.id]||[]).filter(q=>q.layer<=layer);
  for(const s of ['rush','shot','heavy','brute','dark','fiend','mini','thief','glutton','pinata',...eligible.map(q=>'x:'+q.id)]){
   for(const minion of [undefined,true,'child']){
    const ee=simple(old.addEnemy(s,5.5,7,minion)),ff=simple(now.addEnemy(s,5.5,7,minion));
    const role=ee.role||(ee.heavy||ee.brute?'tank':null);
    const k=minion||['mini','thief','glutton','pinata'].includes(s)?1:1+(mobHp[co.id][layer-1]-1)*(roleWeight[role]??1);
    compareEnemy(ee,ff,k,1,co.id+' '+layer+' '+hard+' '+s+' '+minion);n++;
   }
  }
  old.stop();now.stop();
  for(const kind of ['elite','boss']){
   const [a,b]=await Promise.all([begin(old,co.id,layer,hard,kind),begin(now,co.id,layer,hard,kind)]);
   assert.equal(JSON.stringify(a.waves),JSON.stringify(b.waves));close(b.dmg,a.dmg,'no damage bonus');
   const factor=kind==='elite'?(['forest','cave'].includes(co.id)?[1.15,1.3,1.4]:[1,1.1,1.2])[layer-1]:1;
   const sourceA=a.waves[0][0],sourceB=b.waves[0][0];
   compareEnemy(simple(old.addEnemy(sourceA,5.5,6)),simple(now.addEnemy(sourceB,5.5,6)),factor,factor===1?1:.95,co.id+' '+kind+' '+layer+' '+hard);
   // Split big enemies keep the parent's original HP calculation; the actual
   // split code replaces child's HP with the parent's divided remaining HP.
   compareEnemy(simple(old.addEnemy({...sourceA,clone:true},5.5,6)),simple(now.addEnemy({...sourceB,clone:true},5.5,6)),1,1,'clone exclusion');
   old.stop();now.stop();rtests++;
  }
 }
 // Accepted rifts/abyss use their own existing scaling. No new depth bonus.
 const [a,b]=await Promise.all([begin(old,'forest',3,true,'battle'),begin(now,'forest',3,true,'battle')]);
 for(const flag of ['rift','riftElite','abyss','lab']){
   b[flag]=a[flag]=true;
   compareEnemy(simple(old.addEnemy('shot',5.5,6)),simple(now.addEnemy('shot',5.5,6)),1,1,flag+' exclusion');
   b[flag]=a[flag]=false;
 }
 old.stop();now.stop();
 console.log('PASS '+n+' paired ordinary/minion spawns, '+rtests+' actual elite/boss starts + clone, eight courses × three depths × both difficulties; unchanged waves/map/damage/speed, explicit challenge exclusions.');
})().catch(e=>{console.error(e);process.exitCode=1});
