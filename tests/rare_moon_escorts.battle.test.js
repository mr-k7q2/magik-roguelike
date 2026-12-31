'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hole-proof node tests/black_hole_visual.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
if(native){for(const [file,family] of [['nevra-script.ttf','Nevra'],['mirror-nevra.ttf','MirrorNevra'],['outside-script.ttf','OutsideScript']])nc.GlobalFonts.registerFromPath(path.join(base,'font',file),family);}
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;




const runRare=async(id)=>{
 const run=C.newRun('forest',33);run.layer=3;run.balls=[C.mk('mirror',4)];run.node='boss';
 await Bt.start({run,node:{type:'boss',r:9},big:D.BL.forest[2].length+D.BOSS_RARE.findIndex(q=>q.id===id),P:C.derive(run),seed:18,combatSeed:38,set:{soft:true,auto:false,shake:false},onEnd:noop});
 const B=Bt.B;B.god=true;B.manual=true;
 for(let i=0;i<240&&B.state==='intro';i++)Bt.tick(1/60);
 assert.equal(B.state,'play');return B;
};

const dt=1/60,advance=n=>{for(let i=0;i<n;i++)Bt.tick(dt)};
const capture=name=>{if(native&&out){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}};
(async()=>{
 for(const id of D.BOSS_RARE.map(q=>q.id)){
   const B=await runRare(id),boss=B.boss;
   assert.equal(B.en.filter(q=>!q.dead&&!q.big&&!q.cardBeast).length,0);
   const seen=new Set();
   for(let i=0;i<1800;i++){
      Bt.tick(dt);
      for(const e of B.en.filter(q=>!q.dead)){
        assert(!e.pin&&!e.ghost,id+' no generic escort');
        assert(e.big||e.cardBeast||e.exileBow,id+' only signature actors'); if(!e.big)seen.add(e.cardBeast||'bow');
      }
      assert(!B.warn.some(w=>w.mi),id+' no delayed generic summons');
   }
   assert(B.t>25);
   if(id==='l3_exile'){let a={};Bt.PAT.sp_rebirth.go(boss,a);assert.equal(a.echo.length,0);assert(B.en.every(q=>!q.ghost));}
   if(id==='l3_storykeeper')assert.equal(seen.size,4);
   console.log(id,'30s generic escorts=0; signature seen', [...seen].join(','));
   Bt.stop();
 }
 // Ordinary bosses keep the common generated pinata mechanic.
 {
   const r=C.newRun('forest',33);r.layer=3;r.balls=[C.mk('mirror',4)];r.node='boss';
   await Bt.start({run:r,node:{type:'boss',r:9},big:0,P:C.derive(r),seed:18,combatSeed:38,set:{soft:true,auto:false,shake:false},onEnd:noop});
   const B=Bt.B;B.god=true;B.manual=true;for(let i=0;i<240&&B.state==='intro';i++)Bt.tick(dt);advance(60);
   B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.boss.x=5.5;B.boss.y=5.5;B.kT=0;
   advance(1);assert(B.en.some(q=>q.pin),'ordinary boss still has common pinatas');Bt.stop();
 }
 let B=await runRare('l3_storykeeper'),e=B.boss;
 const oldHp=115*B.sc;
 advance(50);for(const q of B.en.filter(q=>q.cardBeast))Bt.hurt(q,1e9);
 Bt.hurt(e,1e9);const moon=B.en.find(q=>q.cardBeast==='moon');
 assert(moon&&!moon.dead);assert(moon.max>=e.max*.68);assert(moon.max>=oldHp*8);assert(moon.h>=3.6);assert.equal(moon.hp,moon.max);assert.equal(moon.spd,0);
 assert(Math.abs(e.hp-e.max/3)<1e-5);
 const initial=e.hp;Bt.hurt(e,1e9);assert.equal(e.hp,initial);
 advance(50);capture('moon-summon');
 // Use a clear floor only for exact, repeatable player/wave timing. No HP balance overrides.
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.grw=[];B.pT=1e8;
 moon.x=5.5;moon.y=5.5;B.p.x=5.5;B.p.y=11.5;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;B.god=false;B.hp=B.P.maxHp;
 moon.cd=0;B.rw=[];advance(1);const w=B.rw.find(w=>w.lunar);assert(w&&!w.live);assert.equal(w.lead,1.5);assert(w.maxR>Math.hypot(B.m.length-2,B.m[0].length-2));
 const life=B.hp,dist0=Math.hypot(B.p.x-moon.x,B.p.y-moon.y);
 advance(59);assert(!w.live);assert.equal(B.hp,life);assert(Math.hypot(B.p.x-moon.x,B.p.y-moon.y)<dist0-.5,'non-damaging lunar pull');capture('moon-tide-preview');
 advance(29);assert(!w.live);assert.equal(B.hp,life);
 advance(1);assert(w.live);
 while(!w.hit)advance(1);assert(B.hp<life);const lost=life-B.hp;capture('moon-tide-live');
 // Real evasive roll on next tide with a fixed origin.
 B.hp=life;B.p.inv=0;B.p.roll=null;B.p.rollCd=0;B.rw=[];moon.cd=0;B.p.x=5.5;B.p.y=10.5;
 advance(1);const w2=B.rw.find(w=>w.lunar);assert(w2);
 while(!w2.live)advance(1);
 while(w2.r<Math.hypot(B.p.x-w2.x,B.p.y-w2.y)-1.0)advance(1);
 assert(Bt.roll(0,-1));while(!w2.hit)advance(1);assert.equal(B.hp,life);assert(B.justN>0);
 B.god=true;B.hp=life;
 let hits=0;const quantum=125;while(!moon.dead&&hits<10000){
   Bt.hurt(moon,quantum);hits++;if(!moon.dead){Bt.hurt(e,quantum);assert(e.hp<=initial+.1);}
   advance(30);
 }
 assert(moon.dead);assert(hits>=Math.ceil(oldHp/quantum)*8&&hits<=Math.ceil(moon.max/quantum));
 Bt.hurt(e,1e9);assert(e.dead,'vulnerable after moon truly defeated');
 console.log(JSON.stringify({bossMax:e.max,oldMoonMax:oldHp,newMoonMax:moon.max,hpMultiplier:moon.max/oldHp,damagePerHit:quantum,hits,oldHits:Math.ceil(oldHp/quantum),simulatedDamageWindowSeconds:hits*.5,unavoidedHpLost:lost,rollHpLost:0,lead:w.lead,moonHeight:moon.h}));
 Bt.stop();console.log('PASS four rare bosses preserve signature actors but never spawn generic escorts; ordinary boss unchanged; moon truly mandatory, can die; lunar tide fair.');
})().catch(e=>{console.error(e);process.exitCode=1;});
