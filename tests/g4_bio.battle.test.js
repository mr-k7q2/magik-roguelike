'use strict';
// Actual battle, evolved source specs and dispatched events. Optional
// G4_BATTLE_SOURCE points to a composed integration snapshot during development.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},gradient={addColorStop:noop,setTransform:noop},draws=[];
const canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createLinearGradient'||p==='createRadialGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):p==='drawImage'?((im,...args)=>{assert(args.every(Number.isFinite));draws.push(im.src||'offscreen');}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=384}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(process.env.G4_BATTLE_SOURCE||path.join(__dirname,'../docs/battle.js'),'utf8'),ctx);const Bt=ctx.Battle;
const evo=n=>{const i=D.EVOS.findIndex(q=>q.k==='newE'+n),q=D.EVOS[i];assert(q);return {b:q.a,c:q.b,x:[],e:i,lv:6}};
async function init(orb,extra=[]){
 const r=C.newRun('forest',14,true);r.char='';r.balls=[orb,...extra];const p={...C.derive(r),small:0,bombs:0,trait:'audit-neutral'};
 await Bt.start({run:r,node:{type:'battle',r:0},P:p,seed:14,combatSeed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});const B=Bt.B;
 B.manual=true;B.god=true;B.state='play';B.t=B.st=0;B.p.x=5.5;B.p.y=13.5;B.aim=-Math.PI/2;B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.wT=1e9;B.lab={hp:1e8};B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 return B;
}
function target(x,y,extra={}){const e=Bt.addEnemy('labDummy',x,y);Object.assign(e,{hp:1e6,max:1e6,born:3},extra);return e;}
function fire(B,slot=0){B.q=[B.slots[slot]];B.qT=0;Bt.tick(1/60);}
function strike(B,e,slot=0){const s=B.slots[slot].s;Bt.strike({s,slot:B.slots[slot],x:e.x,y:e.y,vx:0,vy:-1,k:1,n:0,t:0,tr:[],small:false,dv:0},e);}
function advance(seconds){for(let i=0;i<Math.round(seconds*60);i++)Bt.tick(1/60);}
function obj(B,k){return (B.g4BioObjects||[]).filter(q=>q.kind===k&&!q.dead);}
const stat=B=>B.weaponStats[B.slots[0].s.stat.key].damage;
function draw(B){Bt.draw();assert(B.state==='play');}
(async()=>{
 // E25: infection is necessary; ordinary death does not plant. Actually infected
 // death creates a persistent spore flower; flower marks and damages next host.
 {const B=await init(evo(25)),s=B.slots[0].s,plain=target(2.5,5),host=target(5.5,8),next=target(8.5,8);
  Bt.hurt(plain,1e9,{noChain:true,src:s.stat});assert.equal(obj(B,'spore').length,0);
  strike(B,host);assert(host.virus);Bt.hurt(host,1e9,{noChain:true,src:s.stat});
  assert.equal(obj(B,'spore').length,1);assert(B.g4N[25]>0);const hp=next.hp,before=stat(B);
  advance(1);assert(next.virus&&next.hp<hp&&stat(B)>before);draw(B);Bt.stop();}
 // E26: real hit replaces generic seed flower with ice crystal; slow and damage
 // follow the crystal's own target clock; wall blocks the next-target search.
 {const B=await init(evo(26)),a=target(5.5,8),b=target(8.5,8);strike(B,a);
  assert.equal(obj(B,'frost').length,1);assert(!B.tur?.length);assert(B.g4N[26]>0);
  const hp=a.hp;advance(.8);assert(a.hp<hp&&a.slow>.25);draw(B);Bt.stop();}
 // E27: actual tornado flies and expires at its final position; only then does
 // the flame flower deal further local area damage.
 {const B=await init(evo(27)),keeper=target(1.5,2.5);fire(B);assert.equal(obj(B,'ember').length,0);advance(3.30);
  const flower=obj(B,'ember')[0];assert(flower&&B.g4N[27]>0);assert(flower.y<11,'plant at the tornado endpoint, not the player');
  const a=target(flower.x+.3,flower.y),hp=a.hp;advance(.8);assert(a.hp<hp);draw(B);Bt.stop();}
 // E28: actual attached host dies, infected neighbour receives a bounded
 // temporary egg; noninfected neighbour does not.
 {const B=await init(evo(28)),s=B.slots[0].s,host=target(5.5,11.2),infected=target(7.6,11.2),plain=target(3.5,11.2);
  strike(B,infected);assert(infected.virus);fire(B);advance(.65);
  assert(B.eggs.some(q=>q.host===host&&q.state==='attached'));const before=stat(B);
  Bt.hurt(host,1e9,{noChain:true,src:s.stat});
  const transfers=obj(B,'egg');assert(transfers.length>=1&&transfers.length<=2&&transfers.every(q=>q.host===infected));assert(B.g4N[28]>0);
  const hp=infected.hp;advance(1);assert(infected.hp<hp&&stat(B)>before);draw(B);Bt.stop();}
 // E29: actual color egg is planted, then delayed hatch; pursuing insects move
 // independently, damage a host, and expire instead of recloning.
 {const B=await init(evo(29)),host=target(5.5,11),near=target(7.3,11);strike(B,host);
  assert(B.eggs.some(q=>q.kind==='color'&&q.host===host));assert.equal(obj(B,'bug').length,0);
  advance(1.1);assert(obj(B,'bug').length>=2&&obj(B,'bug').length<=3);assert(B.g4N[29]>0);
  B.eggs=[];B.balls=[];B.tur=[];const hp=near.hp,before=stat(B);advance(1.6);assert(stat(B)>before&&near.hp<hp);assert(obj(B,'bug').length<=6);draw(B);Bt.stop();}
 // E30: fortress blocks ordinary enemy bullets on a swept trajectory, retains
 // its finite budget, exempts forbidden orbs; normal foes are pulled.
 {const B=await init(evo(30)),host=target(5.5,8),n=target(7.5,8);strike(B,host);
  const fort=obj(B,'fort')[0];assert(fort&&fort.blocks===3);
  const prev=n.x,a={x:fort.x-.9,y:fort.y,vx:15,vy:0,r:.13,bn:0,home:0,wv:0,dmg:8,t:0,l:6},
    special={...a,orb:true,sp:99};B.eb.push(a,special);advance(.05);
  assert(a.dead&&fort.blocks===2);assert(!special.dead);
  advance(.30);assert(n.x<prev,'ordinary enemy attracted');
  for(let i=0;i<2;i++){const b={...a,x:fort.x-.9,y:fort.y,dead:false,t:0};B.eb=[b];advance(.22);assert(b.dead);}
  assert.equal(fort.blocks,0);const beyond={...a,x:fort.x-.9,y:fort.y,dead:false,t:0};B.eb=[beyond];advance(.02);assert(!beyond.dead,'fourth bullet passes depleted fortress');draw(B);Bt.stop();}
 // E31: no flowers on outbound segment; returning boomerang deposits at most
 // 3 along actual return path; one flower detonates against a dummy.
 {const B=await init(evo(31)),a=target(5.5,7),keeper=target(1.5,2.5);fire(B);advance(.60);
  assert.equal(obj(B,'bombflower').length,0);advance(.63);
  const p=obj(B,'bombflower')[0];assert(p&&B.g4N[31]>0);assert(p.y<12.5);
  const hit=target(p.x+.5,p.y),hp=hit.hp;advance(.8);assert(hit.hp<hp);assert(B.g4N[31]<=3);draw(B);Bt.stop();}
 // E32: plant required + prior poison; another weapon's real thunder hit near
 // flower triggers chain and attributes its unique damage to the plant source.
 {const B=await init(evo(32),[C.mk('thunder',6)]),a=target(5.5,8),b=target(6.5,8);strike(B,a);
  assert.equal(obj(B,'catalyst').length,1);assert(a.poi>0);
  strike(B,b);const before=stat(B);advance(.75);strike(B,a,1);
  assert(B.g4N[32]>0&&stat(B)>before);advance(.75);a.hp=1;const bHp=b.hp,activations=B.g4N[32];strike(B,a,1);assert(a.dead&&b.hp<bHp&&B.g4N[32]>activations,'lethal lightning still chains to poisoned neighbour');draw(B);Bt.stop();}
 // E53: infected kill creates colony, one transfer and seeking insects, all
 // within own caps; ordinary host still exposed to real follow-on damage.
 {const B=await init(evo(53)),s=B.slots[0].s,host=target(5.5,8),a=target(7.5,8),keeper=target(1.5,2.5);
  strike(B,a);strike(B,host);assert(host.virus&&a.virus);
  Bt.hurt(host,1e9,{noChain:true,src:s.stat});assert(B.g4N[53]>0&&obj(B,'spore').length===1);
  assert(obj(B,'egg').length<=1&&obj(B,'bug').length<=2);const hp=a.hp;advance(1.8);assert(a.hp<hp);
  assert(B.g4BioObjects.length<=24);draw(B);Bt.stop();}
 // A generated spore hit that kills its host can't recursively initialize the same evolution.
 {const B=await init(evo(53)),s=B.slots[0].s,host=target(5.5,8),next=target(7.5,8),keeper=target(1.5,2.5);strike(B,host);Bt.hurt(host,1e9,{noChain:true,src:s.stat});
  const n=B.g4N[53];B.balls=[];B.fm=[];B.eggs=[];B.tur=[];B.virusAllies=[];B.killQueue=[];B.g4BioObjects=B.g4BioObjects.filter(q=>q.kind==='spore');next.hp=1;advance(1.5);
  assert(next.dead);assert.equal(B.g4N[53],n,'g4-generated death cannot retrigger g4 life torrent');Bt.stop();}
 console.log('PASS all nine biological evolutions: actual Battle.start/tick hooks, damage, controls, bounded objects and source attribution');
})().catch(e=>{console.error(e);process.exitCode=1});
