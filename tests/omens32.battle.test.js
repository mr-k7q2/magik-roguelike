'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):noop});
const els=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],hidden:false}),document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:el,body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class Img{constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);let random=.05;math.random=()=>random;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync('docs/battle.js','utf8').replace('window.Battle = {force,','window.Battle = {launch,justBurst,combo,killChainStep,pkRoll,force,'),ctx);
const Bt=ctx.Battle;

const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
async function init(ids,ion=false,form='fire'){
 const r=C.newRun('forest',14,true);r.char=ion?'ion':'';r.ionMode=ion?'power':'normal';r.omens=ids;r.balls=[C.mk(form,3,r)];r.bomb='normal';
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.p.x=5.5;B.p.y=8.5;B.p.inv=0;B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 const enemy=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=0;return e;};const e=enemy(6.5,8.5);return {B,e,enemy};
}
(async()=>{
 let {B,e}=await init(['still','ember','restraint']);B.hp=10;B.p.mvA=0;Bt.launch(B.slots[0]);near(B.balls[0].k,1.3*1.35*1.3);
 B.p.mvA=1;B.hp=B.P.maxHp;B.statBombs=1;Bt.launch(B.slots[0]);near(B.balls.at(-1).k,1);Bt.stop();
 ({B,e}=await init(['still','ember','restraint'],false,'wave'));B.hp=10;Bt.launch(B.slots[0]);near(B.fm[0].mult,1.3*1.35*1.3);Bt.stop();
 ({B,e}=await init(['recall']));Bt.launch(B.slots[0]);let q=B.balls[0];q.ret=true;q.x=B.p.x+2;q.y=B.p.y;Bt.stepBall(q,.05);near(q.x,B.p.x+2-13*1.5*.05);q.x=B.p.x+.1;Bt.stepBall(q,.01);assert(q.dead&&B.slots[0].ready);assert.equal(B.slots[0].cd,0);Bt.stop();
 ({B,e}=await init(['gale','parry','rhythm']));let hp=e.hp;assert(Bt.roll(1,0));assert(e.hp<hp);hp=e.hp;B.p.roll=null;B.p.rollCd=0;assert(Bt.roll(1,0));assert.equal(e.hp,hp);B.t+=2.01;B.p.roll=null;B.p.rollCd=0;assert(Bt.roll(1,0));assert(e.hp<hp);
 B.bombs_left=0;for(let j=0;j<12;j++)Bt.justBurst();assert.equal(B.bombs_left,2);assert.equal(B.pactBombN,2);
 const c=B.coins;for(let j=0;j<300;j++)Bt.combo();assert.equal(B.coins,c+20);assert.equal(B.pactCoinN,4);Bt.stop();
 ({B,e}=await init(['venom']));hp=e.hp;Bt.hurt(e,100,{dot:true,src:B.slots[0].s.stat});near(hp-e.hp,135);hp=e.hp;Bt.hurt(e,100,{dot:false,src:B.slots[0].s.stat});near(hp-e.hp,100);Bt.stop();
 let x=await init(['link']);B=x.B;e=x.e;const n1=x.enemy(e.x+.3,e.y),n2=x.enemy(e.x-.3,e.y);B.killQueue=[{x:e.x,y:e.y,S:B.slots[0].s,t:B.t}];Bt.killChainStep();assert.equal([e,n1,n2].filter(q=>q.hp<q.max).length,2);Bt.stop();
 random=.32;({B}=await init([]));assert(!Bt.pkRoll());Bt.stop();({B}=await init(['mason']));assert(Bt.pkRoll());Bt.stop();random=.05;
 // Actual all-32 Ion battle: stable numbers, native launch and short simulated run.
 ({B,e}=await init(Object.keys(D.OMENS),true,'wave'));B.p.mvA=0;B.hp=10;Bt.launch(B.slots[0]);assert(B.fm.length>=1);assert(B.fm.every(f=>Number.isFinite(f.mult)&&f.mult<20));B.p.inv=0;Bt.roll(1,0);for(let j=0;j<90;j++)Bt.tick(1/60);assert(Number.isFinite(B.hp)&&B.hp>=0);assert(B.balls.length<400&&B.fm.length<400);Bt.draw();Bt.stop();
 console.log('PASS actual battle pact launches/form damage, recall, roll, parry cap, combo-gold cap, DoT, chain, drop chance and all-32 Ion simulations');
})().catch(e=>{console.error(e);process.exitCode=1});
