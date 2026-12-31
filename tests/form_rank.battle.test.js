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
 const Bt=context.Battle,report={};
 for(const k of D.RANK_FORMS.filter(k=>k!=='barrier'))for(const fr of [1,2,3]){
  const r=C.newRun('forest',19),set={auto:false,soft:true,shake:false};r.balls=[{...C.mk(k,3),fr}];r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop});const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;
  B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;
  const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;return e;};
  for(const [x,y] of [[5.5,8.7],[5.4,7.9],[5.8,7.3],[6.7,8.8],[4.3,8.8],[7.4,7.7],[3.8,8.1],[4.4,10.3],[6.3,10.4]])target(x,y);
  B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);assert(!B.slots[0].ready);
  const forms=new Set(),extra=new Set();let maxSat=0,maxAura=0,boltFx=0,maxEgg=0;
  for(let i=0;i<170;i++){Bt.tick(1/60);for(const f of B.fm||[]){forms.add(f);if(f.rankExtra)extra.add(f);if(f.k==='sat')maxSat=Math.max(maxSat,f.n2);}
   maxEgg=Math.max(maxEgg,(B.eggs||[]).filter(f=>f.kind==='main').length);maxAura=Math.max(maxAura,(B.fm||[]).filter(f=>f.k==='aura'&&!f.mini).length);boltFx=Math.max(boltFx,B.fx.filter(f=>f.k==='bolt').length);if(i%20===0)Bt.draw();
  }
  const stat=Object.values(B.weaponStats).find(q=>q.img===C.ballImg(r.balls[0]));assert(stat.damage>0,k+' rank'+fr);
  if(k==='egg')assert.equal(maxEgg,fr);else if(k==='sat')assert.equal(maxSat,[0,3,4,6][fr]);
  else if(k==='virus'){assert.equal(B.virusSporeN,fr);assert.equal(B.virusRankSporeN||0,fr-1);assert(B.virusN>0);}
  else if(k==='chain')assert(stat.hits>=3+(fr-1),k+' actual targets '+stat.hits);
  else if(k==='bolt')assert(stat.hits>=fr*4,k+' actual pulses '+stat.hits);
  else {assert.equal(extra.size,k==='quake'?(fr===3?1:0):fr-1,k+' exact nonrecursive extra shapes');if(k==='aura')assert.equal(maxAura,fr);}
  report[k+fr]={hits:stat.hits,damage:Math.round(stat.damage),forms:forms.size,extra:extra.size,maxSat,maxAura,boltFx};Bt.stop();
 }
 // Rank III alongside both new independent color effects: actual parent and extra shape retain them.
 for(const k of ['wave','aura','bolt','sat','laser']){
  const r=C.newRun('forest',19),set={auto:false,soft:true,shake:false};r.balls=[{...C.mk(k,3),fr:3,c:'rainbow',x:['accel']}];r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop});const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;
  B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;
  for(const [x,y] of [[5.5,8.5],[5.4,7.9],[5.8,7.3],[6.7,8.8],[4.3,8.8]]){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;}
  B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);const s=B.slots[0].s;assert(s.grow>0&&s.accel>0&&s.formRank===3);
  if(k==='bolt')assert(B.slots[0].reT<3.5,'acceleration shortens bolt reload');
  const active=new Set();for(let i=0;i<140;i++){Bt.tick(1/60);for(const f of B.fm||[])if(!f.mini){active.add(f);assert(f.s.grow>0&&f.s.accel>0);} }
  if(['wave','aura','laser'].includes(k))assert.equal([...active].filter(f=>f.rankExtra).length,2);
  if(k==='sat')assert([...active].some(f=>f.n2===6));
  assert(Object.values(B.weaponStats).some(q=>q.img===C.ballImg(r.balls[0])&&q.damage>0));Bt.stop();
 }
 console.log('OK rank III + rainbow/acceleration in 5 real shape battles');
 console.log('OK actual form rank firing/damage/draw (33 fights):',JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
