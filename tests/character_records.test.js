'use strict';
// Real UI and Battle entry, plus in-memory storage with reload and fault tests.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const base=path.resolve(__dirname,'../docs'),native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,noop=()=>{},grad={addColorStop:noop,setTransform:noop};
const clone=x=>JSON.parse(JSON.stringify(x));
let failWrites=false,failAt=()=>false;
function boot(dev,stored){
 const mem=stored||new Map();if(!stored)for(const prefix of ['mahoudama.','mahoudama.dev.']){
  const r=C.newRun('cave',6621);r.char='yuki';r.balls=[C.mk('ice',3)];r.phase='map';r.hp=51;
  mem.set(prefix+'run',JSON.stringify(r));mem.set(prefix+'meta',JSON.stringify({c:{w_forest:1,w_cave:1},tut:true,z:{b_fire:1},zn:['b_fire'],snd:{bgm_title:1},perks:[]}));mem.set(prefix+'set',JSON.stringify({sound:true,music:true,auto:true}));
  mem.set(prefix+'slot2.run',JSON.stringify({...r,seed:801}));mem.set(prefix+'slot2.meta',JSON.stringify({c:{kill:51}}));
 }
 const els=new Map(),events=new Map(),classes=new Set(),writes=[];let dx=new Map(),slots=new Map();
 const mockCtx=new Proxy({globalAlpha:1},{get:(o,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k in o?o[k]:noop});
 const canvas=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};canvas.addEventListener=noop;canvas.style={};
 const el=()=>({firstChild:{classList:{add:noop,remove:noop}},innerHTML:'',hidden:false,scrollTop:0,style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},addEventListener(k,f){this['ev_'+k]=f},querySelector:()=>null,querySelectorAll:()=>[],append:noop,remove:noop,getContext:()=>mockCtx,click(){if(this.onclick)this.onclick({target:this});else if(this.ev_click)this.ev_click({target:this});}});
 const body=el();body.append=e=>{if(e.id)els.set(e.id,e)};body.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)};
 els.set('cv',canvas);const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k)};
 class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())}}
 const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
 class Matrix{translate(){return this}scale(){return this}}
 const math=Object.create(Math);math.random=C.rng(37425);
 const SFX={vol:noop,play(k){this.heard?.(k)}},MUS={cur:null,vol:noop,heat:noop,pace:noop,stop(){this.cur=null},play(k){this.cur=k;this.heard?.(k)}},ADAPT={setVol:noop,stop:noop,feed:noop,on:false},FX=new Proxy({stop:noop,burst:noop},{get:(x,k)=>x[k]||noop});
 const queryAll=sel=>{const h=get('screen').innerHTML,m=get('modal').innerHTML;if(sel==='.dx:not(.no)'){dx=new Map();return [...h.matchAll(/<div class="dx" data-k="([^"]+)"/g)].map(a=>{const e=el();e.dataset.k=a[1];dx.set(a[1],e);return e;});}if(sel==='#modal [data-slot]:not(:disabled)'){slots=new Map();return [...m.matchAll(/<button class="save-slot[^"]*" data-slot="([123])"[^>]*>/g)].filter(a=>!a[0].includes('disabled')).map(a=>{const e=el();e.dataset.slot=a[1];slots.set(a[1],e);return e;});}return [];};
 const doc={getElementById:get,createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body,querySelector:()=>null,querySelectorAll:queryAll,addEventListener:noop,hidden:false,title:''};
 const ctx=vm.createContext({C,D,Math:math,SFX,MUS,ADAPT,FX,RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},document:doc,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:dev?'?dev=1&debug':'?debug'},localStorage:{getItem:k=>mem.get(k)??null,setItem(k,v){if(failWrites&&k.endsWith(".run")||failAt(k,v))throw Error("quota");writes.push(k);mem.set(k,v)},removeItem(k){if(failWrites&&k.endsWith(".run")||failAt(k,null))throw Error("quota");writes.push(k);mem.delete(k)}},matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'ui.js'),'utf8').replace('return {pause, title, map,','return {dexTabs, pause, title, map,'),ctx);
 const {UI,Battle}=ctx.__g;return{UI,Battle,mem,writes,canvas,events,get,screen:()=>get('screen').innerHTML,modal:()=>get('modal').innerHTML,click:k=>get(k).click(),change:(k,v)=>get(k).onchange({target:{value:String(v)}}),snapshot:()=>clone([...mem]),classes,detail:k=>dx.get(k)?.click(),slot:n=>{get('saveSelect').click();slots.get(String(n))?.click();}};
}
async function ready(b){for(let i=0;i<1000&&!b.Battle.B?.ready;i++)await new Promise(r=>setTimeout(r,4));assert(b.Battle.B?.ready,'actual lab Battle.start completed');b.Battle.B.manual=true;return b.Battle.B;}
function ticks(b,n){for(let i=0;i<n&&b.Battle.B;i++)b.Battle.tick(1/60);}


