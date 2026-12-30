// Deterministic actual-engine challenge benchmark (no DOM user interaction/audio).
// These are scripted battle snapshots, not human win rates or a whole run. No god/HP restoration.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseArgs}=require('node:util');
const {values:a}=parseArgs({options:{out:{type:'string'},root:{type:'string',default:path.join(__dirname,'..')},seeds:{type:'string',default:'7,19'},cap:{type:'string',default:'100'},mode:{type:'string',default:'scan'},max:{type:'boolean',default:false},asc:{type:'string',default:'all'},profiles:{type:'string',default:'weak,built'},bosses:{type:'string',default:'0'},latelevel:{type:'string',default:'0'}}});
if(!a.out)throw Error('--out required');
const ctx=vm.createContext({location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:()=>{},cancelAnimationFrame:()=>{},requestAnimationFrame:()=>0,console});
const noop=()=>{},gradient={addColorStop:noop},canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'?()=>({setTransform:noop}):p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
ctx.document={getElementById:k=>{if(!elements.has(k))elements.set(k,el());return elements.get(k)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
ctx.DOMMatrix=class{translate(){return this}scale(){return this}};ctx.Image=class{constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}};
ctx.window=ctx;ctx.MUS={on:false,heat:noop,pace:noop};
for(const f of ['docs/data.js','docs/core.js','docs/battle.js'])vm.runInContext(fs.readFileSync(path.join(a.root,f),'utf8'),ctx,{filename:f});
const fight=vm.runInContext(`async ({co,hard,l,row,kind,profile,seed,cap,max,asc,big,carry,latelevel})=>{
 const {Battle:Bt,C,D}=window;Math.random=C.rng(seed*13+505);
 const r=C.newRun(co,seed,hard);r.layer=l;r.room=l-1;r.map=C.makeMap(seed,l);
 const elite=profile==='expert',ordinary=profile==='ordinary',built=profile!=='weak';
 const mk=(k,v)=>C.mk(k,v),fusion=(a,b,v)=>C.fused(mk(a,v),mk(b,v));r.char='';
 if(row===0){r.balls=built?[mk('fire',1),mk('ice',1)]:[mk('fire',1)];}
 else if(l===1){
   r.balls=built?[fusion('fire','bomb',3),mk('laser',2),mk('ice',2)]:[mk('fire',2),mk('ice',2)];
   Object.assign(r.stats,built?{hp:12,atk:.22,def:.08,bounce:1}:{hp:8,atk:.1});if(built)r.items=[{p:'heal'}];
 }else if(l===2){
   r.balls=built?[fusion('fire','bomb',4),fusion('laser','moon',3),fusion('split','ice',3),mk('vamp',3)]:[mk('fire',3),mk('ice',3),mk('thunder',2)];Object.assign(r.stats,built?{hp:25,atk:.65,def:.16,bounce:2,small:1}:{hp:16,atk:.2,def:.05});if(built){r.arts=['boots','glass'];r.items=[{p:'heal'}];}
 }else{
   r.balls=built?[fusion('fire','bomb',5),fusion('laser','moon',5),fusion('split','ice',5),fusion('blade','thunder',4),fusion('vamp','rainbow',4)]:[mk('fire',4),mk('ice',3),mk('thunder',3),mk('split',3)];
   Object.assign(r.stats,built?{hp:45,atk:1.0,def:.22,bounce:2,small:1,crit:.12,bomb:1}:{hp:25,atk:.38,def:.10,bounce:1});
   if(built){r.arts=['boots','glass','shield','spring'];r.items=[{p:'heal'},{p:'power'}];r.bomb='firework';}
 }
 if(max){
   const meta={ascBest:30,c:Object.fromEntries(D.ACH.map(a=>[a.k,Math.max(...a.need)])),perks:D.ACH.map(a=>a.k),ascension:asc==='all'?D.ASCENSION.map(a=>a.id):asc==='none'?[]:asc.split(',')};
   C.configureRun(r,meta,true);
   r.phase='start';
   // Choose the start-of-run pacts before injecting the synthetic later
   // build, honoring all earned sequential selections just like the game.
   const prepared=r.balls;r.balls=[];
   for(let i=0;i<3;i++){
     const offers=C.omenDeal(r);if(!offers.length)break;
     const omen=['spectrum','herbal','blast','twin','focus','solitary','trader'].find(k=>offers.includes(k))||offers[0];
     if(!C.chooseOmen(r,omen))throw Error('invalid omen selection');
   }
   if(row!==0)r.balls=prepared;
   if(row===0){
     while(r.balls.length<C.initialBallCount(r)){
       const q=C.initialBallChoices(r)[0];if(!q||!C.chooseInitialBall(r,q.b))throw Error('invalid initial orb');
     }
   }
   if(elite&&l===3&&row!==0){
     r.char='ion';r.balls=[fusion('fire','bomb',6),fusion('laser','moon',6),fusion('split','ice',6),fusion('blade','thunder',5),fusion('vamp','rainbow',5),fusion('star','poison',5)];
     Object.assign(r.stats,{hp:70,atk:1.35,def:.30,bounce:4,small:2,crit:.18,bomb:1,spd:.10,bspd:.12});
     r.arts=['boots','glass','shield','spring','orb','heart','potion','bombbag'];
     r.items=[{p:'heal'},{p:'heal'},{p:'power'}];r.bomb='firework';
   }
 }
 if(hard&&l===3&&row!==0&&latelevel>0)r.balls.forEach(b=>b.lv=Math.min(C.levelCap(r),latelevel));
 r.hp=carry?Math.min(carry.hp,C.derive(r).maxHp):C.derive(r).maxHp;if(carry)r.items=carry.items;const startHp=r.hp;
 const node={id:'balance-'+kind,type:kind,r:row};let end=null;
 await Bt.start({run:r,node,P:C.derive(r),seed:C.hash(seed,'arena',l,row),set:{auto:true,soft:true,shake:false},big:kind==='boss'||kind==='elite'?big:-1,onEnd:v=>end=v});
 const B=Bt.B;B.manual=true;const shots=B.waves.flat().length,first=B.waves[0].length,legal=(x,y,r=.28)=>{
   if(x-r<1||x+r>10||y-r<1||y+r>16)return false;
   for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)if(B.m[j][i]){let dx=x-C.clamp(x,i,i+1),dy=y-C.clamp(y,j,j+1);if(dx*dx+dy*dy<r*r)return false;}return true;};
 let last=[0,0],next=0,lastBomb=-99;
 function controller(B,mv){const p=B.p;if(B.state!=='play')return;
  const enemies=B.en.filter(e=>!e.dead&&!e.under&&!e.pin&&!e.peace).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  const e=enemies[0];if(e)B.aim=Math.atan2(e.y-p.y,e.x-p.x);
  if(B.t>=next){next=B.t+(elite?.07:ordinary?.33:.12);let best=-Infinity,dir=[0,0];
   const danger=({x,y})=>B.eb.some(b=>Math.hypot(b.x+(b.vx||0)*.18-x,b.y+(b.vy||0)*.18-y)<.75)||B.hz.some(h=>!h.mine&&(h.t>h.warn-.22)&&Math.hypot(h.x-x,h.y-y)<h.r+.30);
   const dirs=ordinary?8:16;for(let i=0;i<=dirs;i++){const an=i*Math.PI*2/dirs,dx=i===dirs?0:Math.cos(an),dy=i===dirs?0:Math.sin(an),x=p.x+dx*.72,y=p.y+dy*.72;if(!legal(x,y))continue;
    let score=-.16*Math.hypot(x-5.5,y-10)-.10*Math.max(0,Math.abs(x-5.5)-3.0);
    if(e)score-=.35*Math.abs(Math.hypot(e.x-x,e.y-y)-(kind==='boss'?4.3:3.7));
    for(const q of enemies)score-=Math.max(0,(q.big?3.0:1.9)-Math.hypot(q.x-x,q.y-y))*(q.big?2.5:2.4);
    for(const b of B.eb){for(const t of ordinary?[.10]:[.10,.26,.42]){const d=Math.hypot(b.x+(b.vx||0)*t-x,b.y+(b.vy||0)*t-y);score-=Math.max(0,1.0-d)*3.5;}}
    for(const h of B.hz)if(!h.mine)score-=Math.max(0,h.r+.45-Math.hypot(h.x-x,h.y-y))*((h.t>h.warn-.3)?6:2.8);
    for(const w of B.grw)score-=Math.max(0,1.12-Math.hypot(w.x+.5-x,w.y+.5-y))*4.0;
    for(const w of B.rw||[])if(!w.hit)score-=Math.max(0,.7-Math.abs(Math.hypot(w.x-x,w.y-y)-(w.r+.22*w.v)))*3.5;
    score+=.12*(last[0]*dx+last[1]*dy);if(score>best){best=score;dir=[dx,dy];}
   }
   last=dir;if((danger(p)||(elite&&(B.rw||[]).some(w=>!w.hit&&Math.abs(Math.hypot(w.x-p.x,w.y-p.y)-(w.r+.15*w.v))<.9)))&&p.rollCd<=0&&!p.roll&&legal(p.x+dir[0]*.8,p.y+dir[1]*.8))Bt.roll(...dir);
  }
  mv(last);
  if(e&&B.bombs_left&&!B.bombs.length&&B.t-lastBomb>5&&((kind!=='boss'&&enemies.filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<2.5).length>=2)||(kind==='boss'&&Math.hypot(e.x-p.x,e.y-p.y)<2.2&&!e.gone))){lastBomb=B.t;Bt.bomb();}
  const idx=(r.items||[]).findIndex(q=>q.p==='heal');if(idx>=0&&B.hp<B.P.maxHp*.50)Bt.useItem(idx,'drink');
 }
 B.bot=controller;const seen=new Set();let maxBul=0, maxAlive=0, bossHp=0, n=0;
 for(;n<cap*30&&!B.done&&B.state!=='win'&&B.state!=='lose';n++){Bt.tick(1/30);maxBul=Math.max(maxBul,B.eb.length);maxAlive=Math.max(maxAlive,B.en.filter(e=>!e.dead&&!e.pin).length);for(const e of B.en){seen.add(e);if(e.boss)bossHp=e.max;}}
 const result={co,hard,l,row,kind,profile,seed,big,ascension:r.ascension?.length||0,ascPts:C.ascPts?.(r.ascension)||0,apex:B.apex,phases:B.boss?.apexPhases||0,completed:B.boss?.apexCompleted||0,interrupted:B.boss?.apexInterrupted||0,gateTimeouts:B.boss?.apexTimeouts||0,maxHit:B.apexMaxHit||0,fractures:B.apexFractures||0,omen:r.omen,atk:B.P.atk,bspd:B.P.bspd,win:B.state==='win'||!!end?.win,state:B.state,t:+B.t.toFixed(2),hp:Math.round(B.hp),maxHp:B.P.maxHp,startHp,itemsLeft:r.items,regen:B.P.regen,bossHp:Math.round(bossHp),totalWaves:shots,first,maxAlive,maxBul,taken:Math.round(B.statTaken||0),kills:B.kills,combo:B.cbMax,rolls:B.rollN||0,damage:Math.round(Object.values(B.weaponStats||{}).reduce((s,x)=>s+x.damage,0)),spawn:seen.size,timeout:n>=cap*30};
 if(B.state==='play'&&B.boss)result.bossLeft=Math.round(100*B.boss.hp/B.boss.max);
 Bt.stop();return result;
}`,ctx);
(async()=>{
 const scenarios=a.mode==='apex'?[['overworld',true,3,9,'boss'],['overworld',true,3,5,'elite']]:a.mode==='max'?[['overworld',true,1,0,'battle'],['overworld',true,1,9,'boss'],['overworld',true,2,9,'boss'],['overworld',true,3,9,'boss'],['overworld',true,3,5,'battle']]:a.mode==='final'?[['overworld',true,3,9,'boss'],['overworld',true,3,5,'battle']]:a.mode==='late'?[['mirror',false,3,9,'boss'],['mirror',true,3,9,'boss'],['overworld',true,3,9,'boss'],['overworld',true,3,5,'battle']]:a.mode==='quick'?[['forest',true,1,0,'battle'],['overworld',false,1,0,'battle'],['overworld',true,1,0,'battle'],['forest',true,3,9,'boss'],['overworld',false,3,9,'boss'],['overworld',true,3,9,'boss'],['overworld',false,3,5,'battle'],['overworld',true,3,5,'battle']]:[
 ['forest',false,1,0,'battle'],['forest',false,3,9,'boss'],['mirror',false,3,9,'boss'],['forest',true,1,0,'battle'],['forest',true,1,9,'boss'],['forest',true,3,9,'boss'],['mirror',true,3,9,'boss'],['overworld',false,1,0,'battle'],['overworld',true,1,0,'battle'],['overworld',false,1,9,'boss'],['overworld',false,2,9,'boss'],['overworld',false,3,9,'boss'],['overworld',true,3,9,'boss'],['overworld',false,3,5,'battle'],['overworld',true,3,5,'battle']];
 const out=[];
 if(a.mode==='gauntlet'){
  for(const profile of a.profiles.split(','))for(const seed of a.seeds.split(',').map(Number)){
   let carry=null;
   for(const [i,row,kind,big] of [[0,3,'elite',0],[1,5,'elite',1],[2,7,'elite',0],[3,9,'boss',seed%2]]){
    const r=await fight({co:'overworld',hard:true,l:3,row,kind,big,profile,seed:seed+i,cap:+a.cap,max:a.max,asc:a.asc,carry,latelevel:+a.latelevel});
    out.push({...r,routeSeed:seed,stage:i});console.log(JSON.stringify(out.at(-1)));fs.writeFileSync(a.out,JSON.stringify(out,null,2));
    if(!r.win)break;
    carry={hp:Math.min(r.maxHp,r.hp+(kind==='elite'?r.regen:0)),items:r.itemsLeft||[]};
   }
  }return;
 }
 for(const [co,hard,l,row,kind] of scenarios)for(const profile of a.profiles.split(','))for(const seed of a.seeds.split(',').map(Number))for(const big of kind==='boss'||kind==='elite'?a.bosses.split(',').map(Number):[-1]){
  try{const r=await fight({co,hard,l,row,kind,profile,seed,cap:+a.cap,max:a.max,asc:a.asc,big,latelevel:+a.latelevel});out.push(r);console.log(JSON.stringify(r));fs.writeFileSync(a.out,JSON.stringify(out,null,2));}catch(e){console.error(e);process.exitCode=1;return;}
 }console.error('done',out.length);
})().catch(e=>{console.error(e);process.exitCode=1});
