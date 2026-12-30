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
  const Bt=context.Battle,set={auto:false,soft:true,shake:false};
  const start=async(co,depth,hard,kind='battle')=>{
    const r=C.newRun(co,17,hard);r.layer=depth;r.balls=[C.mk('fire',3)];
    await Bt.start({run:r,node:{type:kind,r:3},P:C.derive(r),seed:17,set,big:0,onEnd:noop});
    const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
    B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
    B.warn=[];B.wave=B.waves.length;B.eb=[];B.hz=[];B.wT=1e9;B.grw=[];B.small=[];B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.x=5.5;B.p.y=9.5;B.hp=70;
    return B;
  };
  // Ice fissure warning: no damage in warning; moving early escapes; staying hits and chills.
  for(const layer of [1,2]){
    for(const escape of [false,true]){
      const B=await start('glacier',layer,false);B.en=[];const e=Bt.addEnemy('rush',5.5,2.5);e.hp=e.max=1e6;e.born=3;e.frz=999;e.touch=0;B.t=7;
      Bt.tick(1/60);const h=B.hz.find(q=>q.art?.kind==='earlyTerrain');assert(h,'frost appears');
      assert(h.warn>=1.20&&h.t<h.warn&&!h.on);const marks=B.hz.filter(q=>q.art?.kind==='earlyTerrain');assert.equal(marks.length,2,'open-floor attack includes second fixed mark');const fixed=marks.map(q=>[q.x,q.y]);const hp=B.hp;Bt.draw();
      for(let i=0;i<Math.floor(h.warn*60)-3;i++){if(escape)B.bot=(b,mv)=>mv([-1,0]);Bt.tick(1/60);}
      assert.equal(B.hp,hp,'warning cannot damage');assert.deepEqual(marks.map(q=>[q.x,q.y]),fixed,'warning cannot track after lock');
      for(let i=0;i<12;i++){Bt.tick(1/60);}
      assert(h.on,'actual active zone');
      if(escape){assert.equal(B.hp,hp,'walking early escapes zone');assert(Math.hypot(B.p.x-h.x,B.p.y-h.y)>h.r+.05);}
      else{assert(B.hp<hp&&B.hp>hp-22,'ordinary damage, not instant defeat');assert(B.p.slow>0,'active hit inflicts frost chill');}
      Bt.draw();Bt.stop();
    }
  }
  // No new ice event when connected floor has no exit from its warned impact circle.
  {
    const B=await start('glacier',1,false);B.en=[];
    B.m=B.m.map(row=>row.map(()=>1));for(const x of [4,5,6])B.m[9][x]=0;
    B.p.x=5.5;B.p.y=9.5;const e=Bt.addEnemy('rush',6.5,9.5);e.frz=999;e.touch=0;B.t=7;
    Bt.tick(1/60);assert(!B.hz.some(q=>q.art?.kind==='earlyTerrain'),'no room to sidestep means no fissure');
    Bt.stop();
  }
  // New hazards never alter L3, hard settings, or courses outside these two.
  for(const [co,layer,hard] of [['glacier',3,false],['glacier',1,true],['forest',1,false],['desert',1,false]]){
    const B=await start(co,layer,hard);B.en=[];const e=Bt.addEnemy('rush',5.5,2.5);e.frz=999;B.t=7;Bt.tick(1/60);assert(!B.hz.some(q=>q.art?.kind==='earlyTerrain'));Bt.stop();
  }
  // Desert shockwave: same launch center and speed during telegraph and live ring;
  // no health damage or dodge credit until live; timed existing roll can cross the ring.
  for(const layer of [1,2]){
    for(const escape of [false,true]){
      const B=await start('desert',layer,false,'boss'), e=B.boss||B.en.find(q=>q.big)||Bt.addEnemy({big:D.BL.desert[layer-1][0],boss:true,img:D.BL.desert[layer-1][0].img},5.5,6.5);
      B.en=[e];B.boss=e;e.hp=e.max=1e6;e.born=3;e.act=null;e.cd=1000;e.wvC=0;e.touch=0;e.x=5.5;e.y=6.5;e.spd=0;e.goal=[5.5,6.5];e.frz=0;B.p.x=5.5;B.p.y=9.5;
      Bt.tick(1/60);const w=(B.rw||[]).find(q=>q.sand);assert(w,'desert sand ring');assert(!w.live&&w.age<1&&w.r===.6);assert.equal(B.hp,70);
      const x=w.x,y=w.y;for(let i=0;i<50;i++)Bt.tick(1/60);assert.equal(w.x,x);assert.equal(w.y,y);assert.equal(B.hp,70);assert(!w.live&&!w.hit);Bt.draw();
      for(let i=0;i<120&&!w.hit;i++){if(escape&&w.live&&Math.hypot(B.p.x-x,B.p.y-y)-w.r<1.1)Bt.roll(0,0);Bt.tick(1/60);}
      assert(w.hit,'live expanding ring crosses player');
      if(escape){assert.equal(B.hp,70,'timed roll evades ring');assert(B.rollN>0);}else assert(B.hp>47&&B.hp<70,'single wave does ordinary survivable damage');
      Bt.draw();Bt.stop();
    }
  }
  // In a regular desert fight, a single shooter casts the shorter sand ring.
  // It is locked to a visible source, does not deal warning damage, cannot shoot while casting,
  // and cancels if the source is defeated before the ring becomes live.
  for(const layer of [1,2,3]){
    const B=await start('desert',layer,false);B.en=[];
    const e=Bt.addEnemy('shot',5.5,6.5),other=Bt.addEnemy('shot',7.5,6.5);
    for(const m of [e,other]){m.hp=m.max=10000;m.born=3;m.cd=1000;m.wvC=0;m.wind=0;m.goal=[m.x,m.y];m.spd=0;m.sks=[];m.touch=0;}
    Bt.tick(1/60);
    if(layer===3){assert(!B.rw?.some(w=>w.sandMob));Bt.stop();continue;}
    const w=B.rw.find(w=>w.sandMob);assert(w&&w.owner===e);assert.equal(B.rw.filter(q=>q.sandMob).length,1);
    assert.equal(w.maxR,layer===1?10:7.8);assert.equal(w.v,layer===1?5.6:5);assert.equal(w.dmg,17);assert.equal(e.wvC,layer===1?4.2:4.7);const oldHp=B.hp;
    e.cd=0;for(let i=0;i<45;i++)Bt.tick(1/60);
    assert(!w.live);assert.equal(B.hp,oldHp);assert.equal(B.eb.length,0,'casting shooter does not also fire');Bt.draw();
    e.dead=true;e.hp=0;Bt.tick(1/60);
    assert(!B.rw.includes(w),'defeating caster cancels harmless preview');assert.equal(B.hp,oldHp);Bt.stop();
  }
  // Range-role casters, not only the base shooter, can be the one selected in a sand fight.
  {
    const B=await start('desert',1,false);B.en=[];
    const e=Bt.addEnemy('x:jarmage',5.5,6.5);assert.equal(e.nr,'mortar');
    e.hp=e.max=10000;e.born=3;e.cd=1000;e.wvC=0;e.rs=null;e.wind=0;e.spd=0;e.sks=[];e.touch=0;
    Bt.tick(1/60);const w=B.rw.find(q=>q.sandMob);assert(w&&w.owner===e);
    e.cd=0;for(let i=0;i<50;i++)Bt.tick(1/60);
    assert(!w.live);assert.equal(B.hz.length,0,'mortar cannot overlay a floor hazard during its wave preview');
    Bt.stop();
  }
  // Desert layer-1 fan has additional outer bullets, preserving the original
  // .35 rad gap and 8 damage. Later layers retain existing counts.
  for(const depth of [1,2,3]){
    const B=await start('desert',depth,false);B.en=[];const e=Bt.addEnemy('shot',5.5,5.5);
    e.d={...e.d,pat:'fan'};e.hp=e.max=10000;e.born=3;e.wind=.001;e.cd=0;e.wvC=1000;e.goal=[e.x,e.y];e.spd=0;e.sks=[];B.t=1;
    Bt.tick(1/60);assert.equal(B.eb.length,depth===1?7:depth===2?5:3);
    if(depth<3){const first=Math.atan2(B.eb[0].vy,B.eb[0].vx);for(let i=1;i<B.eb.length;i++){
      const a=Math.atan2(B.eb[i].vy,B.eb[i].vx),delta=Math.atan2(Math.sin(a-first),Math.cos(a-first));
      assert(Math.abs(delta-i*.35)<1e-6);assert.equal(B.eb[i].dmg,8);
    }}
    Bt.stop();
  }
  // Basic glacier snow casters gain a wider spaced 8-shot spread only in the first two normal layers.
  for(const depth of [1,2,3]){
    const B=await start('glacier',depth,false);B.en=[];const e=Bt.addEnemy('shot',5.5,5.5);
    e.hp=e.max=10000;e.born=3;e.wind=.001;e.cd=0;e.goal=[e.x,e.y];e.spd=0;e.sks=[];B.t=1;
    Bt.tick(1/60);assert.equal(B.eb.length,depth<3?8:2);Bt.stop();
  }
  // Wider enemy volleys execute actual projectile creation through public PAT.
  for(const depth of [1,2,3]){
    const B=await start('glacier',depth,false),e=Bt.addEnemy('rush',5.5,5.5);e.boss=true;
    B.eb=[];Bt.PAT.ring.go(e,{});assert.equal(B.eb.length,depth<3?18:14);B.eb=[];
    Bt.PAT.fan5.go(e,{});assert.equal(B.eb.length,depth<3?7:5);B.eb=[];
    Bt.PAT.fan3.go(e,{});assert.equal(B.eb.length,depth<3?5:3);Bt.stop();
  }
  console.log('OK desert/glacier early warning, survivable impact, roll and walk escape, extra projectiles, L3/hard isolation');
})().catch(e=>{console.error(e);process.exitCode=1;});
