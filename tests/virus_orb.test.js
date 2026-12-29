'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/virus-proof node tests/virus_orb.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};cv.addEventListener=noop;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0]))||(!native&&process.env.ALLOW_PENDING_VIRUS_ART==='1'&&/(?:b_virus|evoform_virus_[23])/.test(s)),s);queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;

const dt=1/60,advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(dt)};
async function init(kind='virus',fr=1,lv=6,color=null){
 const r=C.newRun('forest',14,true),q={...C.mk(kind,lv,r),fr};if(color)q.c=color;r.balls=[q];
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.p.x=2.5;B.p.y=8.5;B.aim=0;return B;
}
function target(x,y,h=1e6){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=h;e.frz=999;e.born=3;e.r=.10;e.br=.10;e.touch=8;e.spd=0;e.cd=1e6;return e;}
function fire(B){B.q=[B.slots[0]];B.qT=0;advance();}
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
const infect=(B,e)=>Bt.strike({s:B.slots[0].s,slot:null,x:e.x,y:e.y,vx:1,vy:0,k:.15,n:0,t:0,tr:[],small:false},e);
const kill=(B,e)=>Bt.hurt(e,1e8,{src:B.slots[0].s.stat,noChain:true});
assert(D.FORM_ELS.includes('virus'));assert(D.RANK_FORMS.includes('virus'));assert(D.ACH.some(a=>a.k==='wd_virus'&&a.img==='b_virus'));
{const r=C.newRun('forest',15);let a=C.mk('virus',3);assert(C.availableBalls(r).includes('virus'));r.balls=[a,C.mk('virus',3)];let b=C.fuse(r,0,1);assert.equal(C.formRank(b),2);r.balls.push({...C.mk('virus',3),fr:2});b=C.fuse(r,0,1);assert.equal(C.formRank(b),3);assert.equal(C.ballImg(b),'evoform_virus_3');assert.equal(C.formRank(JSON.parse(JSON.stringify(b))),3);
 r.balls=[C.mk('fire',3),C.mk('virus',3)];const c=C.fuse(r,0,1);assert.equal(C.spec(c,C.derive(r)).form,'ball');assert(C.spec(c,C.derive(r)).virusColor);assert(C.ballDesc(c).includes('拡散なし'));}
