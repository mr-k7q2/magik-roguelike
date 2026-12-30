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
vm.runInContext(fs.readFileSync(process.env.G5_BATTLE_SOURCE||path.join(__dirname,'../docs/battle.js'),'utf8'),ctx);const Bt=ctx.Battle;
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
function obj(B,k){return (B.g5BObjects||[]).filter(q=>q.kind===k&&!q.dead);}
const stat=B=>B.weaponStats[B.slots[0].s.stat.key].damage;
function draw(B){Bt.draw();assert(B.state==='play');}
(async()=>{
 // 63 actual satellite creates independent curved crescent and source damage.
 {const B=await init(evo(63)),a=target(5.5,8.8),b=target(6.5,8.8);fire(B);advance(.22);
  assert(B.g4N[63]>0&&obj(B,'moon').length>0);B.fm=[];B.satColors=[];const hp=a.hp+b.hp;advance(1.3);assert(a.hp+b.hp<hp);draw(B);Bt.stop();}
 // 64 real mirror cancellation (ordinary bullet only), spores seek and infect.
 {const B=await init(evo(64)),a=target(5.5,9),keep=target(1.5,2.5);fire(B);advance(.15);
  const carrier=B.balls[0];assert(carrier);const bullet={x:carrier.x,y:carrier.y,vx:0,vy:0,r:.13,bn:0,home:0,wv:0,dmg:8,t:0,l:6};B.eb=[bullet];advance(.08);
  assert(bullet.dead&&B.g4N[64]>0&&obj(B,'spore').length<=2);
  B.balls=[];const hp=a.hp;advance(1.5);assert(a.hp<hp&&a.virus);draw(B);Bt.stop();}
 // 65 flower needs actual attached host movement.
 {const B=await init(evo(65)),a=target(5.5,11.4);fire(B);advance(.7);assert(B.eggs.some(q=>q.host===a));assert.equal(obj(B,'garden').length,0);
  const x=a.x,y=a.y;a.x+=1.05;advance(.12);const p=obj(B,'garden')[0];assert(p&&Math.abs(p.x-x)<.1&&Math.abs(p.y-y)<.1);
  B.eggs=[];B.tur=[];const hp=a.hp;advance(.7);assert(a.hp<hp);draw(B);Bt.stop();}
 // 66 actual frozen line slows a target later without base attack.
 {const B=await init(evo(66)),a=target(5.5,10.5);fire(B);advance(.22);assert(B.g4N[66]>0&&obj(B,'fault').length>0);B.fm=[];const hp=a.hp;advance(.6);assert(a.hp<hp&&a.slow>.2);draw(B);Bt.stop();}
 // 67 outbound has no replay, actual return samples path and follows it.
 {const B=await init(evo(67)),keep=target(1.5,2.5);fire(B);advance(.55);assert.equal(obj(B,'echo').length,0);advance(.82);const q=obj(B,'echo')[0];assert(q&&q.path.length>=2);B.balls=[];const [x,y]=q.path[1],a=target(x,y),hp=a.hp;advance(.8);assert(a.hp<hp);draw(B);Bt.stop();}
 // 68 actual tornado branches into at most two autonomous damaging children.
 {const B=await init(evo(68)),keep=target(1.5,2.5);fire(B);advance(.42);const q=obj(B,'vortex')[0];assert(q&&obj(B,'vortex').length===2);B.fm=[];B.balls=[];const a=target(q.x+Math.cos(q.a)*.7,q.y+Math.sin(q.a)*.7),hp=a.hp;advance(.8);assert(a.hp<hp&&obj(B,'vortex').length<=2);draw(B);Bt.stop();}
 // 69 only real native flower pulls and concentrates fire.
 {const B=await init(evo(69)),a=target(5.5,8),b=target(7.1,8);for(let i=0;i<12&&!B.tur?.length;i++)strike(B,a);assert(B.tur?.length);const flower=B.tur[0];b.x=flower.x+1.75;b.y=flower.y;const prev=b.x;advance(.4);assert(B.g4N[69]>0&&b.x<prev);const hp=b.hp+a.hp;advance(.9);assert(b.hp+a.hp<hp);draw(B);Bt.stop();}
 // 70 real egg attachment and short mute/cooldown, never perpetual.
 {const B=await init(evo(70)),a=target(5.5,11.4);fire(B);advance(.7);assert(B.eggs.some(q=>q.host===a));assert(B.g4N[70]>0&&a.mute>B.t&&a.orbSealUntil>B.t);B.eggs=[];advance(1.1);assert(!(a.mute>B.t));draw(B);Bt.stop();}
 // 71 wind displacement is necessary; broad secondary blade actually hurts.
 {const B=await init(evo(71)),a=target(5.5,8),old=a.y;strike(B,a);assert(a.y<old);advance(.1);const q=obj(B,'blade')[0];assert(q&&B.g4N[71]>0);const hp=a.hp;advance(.45);assert(a.hp<hp);draw(B);Bt.stop();}
 // Color use: retain selected base form and trigger from actual passive satellite,
 // attached color egg, and mirror-color projectile collision.
 {const B=await init({...evo(63),shape:'moon'}),a=target(5.5,9.5);assert(B.slots[0].s.form==='ball'&&B.slots[0].s.orbSat);fire(B);advance(.6);assert(B.g4N?.[63]>0);Bt.stop();}
 {const B=await init({...evo(64),shape:'virus'}),a=target(5.5,8),keep=target(1.5,2.5);assert(B.slots[0].s.form==='virus'&&B.slots[0].s.mirror);fire(B);advance(.12);const f=B.fm[0];assert(f);const bullet={x:f.x,y:f.y,vx:0,vy:0,r:.16,bn:0,home:0,wv:0,dmg:8,t:0,l:6};B.eb=[bullet];advance(.05);assert(bullet.dead&&B.g4N?.[64]>0);Bt.stop();}
 {const B=await init({...evo(65),shape:'seed'}),a=target(5.5,8);assert(B.slots[0].s.orbEgg);strike(B,a);assert(B.eggs.some(q=>q.kind==='color'&&q.host===a));advance(.05);a.x+=1.0;advance(.2);assert(B.g4N?.[65]>0);Bt.stop();}
 {const B=await init({...evo(70),shape:'seal'}),a=target(5.5,8);strike(B,a);advance(.05);assert(B.g4N?.[70]>0&&a.mute>B.t);Bt.stop();}
 {const B=await init({...evo(68),shape:'split'}),a=target(5.5,8);strike(B,a);assert(B.g4N?.[68]>0&&obj(B,'vortex').length===2);Bt.stop();}
 console.log('PASS G5 #63–71 actual battle, real effect prerequisites, autonomous damage and bounded objects');
})().catch(e=>{console.error(e);process.exitCode=1});
