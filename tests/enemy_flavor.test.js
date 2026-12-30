'use strict';
// Every discoverable enemy, elite and boss has one individually keyed diary entry.
// The UI must keep combat guidance and hide the writer's identity until Ion is unlocked.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js');
const namedFoes=[...Object.values(D.BL).flat(2),...Object.values(D.ELITE_C).flat(),...D.ELITE_LAYERS.flat(),...D.COURSES.flatMap(c=>D.specialFinalBosses(c.id))].filter(q=>D.NEVRA_TRUE_NAMES[q.name]);
const courseElites=Object.values(D.ELITE_C).flat(), commonElites=D.ELITE_LAYERS.flat(), bosses=[...Object.values(D.BL).flat(2),...D.COURSES.flatMap(c=>D.specialFinalBosses(c.id))];
const required=D.COURSES.flatMap(c=>['shot','rush',...D.EXTRA[c.id].map(q=>q.id)].map(k=>'en_'+c.id+'_'+k))
 .concat(['ex_thief','ex_glut'],Object.values(D.RARE).map(q=>q.img),D.BOSS_RARE.map(q=>q.img),courseElites.map(q=>'el_'+q.id),commonElites.map(q=>q.img),bosses.map(q=>q.img));
const allRequired=required.concat(D.RIFT_ELITES.map(q=>q.img));
assert.equal(new Set(allRequired).size,allRequired.length,'enemy IDs unique');
assert.deepEqual(Object.keys(D.EN_FLAVOR).sort(),allRequired.sort(),'all and only relevant diary entries');
assert.equal(new Set(Object.values(D.EN_FLAVOR)).size,allRequired.length,'no copy-pasted entries');
for(const [k,t] of Object.entries(D.EN_FLAVOR)){
 assert(t.length>=20&&t.length<=120,k+' concise and complete');
 assert(!/[<>]/.test(t),k+' plain text');
 assert(!t.includes('イオン'),k+' no writer identity spoiler in text');
 assert(!t.includes('崩壊'),k+' era remains implicit in observations');
}
// Continuity guardrails: young/short-lived subjects are encountered recently; historical observations refer to a lineage or custom.
const recent=['en_forest_shot','en_cave_shot','en_cave_gemapprentice','en_desert_shot','en_desert_jarmage','en_glacier_shot','en_volcano_shot','en_space_rush','en_mirror_shot'];
for(const k of recent) assert(!/先日|この前|昨日|今日|今朝|昔から知って|幼い頃から見て/.test(D.EN_FLAVOR[k]),k+' ordinary character note reflects habits, not a scene or centuries-old acquaintance');
const hereditary=['en_forest_mosstortoise','en_forest_barkwitch','en_desert_beetleroller','en_desert_oasisfrog','en_desert_cursedpriest','en_glacier_pengmage','en_volcano_rush','en_volcano_burnedmonk','en_mirror_glassscribe'];
for(const k of hereditary) assert(/代々|受け継|父から/.test(D.EN_FLAVOR[k]),k+' tradition rather than age of current creature');
assert(/噂/.test(D.EN_FLAVOR.el_l3_towerknight),'dangerous rare individual recorded as hearsay');
assert(/大木/.test(D.EN_FLAVOR.en_forest_treant),'long-lived organism may preserve firsthand memory');
// Mirror course: only captured Nevra residents may recall old-world acquaintance.
const mirrorSubjects=['shot','rush',...D.EXTRA.mirror.map(q=>q.id)].map(k=>'en_mirror_'+k).concat(D.ELITE_C.mirror.map(q=>q.img),D.BL.mirror.flat().map(q=>q.img));
assert.equal(mirrorSubjects.length,33);
const captured=['en_mirror_glasssmith','boss_mirror_1_0','boss_mirror_1_1','el_mirror_fairy','el_mirror_clown'];
for(const k of mirrorSubjects){
 const text=D.EN_FLAVOR[k];
 if(captured.includes(k)){assert(/こちら|外の街|森の工房|鏡の外/.test(text)&&/鏡の|向こう側/.test(text),k+' old-world memory separated from mirror observation');}
 else assert(!/教わった|もらった|招かれた|挨拶を交わした|贈り物をした|追いかけた|語り合った|訪ねた|昔から観察|かつて.+私も/.test(text),k+' no old personal acquaintance with mirror residents');
 assert(!/暗黒魔法|戦争|オーバーワールド|参照先|衝突|ミラーディメンション/.test(text),k+' no exposition of true history');
}
assert.equal(D.nameScript('？？？').system,null);
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8')
 .replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
 .replace("return {pause, title, map,","return {dexTabs, pause, title, map,");
const els=new Map(),mem=new Map(),noop=()=>{},el=()=>({innerHTML:'',hidden:false,classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,append:noop,querySelectorAll:()=>[]});
const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
const ctx={D,C,document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:{vol:noop,play:noop},MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../docs/chant.js'),'utf8'),ctx);vm.runInContext(src,ctx);
const ui=ctx.__g.UI,rows=()=>ui.dexTabs().slice(0,3).flatMap(t=>t[1].flatMap(g=>g[1])),by=()=>new Map(rows().map(q=>[q.k,q]));
ui.meta.c={};ui.meta.z={};ui.meta.zn=[];
let dict=by();
for(const k of required){
 const entry=dict.get(k);assert(entry,k+' actual encyclopedia row');
 assert(entry.t.includes('<b>観察日記</b>'),k+' unnamed diary');
 assert(!entry.t.includes('イオンの観察日記'),k+' no identity spoiler');
 assert(entry.t.includes(D.EN_FLAVOR[k]),k+' correct flavor text');
 if(D.NOTE[k])assert(entry.t.includes(D.NOTE[k]),k+' attack/mechanic guidance preserved');
}
assert(dict.get('ex_thief').t.includes('5秒で逃走する'));
assert(dict.get('ex_glut').t.includes('ダメージ1.5倍'));
assert.deepEqual([...dict.keys()].sort(),[...required].sort(),'every actual enemy, elite and boss detail covered');
for(const q of courseElites) assert(dict.get('el_'+q.id).t.includes(q.note || q.base+'の上位個体。'),'course elite mechanics retained: '+q.id);
const everyNevra=new Set([...namedFoes,...Object.values(D.RARE),...Object.entries(D.EXTRA).flatMap(([c,list])=>list.map(q=>({...q,img:'en_'+c+'_'+q.id})))].filter(q=>D.NEVRA_TRUE_NAMES[q.name]).map(q=>q.name));
assert.deepEqual([...everyNevra].sort(),Object.keys(D.NEVRA_TRUE_NAMES).sort(),'all named Nevra foes represented');
ui.dex(0,'forest');const screen=()=>els.get('screen').innerHTML;
assert(!screen().includes(D.EN_FLAVOR.en_forest_shot),'undiscovered diary is not displayed');
assert(!screen().includes('イオンの観察日記'));
ui.meta.z={en_forest_shot:1};ui.dex(0,'forest');assert(screen().includes('data-k="en_forest_shot"'));
assert(!screen().includes(D.EN_FLAVOR.en_forest_shot),'diary stays in opened detail, not list');
ui.meta.c.w_overworld=1;assert(C.charUnlocked(ui.meta,'ion'));dict=by();
for(const k of required)assert(dict.get(k).t.includes('<b>イオンの観察日記</b>'),k+' reveal writer after unlock');
console.log('OK '+required.length+' unique enemy diaries: actual dex row, mechanics retained, writer spoiler gate, discovery gate');