(async()=>{
 // Real spore path: first enemy receives damage and infection; others only via delayed propagation.
 {const B=await init(),e=target(4.3,8.5),q=target(5.6,8.5),z=target(6.9,8.5),far=target(9,13);fire(B);assert(B.fm.some(f=>f.k==='virus'));
  advance(22);assert(e.virus&&e.hp<e.max);assert(!q.virus);assert(!z.virus);assert.equal(e.virus.rank,1);assert.equal(e.virus.color,false);
  capture('01-infected');advance(75);assert(q.virus);assert(!far.virus);assert.equal(q.virus.depth,1);const hp=q.hp;advance(73);assert(z.virus);assert.equal(q.hp,hp,'infection alone is not poison DOT');
  capture('02-spread');const kills=B.kills,coins=B.coins;kill(B,e);assert.equal(B.virusAllies.length,1);const a=B.virusAllies[0];assert.equal(a.img,e.img);assert(a.hp<=34&&a.dmg<=35);assert(a.until-B.t<=6.01);assert(!B.en.includes(a));assert.equal(B.kills,kills+1);assert(B.coins>=coins);
  // Remove the dead enemy and make the already-infected neighbor a one-health target. Ally kill is real but cannot spawn another ally.
  q.hp=1;const before=B.virusAllied;advance();capture('03-revival');advance(89);assert(q.dead);assert.equal(B.virusAllied,before,'no self-propagating army through ally kills');assert(B.virusAllyHits>0);
  assert(Object.values(B.weaponStats).some(s=>s.key===B.slots[0].s.stat.key&&s.damage>0));
  capture('03-ally');const k=B.kills;B.eb=[];a.hp=1;a.ifr=0;B.eb.push({x:a.x,y:a.y,vx:0,vy:0,r:.15,bn:0,home:0,wv:0,dmg:12,t:0,l:4});
  advance(2);assert(a.dead||!B.virusAllies.includes(a));assert.equal(B.kills,k);Bt.stop();
 }
 // Walls stop both initial spores and spread (until physically cleared).
 {const B=await init(),a=target(4.8,8.5),b=target(6.2,8.5),keep=target(9,13);B.m[8][5]=1;fire(B);advance(60);assert(a.virus);advance(100);assert(!b.virus);
  B.m[8][5]=0;advance(75);assert(b.virus);Bt.stop();}
 {const B=await init(),a=target(6.5,8.5),keep=target(9,13);B.m[8][4]=1;fire(B);advance(120);assert(!a.virus);assert.equal(a.hp,a.max);Bt.stop();}
 // Color cannot spread, only one weak active ally despite repeated infected kills, and expiration is enforced.
 {const B=await init('fire',1,6,'virus'),targets=[target(3.5,6.5),target(4.5,6.5),target(6.5,6.5)],keep=target(9,13);
  infect(B,targets[0]);assert(targets[0].virus.color);assert(targets[0].virus.until-B.t<=4);advance(90);assert(!targets[1].virus);
  infect(B,targets[1]);kill(B,targets[0]);kill(B,targets[1]);assert.equal(B.virusAllies.length,1);assert(B.virusAllies[0].color);assert(B.virusAllies[0].dmg<=12);assert(B.virusAllies[0].until-B.t<=5);
  infect(B,targets[2]);advance(245);kill(B,targets[2]);assert.equal(B.virusAllied,1,'expired infection never revives');advance(90);assert.equal(B.virusAllies.length,0);Bt.stop();}
 // Rank evolution + actual shape; level 7–10 geometry is genuine, not just visual.
 for(const fr of [1,2,3])for(const lv of [6,10]){
  const B=await init('virus',fr,lv),e=target(5.5,8.5),dummy=target(9,13);fire(B);
  const parent=B.fm.find(f=>f.k==='virus'&&!f.rankExtra);assert(parent);assert.equal(parent.range,C.rangeScale(lv));assert(Math.abs(parent.maxDist-8*C.rangeScale(lv))<1e-9);assert(Math.abs(parent.r-.31*C.rangeScale(lv))<1e-9);
  advance(8);assert.equal(B.fm.filter(f=>f.k==='virus').length,fr);advance(50);assert(e.virus);assert.equal(e.virus.rank,fr);assert.equal(e.virus.cap,fr+2);
  assert(Math.abs(e.virus.spreadR-[0,1.55,2,2.35][fr]*C.rangeScale(lv))<1e-8);assert.equal(e.virus.life,[0,6,8,10][fr]);
  capture('rank-'+fr+'-level-'+lv);Bt.stop();
 }
 // Lethal direct hit creates an ally before the enemy is removed, no boss clone/force kills.
 {const B=await init(),e=target(3.5,8.5,1),keeper=target(9,13);fire(B);advance(35);assert(e.dead&&B.virusAllied===1);Bt.force(true);assert.equal(B.virusAllied,1);advance(100);assert.equal(B.state,'win');Bt.stop();}
 // Repeated infection and kills cannot exceed active capacity, including rank III; victory counts only enemy list.
 {const B=await init('virus',3),targets=Array.from({length:12},(_,i)=>target(2.5+i%6,4.5+Math.floor(i/6)*2)),keeper=target(9.5,14.5);
  for(const e of targets){infect(B,e);kill(B,e);}assert.equal(B.virusAllies.length,5);assert.equal(B.virusAllied,5);assert(B.virusAllies.every(a=>a.hp<=34));
  kill(B,keeper);advance();assert.equal(B.state,'win');assert.equal(B.en.length,0);Bt.stop();}
 // Actual reward pool and DEV form rank registry remain dynamic.
 {const r=C.newRun('forest',1);let card=null;for(let i=0;i<1000&&!card;i++)card=C.cards(r,C.rng(i),5,{only:'ball',force:0}).find(c=>c.b==='virus');assert(card);C.apply(r,card);assert.equal(r.balls[0].b,'virus');}
 console.log('PASS magic virus: actual spore flight/hit/wall, slow bounded infection, no DOT, revive same sprite, weak ally hits and source stats, ally bullet death, no recursive ally conversion, colors, six level/rank tests, save/reward/forced kill/victory; '+(native?'native canvas proof':'mock canvas'));
})().catch(e=>{console.error(e);process.exitCode=1});
