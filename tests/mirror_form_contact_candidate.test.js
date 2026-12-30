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
function orb(base,withMirror=true){
 const a=C.mk(base,3);
 if(base==='virus'){const z=C.fused(a,C.mk('moon',3));return withMirror?C.fused(z,C.mk('mirror',3)):z;}
 return withMirror?C.fused(a,C.mk('mirror',3)):a;
}
const bullet=(x,y,extra={})=>({x,y,vx:0,vy:0,r:.12,bn:0,home:0,wv:0,dmg:9,t:0,l:8,...extra});
async function setup(base,withMirror=true){
 const r=C.newRun('forest',19),z=orb(base,withMirror);r.balls=[z];r.char='';r.items=[];
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;
 B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;B.q=[B.slots[0]];B.qT=0;
 const e=Bt.addEnemy('rush',5.5,['aura','sat'].includes(base)?8.4:6.5);e.hp=e.max=1e6;e.stun=999;e.born=3;
 return {B,z,e};
}
(async()=>{
 for(const base of shapes){
  const {B,z,e}=await setup(base),s=B.slots[0].s;assert(s.mirror,base);
  // Immediate forms and moving forms meet ordinary shots on their natural paths.
  // Multiple are spaced longitudinally rather than all stacked at one instant.
  const blocked=[],off=bullet(2.0,8.5),special=bullet(5.5,8.0,{orb:true}),friendly=bullet(5.5,8.1,{rf:true});
  B.eb=[off];if(base!=='fire'){B.eb.push(special,friendly);}
  if(base==='bolt'){for(let k=0;k<5;k++)blocked.push(bullet(e.x,e.y));}
  else if(base!=='sat'){for(let k=0;k<5;k++)blocked.push(bullet(5.5,9.0-k*.48));}
  B.eb.push(...blocked);
  for(let j=0;j<205;j++){
    // Observe native satellite nodes, then send a shot onto the existing orbit.
    if(base==='sat'&&j%30===5){const n=B.satNodes?.[0];if(n){const b=bullet(n.x,n.y);blocked.push(b);B.eb.push(b);}}
    Bt.tick(1/60);
  }
  const mir=B.mirK||0,total=B.mirrorFormBlocks||0,native=B.satBlocks||0;
  assert(mir>0,base+' no actual mirror cancellation');
  if(base==='fire')assert.equal(total,0,'ordinary mirror path unchanged');
  else {assert(total<=3,base+' cap '+total);assert(!special.dead&&!friendly.dead,base+' special or friendly bullet must not be absorbed');}
  if(base==='sat')assert(native<=4&&total>0,JSON.stringify({native,total}));
  assert(!off.dead,base+' off-path shot lives');
  assert(e.hp<e.max,base+' retains attack damage');
  assert(C.ballDesc(z).includes(base==='fire'?'接触した敵弾を消す':'最大3発'));
  console.log(base,s.form,'mirror',mir,'native',native,'extra',total);
  Bt.stop();
 }
 // Existing aura without mirror does not shield. Mirror cannot cancel through a wall.
 for(const yes of [false,true]){
  const {B}=await setup('aura',yes);B.m[8][5]=1;const inside=bullet(5.5,9.0),behind=bullet(5.5,7.7);B.eb=[inside,behind];
  for(let i=0;i<25;i++)Bt.tick(1/60);
  assert.equal(!!inside.dead,yes);assert(!behind.dead);Bt.stop();
 }
 // Cap + shared cooldown limits a broad laser even when many rounds are already on its ray.
 const {B}=await setup('laser');const stack=Array.from({length:20},()=>bullet(5.5,8));B.eb=stack;
 Bt.tick(1/60);assert.equal(B.mirrorFormBlocks,1);for(let i=0;i<6;i++)Bt.tick(1/60);assert.equal(B.mirrorFormBlocks,1);
 for(let i=0;i<35;i++)Bt.tick(1/60);assert.equal(B.mirrorFormBlocks,3);assert.equal(stack.filter(q=>q.dead).length,3);Bt.stop();
 console.log('PASS actual all 12 shapes, hard cap and cooldown, native satellite preserved, special/friendly bullets not absorbed, off-path/wall negative controls');
})().catch(e=>{console.error(e);process.exitCode=1;});
