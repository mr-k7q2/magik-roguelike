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


const Bt=context.Battle,shapes=['fire','laser','blade','wave','aura','bolt','tornado','sat','quake','chain','egg','virus'];
const z=(a,b)=>C.fused(C.mk(a,3),C.mk(b,3));
async function setup(base,color,positions=[[5.5,8.3],[5.5,7.0]],custom=null){
 const r=C.newRun('forest',19);r.char='';r.balls=[custom||z(base,color)];r.items=[];await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;B.q=[B.slots[0]];B.qT=0;
 for(const [x,y] of positions){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.stun=999;e.born=3;}
 Bt.tick(1/60);return B;
}
const carrier=B=>B.balls.find(o=>o.slot===B.slots[0])||(B.fm||[]).find(o=>!o.mini&&!o.rankExtra)||(B.eggs||[]).find(o=>o.owner===B.slots[0]);
const ticks=(n)=>{for(let i=0;i<n;i++)Bt.tick(1/60)};

(async()=>{
 for(const a of shapes){
  const B=await setup(a,'rang');let returns=0,hit=0,rawRet=false,peak=0;
  for(let i=0;i<560;i++){Bt.tick(1/60);returns=Math.max(returns,B.shapeReturnN||0);hit=Math.max(hit,B.shapeReturnHits||0);peak=Math.max(peak,(B.shapeReturns||[]).length);rawRet ||= B.balls.some(b=>b.slot&&b.ret);}
  if(a==='fire'){assert(rawRet);assert.equal(returns,0,'ordinary legacy return unchanged');}
  else{assert(returns>0&&hit>0,a+' return or hit missing '+JSON.stringify({returns,hit}));assert(returns<=(a==='bolt'?3:1),a+' primary cap');assert(peak<=3);}
  console.log(a,'native shape return',returns,'actual return hits',hit);
  Bt.stop();
 }
 // The return's actual kill must preserve ordinary on-kill chain routing.
 const K=await setup('wave','rang',[[5.5,8.3],[6.2,8.4]]),victim=K.en[0],nearby=K.en[1];
 for(let i=0;i<100&&victim.hp===victim.max;i++)Bt.tick(1/60);
 assert(victim.hp<victim.max);victim.hp=1;
 for(let i=0;i<500&&!K.shapeReturnChainKills;i++)Bt.tick(1/60);
 assert(victim.dead&&victim.chainQueued&&K.shapeReturnChainKills===1,'return kill preserves chain');
 ticks(20);assert(K.chainN>=1&&nearby.hp<nearby.max,'return kill emits chain to surviving enemy');Bt.stop();
 // Composite evolution as a color of a different shape. Must trigger the
 // specialized routing on real hit, not merely have its boolean set.
 const evo=i=>{const e=D.EVOS[i];return {b:e.els[0],c:e.els[1],x:e.els.slice(2),e:i,lv:3};};
 for(const i of [8,21]){
  const custom=C.fused(C.mk('aura',3),evo(i)),B=await setup('aura','rang',[[5.5,8.7],[6.0,8.2],[5.5,6.8]],custom);
  assert(C.spec(custom,C.derive(B.run)).form==='aura');const seen=[];for(let k=0;k<660;k++){Bt.tick(1/60);for(const q of B.shapeReturns||[])if(!seen.includes(q))seen.push(q);}
  assert(seen.length===1&&seen[0].mode==='tour'&&seen[0].hits>=1,JSON.stringify({i,n:seen.length,h:seen[0]?.hits}));assert(seen[0].hits<=(i===8?6:12));assert.match(C.ballDesc(custom),/巡回弾/);Bt.stop();
 }
 const a=C.fused(C.mk('laser',3),evo(14)),L=await setup('laser','rang',undefined,a);ticks(80);assert((L.formGardenN||0)>0&&(L.formGardenN||0)<=3);assert.match(C.ballDesc(a),/反射地点に花/);Bt.stop();
 const f=C.fused(C.mk('aura',3),evo(14)),A=await setup('aura','rang',undefined,f);ticks(100);assert((A.formGardenN||0)>0);Bt.stop();
 // Uncolored shapes must not accidentally spawn return attacks.
 for(const a of ['laser','wave','aura','egg','bolt']){const B=await setup(a,'barrier');ticks(250);assert(!B.shapeReturnN,a);Bt.stop();}
 console.log('PASS all native boomerang analogues, actual return damage, inherited touring and garden and non-boomerang negative controls.');
})().catch(e=>{console.error(e);process.exitCode=1});
