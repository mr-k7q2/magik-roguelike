// node tests/result_battle.test.js — browser-free battle simulation (DOM/Canvas stubs, real Battle code)
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8').replace('window.Battle = {force, start,','window.Battle = {orbBarrierGuard, launch, force, start,'),ctx);
(async()=>{
 const Bt=ctx.Battle,r=C.newRun('forest',5);r.balls=[C.mk('barrier'),C.mk('barrier')];r.hp=70;
 await Bt.start({run:r,node:r.map.flat().find(x=>x.type==='battle'),P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:noop});
 const B=Bt.B;B.state='play';B.manual=true;B.god=false;B.p.inv=0;B.en=[];B.wave=B.waves.length;
 const f=B.slots[0].s.stat,g=B.slots[1].s.stat,log=B.weaponStats;assert.equal(f.key,g.key);
 const e=Bt.addEnemy('rush',4,6);e.hp=e.max=10;e.under=false;e.born=2;
 Bt.hurt(e,1000,{src:f});assert.equal(log[f.key].damage,10);assert.equal(log[f.key].growthBySlot[0].damage,10);
 B.p.orbBarrier=true;B.p.g4BarrierSource=B.slots[1].s;const bullet={x:5,y:8,dmg:12,dead:false};
 assert(Bt.orbBarrierGuard(bullet));assert(bullet.dead);assert(!Bt.orbBarrierGuard(bullet));
 assert.equal(log[f.key].growthBySlot[1].support,20);
 B.p.orbBarrier=true;B.p.g4BarrierSource=B.slots[1].s;assert(Bt.orbBarrierGuard({x:5,y:8,dmg:12,dead:false}));
 assert.equal(log[f.key].growthBySlot[1].support,40);assert.equal(log[f.key].damage,10);
 const ups=C.mergeFightStats(r,{win:true,weaponStats:log});assert.deepEqual(ups.map(v=>[v.i,v.to]),[[1,2]]);assert.equal(r.balls[0].lv,1);assert.equal(r.balls[0].growthXP,10);assert.equal(r.balls[1].growthXP,10);
 Bt.stop();console.log('OK actual Battle damage cap and two barrier blocks credit separate same-name orb; only true blocked bullets grant support');
})().catch(e=>{console.error(e);process.exitCode=1;});
