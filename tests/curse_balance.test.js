'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core.js'),D=require('../docs/data.js');
const noop=()=>{},near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} !== ${b}`),clone=r=>JSON.parse(JSON.stringify(r));
const make=(ids=[],ch='',co='forest',layer=1)=>{const r=C.newRun(co,5,true);r.char=ch;r.curses=ids;r.layer=layer;r.map=C.makeMap(r.seed,layer);r.balls=[C.mk('fire',3,r),C.mk('ice',3,r)];r.hp=C.derive(r).maxHp;r.gold=100;r.bomb='firework';return r;};
const P=(ids,ch='')=>C.derive(make(ids,ch)),base=P([]);
assert.equal(Object.keys(D.CURSES).length,23);
near(P(['heart']).atk,1.35);assert.equal(P(['heart']).maxHp,30);near(P(['chain']).spd,base.spd*.72);assert.equal(P(['chain']).small,4);
near(P(['eye']).crit,.17);near(P(['eye']).def,-.4);assert.equal(P(['crown']).thorn,12);near(P(['crown']).atk,1.2);near(P(['crown']).bspd,1.1);
near(P(['flame']).heal,.25);assert(C.spec(C.mk('ice',1),P(['flame'])).burn>0);near(P(['star']).ehp,1.45);assert.equal(P(['star']).critDamage,3);
assert.equal(P(['blood']).maxHp,40);assert.equal(P(['blood']).bloodLeech,1);assert.equal(P(['hunger']).hungerLeech,2);assert.equal(P(['hunger']).thorn,10);assert.equal(P(['blood']).bloodLeechCap,12);assert.equal(P(['hunger']).hungerLeechCap,16);assert(P(['hunger']).hungerLeechCap>P(['hunger']).thorn);
near(P(['mirror']).ebul,1.6);assert.equal(P(['mirror']).bounce,base.bounce+3);near(P(['mirror']).bspd,1.1);
const sh=make(['shackle']);assert(!C.canFuse(sh,...sh.balls));near(P(['shackle']).atk,1.3);assert.equal(P(['frenzy']).bounce,2);near(P(['frenzy']).bspd,1.25);near(P(['frenzy']).curseReload,.75);near(P(['frenzy'],'curse').curseReload,.75);
near(P(['ghost']).ebul,1.5);assert.equal(C.itemMax(make(['thorn'])),1);assert.equal(C.itemMax(make(['thorn'],'curse')),5);
near(P(['swarm']).swarm,1.6);assert(P(['swarm']).swarmG);near(C.curseEliteGold(make(['wrath'])),1.5);assert(P(['wrath']).wrath);
const hr=make(['hunted'],'','forest',2);assert.equal(C.curseWinCost(hr),20);assert.equal(hr.gold,80);assert.equal(hr.curseLostGold,20);assert.equal(C.curseWinCost(make(['hunted'],'curse','forest',2)),0);assert.equal(C.curseWinCost(make(['hunted'])),0);
near(P(['lamp']).atk,1.15);near(P(['sand']).atk,1.2);near(P(['night']).crit,.17);near(P(['night']).def,-.15);assert.equal(P(['mask']).maxHp,58);
near(P(['greed']).gold,1.75);assert.equal(C.shopPrice(100,make(['greed'])),130);assert.equal(C.shopPrice(100,make(['greed'],'curse')),100);near(P(['oath']).luck,.9);near(P(['echo']).bpow,1.4);
const cAll=make(Object.keys(D.CURSES),'curse'),pc=C.derive(cAll);assert(pc.atk<2.6&&pc.maxHp<=105&&pc.leechCap===28&&pc.def<=.6&&pc.bombs===3);
for(const id of Object.keys(D.CURSES)){const r=make([id],'curse'),c=C.cardInfo(r,{k:'curse',c:id});assert(c.inverted&&c.bad===D.CURSE_INV[id]);}
const combined=make(['heart','blood','mask']);combined.hp=20;const hp=combined.hp;C.apply(combined,{k:'curse',c:'oath',r:4});assert.equal(combined.hp,hp,'oath acquisition must not heal an already very low max HP');
const saved=clone(make(['mirror','hunted','thorn']));saved.items=[{p:'heal'},{p:'ice'}];assert.equal(C.itemMax(saved),1);C.apply(saved,{k:'item',it:{p:'power'},r:0});assert.deepEqual(saved.items,[{p:'heal'},{p:'ice'}]);
assert(D.CURSES.hunger.good.includes('最大16')&&D.CURSES.blood.good.includes('最大12'));assert(D.CURSES.star.good.includes('3倍'));assert(D.CURSES.frenzy.good.includes('再装填'));assert(D.CURSES.greed.good.includes('+75%'));
console.log('OK all 23 curse data/effects, stronger costs, safe all-curse inversion and existing inventory preservation');
// Real battle VM.
const grad={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,p)=>['createPattern','createRadialGradient','createLinearGradient'].includes(p)?()=>grad:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const els=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:el,querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img{constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync('docs/battle.js','utf8').replace('window.Battle = {','window.CurseTest={die,zone,specialThresholds,launch};window.Battle = {'),ctx);const Bt=ctx.Battle;
(async()=>{
 async function start(ids=[],ch='',co='forest',layer=1,type='battle',row0=true){const r=make(ids,ch,co,layer),node=r.map.flat().find(n=>n.type===type&&(!row0?n.r>0:true));r.node=node.id;await Bt.start({run:r,node,P:C.derive(r),seed:7,big:type==='elite'?0:undefined,set:{auto:false,soft:true},onEnd:noop});const B=Bt.B;B.manual=true;B.god=true;B.state='play';return B;}
 let b=await start(['hunted'],'','forest',2);assert.equal(b.waves.at(-1).filter(x=>x==='thief').length,2);Bt.stop();
 b=await start(['hunted'],'','overworld',2);assert.equal(b.waves.at(-1).filter(x=>x==='thief').length,2);Bt.stop();
 b=await start(['hunted'],'curse','forest',2,'battle',false);assert(!b.waves.flat().includes('thief'));Bt.stop();
 for(const co of ['forest','overworld']){b=await start([], '',co);const n=b.total,hp=Bt.addEnemy('rush',5,8).max;Bt.stop();b=await start(['swarm'],'',co);assert(b.total>=Math.floor(n*1.5),co+' '+b.total+'/'+n);near(Bt.addEnemy('rush',5,8).max,hp*1.2);Bt.stop();}
 b=await start(['echo']);b.hp=12;const n=b.bombs_left;Bt.bomb();assert.equal(b.hp,9);assert.equal(b.bombs_left,n-1);b.hp=2;Bt.bomb();assert.equal(b.hp,1);Bt.stop();
 b=await start(['echo'],'curse');b.hp=12;Bt.bomb();assert.equal(b.hp,12);Bt.stop();
 b=await start(['ghost']);b.p.rollCd=0;b.p.inv=0;assert(Bt.roll(1,0));near(b.p.rollCd,.55);assert(b.p.inv>=.44);Bt.stop();
 b=await start(['lamp']);b.hz=[];ctx.CurseTest.zone(5,5,1,2,2,8,'dark');near(b.hz[0].warn,1);near(b.hz[0].dmg,10);Bt.stop();
 b=await start(['sand']);b.hp=20;b.t=45.1;for(let i=0;i<20;i++)Bt.tick(.03);assert.equal(b.hp,19);b.hp=1;for(let i=0;i<20;i++)Bt.tick(.03);assert.equal(b.hp,1);Bt.stop();
 b=await start(['blood','hunger']);b.hp=1;for(let i=0;i<12;i++){const e=Bt.addEnemy('rush',5,8);ctx.CurseTest.die(e,{sub:true});}assert.equal(b.curseBloodHeal,12);assert.equal(b.curseHungerHeal,16);assert.equal(b.hp,29);Bt.stop();
 b=await start(['hunger']);b.hp=30;const initial=b.hp;for(let i=0;i<6;i++){const e=Bt.addEnemy('rush',5,8);ctx.CurseTest.die(e,{sub:true});}assert.equal(b.hp,initial+12);for(let i=0;i<8;i++){const e=Bt.addEnemy('rush',5,8);ctx.CurseTest.die(e,{sub:true});}assert.equal(b.hp,initial+16);assert.equal(b.curseHungerHeal-D.CURSE_TUNING.hunger.cost,6);Bt.stop();
 b=await start(['frenzy']);ctx.CurseTest.launch(b.slots[0]);near(b.slots[0].reT,3.5*.75);Bt.stop();
 b=await start(['mask'],'curse','forest',1,'elite');const masked=Bt.addEnemy(b.waves[0][0],5,8);assert(masked.gOff>1e8,'inverse keeps good side of mask');Bt.stop();
 b=await start([], '', 'forest',1,'elite');const bareElite=Bt.addEnemy(b.waves[0][0],5,8).max;Bt.stop();b=await start(['wrath'],'','forest',1,'elite');const rageElite=Bt.addEnemy(b.waves[0][0],5,8);near(rageElite.max,bareElite*1.2);assert(rageElite.rage);Bt.stop();
 b=await start(['mask']);assert.equal(ctx.CurseTest.specialThresholds().length,3);Bt.stop();b=await start(['mask'],'curse');assert.equal(ctx.CurseTest.specialThresholds().length,1);Bt.stop();
 const hit=async ids=>{const b=await start(ids);b.en=[];const e=Bt.addEnemy('rush',5,8);e.hp=e.max=10000;e.born=3;const ball={s:{...b.slots[0].s,dmg:100,crit:1},x:e.x,y:e.y,vx:1,vy:0,k:1,n:0,small:false};vm.runInContext('Math.random=()=>.5',ctx);Bt.strike(ball,e);const d=10000-e.hp;Bt.stop();return d;};
 const baseCrit=await hit([]),starCrit=await hit(['star']);near(starCrit/baseCrit,1.5);
 console.log('OK actual battle: curse thieves including Overworld, inverse no thieves, first-wave swarm, bomb cost, dodge, danger warning+damage, time tax, independently capped kill healing and boss phases');
})().catch(e=>{console.error(e);process.exitCode=1;});
// Actual UI victory processing, hunted gold tax (earned reward is calculated separately).
const ui=fs.readFileSync('docs/ui.js','utf8'),ended=ui.slice(ui.indexOf('function ended('),ui.indexOf('/* 低確率の強敵を倒したとき')),oath=ui.slice(ui.indexOf('function oathCut(){'),ui.indexOf('function reward(show)'));
let r=make(['hunted','oath'],'','forest',2);C.enter(r,r.map[0][0].id);let savedRun;
const uc=vm.createContext({C,D,run:r,meta:C.normalizeMeta({c:{}}),DEV:false,dev:{},labSession:null,commitBattleOutcome:apply=>apply()(),courseMapMusic:noop,Battle:{stop:noop},ADAPT:{stop:noop},MUS:{play:noop},SFX:{play:noop},P:()=>C.derive(uc.run),R:()=>C.rng(22),perm:()=>({}),ach:noop,save:()=>savedRun=clone(uc.run),saveMeta:noop,cleared:noop,over:noop,reward:noop,rareReward:noop});
vm.runInContext(ended+oath,uc);uc.ended({win:true,boss:false,big:false,nodmg:false,coins:7,kills:1,bombK:0,time:20,combo:10,hp:45,weaponStats:{}});
assert.equal(savedRun.reward.curseLoss,20);assert.equal(savedRun.gold,80+savedRun.reward.gold);assert.equal(C.derive(savedRun).maxHp,66);for(let i=0;i<30;i++)uc.oathCut();assert.equal(C.derive(uc.run).maxHp,30);
console.log('OK actual victory and oath floor; gold tax visible in saved reward');
