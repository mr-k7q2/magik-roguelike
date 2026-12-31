'use strict';
// UI code, event timings, result data and reduced motion with deterministic fake DOM.
// Browser layout + real WebAudio: grand_clear.browser.test.py (requires executable).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
global.window={};require('../docs/music.js');const MUS=window.MUS;
const source=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8'),start=source.indexOf('const slam ='),end=source.indexOf('// ---------- 図鑑 ----------',start),body=source.slice(start,end);
const ended=source.slice(source.indexOf('function ended('),source.indexOf('/* 低確率の強敵を倒したとき'));
const R={win:true,boss:true,big:true,nodmg:true,coins:4,kills:1,bombK:0,time:15,combo:96,hp:60,name:'テストのボス',weaponStats:{}};
function harness(course,layer=C.finalLayer(course),soft=false,hard=true){
 const run=C.newRun(course,77,hard);run.layer=layer;run.map=C.makeMap(run.seed,layer,course);if(layer===4){run.pos='prep-workshop';run.path=['prep-rest','prep-shop','prep-workshop'];}run.char='goggle';run.balls=[C.mk('fire',3),C.mk('sat',4)];run.time=632;run.kills=150;run.combo=246;run.got=[['kill',1],['fuse',1]];
 run.weaponStats={};C.recordDamage(run.weaponStats,C.ballStat(run.balls[0]),87211);C.recordDamage(run.weaponStats,C.ballStat(run.balls[1]),24117);C.enter(run,'boss');
 const meta=C.normalizeMeta({c:Object.fromEntries(D.COURSES.slice(0,D.COURSES.findIndex(q=>q.id===course)).map(c=>['w_'+c.id,1])),tut:true});if(C.course(course).lv>5)meta.c.boss_mirror_1=1;
 let html='',cls='',now=0,saved=null,metaSave=null,timers=[],events=[],nodes={},stageVisible=true,nav='',cleared=false;
 const noop=()=>{},rec=(key)=>(...args)=>events.push({key,args,t:now}),makeEl=()=>({onclick:null,hidden:false,classList:{add:noop,remove:noop},scrollIntoView:o=>{nav='details';stageVisible=false;events.push({key:'scroll',args:[o],t:now});}});
 const stage={getBoundingClientRect:()=>stageVisible?{top:160,bottom:610,width:362,height:450}:{top:-700,bottom:-250,width:362,height:450}};
 const img=(n,c='')=>`<img src="assets/${n}.webp" class="${c}">`;
 const ctx=vm.createContext({C,D,run,meta,set:{soft},DEV:false,dev:{},labSession:null,commitBattleOutcome:apply=>apply()(),endCh:'',img,rimg:img,omenInfo:()=>'',dots:()=>'',innerWidth:390,innerHeight:844,
  scr:{querySelector:k=>k==='.victory-party'&&cls.includes('grand-clear')?stage:null,querySelectorAll:()=>[]},
  $:k=>nodes[k]||(nodes[k]=makeEl()),
  page:(h,c)=>{html=h;cls=c;timers=[];nodes={};},
  FX:{mid:()=>[195,385,362,450],at:(t,f)=>timers.push({t:now+t,f}),clear:rec('clearFX'),stop:()=>{timers=[];},flash:rec('flash'),rays:rec('rays'),confetti:rec('confetti'),ring:rec('ring'),burst:rec('burst'),pillar:rec('pillar'),quake:rec('quake'),RC:[[],[],[],[]]},
  SFX:{play:rec('sfx')},MUS:{play:rec('music'),clearMarks:MUS.clearMarks},courseMapMusic:noop,Battle:{stop:noop},ADAPT:{stop:noop},
  P:()=>C.derive(ctx.run),perm:()=>({}),R:()=>C.rng(22),oathCut:noop,ach:(k,n=1)=>C.count(ctx.meta,k,n),save:()=>{saved=JSON.parse(JSON.stringify(ctx.run));},saveMeta:()=>{metaSave=JSON.parse(JSON.stringify(ctx.meta));},reward:()=>{nav='reward'},rareReward:noop,resumeStoryClear:()=>{nav='story'},finalDescent:()=>{nav='descent'},courses:()=>{nav='courses';cls='page';timers=[];},title:()=>{nav='title';cls='title';timers=[];}});
 vm.runInContext(body+ended,ctx);
 return {ctx,html:()=>html,cls:()=>cls,events,save:()=>saved,metaSave:()=>metaSave,nav:()=>nav,nodes:()=>nodes,visible:v=>stageVisible=v,step:ms=>{const to=now+ms;for(;;){timers.sort((a,b)=>a.t-b.t);const q=timers[0];if(!q||q.t>to)break;timers.shift();now=q.t;q.f();}now=to;}};
}
// Full final-boss route including persistence, achievements, unlocks & stats. Early floors remain reward screens.
for(const co of ['forest','mirror','overworld']){
 const h=harness(co);h.ctx.ended(R);assert(h.cls().includes('grand-clear'));assert.equal(h.save(),null);assert.equal(h.ctx.run,null);assert.equal(h.ctx.meta.c['w_'+co],1);
 const html=h.html();assert(html.includes({forest:'森を抜けた',mirror:'鏡を越えた',overworld:'境界の先へ'}[co]));assert(html.includes('高難易度'));assert(html.includes('111,328'));assert(html.includes('ic_trophy.webp'));
 assert(html.indexOf('旅の記録')<html.indexOf('戦いの記録'));assert(html.includes('hero_goggle_cheer.webp'));
 assert.equal((html.match(/class="party-member"/g)||[]).length,D.CHARS.filter(c=>c.id!=='goggle'&&C.charUnlocked(h.ctx.meta,c.id)).length);
 if(co!=='overworld')assert(html.includes('新たな行き先'));
 if(co==='mirror')assert(html.includes('オーバーワールド')&&html.includes('hero_curse.webp'));
 if(co==='overworld')assert(html.includes('hero_ion.webp'));
 for(const [,file] of html.matchAll(/(?:src="assets\/|url\('assets\/)([^"'()]+)\.webp/g))assert(fs.existsSync(path.resolve(__dirname,'../docs/assets',file+'.webp')),file);
 assert.equal(typeof h.nodes().a.onclick,'function');assert.equal(typeof h.nodes().b.onclick,'function');assert.equal(typeof h.nodes().grandDetailsBtn.onclick,'function');assert.equal(typeof h.nodes().grandSkip.onclick,'function');assert(html.includes('grand-gate-left')&&html.includes('grand-bigword')&&html.includes('grand-crest'));
 h.step(14000);
 const flash=h.events.filter(e=>e.key==='flash');assert.deepEqual(flash.map(e=>e.t),[MUS.clearMarks[0],MUS.clearMarks[2]]);
 const conf=h.events.filter(e=>e.key==='confetti');assert.deepEqual(conf.map(e=>e.t),[MUS.clearMarks[0],MUS.clearMarks[2],MUS.clearMarks[4],MUS.clearMarks[7]]);
 assert(conf.at(-1).args[0]>conf[0].args[0]);assert(h.events.filter(e=>e.key==='burst').length>=7);
 h.nodes().grandDetailsBtn.onclick();assert.equal(h.nav(),'details');h.nodes().b.onclick();assert.equal(h.nav(),'title');
}
for(const layer of [1,2]){const h=harness('forest',layer);h.ctx.ended(R);assert.equal(h.nav(),'reward');assert(!h.cls().includes('grand-clear'));assert(h.ctx.run);}
{const h=harness('forest');h.ctx.ended({...R,win:false});assert(!h.cls().includes('grand-clear'));assert(h.html().includes('旅の終わり'));}
{const h=harness('forest',3,true);h.ctx.ended(R);h.step(15000);assert(!h.events.some(e=>['flash','confetti','rays','pillar','quake'].includes(e.key)));assert.equal(h.events.filter(e=>e.key==='burst').length,1);h.nodes().grandDetailsBtn.onclick();assert.equal(h.nav(),'details');}
{const h=harness('forest');h.ctx.ended(R);h.step(150);h.nodes().grandSkip.onclick();h.step(16000);assert(h.nodes().grandSkip.hidden);assert.equal(h.events.filter(e=>e.key==='confetti').length,1,'explicit skip cancels future celebration');assert.equal(h.nav(),'');h.nodes().grandDetailsBtn.onclick();h.step(16000);assert.equal(h.events.filter(e=>e.key==='confetti').length,1,'no fireworks over stats');h.nodes().a.onclick();assert.equal(h.nav(),'courses');}
// All route-specific words display in the header and animated gate, with no generic English.
const words={forest:'森を抜けた',cave:'闇を抜けた',desert:'砂の果てへ',glacier:'氷を越えた',volcano:'炎を越えた',space:'星の彼方へ',mirror:'鏡を越えた',overworld:'境界の先へ'};
for(const [co,word] of Object.entries(words))for(const hard of [false,true]){
 const h=harness(co,C.finalLayer(co),false,hard);
 h.ctx.cleared(h.ctx.run,{...R,rareBoss:hard},null,false);
 const html=h.html(),animated=html.match(/<div class="grand-bigword">(.*?)<\/div>/)[1];
 assert(html.includes('<strong>'+word+'</strong>'),co);
 assert.equal(animated.replace(/<[^>]+>/g,''),word,co);
 assert.equal(word.length<=5,true,co+' animation fit');
 assert(!/完全踏破|COURSE COMPLETE|VICTORY|THE ADVENTURE|WEAPON BREAKDOWN/.test(html),co);
 assert(html.includes('旅の証')&&html.includes('旅の記録を見る')&&html.includes('次の旅へ'));
 assert.equal(html.includes('<b>高難易度</b>'),hard);
 assert.equal(html.includes('<b>稀少ボス</b>'),hard);
 h.nodes().a.onclick();assert.equal(h.nav(),'courses');
}
for(const hard of [false,true]){const h=harness('overworld',3,false,hard);h.ctx.ended(R);if(hard){assert.equal(h.nav(),'reward');assert.equal(h.ctx.run.layer,3);assert(h.ctx.run.reward.directDescent);assert(!h.ctx.run.reward.cards);const choices=C.bossHexChoices(h.ctx.run);assert.equal(choices.length,3);assert.deepEqual(h.save().reward.hexChoices,choices);assert(!C.chooseBossHex(h.ctx.run,null));assert(C.chooseBossHex(h.ctx.run,choices[0]));assert.equal(C.hexes(h.ctx.run).length,1);}else{assert.equal(h.nav(),'descent');assert.equal(h.ctx.run.layer,4);}assert(!h.cls().includes('grand-clear'));}
// Musical structure and exact timing: one-off, 8 bars at 12 steps, low end only intentional impacts.
const events=MUS.trace('clear',8),bar=b=>events.filter(e=>e.bar===b);
assert.deepEqual(MUS.clearMarks,[80,1808,3536,5264,6992,8720,10448,12176]);
for(const b of [0,4,6,7])assert(bar(b).some(e=>e.k==='sub')&&bar(b).some(e=>e.k==='taiko'));
for(const b of [1,2,3,5])assert(!bar(b).some(e=>e.k==='sub'||e.k==='taiko'),'low end is held back');
assert(bar(4).length>bar(0).length);assert(bar(7).some(e=>e.k==='choir')&&bar(7).some(e=>e.k==='glass'));
for(let b=0;b<8;b++)assert(Math.abs((bar(b)[0].t+.08)*1000-MUS.clearMarks[b])<1e-6,'music cue aligns with bar '+b);
assert(events.length<240,'reasonable audio scheduling load');
assert(MUS.trace('clear',8).every(e=>Number.isFinite(e.t)&&e.t>=0&&e.t<14));
console.log('PASS: real ended/cleared, three final courses, both early layers, defeat, unlocks, saved data, stats, all sprite files, staged and reduced-motion FX / skip, one-shot original fanfare marks and restrained bass');
