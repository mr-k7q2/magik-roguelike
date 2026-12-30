'use strict';
// Execute normal and rift versions of the same battle with real Battle.start/tick/draw.
// Canvas and DOM mocked only.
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
  const Bt=context.Battle, r=C.newRun('forest',1), set={auto:false,soft:true,shake:false};r.balls=[C.mk('fire',3)];
  const node=r.map.flat().find(q=>q.type==='rift');assert(node);r.phase='map';C.enter(r,node.id);assert(C.riftAccept(r));delete r.st.riftEncounter; // v0.36.3 accepted legacy encounter
  const p=C.derive(r), cfg={run:r,P:p,seed:42,set,onEnd:noop,onHud:noop};
  await Bt.start({...cfg,node:{...node,type:'battle'}});let B=Bt.B;
  const sc=B.sc, count=B.total;assert(!B.rift);Bt.stop();
  let calls=0, result;
  await Bt.start({...cfg,node,onEnd(q){calls++;result=q; if(q.win) C.riftComplete(r);}});B=Bt.B;
  assert(B.rift&&B.kind==='battle'&&!B.rare&&!B.title);
  assert.equal(B.P.ebul,p.ebul*1.3);assert.equal(B.P.bounce,p.bounce-2);
  assert.equal(B.slots[0].s.bounce,p.bounce-2);assert.equal(B.sc,sc*1.10);assert.equal(B.total,count);
  assert.equal(C.derive(r).ebul,p.ebul);assert.equal(C.prismRank(r),0);
  assert.equal(B.riftTrial.name,'屈折の試練');
  // Dedicated hazard callbacks under real tick. First mark is warned, does not hit instantly.
  while(B.state==='intro')Bt.tick(1/60);
  B.god=true; while(!B.en.length)Bt.tick(1/60); B.t=10.1; Bt.tick(1/60);
  const marks=B.hz.filter(q=>q.trial);assert.equal(marks.length,1);assert(marks[0].t<marks[0].warn);assert(marks[0].warn>=1.5);Bt.draw();
  B.god=true;
  for(let i=0;i<3000&&!B.done;i++){
    Bt.tick(1/60);
    if(B.state==='play')for(const e of B.en) if(!e.dead) Bt.hurt(e,1e6,{src:C.ballStat(r.balls[0])});
    if(i%60===0)Bt.draw();
  }
  assert(B.done&&calls===1&&result.win&&!result.boss&&!result.big);
  assert.equal(C.prismRank(r),1);assert.equal(r.phase,'map');assert(!C.riftComplete(r));assert.equal(r.path.at(-1),node.id);
  for(let i=0;i<100;i++)Bt.tick(1/60);
  assert.equal(calls,1);Bt.stop();
  // Higher tiers get harder: compare each to the same normal encounter.
  for(const rank of [1,2]){
    r.riftRank=rank;r.layer=rank+1;r.map=C.makeMap(r.seed,r.layer);r.path=[];r.phase='map';r.st={};const n=r.map.flat().find(q=>q.type==='rift');assert(n);C.enter(r,n.id);assert(C.riftAccept(r));delete r.st.riftEncounter; // v0.36.3 accepted legacy encounter
    const p=C.derive(r);await Bt.start({...cfg,run:r,node:{...n,type:'battle'},P:p});const normal={scale:Bt.B.sc,count:Bt.B.total};Bt.stop();
    await Bt.start({...cfg,run:r,node:n,P:p});const b=Bt.B,q=D.RIFT_TRIALS[rank];assert(Math.abs(b.sc/normal.scale-q.hp)<1e-9);assert.equal(b.P.ebul,p.ebul*q.bullet);assert.equal(b.P.bounce,Math.max(2,p.bounce-q.bounce));assert(b.total>normal.count);
    b.god=true;while(b.state==='intro'||!b.en.length)Bt.tick(1/60);b.t=q.interval+.1;Bt.tick(1/60);assert(b.hz.some(h=>h.trial&&h.warn>=q.warning));assert(b.hz.filter(h=>h.trial).length<=q.marks);Bt.draw();Bt.stop();
  }
  // Old saves with just the artifact receive rank1. Every fight gets its own cooldown state.
  r.riftRank=undefined;r.layer=1;r.map=C.makeMap(r.seed,1);r.phase='map';r.path=[];r.node=null;
  const testNode=r.map[0][0];const start=async rank=>{r.riftRank=rank;await Bt.start({...cfg,run:r,node:testNode,P:C.derive(r)});const b=Bt.B;while(b.state==='intro')Bt.tick(1/60);b.p.inv=0;b.p.shield=false;b.p.ward=0;b.hp=60;b.en=[];return b;};
  let b=await start(undefined),bullet={vx:2,vy:1};assert.equal(b.prismRank,1);Bt.damage(5,bullet);assert.equal(b.hp,60);assert.equal(b.prismGuardN,1);Bt.damage(5,bullet);assert(b.hp<60);b.p.inv=0;b.t=b.prismGuardAt+.01;let hp=b.hp;Bt.damage(5,bullet);assert.equal(b.hp,hp);assert.equal(b.prismGuardN,2);b.p.inv=0;Bt.damage(5,{k:'dark'});assert(b.hp<hp);Bt.stop();
  b=await start(2);const e=Bt.addEnemy('rush',5.5,5.5);e.hp=e.max=10000;e.born=3;
  const s=b.slots[0].s,ball={s,slot:b.slots[0],x:e.x,y:e.y,vx:1,vy:0,k:1,n:0,small:false};
  Bt.strike(ball,e);assert.equal(b.prismSplitN,1);const stat=Object.values(b.weaponStats).find(x=>x.img==='ar_rift_prism');assert.equal(stat.damage,18);assert(b.balls.some(z=>z.small&&z.s.stat.key===s.stat.key&&z.s.burn>0),'rank2 actual original fire derivative');Bt.strike(ball,e);assert.equal(b.prismSplitN,1);b.t=b.prismSplitAt+.01;Bt.strike({...ball,small:true},e);assert.equal(b.prismSplitN,1);Bt.strike(ball,e);assert.equal(b.prismSplitN,2);assert.equal(stat.damage,36);Bt.stop();
  r.balls=[C.mk('tornado',3)];b=await start(2);const te=Bt.addEnemy('rush',4,7),te2=Bt.addEnemy('rush',5,7);te.hp=te.max=1e4;te2.hp=te2.max=1e4;
  const ts=b.slots[0].s;Bt.strike({s:ts,slot:b.slots[0],x:te.x,y:te.y,vx:1,vy:0,k:1,n:0,small:false},te);assert(b.fm.some(f=>f.mini&&f.k===ts.form&&f.s.stat.key===ts.stat.key),'rank2 inherited native tornado');Bt.stop();r.balls=[C.mk('fire',3)];
  b=await start(3);b.hp=20;b.slots[0].ready=false;b.slots[0].reT=3;b.slots[0].cd=.2;Bt.damage(5,null);assert(b.prismRescue);assert.equal(b.prismReloadN,1);assert(b.slots[0].ready&&b.slots[0].reT===0&&b.slots[0].cd===0);assert(b.hp>20);assert(b.p.inv>=1.5);b.p.inv=0;b.hp=20;Bt.damage(5,null);assert(b.hp<20);Bt.stop();
  b=await start(3);b.hp=1;Bt.damage(99,null);assert.equal(b.state,'lose');assert(!b.prismRescue);Bt.stop();
  console.log('OK real rift battle victory: '+count+' enemies, '+sc.toFixed(2)+' → '+B.sc.toFixed(2)+' scale; exactly one prism claim');
})().catch(e=>{console.error(e);process.exitCode=1;});