function makeRun(course='forest',hard=false,l=C.finalLayer(course)){
 const r=C.newRun(course,116,hard);r.layer=l;r.map=C.makeMap(r.seed,l,course);if(l===4){r.pos='prep-workshop';r.path=['prep-rest','prep-shop','prep-workshop'];}r.balls=[C.mk('ice',3),C.mk('fire',2)];r.hp=43;r.gold=137;r.char='';r.phase='map';r.arts=['heart'];r.items=[{p:'heal'},{p:'thunder'}];r.preDrinks=['power'];r.stats.atk=.2;r.perkSnapshot={};r.guard1=true;r.ascending=false;r.kills=11;r.time=400;r.bomb='ice';return r;
}
const bossId=r=>r.map.flat().find(n=>n.type==='boss').id;
const saveRun=b=>JSON.parse(b.mem.get('mahoudama.run')||'null');
const die=b=>{b.Battle.B.p.ward=0;b.Battle.force(false);ticks(b,120);};
const withoutRewind=r=>{const s=clone(r);delete s.rewindCheckpoint;delete s.rewindUsed;delete s.rewindRetry;delete s.rewindPending;return s;};

(async()=>{
 // Old slot metadata cannot be reconstructed into a character's lifetime stats.
 const meta={c:{kill:900,combo300:10}};C.normalizeMeta(meta);
 assert.equal(C.characterRecord(meta,'hero').kills,0);
 assert.equal(C.characterRecord(meta,'hero').maxCombo,0);
 const fake=C.newRun('forest',1);assert.deepEqual(C.recordCharacterBattle(meta,fake,{win:true,kills:1000}),[]);
 assert(!meta.characterRecords);
 // Real normal battle, using native hurt/damage hooks at fixed simulation times.
 let b=boot(false),r=makeRun('forest',false,1);r.char='';r.preDrinks=[];r.arts=[];r.guard1=false;r.hp=70;r.characterRecordStreak=7;
 b.UI.run=r;b.UI.enter(r.map.flat().find(n=>n.type==='battle').id);let B=await ready(b);
 B.manual=true;B.god=false;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.t=1;
 const f=B.slots[0].s.stat,add=(x,y,h)=>{const e=b.Battle.addEnemy('rush',x,y);e.hp=e.max=h;e.under=false;e.born=3;return e;};
 let e=add(4,6,100),other=add(7,6,50),target=add(8,9,250);
 b.Battle.hurt(e,20,{src:f});
 B.t=1.5;b.Battle.hurt(e,30,{src:f});
 B.t=2.1;b.Battle.hurt(e,1e6,{src:f});
 assert.equal(B.recordKills,1);assert.equal(B.recordStreak,8);assert.equal(B.weaponStats[f.key].max,50);assert.equal(B.weaponStats[f.key].damage,100);
 b.Battle.hurt(e,1e6,{src:f});assert.equal(B.recordKills,1);
 // A fully blocked hit does not break the streak or increase received damage.
 B.p.shield=true;B.p.inv=0;b.Battle.damage(10);assert.equal(B.recordStreak,8);assert.equal(B.statTaken||0,0);
 B.p.inv=0;b.Battle.hurt(other,1000,{src:f});assert.equal(B.recordStreak,9);
 B.p.inv=0;b.Battle.damage(11);assert.equal(B.recordStreak,0);const actual=B.statTaken;assert(actual>0);
 // Close previous combo naturally; record DPS is exact total / active first-to-last span.
 const combo=B.recordCombo;assert.equal(combo.damage,150);assert(Math.abs(combo.last-combo.start-1.1)<1e-8);
 B.t=B.cbT+3;b.Battle.tick(.01);assert(B.recordComboDps>0);assert(Math.abs(B.recordComboDps-150/1.1)<1e-6);
 // Complete a fresh combo with a single overkill: no instant infinite DPS.
 B.t+=1;b.Battle.hurt(target,1e6,{src:f});assert.equal(B.recordKills,3);assert.equal(B.recordStreak,1);
 // Prevent synthetic extra enemies and direct actual victory; save through original outcome path.
 ticks(b,180);assert(!b.Battle.active);
 let rec=C.characterRecord(b.UI.meta,'hero');assert.equal(rec.battles,1);assert.equal(rec.wins,1);assert.equal(rec.kills,3);assert.equal(rec.taken,actual);assert.equal(rec.noDamage,9);assert.equal(rec.weapons[f.key].max,250);assert.equal(rec.weapons[f.key].battle,400);assert(Math.abs(rec.maxComboDps-150/1.1)<1e-6);assert.equal(rec.maxComboDamage,250);
 assert.equal(b.UI.meta.c.charrecord_hero,3);
 assert.equal(b.UI.meta.c.record_hit,250);assert.equal(b.UI.meta.c.record_combo_dps,Math.floor(150/1.1));
 assert.equal(saveRun(b).characterRecordStreak,1);
 assert.equal(rec.completedRuns,0);assert.equal(rec.maxRunDamage,0);
 assert.equal(saveRun(b).characterRunRecord.damage,400);assert.equal(saveRun(b).characterRunRecord.kills,3);
 b=boot(false,b.mem);assert.deepEqual(clone(C.characterRecord(b.UI.meta,'hero')),clone(rec));
 // Actual tab and detail UI on normal save data, undiscovered character names never shown.
 b.UI.dex(b.UI.dexTabs().length+3);
 assert.match(b.screen(),/累計撃破/);assert.match(b.screen(),/最高コンボDPS/);assert.match(b.screen(),/最高一撃/);assert.match(b.screen(),/1ランの最高総ダメージ/);
 assert(!b.screen().includes('value="ion"'));assert(!b.screen().includes('value="curse"'));
 assert.match(b.screen(),/リタ/);b.click('recordWeapons');assert.match(b.modal(),/最高一撃/);assert.match(b.modal(),/1戦の最高合計/);assert.match(b.modal(),/1ランの最高合計/);b.change('recordSort','run');assert.match(b.modal(),/value="run" selected/);assert.match(b.modal(),/250/);b.click('mClose');b.click('recordHow');assert.match(b.modal(),/1秒以上/);b.click('mClose');b.change('recordChar','yuki');assert.match(b.screen(),/このキャラクターの記録はこれから/);
 // Exact snapshot across failed writes and retries. Real outcomes in existing test harness must count once.
 const orig=clone(rec),getMeta=b=>JSON.parse(b.mem.get('mahoudama.meta'));
 for(const point of ['marker','run','cleanup']){
   b=boot(false);r=makeRun('forest',false);r.char='';r.preDrinks=[];b.UI.run=r;b.UI.enter(bossId(r));B=await ready(b);ticks(b,240);
   const old2=b.mem.get('mahoudama.slot2.meta'),oldDev=b.mem.get('mahoudama.dev.meta'),src=B.slots[0].s.stat;
   B.god=true;B.boss.gOff=B.t+20;
   if(point==='marker')failAt=(k,v)=>k==='mahoudama.meta'&&v&&!!JSON.parse(v).battleOutcome;
   else if(point==='run')failWrites=true;
   else failAt=(k,v)=>k==='mahoudama.meta'&&v&&!JSON.parse(v).battleOutcome;
   b.Battle.hurt(B.boss,1e12,{dot:true,src});ticks(b,240);
   assert.match(b.screen(),/戦闘結果の保存/);
   assert.equal(C.characterRecord(b.UI.meta,'hero').battles,1);
   if(point==='marker'){assert.equal(C.characterRecord(getMeta(b),'hero').battles,0);b.click('outcomeSaveRetry');assert.equal(C.characterRecord(b.UI.meta,'hero').battles,1);}
   else {assert(getMeta(b).battleOutcome);b=boot(false,b.mem);assert.match(b.screen(),/戦闘結果の保存/);}
   failAt=()=>false;failWrites=false;b.click('outcomeSaveRetry');
   assert.equal(C.characterRecord(getMeta(b),'hero').battles,1);assert.equal(C.characterRecord(getMeta(b),'hero').kills,1);assert.equal(C.characterRecord(getMeta(b),'hero').completedRuns,1);assert(C.characterRecord(getMeta(b),'hero').maxRunDamage>0);
   assert.equal(b.mem.get('mahoudama.slot2.meta'),old2);assert.equal(b.mem.get('mahoudama.dev.meta'),oldDev);
   b=boot(false,b.mem);assert.equal(C.characterRecord(b.UI.meta,'hero').battles,1);assert.equal(C.characterRecord(b.UI.meta,'hero').kills,1);
 }
 // Distinct young/awakened Ion; maxima don't add on repeated outcomes, no reward for taking damage.
 const h={c:{}};C.normalizeMeta(h);
 const sample={win:true,taken:900,combo:99,record:{v:1,kills:40,streakPeak:40,streak:40,comboDamage:4000,comboDps:800},weaponStats:{[f.key]:{...f,max:300,damage:400}}};
 const young=C.newRun('forest',1);young.char='ion';young.ionMode='normal';
 const achieved=C.recordCharacterBattle(h,young,sample);
 for(const [key,n] of achieved)C.count(h,key,n);
 assert.equal(h.c.charrecord_ion_young,40);assert.equal(h.c.record_streak,40);
 const again=C.recordCharacterBattle(h,young,sample);assert.deepEqual(again,[['charrecord_ion_young',40]]);
 assert.equal(C.characterRecord(h,'ion_young').kills,80);assert.equal(C.characterRecord(h,'ion').kills,0);
 young.ionMode='power';assert.deepEqual(C.recordCharacterBattle(h,young,sample),[]);assert.equal(C.characterRecord(h,'ion').kills,40);
 assert.deepEqual(C.recordCharacterBattle(h,young,{...sample,lab:true}),[]);assert.deepEqual(C.recordCharacterBattle(h,young,{...sample,forcedWin:true}),[]);assert.deepEqual(C.recordCharacterBattle(h,young,{...sample,forcedRecord:true}),[]);
 assert.equal(C.characterRecord(h,'ion').kills,40);
 // New runs sum all resolved fights across a serialized reload, but
 // finalization is once-only and a different weapon can win each metric.
 const rm={c:{}},run=C.newRun('forest',2),g=C.ballStat(C.mk('fire',3));
 const first={...sample,weaponStats:{[f.key]:{...f,max:300,damage:400},[g.key]:{...g,max:500,damage:500}}};
 C.recordCharacterBattle(rm,run,first);
 assert.equal(C.characterRecord(rm,'hero').completedRuns,0);
 const loaded=clone(run),loss={...sample,win:false,record:{...sample.record,kills:2},weaponStats:{[f.key]:{...f,max:250,damage:350}}};
 C.recordCharacterBattle(rm,loaded,loss);
 assert(C.finalizeCharacterRun(rm,loaded));assert(!C.finalizeCharacterRun(rm,loaded));
 let re=C.characterRecord(rm,'hero');assert.equal(re.completedRuns,1);assert.equal(re.maxRunKills,42);assert.equal(re.maxRunDamage,1250);assert.equal(re.weapons[f.key].run,750);assert.equal(re.weapons[g.key].run,500);assert.equal(re.weapons[f.key].battle,400);
 const next=C.newRun('forest',3);C.recordCharacterBattle(rm,next,first);assert(C.finalizeCharacterRun(rm,next));
 re=C.characterRecord(rm,'hero');assert.equal(re.completedRuns,2);assert.equal(re.maxRunDamage,1250);assert.equal(re.weapons[f.key].run,750);
 const legacy=C.newRun('forest',4);delete legacy.characterRunRecord;C.recordCharacterBattle(rm,legacy,first);assert(!C.finalizeCharacterRun(rm,legacy));
 const forced=C.newRun('forest',5);C.recordCharacterBattle(rm,forced,first);C.recordCharacterBattle(rm,forced,{...first,forcedWin:true});C.recordCharacterBattle(rm,forced,loss);assert(!C.finalizeCharacterRun(rm,forced));
 assert.equal(C.characterRecord(rm,'hero').completedRuns,2);
 assert(!C.achievementVisible({c:{}},D.ACH.find(q=>q.k==='charrecord_ion_young')));
 console.log('PASS live combat kills, overkill, shield, damage, streak, exact combo DPS, completed outcome, per-character dex, record-only achievement maxima, save fault/reload/idempotence and slot/dev separation');
})().catch(e=>{failWrites=false;failAt=()=>false;console.error(e);process.exitCode=1;});
