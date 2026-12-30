'use strict';
// Actual UI routing and localStorage path, DOM stubs. Legacy data1 storage remains in place.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js'),src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
const noop=()=>{},clone=x=>JSON.parse(JSON.stringify(x)),mem=new Map();
const legacyRun=C.newRun('cave',222);legacyRun.char='yuki';legacyRun.balls=[C.mk('ice',3)];legacyRun.phase='map';legacyRun.hp=51;
legacyRun.stats.atk=.2;legacyRun.arts=['heart'];legacyRun.curses=['chain'];legacyRun.unlockedBalls=['echo'];legacyRun.perkSnapshot={atk:.04};legacyRun.ascension=['hp'];legacyRun.perkIds=['w_cave'];
const legacyMeta={c:{w_forest:1,w_cave:3,w_mirror:1,boss_mirror_1:1,w_space:1,fuse:12},tut:true,z:{b_ice:1,ch_hoshi:1},zn:['b_ice'],snd:{bgm_title:1},perks:['w_cave'],ascension:['hp']};
mem.set('mahoudama.run',JSON.stringify(legacyRun));mem.set('mahoudama.meta',JSON.stringify(legacyMeta));mem.set('mahoudama.set',JSON.stringify({soft:true,mvol:.25,auto:false}));
let fail=h=>false;
function boot(dev=false){
 const els=new Map(),events=new Map();let slotBtns=new Map(),courseBtns=new Map(),chrBtns=new Map();
 const el=()=>({innerHTML:'',hidden:true,style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},querySelector:()=>null,querySelectorAll:()=>[],append:noop,
   addEventListener(k,f){this['ev_'+k]=f;},click(){(this.onclick||this.ev_click||noop)({target:this});}});
 const getElementById=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k);};
 const mk=(cache,key,value)=>{const e=el();e.dataset[key]=value;cache.set(value,e);return e;};
 const sel=q=>{
   const h=getElementById('modal').innerHTML,s=getElementById('screen').innerHTML;
   if(q==='#modal [data-slot]:not(:disabled)'){slotBtns=new Map();return [...h.matchAll(/<button class="save-slot[^"]*" data-slot="([123])"[^>]*>/g)].filter(m=>!m[0].includes('disabled')).map(m=>mk(slotBtns,'slot',m[1]));}
   if(q==='.course:not(.lock)'){courseBtns=new Map();return [...s.matchAll(/<button class="course ([^"]+)" data-c="([^"]+)"/g)].map(m=>mk(courseBtns,'c',m[2]));}
   if(q==='.chr:not(:disabled)'){chrBtns=new Map();return [...s.matchAll(/<button class="chr[^"]*"[^>]*data-ch="([^"]*)"/g)].filter(m=>!m[0].includes('disabled')).map(m=>mk(chrBtns,'ch',m[1]));}
   return [];
 };
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});class Img{set src(v){}decode(){return Promise.resolve();}}
 const ctx={C,D,Image:Img,document:{getElementById,querySelectorAll:sel,querySelector:()=>null,addEventListener:noop,createElement:el,body:el(),title:''},
   localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>{if(fail(k))throw new Error('quota');mem.set(k,v);},removeItem:k=>{if(fail(k))throw new Error('quota');mem.delete(k);}},
   location:{search:dev?'?dev=1&debug':'?debug'},addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,
   SFX:{vol:noop,play:noop},MUS:stub(),ADAPT:stub(),FX:stub(),RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},Battle:{active:false},setTimeout:noop,console};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 return {ui:ctx.__g.UI,els,screen:()=>getElementById('screen').innerHTML,modal:()=>getElementById('modal').innerHTML,click:k=>getElementById(k).click(),
   slot:n=>{getElementById('saveSelect').click();slotBtns.get(String(n))?.click();},slotButton:n=>slotBtns.get(String(n)),course:k=>courseBtns.get(k).click(),char:k=>chrBtns.get(k).click()};
}
const rkey=n=>n===1?'mahoudama.run':'mahoudama.slot'+n+'.run',mkey=n=>n===1?'mahoudama.meta':'mahoudama.slot'+n+'.meta';
const get=k=>JSON.parse(mem.get(k)||'null');
let b=boot();assert.equal(b.ui.slot,1);assert.equal(b.ui.run.seed,222);assert.equal(b.ui.run.hp,51);
assert.deepEqual(clone(b.ui.run.perkSnapshot),legacyRun.perkSnapshot);assert.equal(b.ui.meta.c.w_cave,3);assert(C.charUnlocked(b.ui.meta,'curse'));
assert.match(b.screen(),/セーブデータ 1/);assert.match(b.screen(),/続きから/);
b.click('saveSelect');assert.equal((b.modal().match(/data-slot="/g)||[]).length,3);assert.match(b.modal(),/冒険中/);assert(b.modal().includes('洞窟・第1層 / HP 51'));
assert.match(b.modal(),/未使用/);b.slotButton(2).click();
assert.equal(b.ui.slot,2);assert.equal(get('mahoudama.selectedSlot'),2);assert.equal(b.ui.run,null);assert.equal(C.opened(b.ui.meta),1);assert(!C.charUnlocked(b.ui.meta,'curse'));
assert(!b.ui.meta.z?.b_ice);assert.deepEqual(clone(b.ui.meta.ascension),[]);assert.deepEqual(clone(b.ui.meta.perks),[]);assert.equal(b.ui.set.mvol,.25);assert.equal(get(rkey(1)).seed,222);
// Start a real new adventure on slot2, close first-run tutorial, choose course and character.
b.click('nw');assert.match(b.screen(),/コース選択/);assert.match(b.modal(),/遊び方/);b.click('mClose');b.course('forest');
assert.equal(b.ui.run.phase,'start');assert.match(b.screen(),/キャラクター選択/);assert(get(rkey(2)));assert.equal(get(rkey(1)).seed,222);
b=boot();assert.equal(b.ui.slot,2);assert.match(b.screen(),/続きから/);b.click('go');assert.match(b.screen(),/キャラクター選択/);b.char('yuki');assert.match(b.screen(),/最初の玉を選ぶ/);assert.equal(get(rkey(2)).char,'yuki');
// Independent progression and persisted choice. The actual UI writes changes when saving/switching.
b.ui.meta.c.w_forest=2;b.ui.meta.z={b_moon:1};b.ui.meta.perks=['w_forest'];b.ui.meta.ascension=['move'];b.ui.meta.snd={bgm_map:1};
b.ui.run={...C.newRun('forest',333),char:'',phase:'map',balls:[C.mk('moon',2)],hp:42};
b.ui.title();b.slot(3);assert.equal(b.ui.slot,3);assert.equal(b.ui.run,null);assert.equal(C.opened(b.ui.meta),1);assert(!b.ui.meta.z?.b_moon);assert.deepEqual(clone(b.ui.meta.perks),[]);assert.deepEqual(clone(b.ui.meta.ascension),[]);
b.ui.run={...C.newRun('forest',444),char:'',phase:'map',hp:33};b.ui.title();b=boot();assert.equal(b.ui.slot,3);assert.equal(b.ui.run.seed,444);
b.slot(1);assert.equal(b.ui.slot,1);assert.equal(b.ui.run.hp,51);assert.equal(b.ui.meta.c.w_cave,3);assert(b.ui.meta.z.b_ice);assert(C.charUnlocked(b.ui.meta,'curse'));assert(!b.ui.meta.z.b_moon);
b.slot(2);assert.equal(b.ui.slot,2);assert.equal(b.ui.run.seed,333);assert.equal(b.ui.run.hp,42);assert.equal(b.ui.meta.c.w_forest,2);assert(!b.ui.meta.c.w_cave);assert.deepEqual(clone(b.ui.meta.perks),['w_forest']);assert.deepEqual(clone(b.ui.meta.ascension),['move']);assert(b.ui.meta.z.b_moon);assert(b.ui.meta.snd.bgm_map);
assert(Number.isFinite(get('mahoudama.slot2.lastPlayed')));assert(Number.isFinite(get('mahoudama.slot3.lastPlayed')));
// Failed storage writes cannot silently switch away; both persisted other slot records stay untouched.
const prior1=mem.get(rkey(1)),prior3=mem.get(rkey(3));fail=k=>k===mkey(2);b.slot(1);assert.equal(b.ui.slot,2);assert.match(b.modal(),/保存できません/);assert.equal(get('mahoudama.selectedSlot'),2);assert.equal(mem.get(rkey(1)),prior1);assert.equal(mem.get(rkey(3)),prior3);fail=()=>false;
b.slot(1);assert.equal(b.ui.slot,1);
// Corrupt target/current record must never be rewritten or interpreted as a fresh playable slot.
const broken='{"v":1,"broken":';mem.set(rkey(3),broken);b.click('saveSelect');assert.match(b.modal(),/読込エラー/);assert(!b.slotButton(3));assert.equal(mem.get(rkey(3)),broken);
mem.set('mahoudama.selectedSlot','3');b=boot();assert.equal(b.ui.slot,3);assert.match(b.screen(),/読み込めません/);assert.match(b.screen(),/id="nw" disabled/);b.click('nw');assert.match(b.screen(),/セーブデータ 3/);assert.equal(mem.get(rkey(3)),broken);b.slot(1);assert.equal(b.ui.slot,1);assert.equal(mem.get(rkey(3)),broken);
// Parseable but incomplete/corrupt maps are still unreadable: preserve their exact data and other slots.
for(const corrupt of [({...legacyRun,map:null}),({...legacyRun,map:legacyRun.map.map((r,i)=>i===0?r.map(n=>({...n,next:['missing-destination']})):r)}),({...legacyRun,phase:'node',node:'missing-node'}),({...legacyRun,phase:'reward',node:'boss',reward:null})]){
 const raw=JSON.stringify(corrupt);mem.set(rkey(3),raw);mem.set('mahoudama.selectedSlot','3');b=boot();assert.equal(b.ui.slot,3);assert.match(b.screen(),/読み込めません/);assert.match(b.screen(),/id="nw" disabled/);assert.equal(mem.get(rkey(3)),raw);b.slot(1);assert.equal(b.ui.slot,1);assert.equal(mem.get(rkey(3)),raw);
}
mem.set(rkey(3),broken);
// Separate developer namespace, including selected slot.
const normalBefore=clone([...mem].filter(([k])=>!k.startsWith('mahoudama.dev.')));
b=boot(true);assert.equal(b.ui.slot,1);assert.equal(C.opened(b.ui.meta),D.COURSES.length);b.slot(2);assert.equal(b.ui.slot,2);b.ui.run={...C.newRun('forest',555),char:'',phase:'map'};b=boot(true);assert.equal(b.ui.slot,2);assert.equal(b.ui.run.seed,555);assert.equal(get('mahoudama.dev.selectedSlot'),2);assert.deepEqual([...mem].filter(([k])=>!k.startsWith('mahoudama.dev.')),normalBefore);
console.log('OK three independent save slots: legacy, UI creation, character selection resume, reload, isolated progress/perks/dex/audio, global settings, quota, corrupt records, DEV isolation');

// An existing developer save from before Overworld was introduced unlocks new content automatically.
mem.set('mahoudama.dev.selectedSlot','1');
mem.set('mahoudama.dev.meta',JSON.stringify({c:{w_forest:8,w_mirror:1},tut:true}));
b=boot(true);assert.equal(C.opened(b.ui.meta),D.COURSES.length);assert.equal(b.ui.meta.c.w_forest,8);assert.equal(b.ui.meta.c.w_overworld,1);assert.deepEqual([...mem].filter(([k])=>!k.startsWith('mahoudama.dev.')),normalBefore);
console.log('OK old developer save gets new course access without modifying normal saves');

// Course ratings are display labels, not raw tuning multipliers; endgame has bigger steps.
b.ui.title();b.click('nw');assert.match(b.screen(),/鏡の大迷宮<\/b><span>難易度 8/);assert.match(b.screen(),/オーバー<\/span><wbr><span class="course-word">ワールド<\/span><\/b><span>難易度 10/);
b.ui.set.hard=true;b.ui.title();b.click('nw');assert.match(b.screen(),/鏡の大迷宮<\/b><span>難易度 15/);assert.match(b.screen(),/オーバー<\/span><wbr><span class="course-word">ワールド<\/span><\/b><span>難易度 20/);
console.log('OK mirror and Overworld displayed ratings 8/10 and 15/20');

// Only Ion's old save levelling changes; all other fields survive and repeat loads are idempotent.
const ionLegacy={...legacyRun,char:'ion',ionMode:'power',balls:[C.mk('fire',1),C.mk('ice',5)],bomb:'hole'};mem.set(rkey(1),JSON.stringify(ionLegacy));mem.set('mahoudama.selectedSlot','1');b=boot();assert.deepEqual(clone(b.ui.run.balls.map(q=>q.lv)),[3,5]);const upgradedIon=clone(get(rkey(1)));assert.deepEqual(upgradedIon,{...ionLegacy,balls:ionLegacy.balls.map(q=>({...q,lv:Math.max(3,q.lv)}))});b=boot();assert.deepEqual(get(rkey(1)),upgradedIon);console.log('OK old Ion save migrated independently and preserved');

// A pre-update Ion save keeps original stats/ascension eligibility. New selections are persisted per run.
const prePower={...legacyRun,char:'ion',bomb:'hole',balls:[C.mk('fire',1)]};mem.set(rkey(1),JSON.stringify(prePower));b=boot();assert(!C.ionPower(b.ui.run));assert.equal(b.ui.run.balls[0].lv,1);assert.equal(b.ui.run.bomb,'hole');assert.equal(get(rkey(1)).bomb,'hole');
const chooseMode=(mode)=>{mem.set(rkey(2),JSON.stringify(C.newRun('forest',770)));mem.set(mkey(2),JSON.stringify({c:{w_overworld:1}}));mem.set('mahoudama.selectedSlot','2');b=boot();b.click('go');assert.match(b.screen(),/イオンの姿/);b.click(mode==='normal'?'ionNormal':'ionPower');assert.match(b.screen(),mode==='normal'?/hero_ion_young\.webp/:/hero_ion\.webp/);const bomb=mode==='normal'?'rainbow_flash':'hole';const card=b.screen().match(/<button class="chr[^"]*" data-ch="ion"[\s\S]*?<\/button>/)?.[0];assert(card.includes(D.assetUrl(D.bombImg(bomb))));assert(card.includes(D.BOMBS[bomb].name));b.char('ion');assert.equal(b.ui.run.ionMode,mode);assert.equal(b.ui.run.bomb,bomb);assert.equal(get(rkey(2)).ionMode,mode);b=boot();assert.equal(b.ui.run.ionMode,mode);assert.equal(b.ui.run.bomb,bomb);};
chooseMode('normal');chooseMode('power');console.log('OK character-select mode toggle, per-run reload, legacy normal eligibility');

// Character list follows the story sequence; Ion's toggle belongs immediately before Ion.
const idsFrom=html=>[...html.matchAll(/data-ch="([^"]*)"/g)].map(m=>m[1]);
const order=['','yuki','kinoko','goggle','neko','mocha','hoshi','luna','curse','ion'];
assert.deepEqual(D.CHARS.map(c=>c.id),order);
for(const [progress,expected] of [[{},order.slice(0,6)],[{w_space:1},order.slice(0,7)],[{w_space:1,boss_mirror_1:1},order.slice(0,8)],[{w_space:1,boss_mirror_1:1,w_mirror:1},order.slice(0,9)],[{w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1},order]]){
 mem.set(rkey(2),JSON.stringify(C.newRun('forest',900)));mem.set(mkey(2),JSON.stringify({c:progress}));mem.set('mahoudama.selectedSlot','2');b=boot();b.click('go');const html=b.screen();assert.deepEqual(idsFrom(html),expected);if(progress.w_overworld){assert(html.indexOf('data-ch="curse"')<html.indexOf('class="ion-card-wrap'));assert(html.indexOf('data-ch="ion"')<html.indexOf('id="ionNormal"'));assert(!html.includes('grid-column:1/-1'));}else assert(!html.includes('id="ionNormal"'));
}
console.log('OK six initial characters, three story unlocks, then Ion with adjacent mode switch');
