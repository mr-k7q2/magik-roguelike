'use strict';
// Deterministic execution of real battle.js through its exported Battle.start/tick/draw.
// Canvas and DOM mocked only; this suite verifies actual damage and effect budgets.
const assert = require('node:assert/strict'), vm = require('node:vm');
const fs = require('node:fs'), path = require('node:path');
const D = require('../docs/data.js'), C = require('../docs/core.js'), A = path.join(__dirname, '../docs/assets');
const drawn = new Set(), els = new Map(), noop = () => {};
const signatureTest=process.env.TEST_SIGNATURE_FX==='1';if(signatureTest)for(let i=29;i<=33;i++)D.ASSET_REVISIONS['fx_evo_'+i]||='mock';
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
class ImageMock { constructor(){this.width=512;this.height=512;} set src(v){this._src=v;this.onload();} get src(){return this._src;} }
const math=Object.create(Math);math.random=C.rng(34821);
const context={C,D,Math:math,Image:ImageMock,document:{body:el(),getElementById,createElement:el,querySelector:getElementById,querySelectorAll:()=>[],addEventListener:noop,hidden:false},
  innerWidth:390,innerHeight:844,performance:{now:()=>0},location:{search:'?debug'},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout,clearTimeout,console};
context.window=context;
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'), context);

// Art is separately checked after the parent integrates the generated WebPs. The mock
// accepts image URLs so this test is about the real launch/tick/targeting logic.
(async()=>{
 const Bt=context.Battle, recipes={eQuakeBlast:['quake','bomb'],eBloomHalo:['aura','seed'],eBladeRing:['sat','blade'],eVenomMist:['wind','poison'],eSoulChain:['chain','vamp']};
 const start=async(k,reverse=false,hp=50,rank=1)=>{
  const r=C.newRun('forest',19),set={auto:false,soft:true,shake:false},[a,b]=recipes[k];let z=C.fused(C.mk(a,3),C.mk(b,3));
  if(reverse)z=C.fused(C.mk('wave',3),z);if(rank>1)z.fr=rank;r.balls=[z];r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop});const B=Bt.B;if(signatureTest)B.signatureLog=new Set();while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;
  B.p.x=5.5;B.p.y=10.5;B.aim=-Math.PI/2;B.hp=hp;assert(B.slots[0].s[k]);return B;
 };
 const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.labDummy=true;e.touch=0;e.born=3;return e;};
 const fire=B=>{B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);};
 const advance=(n)=>{for(let i=0;i<n;i++){Bt.tick(1/60);if(i%(signatureTest?7:25)===0)Bt.draw();}};
 const count=(B,k)=>B.fiveN?.[k]||0;
 const sig=(B,i)=>{if(signatureTest){assert(B.signatureLog.has(i),'signature event '+i);assert([...drawn].some(x=>x.includes('fx_evo_'+i+'.webp')),'signature draw '+i);}};
 for(const rev of [false,true]){
  let B=await start('eQuakeBlast',rev);const hit=target(5.5,9.2),far=target(6.2,6.4);fire(B);
  if(!rev){assert.equal(count(B,'quakePlaced'),3);assert.equal(count(B,'quakeBlast'),0);assert.equal(far.hp,far.max);}
  advance(200);assert(count(B,'quakePlaced')<=3&&count(B,'quakeBlast')>0&&count(B,'quakeBlast')<=3);assert(far.hp<far.max,'ranged explosion damage');assert(hit.hp<hit.max);sig(B,29);Bt.stop();

  B=await start('eBloomHalo',rev);const close=target(5.5,9.2),farFlower=target(9.55,10.5);fire(B);advance(35);
  assert.equal(B.fiveFlowers.length,3);assert(count(B,'flowerPlaced')===3);const f=B.fiveFlowers[0],old=f.x;close.dead=true;B.p.x+=.8;advance(1);assert(Math.abs(f.x-old-.8)<.001,'flowers follow player');advance(180);
  assert(count(B,'flowerShots')>0&&count(B,'flowerShots')<=12);assert(farFlower.hp<farFlower.max,'actual ranged flowers beyond the aura');sig(B,30);Bt.stop();

  B=await start('eBladeRing',rev);for(const [x,y] of [[5.5,8.3],[4.6,10.5],[6.4,10.5],[5.5,9.3],[4.7,9.3],[6.3,9.3]])target(x,y);fire(B);
  advance(180);assert(count(B,'bladeCut')>0&&count(B,'bladeCut')<=12);if(rev)assert.equal(count(B,'bladeRing'),1);else assert.equal(count(B,'bladeRing'),0);
  assert(Object.values(B.weaponStats).some(q=>q.damage>0));sig(B,31);Bt.stop();

  B=await start('eVenomMist',rev);const primary=target(5.5,8.9),side=target(6.45,8.1);fire(B);advance(45);
  const cloud=B.fiveMists?.[0];assert(cloud,'actual moving cloud after hit');const oldY=cloud.y;advance(42);
  assert(cloud.y<oldY-.2,'wind moves cloud across floor');assert(side.poi>0,'neighbor poisoned, not just direct target');assert(count(B,'mistPoison')>0&&count(B,'mistPoison')<=12);assert(primary.hp<primary.max);advance(130);sig(B,32);Bt.stop();

  B=await start('eSoulChain',rev);for(const [x,y] of [[5.5,9.15],[6.4,8.5],[4.6,7.8]])target(x,y);fire(B);advance(180);
  assert.equal(count(B,'soulTargets'),3,'actual targets each once');assert.equal(count(B,'soulHeal'),3);assert.equal(B.hp,53);sig(B,33);Bt.stop();
 }
 // Full HP does not bank souls for later healing; the budget is consumed.
 {
  const B=await start('eSoulChain',false,70);for(const [x,y] of [[5.5,9.15],[6.4,8.5],[4.6,7.8]])target(x,y);fire(B);advance(60);
  assert.equal(count(B,'soulTargets'),3);assert.equal(count(B,'soulHeal'),0);B.hp=50;advance(150);assert.equal(B.hp,50);Bt.stop();
 }
 // A fixed wall stops the ground chain and blocks the actual explosion behind it.
 {
 const B=await start('eQuakeBlast');B.m[8][5]=1;const protectedEnemy=target(5.5,6.5);fire(B);advance(160);
 assert(count(B,'quakePlaced')<3);assert.equal(protectedEnemy.hp,protectedEnemy.max);Bt.stop();
 }
 // Extra forms and many simultaneous casts do not recursively duplicate the specialized effects.
 for(const [k,placed,cap] of [['eQuakeBlast','quakePlaced',36],['eBloomHalo','flowerPlaced',18]]){
   let B=await start(k,false,50,3);target(5.5,5.5);fire(B);advance(60);
   assert.equal(count(B,placed),3,'rank III still gets only three new objects per primary cast');Bt.stop();
   B=await start(k,false,50);target(5.5,5.5);for(let i=0;i<20;i++){B.slots[0].ready=true;fire(B);}
   const list=k==='eQuakeBlast'?B.fiveBooms:B.fiveFlowers;
   assert(list.length<=cap&&count(B,placed)<=cap,'simultaneous effect objects capped');Bt.stop();
 }
 console.log('OK 5 native & 5 reverse-shape evolved effects: timed ground blasts, mobile petals, actual blade contact, moving poison mist, bounded real-hit soul healing');
})().catch(e=>{console.error(e);process.exitCode=1;});
