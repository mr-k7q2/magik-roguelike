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
vm.runInContext(fs.readFileSync(path.join(base,'music.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8').replace('window.Battle =','window.testChain=killChainStep;window.testCombo=combo;window.Battle ='),ctx);

(async()=>{
 const Bt=ctx.Battle,M=ctx.MUS,r=C.newRun('forest',5);r.balls=[C.mk('fire',2),C.mk('laser',2)];r.char='hoshi';r.hp=70;
 await Bt.start({run:r,node:r.map.flat().find(x=>x.type==='battle'),P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:noop});
 const B=Bt.B;B.manual=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;
 const add=(x,y,h)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=h;e.under=false;e.born=2;return e;};
 const S=B.slots[0].s,L=B.slots[1].s, log=B.weaponStats, keeper=add(8,2,1e8);
 const a=add(4,6,1), b=add(4.8,6,1), c=add(5.6,6,1);
 Bt.hurt(a,100,{dot:true,src:S.stat});Bt.hurt(a,100,{src:S.stat});assert.equal(B.killQueue.length,1);
 const chainStep=()=>{B.t+=.08;ctx.testChain()};
 chainStep();assert(b.dead);assert(!c.dead,'chain is queued, not recursive');assert(B.balls.some(z=>z.s.stat.key===S.stat.key&&z.s.burn>0));
 chainStep();assert(c.dead);assert.equal(log[S.stat.key].kills,3);assert.equal(log[S.stat.key].damage,3);assert.equal(log[S.stat.key].dot,1);
 B.killQueue=[];const d=add(3,9,1), e=add(3.8,9,1000);
 Bt.hurt(d,100,{src:L.stat});chainStep();assert(e.hp<1000);assert(B.fm.some(f=>f.k===L.form&&f.mini&&f.s.stat.key===L.stat.key),'actual child shape');
 B.killQueue=[];const dev=add(2,11,1),bo=add(3,11,1),self=add(4,11,1);
 Bt.hurt(dev,10,{noStats:true,src:S.stat});Bt.hurt(bo,10,{bomb:true});Bt.hurt(self,10);assert.equal(B.killQueue.length,0);
 // Exact thresholds, no repeat beyond 300, existing 2.2s timeout resets.
 B.cb=0;B.awakeN=0;B.cbBig=null;B.glare=null;
 for(let n=1;n<=1050;n++){ctx.testCombo();assert.equal(M.level(),n<100?0:n<200?1:n<300?2:3);assert.equal(B.awakeN,[100,200,300,500,1000].filter(x=>n>=x).length);}
 assert.equal(B.cbBig.n,1000);assert.equal(B.glare,null);assert.equal(B.cbMax,1050);
 // Actual low HP just dodge vs high HP: don't modify invulnerability.
 B.balls=[];B.fm=[];B.en=[keeper];B.stop=0;B.eb=[];B.p.inv=0;
 function dodge(hp){B.hp=hp;B.p.roll=null;B.p.rollCd=0;B.p.inv=0;assert(Bt.roll(1,0));const inv=B.p.inv; B.eb=[{x:B.p.x,y:B.p.y,vx:0,vy:0,r:.15,t:0,l:3,dmg:10}];Bt.tick(.016);assert(B.p.inv<=inv);B.eb=[];}
 dodge(B.P.maxHp*.8);assert(!B.limitN);
 dodge(B.P.maxHp*.3);assert.equal(B.limitN,1);assert(B.limitUntil>B.t);
 const slot=B.slots[0];slot.ready=false;slot.reT=2;B.p.roll=null;B.balls=[];B.fm=[];Bt.tick(.1);assert(slot.reT<1.83,'boosted recharge');
 const t=B.limitUntil;dodge(B.P.maxHp*.3);assert.equal(B.limitUntil,t,'cooldown prevents refresh');
 B.t=B.limitCd+.1;dodge(B.P.maxHp*.3);assert.equal(B.limitN,2);
 M.form=false;const tr=h=>M.trace('battle_forest',8,h);const count=(h,k)=>tr(h).filter(e=>e.k===k).length;
 assert(count(1,'strings')>count(0,'strings'));assert(count(2,'brass')>count(1,'brass'));assert(count(3,'choir')>count(2,'choir'));assert(count(3,'taiko')>count(2,'taiko'));
 console.log('OK: kill chain source/shape/DoT/noStats, 100/200/300, low-HP dodge/cooldown/recharge, music layering');
})().catch(e=>{console.error(e);process.exitCode=1;});
