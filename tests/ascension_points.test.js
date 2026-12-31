'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core.js'),D=require('../docs/data.js');
const clone=x=>JSON.parse(JSON.stringify(x)),fresh=()=>C.normalizeMeta({c:{},perks:[]}),noop=()=>{};
const old=D.ASC_LEGACY,all=D.ASCENSION.map(q=>q.id);assert.equal(old.length,6);assert.equal(all.length,12);assert.equal(C.ascPts(old),13);assert.equal(C.ascPts(all),30);assert(!C.ascEffectiveIds(all).includes('count'));const endgame={course:'overworld',hard:true,ascension:all};const ev=C.achievementClear(endgame);assert(ev.some(e=>e[0]==='asc_overworld_30hard'));assert(!ev.some(e=>e[0]==='asc_mod_count'||e[0]==='asc_level_6'));assert(!C.achievementClear({...endgame,hard:false}).some(e=>e[0]==='asc_overworld_30hard'));assert.equal(D.ACH.findIndex(a=>a.k==='charhard_ion'),154);
let m=fresh();for(const k of old)assert(C.ascOpen(m,k));for(const k of all.filter(k=>!old.includes(k)))assert(!C.toggleAsc(m,k));
assert.equal(C.ascGoal(m),4);assert(C.toggleAsc(m,'hp'));assert(C.toggleAsc(m,'bullet'));let r=C.configureRun(C.newRun('forest',1,true),m);
assert.equal(C.ascPts(r.ascension),4);let rec=C.recordAscClear(m,r);assert.deepEqual(rec.unlocked,['poor']);assert.equal(m.ascRecords.forest,4);assert.equal(C.ascGoal(m),8);assert(C.toggleAsc(m,'poor'));
for(const [k,n] of C.achievementClear(r))C.count(m,k,n);
assert(m.c.asc_points_4===1&&m.c.asc_level_1===1&&!m.c.asc_level_3);
for(const ids of [old.slice(0,4),old, [...old,'poor','restless','scarcity','narrow'],all]){
 r=C.newRun('forest',1);r.ascension=ids;C.recordAscClear(m,r);for(const [k,n] of C.achievementClear(r))C.count(m,k,n);
}
assert.equal(m.ascBest,30);assert.equal(C.ascGoal(m),null);assert.equal(C.unlockedOmens(m).includes('supplies'),true);assert.equal(m.c.asc_mod_eliteworld,1);assert(m.c.asc_points_30>0);
const snapshot=clone(m);r.ascension=['move'];C.recordAscClear(m,r);assert.equal(m.ascBest,snapshot.ascBest);assert.equal(m.ascRecords.forest,snapshot.ascRecords.forest);
let legacy=C.normalizeMeta({c:{asc_level_6:1},ascension:['hp','damage'],perks:[]});assert.equal(legacy.ascBest,13);assert.deepEqual(legacy.ascension,['hp','damage']);assert.equal(legacy.c.asc_points_13,1);assert.equal(legacy.c.asc_points_18,undefined);assert(C.unlockedOmens(legacy).includes('supplies'));const oldcopy=clone(legacy);C.normalizeMeta(legacy);assert.deepEqual(legacy,oldcopy);
const three=C.normalizeMeta({c:{asc_level_3:1}});assert.equal(three.ascBest,5);assert(C.ascOpen(three,'poor'));assert(!C.ascOpen(three,'scarcity'));
assert(C.toggleAsc(fresh(),'eliteworld',true));let dm=fresh();dm.ascension=all;assert.equal(C.configureRun(C.newRun('forest',1,true),dm,false,true).ascension.length,12);assert.equal(C.configureRun(C.newRun('forest',1,true),dm,false,false).ascension.length,6);assert.equal(C.configureRun(C.newRun('forest',1,false),dm,false,false).ascension.length,0);
// Real starting modifiers and source snapshot.
let q=C.configureRun(C.newRun('forest',22,true),{c:{w_forest:1},ascBest:30,ascension:['eliteworld','poor','silence','scarcity','narrow','restless']},false);q.char='';q.gold+=5;assert(C.prepareAscRun(q));assert.equal(q.gold,15);assert(!C.prepareAscRun(q));assert.equal(q.gold,15);
assert.equal(C.shopPrice(100,q),125);q.omen='trader';assert.equal(C.shopPrice(100,q),125);delete q.omen;assert.equal(C.ascRestAmount(q,C.derive(q)),14);assert.equal(C.ascRewardCount(q),2);assert(C.omenDeal(q).length===0);assert(C.chooseInitialBall(q,C.initialBallChoices(q)[0].b));assert.equal(q.balls.length,1);
// For each map seed and all layers, converted nodes, original routes and guaranteed facilities unchanged.
for(let seed=0;seed<300;seed++){
 let r=C.newRun('forest',seed);r.ascension=['eliteworld'];C.prepareAscRun(r);
 for(let layer=1;layer<=3;layer++){
 const base=C.makeMap(seed,layer),after=r.map;assert.equal(after.length,base.length);
 for(const [i,n] of base.flat().entries()){const a=after.flat()[i];assert.equal(a.id,n.id);assert.deepEqual(a.next,n.next);assert.equal(a.type,n.type==='battle'?'elite':n.type);assert.equal(!!a.trialElite,n.type==='battle');if(a.trialElite)assert(!C.rewardElite(a));else if(a.type==='elite')assert(C.rewardElite(a));}
 assert(after[0].every(n=>n.type==='elite'&&n.trialElite));
 if(layer===3){assert(after.at(-3).every(n=>n.type==='rest'));assert.equal(after.at(-2)[0].type,'shop');assert.equal(after.at(-1)[0].type,'boss');}
 const saved=clone(r);assert(!C.upgradeMap(saved));assert.deepEqual(saved,r);if(layer<3)C.nextLayer(r);
 }
}
let base=C.newRun('forest',7);base.char='';C.migrateRun(base,legacy);assert.deepEqual(base.ascension,[]);assert.deepEqual(base.map,C.makeMap(7));assert(!C.upgradeMap(base));
console.log('OK weighted trial progression, legacy migration, all 6 rules, 900 transformed maps and reloads');
// Real UI battle outcome path: regular reward for converted fights, full elite reward for native elites,
// no record on defeat/first-floor win, genuine clearance awards points and unlocks.
const ui=fs.readFileSync('docs/ui.js','utf8'),ended=ui.slice(ui.indexOf('function ended('),ui.indexOf('/* 低確率の強敵を倒したとき')),reward=ui.slice(ui.indexOf('function reward(show){'),ui.indexOf('  const w = run.reward, lose'))+' rewardCount++; }';
const result={win:true,boss:false,big:true,nodmg:false,coins:7,kills:1,bombK:0,time:20,combo:10,weaponStats:{},hp:45,name:'精鋭'};
function battleHarness(run,meta=fresh()){
 let saved=null,cleared=null,over=null;
 const ctx=vm.createContext({C,D,run,meta,DEV:false,dev:{},labSession:null,commitBattleOutcome:apply=>apply()(),courseMapMusic:noop,Battle:{stop:noop},ADAPT:{stop:noop},MUS:{play:noop},SFX:{play:noop},P:()=>C.derive(ctx.run),R:s=>C.rng(222),perm:()=>({}),oathCut:noop,ach:(k,n=1)=>C.count(ctx.meta,k,n),save:()=>{saved=clone(ctx.run)},saveMeta:noop,cleared:(s)=>{cleared=s},over:s=>{over=s},reward:noop,rareReward:noop});
 vm.runInContext(ended,ctx);return {ctx,save:()=>saved,cleared:()=>cleared,over:()=>over};
}
function trialRun(ids=['eliteworld','narrow']){const r=C.newRun('forest',44);r.ascension=ids;r.char='';r.balls=[C.mk('fire',2)];C.prepareAscRun(r);return r;}
let tr=trialRun();C.enter(tr,tr.map[0][0].id);let h=battleHarness(tr);h.ctx.ended(result);let saved=h.save();assert(saved.reward.trialElite);assert(!saved.reward.elite);assert.equal(saved.reward.cards.length,2);assert(!saved.reward.arts);assert(h.ctx.meta.c.elitewin===1);assert.equal(h.ctx.meta.ascBest,0);
tr=trialRun();C.enter(tr,tr.map.flat().find(n=>C.rewardElite(n)).id);h=battleHarness(tr);h.ctx.ended(result);saved=h.save();assert(saved.reward.elite);assert.equal(saved.reward.cards.length,2);assert.equal(saved.reward.arts.length,3);
tr=trialRun();C.enter(tr,'boss');h=battleHarness(tr);h.ctx.ended({...result,boss:true});assert.equal(h.ctx.meta.ascBest,0);assert.equal(h.save().reward.cards.length,2);assert.equal(h.save().reward.arts.length,3);
tr=trialRun();C.nextLayer(tr);C.nextLayer(tr);C.enter(tr,'boss');h=battleHarness(tr);h.ctx.ended({...result,boss:true,win:false});assert.equal(h.ctx.meta.ascBest,0);assert(!h.over().ascResult);
tr=trialRun();C.nextLayer(tr);C.nextLayer(tr);C.enter(tr,'boss');h=battleHarness(tr);h.ctx.ended({...result,boss:true});assert.equal(h.ctx.meta.ascBest,10);assert.equal(h.ctx.meta.ascRecords.forest,10);assert.equal(h.ctx.meta.c.asc_points_8,1);assert.equal(h.ctx.meta.c.asc_mod_eliteworld,1);assert.equal(h.cleared().ascResult.pts,10);assert.deepEqual(h.cleared().ascResult.unlocked,['poor','restless','scarcity']);
// Both Ion modes through the actual final-boss resolution; only normal counts.
for(const mode of ['power','normal']){tr=trialRun();tr.char='ion';tr.ionMode=mode;C.nextLayer(tr);C.nextLayer(tr);C.enter(tr,'boss');h=battleHarness(tr);h.ctx.ended({...result,boss:true});assert.equal(h.ctx.meta.c.w_forest,1);assert.equal(h.ctx.meta.c.char_ion,1);assert.equal(h.ctx.meta.ascBest,mode==='normal'?10:0);assert.equal(!!h.ctx.meta.c.asc_mod_eliteworld,mode==='normal');assert.equal(!!h.cleared().ascResult.excluded,mode==='power');}
// Actual ascension page and callbacks via stub DOM, stage gating and DEV.
const ss=ui.slice(ui.indexOf("let achGroup="),ui.indexOf('function settings(){'));
let html='',clicks={},nodes=new Map(),m2=fresh();const ctx=vm.createContext({C,D,meta:m2,DEV:false,set:{perm:true},scr:{scrollTop:0},page:x=>html=x,img:k=>'<img src="assets/'+k+'.webp">',title:noop,saveMeta:noop,on:(q,f)=>clicks[q]=f,$:k=>{if(!nodes.has(k))nodes.set(k,{});return nodes.get(k);}});
vm.runInContext(ss+';ascension();',ctx);assert.match(html,/目標 4 pt/);assert.match(html,/18pt以上でコースクリアすると解放/);
clicks['[data-asc]:not(:disabled)']({dataset:{asc:'eliteworld'}});assert(!m2.ascension.includes('eliteworld'));clicks['[data-asc]:not(:disabled)']({dataset:{asc:'hp'}});assert.match(html,/2 pt/);
m2.ascBest=30;vm.runInContext('ascension()',ctx);clicks['[data-asc]:not(:disabled)']({dataset:{asc:'eliteworld'}});clicks['[data-asc]:not(:disabled)']({dataset:{asc:'count'}});assert.match(html,/0pt/);assert.match(html,/精鋭の世界と同時選択中/);
console.log('OK real ended and ascension screen paths: reward parity, narrowed cards, defeat/partial clear, full clear unlock and UI gating');

