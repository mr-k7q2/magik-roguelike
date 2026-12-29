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
 const el=()=>({innerHTML:'',hidden:false,scrollTop:0,style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},addEventListener(k,f){this['ev_'+k]=f},querySelector:()=>null,querySelectorAll:()=>[],append:noop,remove:noop,getContext:()=>mockCtx,click(){if(this.onclick)this.onclick({target:this});else if(this.ev_click)this.ev_click({target:this});}});
 const body=el();body.append=e=>{if(e.id)els.set(e.id,e)};body.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)};
 els.set('cv',canvas);const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k)};
 class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())}}
 const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
 class Matrix{translate(){return this}scale(){return this}}
 const math=Object.create(Math);math.random=C.rng(37425);
 const SFX={vol:noop,play(k){this.heard?.(k)}},MUS={cur:null,vol:noop,heat:noop,pace:noop,stop(){this.cur=null},play(k){this.cur=k;this.heard?.(k)}},ADAPT={setVol:noop,stop:noop,feed:noop,on:false},FX=new Proxy({stop:noop,burst:noop},{get:(x,k)=>x[k]||noop});
 const queryAll=sel=>{const h=get('screen').innerHTML,m=get('modal').innerHTML;if(sel==='.dx:not(.no)'){dx=new Map();return [...h.matchAll(/<button class="dx" data-k="([^"]+)"/g)].map(a=>{const e=el();e.dataset.k=a[1];dx.set(a[1],e);return e;});}if(sel==='#modal [data-slot]:not(:disabled)'){slots=new Map();return [...m.matchAll(/<button class="save-slot[^"]*" data-slot="([123])"[^>]*>/g)].filter(a=>!a[0].includes('disabled')).map(a=>{const e=el();e.dataset.slot=a[1];slots.set(a[1],e);return e;});}return [];};
 const doc={getElementById:get,createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body,querySelector:()=>null,querySelectorAll:queryAll,addEventListener:noop,hidden:false,title:''};
 const ctx=vm.createContext({C,D,Math:math,SFX,MUS,ADAPT,FX,RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},document:doc,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:dev?'?dev=1&debug':'?debug'},localStorage:{getItem:k=>mem.get(k)??null,setItem(k,v){if(failWrites&&k.endsWith(".run")||failAt(k,v))throw Error("quota");writes.push(k);mem.set(k,v)},removeItem(k){if(failWrites&&k.endsWith(".run")||failAt(k,null))throw Error("quota");writes.push(k);mem.delete(k)}},matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'ui.js'),'utf8'),ctx);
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
 // All eight courses and both difficulties: only a final boss node is eligible, not elites, normal fights or earlier layers.
 for(const course of D.COURSES)for(const hard of [false,true])for(let layer=1;layer<=C.finalLayer(course.id);layer++){
  const r=makeRun(course.id,hard,layer);r.node=bossId(r);assert.equal(C.rewindEligible(r),layer===C.finalLayer(course.id));
  for(const n of r.map.flat().filter(n=>n.type!=='boss')){r.node=n.id;assert(!C.rewindEligible(r));}
 }
 let b=boot(false),r=makeRun('forest',false);r.preItems=['ward','twin'];b.UI.run=r;b.UI.enter(bossId(r));let B=await ready(b);
 const cp=clone(b.UI.run.rewindCheckpoint),origin=clone(cp.before),key=B.bossKey,arena=clone(B.m),initialRunStart=withoutRewind(B.run);
 assert.equal(cp.bossKey,key);assert.equal(cp.before.hp,43);assert.deepEqual(cp.before.preDrinks,['power']);assert.deepEqual(cp.before.preItems,['ward','twin']);assert.equal(cp.before.guard1,true);
 // Actual intro, consume a potion in battle and alter transient state, then fail.
 ticks(b,240);assert(B.boss);const startPos=[B.boss.x,B.boss.y],initialHp=B.boss.hp;
 assert(!b.UI.run.preDrinks);assert(!b.UI.run.preItems);assert.equal(B.slots.length,3);assert(B.used.includes('use:ward')&&B.used.includes('use:twin'));assert(!b.UI.run.guard1);
 assert.deepEqual(saveRun(b).preDrinks,['power'],'final attempt restart preserves paid potion');assert.deepEqual(saveRun(b).preItems,['ward','twin']);
 // Also simulate an old version's save that erased the prepared potion after activation.
 const oldSave=saveRun(b);delete oldSave.preDrinks;delete oldSave.preItems;b.mem.set('mahoudama.run',JSON.stringify(oldSave));b.Battle.stop();b=boot(false,b.mem);b.UI.enter('boss');B=await ready(b);
 assert.deepEqual(clone(b.UI.run.rewindCheckpoint),cp);assert.deepEqual(clone(b.UI.run.preDrinks),['power']);assert.deepEqual(clone(b.UI.run.preItems),['ward','twin']);assert.equal(B.bossKey,key);ticks(b,240);assert(!b.UI.run.preDrinks);assert.deepEqual(saveRun(b).preDrinks,['power']);

 b.Battle.useItem(0,'drink');assert.equal(b.UI.run.items.length,1);B.coins=99;B.kills=8;B.statTaken=70;B.statBombs=4;B.justN=2;B.cbMax=300;
 const beforeMeta=clone(b.UI.meta.c);die(b);assert(!b.Battle.active);assert.match(b.screen(),/時を戻す/);assert.deepEqual(clone(b.UI.meta.c),beforeMeta);assert(saveRun(b).rewindPending);
 // Reload while choosing, and storage failure before restoration cannot permit retry or consume the right.
 b=boot(false,b.mem);assert.match(b.screen(),/時を戻す/);failWrites=true;b.click('rewindYes');assert.match(b.screen(),/保存を再試行/);assert(saveRun(b).rewindPending);failWrites=false;b.click('rewindSaveRetry');b.click('rewindYes');
 assert.match(b.screen(),/忘れられた時よ、返れ/);assert.match(b.screen(),/hero_luna.webp/);assert.equal(b.UI.run.rewindUsed,true);assert.equal(saveRun(b).rewindUsed,true);assert(!saveRun(b).rewindPending);
 const restored=withoutRewind(b.UI.run);restored.phase='node';assert.deepEqual(restored,origin);assert.equal(b.UI.run.rewindRetry.bossKey,key);
 // Reload at casting scene, then actual retry same seed, boss, map and initial spawn/HP.
 b=boot(false,b.mem);assert.match(b.screen(),/時の返礼/);b.click('rewindFight');B=await ready(b);assert.equal(B.bossKey,key);assert.deepEqual(clone(B.m),arena);assert.equal(B.run.rewindUsed,true);assert.deepEqual(withoutRewind(B.run),initialRunStart);
 ticks(b,240);assert.deepEqual([B.boss.x,B.boss.y],startPos);assert.equal(B.boss.hp,initialHp);assert.equal(B.run.items.length,2);assert.equal(B.slots.length,3);assert.equal(B.used.filter(k=>k==='use:twin').length,1);
 assert.deepEqual(saveRun(b).preDrinks,['power'],'paid potion preserved across retry reload');assert.deepEqual(saveRun(b).preItems,['ward','twin']);
 b.Battle.stop();b=boot(false,b.mem);b.UI.enter('boss');B=await ready(b);assert.equal(B.bossKey,key);assert(B.run.rewindUsed);assert.deepEqual(clone(B.run.preDrinks),['power']);ticks(b,240);assert.deepEqual([B.boss.x,B.boss.y],startPos);assert.equal(B.boss.hp,initialHp);

 const before2=clone(b.UI.meta.c);die(b);assert(!b.Battle.active);assert.match(b.screen(),/ゲームオーバー/);assert(!b.screen().includes('rewindYes'));assert.equal(saveRun(b),null);assert.equal(b.UI.meta.c.combo300,before2.combo300);
 // New adventure may rewind again; choose abandon after a high-difficulty Overworld loss, once only.
 b.UI.title();r=makeRun('overworld',true);b.UI.run=r;b.UI.enter(bossId(r));B=await ready(b);ticks(b,240);B.justN=3;const d=b.UI.meta.c.dodge||0;die(b);assert.match(b.screen(),/時を戻す/);
 b=boot(false,b.mem);b.click('rewindNo');assert.match(b.screen(),/ゲームオーバー/);assert.equal(saveRun(b),null);assert.equal(b.UI.meta.c.dodge,d+3);b=boot(false,b.mem);assert.equal(b.UI.meta.c.dodge,d+3);
 // A successful second attempt awards exactly one victory; the failed timeline's achievements remain uncounted.
 r=makeRun('forest',false);b.UI.run=r;b.UI.enter(bossId(r));B=await ready(b);ticks(b,240);B.cbMax=300;const victories=b.UI.meta.c.w_forest||0,combos=b.UI.meta.c.combo300||0;die(b);b.click('rewindYes');b.click('rewindFight');B=await ready(b);ticks(b,240);B.god=true;B.boss.gOff=B.t+20;b.Battle.hurt(B.boss,1e12,{dot:true,src:C.ballStat(B.run.balls[0])});ticks(b,240);assert(!b.Battle.active);assert.equal(saveRun(b),null);assert.equal(b.UI.meta.c.w_forest,victories+1);assert.equal(b.UI.meta.c.combo300||0,combos);
 // Earlier floor loses normally; no rewind checkpoint even in DEV; lab save state remains independent.
 r=makeRun('forest',false,2);b.UI.run=r;b.UI.enter(bossId(r));B=await ready(b);ticks(b,240);assert(!r.rewindCheckpoint);die(b);assert.match(b.screen(),/ゲームオーバー/);assert(!b.screen().includes('rewindYes'));
 let dev=boot(true,b.mem);dev.UI.title();const prior=dev.snapshot();dev.click('labEntry');dev.change('labCo','overworld');dev.change('labLayer',C.finalLayer('overworld'));dev.change('labTarget','boss');dev.click('labStart');B=await ready(dev);ticks(dev,240);assert(!B.run.rewindCheckpoint);die(dev);assert.match(dev.screen(),/実験結果/);dev.click('labLeave');assert.deepEqual(dev.snapshot(),prior);

 // Outcome commit must be idempotent if any one of its independent storage writes fails.
 const getMeta=b=>JSON.parse(b.mem.get('mahoudama.meta'));
 const marker=(k,v)=>k==='mahoudama.meta'&&v&&!!JSON.parse(v).battleOutcome;
 const clean=(k,v)=>k==='mahoudama.meta'&&v&&!JSON.parse(v).battleOutcome;
 async function setupFinal(){const b=boot(false),r=makeRun('forest',false);b.UI.run=r;b.UI.enter('boss');const B=await ready(b);ticks(b,240);return {b,B};}
 for(const point of ['marker','run','cleanup']){
  ({b,B}=await setupFinal());const wins=getMeta(b).c.w_forest,slot2=[b.mem.get('mahoudama.slot2.run'),b.mem.get('mahoudama.slot2.meta')];
  // Block exactly the tested commit write. Previous code could persist achievements without deleting the fight.
  if(point==='marker')failAt=marker;else if(point==='run')failWrites=true;else failAt=clean;
  B.god=true;B.boss.gOff=B.t+20;b.Battle.hurt(B.boss,1e12,{dot:true});ticks(b,240);assert.match(b.screen(),/戦闘結果の保存/);assert.equal(b.UI.meta.c.w_forest,wins+1);
  if(point==='marker'){assert(!getMeta(b).battleOutcome);assert.equal(getMeta(b).c.w_forest,wins);assert(saveRun(b));b.click('outcomeSaveRetry');assert.equal(b.UI.meta.c.w_forest,wins+1);}
  else{assert(getMeta(b).battleOutcome);assert.equal(getMeta(b).c.w_forest,wins+1);assert.equal(saveRun(b)===null,point==='cleanup');b=boot(false,b.mem);assert.match(b.screen(),/戦闘結果の保存/);assert.equal(b.UI.meta.c.w_forest,wins+1);}
  failAt=()=>false;failWrites=false;b.click('outcomeSaveRetry');assert.equal(getMeta(b).c.w_forest,wins+1);assert(!getMeta(b).battleOutcome);assert.equal(saveRun(b),null);assert.deepEqual([b.mem.get('mahoudama.slot2.run'),b.mem.get('mahoudama.slot2.meta')],slot2);
  b=boot(false,b.mem);assert.equal(b.UI.meta.c.w_forest,wins+1);assert.equal(b.UI.run,null);
 }
 // Ordinary victory: journal durably contains the exact generated reward. Closing and reopening before
 // the run write cannot repeat the encounter or reroll its gold/cards.
 b=boot(false);r=makeRun('forest',false,1);b.UI.run=r;b.UI.enter(r.map[0][0].id);B=await ready(b);ticks(b,160);const kills=getMeta(b).c.kill||0;failWrites=true;b.Battle.force(true);ticks(b,240);assert.match(b.screen(),/戦闘結果の保存/);const j=getMeta(b).battleOutcome;assert(j.run.phase==='reward'&&j.run.reward.cards.length);assert.equal(saveRun(b).phase,'node');const k1=getMeta(b).c.kill||0;assert(k1>kills);failWrites=false;b=boot(false,b.mem);assert.deepEqual(saveRun(b),j.run);assert.equal(getMeta(b).c.kill,k1);assert(!getMeta(b).battleOutcome);b=boot(false,b.mem);assert.deepEqual(saveRun(b),j.run);
 // Declining the rewind is also atomic: a failed first write leaves the persisted loss decision available.
 ({b,B}=await setupFinal());const dodges=getMeta(b).c.dodge||0;B.justN=4;die(b);failAt=marker;b.click('rewindNo');assert.match(b.screen(),/戦闘結果の保存/);assert(saveRun(b).rewindPending);assert.equal(getMeta(b).c.dodge||0,dodges);failAt=()=>false;b.click('outcomeSaveRetry');assert.equal(saveRun(b),null);assert.equal(getMeta(b).c.dodge,dodges+4);b=boot(false,b.mem);assert.equal(b.UI.meta.c.dodge,dodges+4);
 console.log('PASS outcome journal: marker/run/cleanup failures, reload, exact ordinary reward, rejected rewind, independent slots, no duplicate achievements');
 console.log('PASS defeat/choice/reload/restore/RNG/items/prep/same boss/retry limit/abandon/earlier floor/lab for final boss rewind');
})().catch(e=>{failWrites=false;failAt=()=>false;console.error(e);process.exitCode=1;});
