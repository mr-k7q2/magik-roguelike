// Real story gates and UI scene/continuation functions with deterministic DOM/timer stubs.
const assert=require('node:assert/strict'), fs=require('fs'), vm=require('vm'),path=require('path');
const C=require('../docs/core.js'),D=require('../docs/data.js');
const ui=fs.readFileSync(path.join(__dirname,'../docs/ui.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../docs/style.css'),'utf8');
const fresh=()=>C.normalizeMeta({c:{}});
function runFor(course,layer){const r=C.newRun(course,444);r.layer=layer;r.map=C.makeMap(r.seed,layer,course);r.balls=[C.mk('fire',2)];r.hp=27;r.gold=38;C.enter(r,'boss');return r;}
const win={win:true,boss:true,big:true,nodmg:false,coins:7,kills:8,bombK:0,time:20,combo:10,weaponStats:{},hp:16,name:'Boss'};
const boss1=runFor('mirror',1),boss3=runFor('mirror',3),space=runFor('space',3);
let meta=fresh();assert.equal(D.CHARS.filter(q=>C.charUnlocked(meta,q.id)).length,6);
assert.equal(C.storyKind(meta,space,'beforeBoss'),null);assert.equal(C.storyKind(meta,space,'victory'),'hoshi');assert(!C.charUnlocked(meta,'hoshi'));
assert.equal(C.storyKind(meta,boss1,'beforeBoss'),'lunaPrison');assert(C.finishStory(meta,'lunaPrison'));assert(!C.finishStory(meta,'lunaPrison'));assert(!C.storyKind(meta,boss1,'beforeBoss'));assert(!C.charUnlocked(meta,'luna'));
assert.equal(C.storyKind(meta,boss1,'victory'),'lunaRescue');C.count(meta,'boss_mirror_1');assert(C.charUnlocked(meta,'luna'));assert(!C.storyKind(meta,boss1,'victory'));
C.count(meta,'w_space');assert(C.charUnlocked(meta,'hoshi'));assert(!C.storyKind(meta,space,'victory'));C.count(meta,'clear3curse');assert(!C.charUnlocked(meta,'curse'));assert.equal(C.storyKind(meta,boss3,'victory'),'curse');C.count(meta,'w_mirror');assert(C.charUnlocked(meta,'curse'));assert(!C.storyKind(meta,boss3,'victory'));
const old=C.normalizeMeta({c:{clear3curse:1,w_mirror:1,w_space:1}});for(const id of ['hoshi','luna','curse'])assert(C.charUnlocked(old,id),'old unlock retained '+id);
const used=C.normalizeMeta({c:{},z:{ch_luna:1,ch_curse:1}});assert(C.charUnlocked(used,'luna')&&C.charUnlocked(used,'curse'));
const scene=ui.slice(ui.indexOf('const STORY ='),ui.indexOf('// ---------- 戦闘'));
const fight=ui.slice(ui.indexOf('function fight(){'),ui.indexOf("  const n = C.node(run, run.node); $('tray'"))+' startCount++; }';
const ended=ui.slice(ui.indexOf('function ended('),ui.indexOf('/* 低確率の強敵を倒したとき'));
const reward=ui.slice(ui.indexOf('function reward(show){'),ui.indexOf('  const w = run.reward, lose'))+' rewardCount++; }';
function harness(m,r,soft=false){
 let serial=0,tm=new Map(),nodes={},html='',savedMeta=null,savedRun=null, clears=[],sounds=[],now=0;
 const noop=()=>{},ctx=vm.createContext({C,D,meta:m,run:r,set:{soft},DEV:false,dev:{},labSession:null,commitBattleOutcome:apply=>apply()(),startCount:0,rewardCount:0,
   close:noop,MUS:{play:noop},SFX:{play:k=>sounds.push(k)},courseMapMusic:noop,Battle:{stop:noop},ADAPT:{stop:noop},
   rimg:(id,cl)=>'<img src="assets/'+id+'.webp" class="'+cl+'">',
   page:(h)=>{html=h;nodes=h.includes('id="storyScene"')?{storyScene:{},storySkip:{}}:{};},
   $:id=>nodes[id]||null,setTimeout:(f,t)=>{const id=++serial;tm.set(id,{f,t:now+t});return id;},clearTimeout:id=>tm.delete(id),
   save:()=>{savedRun=JSON.parse(JSON.stringify(ctx.run));},saveMeta:()=>{savedMeta=JSON.parse(JSON.stringify(ctx.meta));},
   cleared:(...a)=>clears.push(a), over:noop, oathCut:noop, perm:()=>({}), say:noop, P:()=>C.derive(ctx.run), R:x=>C.rng(22),
   ach:(k,n=1)=>{C.count(ctx.meta,k,n);savedMeta=JSON.parse(JSON.stringify(ctx.meta));}, console});
 vm.runInContext(scene+fight+ended+reward,ctx);
 return {ctx,html:()=>html,meta:()=>JSON.parse(JSON.stringify(savedMeta)),run:()=>JSON.parse(JSON.stringify(savedRun)),clears,sounds,
   skip:()=>nodes.storySkip.onclick(),step(ms){const end=now+ms;while(true){const next=[...tm].sort((a,b)=>a[1].t-b[1].t)[0];if(!next||next[1].t>end)break;now=next[1].t;tm.delete(next[0]);next[1].f();}now=end;},exit(){nodes={};}};
}
// Hoshi: actual completion enters cutscene, unlocked once, saved result; no gate before appearance.
let h=harness(fresh(),runFor('space',3));h.ctx.ended(win);
assert(h.html().includes('sc_hoshi_gate.webp')&&h.html().includes('hero_hoshi.webp')&&h.html().includes('fx_hoshi_mirror.webp'));assert(h.html().includes('呪文'));assert.equal(h.ctx.meta.c.w_space,1);assert.equal(h.ctx.run,null);assert(h.meta().storyPending);assert.equal(h.clears.length,0);
h.step(999);assert.equal(h.sounds.length,0);h.step(1);assert.deepEqual(h.sounds,['reveal']);h.step(2500);assert(h.sounds.includes('gateFinal'));assert.equal(h.clears.length,0);
// Reload midway resumes pending fully awarded victory, not another battle.
const re=harness(h.meta(),null);assert(re.ctx.resumeStoryClear());re.skip();assert.equal(re.clears.length,1);assert.equal(re.ctx.meta.c.w_space,1);assert(!re.ctx.meta.storyPending);assert(re.ctx.meta.storySeen.hoshi);assert.equal(re.clears[0][4],'hoshi');re.step(10000);assert.equal(re.clears.length,1);
// Auto progression after 5.9 sec, including reduced motion flag.
const auto=harness(h.meta(),null,true);auto.ctx.resumeStoryClear();assert(auto.html().includes('story-soft'));auto.step(5899);assert.equal(auto.clears.length,0);auto.step(1);assert.equal(auto.clears.length,1);
// Luna pre battle: skip enters unchanged HP/gold and no unlock.
let l=harness(fresh(),runFor('mirror',1));l.ctx.fight();assert(l.html().includes('fx_luna_prison.webp')&&l.html().includes('hero_luna.webp'));assert.equal(l.ctx.startCount,0);l.skip();assert.equal(l.ctx.startCount,1);assert.equal(l.ctx.run.hp,27);assert.equal(l.ctx.run.gold,38);assert(!C.charUnlocked(l.ctx.meta,'luna'));l.step(10000);assert.equal(l.ctx.startCount,1);
// First-layer boss victory (actual ended handler) -> saved reward with rescue marker, still same run and HP.
l.ctx.ended(win);assert.equal(l.ctx.meta.c.boss_mirror_1,1);assert(C.charUnlocked(l.ctx.meta,'luna'));assert(l.html().includes('イシュメルが自由になった'));assert.equal(l.ctx.run.hp,16);assert.equal(l.ctx.run.layer,1);assert.equal(l.ctx.rewardCount,0);assert.equal(l.run().reward.story,'lunaRescue');
let reload=harness(l.meta(),l.run());reload.ctx.reward(true);assert(reload.html().includes('月の救出'));reload.skip();assert.equal(reload.ctx.rewardCount,1);assert.equal(reload.ctx.run.hp,16);assert.equal(reload.ctx.run.layer,1);assert(reload.ctx.run.reward.rescuedLuna);assert(!reload.ctx.run.reward.story);assert(reload.ctx.meta.storySeen.lunaRescue);assert.equal(reload.ctx.meta.c.boss_mirror_1,1);reload.step(10000);assert.equal(reload.ctx.rewardCount,1);
// Defeat does not rescue. Final mirror victory grants Curse and portrait marker.
let lose=harness(fresh(),runFor('mirror',1));lose.ctx.ended({...win,win:false});assert(!C.charUnlocked(lose.ctx.meta,'luna'));
let curse=harness(fresh(),runFor('mirror',3));curse.ctx.ended(win);assert(C.charUnlocked(curse.ctx.meta,'curse'));assert.equal(curse.clears[0][4],'curse');
// Final mirror victory simultaneously opens Overworld without disturbing Curse unlock.
assert.equal(curse.clears[0][2].id,'overworld');
assert(!C.charUnlocked(curse.ctx.meta,'ion'));
let ion=harness(curse.ctx.meta,runFor('overworld',C.finalLayer('overworld')));ion.ctx.ended(win);
assert(C.charUnlocked(ion.ctx.meta,'ion'));assert.equal(ion.clears[0][4],'ion');
assert.equal(ion.ctx.meta.c.w_overworld,1);assert.equal(ion.clears[0][2],null);
let ionLose=harness(fresh(),runFor('overworld',C.finalLayer('overworld')));ionLose.ctx.ended({...win,win:false});assert(!C.charUnlocked(ionLose.ctx.meta,'ion'));
assert(css.includes('@keyframes storyMirror{0%,59%{opacity:0'));assert(css.includes('prefers-reduced-motion'));assert(ui.includes("rimg(D.heroImg(newChar),'story-unlock-hero')"));
console.log('OK mirror narrative: staged gates, actual victory hooks, scene markup, skip/auto/reload, saved HP/reward, legacy, reduced motion');