// Ultimate warning and badge appear only on an unlocked OW, high difficulty, 30pts.
const coSrc=ui.slice(ui.indexOf('function courses(){'),ui.indexOf('/* キャラ選択'));
const cm=fresh();cm.c=Object.fromEntries(D.COURSES.map(q=>['w_'+q.id,1]));cm.ascBest=30;cm.ascension=all;
let ch='',nodesC=new Map();const cc=vm.createContext({C,D,meta:cm,set:{hard:true},DEV:false,page:x=>ch=x,img:k=>'<img src="assets/'+k+'.webp">',scr:{classList:{toggle:noop}},on:noop,title:noop,$:k=>{if(!nodesC.has(k))nodesC.set(k,{});return nodesC.get(k)}});
vm.runInContext(coSrc+';courses();',cc);assert.match(ch,/ultimate-badge">終極試練/);assert.match(ch,/ultimate-warning/);assert.match(ch,/難易度 20/);assert(ch.indexOf('class="courses"')>ch.indexOf('id="ascOpen"'));assert(ch.indexOf('data-c="overworld"')>ch.indexOf('id="ascOpen"'));assert(ch.indexOf('class="diff"')<ch.indexOf('id="ascOpen"'));cc.set.hard=false;vm.runInContext('courses()',cc);assert(!ch.includes('ultimate-badge'));assert(!ch.includes('id="ascOpen"'));assert.equal(C.ascPts(cm.ascension),30);cc.set.hard=true;cm.ascension=all.filter(k=>k!=='eliteworld');vm.runInContext('courses()',cc);assert(!ch.includes('ultimate-badge'));
console.log('OK actual course selection shows ultimate label at high difficulty 30pts only');

// Actual resting page applies the displayed half-recovery; actual reward reroll keeps the two-card limit.
const restSrc=ui.slice(ui.indexOf('function rest(){'),ui.indexOf('function chest(){'));
const restRun=trialRun(['restless']);restRun.hp=20;const restEls=new Map();let restHtml='',doneMsg='';
const rc=vm.createContext({C,D,roomKey:k=>'rest:'+k,run:restRun,MUS:{play:noop},SFX:{play:noop},P:()=>C.derive(restRun),perm:()=>({}),page:x=>restHtml=x,scene:()=>'',ballBtn:()=>'',chips:()=>'',done:x=>doneMsg=x,$:k=>{if(!restEls.has(k))restEls.set(k,{});return restEls.get(k)}});
vm.runInContext(restSrc+';rest()',rc);assert.match(restHtml,/HP \+14/);restEls.get('a').onclick();assert.equal(restRun.hp,34);assert.match(doneMsg,/HP \+14/);
const rerollRun=trialRun(['narrow']);rerollRun.reward={cards:C.cards(rerollRun,C.rng(1),2),gold:10};rerollRun.reroll=1;const rrEls=new Map();let rrHtml='',rrSaved=null;
const rr=vm.createContext({C,D,outcomeCopy:clone,roomKey:k=>'reward:'+k,run:rerollRun,busy:false,page:x=>rrHtml=x,img:()=>'',rimg:()=>'',card:c=>'<div class="testcard">'+c.k+'</div>',P:()=>C.derive(rerollRun),R:()=>C.rng(11),ballBtn:()=>'',chips:()=>'',on:noop,save:()=>rrSaved=clone(rerollRun),$:k=>{if(!rrEls.has(k))rrEls.set(k,{});return rrEls.get(k)}});
vm.runInContext(ui.slice(ui.indexOf('function reward(show){'),ui.indexOf('function artPick(){'))+';reward(false)',rr);assert.match(rrHtml,/狭き門：報酬2択/);rrEls.get('rr').onclick();assert.equal(rrSaved.reroll,0);assert.equal(rrSaved.reward.cards.length,2);
console.log('OK actual rest button and reward reroll callbacks retain trial effects');

// Real battle engine uses the converted node as an elite encounter, not an ordinary wave.
const gradient={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],hidden:false}),elements=new Map();
const document={getElementById:k=>{if(!elements.has(k))elements.set(k,el());return elements.get(k)},createElement:el,querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img{constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const bc=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});bc.window=bc;
vm.runInContext(fs.readFileSync('docs/battle.js','utf8'),bc);
(async()=>{const r=trialRun(['eliteworld']);const n=r.map[0][0];r.node=n.id;await bc.Battle.start({run:r,node:n,P:C.derive(r),seed:5,big:0,set:{auto:false,soft:true},onEnd:noop});assert.equal(bc.Battle.B.kind,'elite');assert.equal(bc.Battle.B.waves.length,1);assert.equal(bc.Battle.B.waves[0].length,1);assert(bc.Battle.B.waves[0][0].big);bc.Battle.stop();console.log('OK actual Battle.start converted first node loads a real elite wave');})().catch(e=>{console.error(e);process.exitCode=1;});
