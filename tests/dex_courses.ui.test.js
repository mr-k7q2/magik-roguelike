'use strict';
// Course-first encyclopedia: ensure grouping never changes content IDs or discovery.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js'),src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8')
.replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
.replace("return {pause, title, map,","return {dexTabs, pause, title, map,");
const els=new Map(),mem=new Map(),noop=()=>{},el=()=>({innerHTML:'',hidden:false,classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,append:noop,querySelectorAll:()=>[]});
const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
const ctx={D,C,document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:{vol:noop,play:noop},MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../docs/chant.js'),'utf8'),ctx);vm.runInContext(src,ctx);
const ui=ctx.__g.UI,tabs=ui.dexTabs(),ids=groups=>Array.from(groups.flatMap(g=>g[1]).map(x=>x.k));
const allkeys=tabs.flatMap(t=>ids(t[1]));assert.equal(new Set(allkeys).size,allkeys.length);
for(const c of D.COURSES){
 const g=tabs.slice(0,3).map(t=>t[1].find(g=>g[2]===c.id));assert(g.every(x=>x[0]===c.name));
 const expected=[1,2,3].flatMap(L=>[...(L===1?['shot','rush']:[]),...(D.EXTRA[c.id]||[]).filter(q=>q.layer===L).map(q=>q.id)]).map(k=>'en_'+c.id+'_'+k);
 assert.deepEqual(ids([g[0]]),expected);
 assert.deepEqual(ids([g[1]]),[...(D.ELITE_C[c.id]||[])].sort((a,b)=>a.layer-b.layer).map(q=>'el_'+q.id));
 assert.deepEqual(ids([g[2]]),D.BL[c.id].flat().map(b=>b.img));
}
for(const t of tabs.slice(0,3))assert.deepEqual(Array.from(t[1].slice(0,D.COURSES.length).map(g=>g[2])),D.COURSES.map(c=>c.id));
assert.deepEqual(ids(tabs[1][1].filter(g=>g[2]==='common')),D.ELITE_LAYERS.flat().map(e=>e.img));
assert.deepEqual(ids(tabs[1][1].filter(g=>g[2]==='rare')),Object.values(D.RARE).map(e=>e.img));
assert.deepEqual(ids(tabs[2][1].filter(g=>g[2]==='rare')),D.BOSS_RARE.map(e=>e.img));
ui.meta.z={en_forest_shot:1,en_cave_shot:1};ui.meta.zn=['en_forest_shot','en_cave_shot'];
const screen=()=>els.get('screen').innerHTML;
ui.dex(0,'forest');assert.match(screen(),/value="forest" selected/);assert.match(screen(),/data-k="en_forest_shot"/);assert(!screen().includes('data-k="en_cave_shot"'));assert.deepEqual(Array.from(ui.meta.zn),['en_cave_shot']);
getElementById('dexCourse').onchange({target:{value:'cave'}});assert.match(screen(),/value="cave" selected/);assert.match(screen(),/data-k="en_cave_shot"/);assert(!screen().includes('data-k="en_forest_shot"'));assert.equal(ui.meta.zn.length,0);
ui.dex(2);assert.match(screen(),/value="cave" selected/);assert.match(screen(),/<h2 class="dh">洞窟/);assert(!screen().includes('<h2 class="dh">森'));
getElementById('dexCourse').onchange({target:{value:'all'}});assert.equal((screen().match(/<h2 class="dh">/g)||[]).length,D.COURSES.length+1);assert(!screen().includes('<h2 class="dh">1層目'));
console.log('OK course-first enemy/elite/boss ordering, complete unique roster, filter, discovery counts, and cross-tab selection');


// Hidden character entries are not shown even as grayed-out previews.
const chars=ui.dexTabs().find(t=>t[0]==='キャラ');
assert.deepEqual(ids(chars[1]),D.CHARS.filter(c=>C.charUnlocked(ui.meta,c.id)).map(c=>'ch_'+(c.id||'hero')));
const achs=ui.dexTabs().find(t=>t[0]==='実績');const idsA=ids(achs[1]);
for(const [i,a] of D.ACH.entries())assert.equal(idsA.includes('md_'+i),C.achievementVisible(ui.meta,a));
console.log('OK character codex and achievement IDs appear only after character unlock');

// The language reference has its own tab, no completion counter or secret names before unlock.
const lang=ui.dexTabs().length, count=ui.dexTabs().flatMap(t=>ids(t[1])).length;ui.dex(lang);assert(screen().includes('>言語</button>'));assert(screen().includes('ネヴラ語'));assert(screen().includes('言葉の組み立て'));assert(screen().includes(ctx.CHANT.NEVRA.enc('esh')));assert(!screen().includes('異界の文字'));for(const q of ['hoshi','luna','curse','ion'])assert(!screen().includes(D.charName(q)));
ui.meta.c={...ui.meta.c,w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1};ui.dex(lang);for(const q of ['hoshi','luna','curse','ion'])assert(screen().includes(D.charName(q)));assert(screen().includes(D.ION_GLYPHS));assert(screen().includes('異界の文字'));assert(ui.dexTabs().flatMap(t=>ids(t[1])).length>=count);assert.equal(Object.keys(ctx.CHANT.NEVRA.MAP).length,26);assert(D.CHAR_SPELLS.hoshi.text==='esh ren ka');
const charsUnlocked=ui.dexTabs().find(t=>t[0]==='キャラ')[1].flatMap(g=>g[1]);assert(charsUnlocked.find(q=>q.k==='ch_ion').n.includes(D.ION_GLYPHS));assert(charsUnlocked.find(q=>q.k==='ch_neko').t.includes(D.CHARS.find(c=>c.id==='neko').fullName));assert.equal(D.ION_GLYPHS.length,3);assert.equal(D.ION_YOUNG_GLYPHS.length,2);assert.equal(D.ION_GLYPHS[1],D.ION_EXISTENCE_MARK);assert.equal(D.ION_YOUNG_GLYPHS,D.ION_GLYPHS[0]+D.ION_GLYPHS[2]);assert(charsUnlocked.find(q=>q.k==='ch_ion_young').n.includes(D.ION_YOUNG_GLYPHS));assert(screen().includes('発音されない置き字'));console.log('OK language tab, canonical spell names, otherworld glyphs, late-only discoveries and long formal name');
