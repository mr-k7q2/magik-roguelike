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
 assert.deepEqual(ids([g[2]]),[...D.BL[c.id].flat().map(b=>b.img),...D.specialFinalBosses(c.id).map(b=>b.img)]);
}
for(const t of tabs.slice(0,3))assert.deepEqual(Array.from(t[1].slice(0,D.COURSES.length).map(g=>g[2])),D.COURSES.map(c=>c.id));
assert.deepEqual(ids(tabs[1][1].filter(g=>g[2]==='common')),D.ELITE_LAYERS.flat().map(e=>e.img));
assert.deepEqual(ids(tabs[1][1].filter(g=>g[2]==='rare')),Object.values(D.RARE).map(e=>e.img));
assert.deepEqual(ids(tabs[2][1].filter(g=>g[2]==='rare')),D.BOSS_RARE.map(e=>e.img));
ui.meta.z={en_forest_shot:1,en_cave_shot:1};ui.meta.zn=['en_forest_shot','en_cave_shot'];
const screen=()=>els.get('screen').innerHTML;
ui.dex(0,'forest');assert.match(screen(),/value="forest" selected/);assert.match(screen(),/data-k="en_forest_shot"/);assert(!screen().includes('data-k="en_cave_shot"'));assert.deepEqual(Array.from(ui.meta.zn),['en_cave_shot']);
getElementById('dexCourse').onchange({target:{value:'cave'}});assert.match(screen(),/value="cave" selected/);assert.match(screen(),/data-k="en_cave_shot"/);assert(!screen().includes('data-k="en_forest_shot"'));assert.equal(ui.meta.zn.length,0);
const bossForest=D.BL.forest[0][0].img,bossCave=D.BL.cave[0][0].img;
assert(!screen().includes('value="mirror"')&&!screen().includes('value="overworld"')&&!screen().includes('class="dx no"'));
assert(!screen().includes('>ボス<')&&!screen().includes('>ヘックス<'));
ui.meta.z[bossForest]=1;ui.meta.z[bossCave]=1;
ui.dex(2);assert.match(screen(),/value="cave" selected/);assert.match(screen(),/<h2 class="dh">洞窟/);assert(!screen().includes('<h2 class="dh">森'));
delete ui.meta.z[bossCave];ui.dex(2);assert(!screen().includes('value="cave"'));assert.match(screen(),/<h2 class="dh">森/);
getElementById('dexCourse').onchange({target:{value:'all'}});assert.equal((screen().match(/<h2 class="dh">/g)||[]).length,1);assert(!screen().includes('<h2 class="dh">1層目'));
const hardFixture={...D.BL.overworld[2][0],img:'test_hard_boss',name:'test exclusive'};
const previousHard=D.HARD_FINAL_BOSSES.overworld;D.HARD_FINAL_BOSSES.overworld=hardFixture;D.NOTE[hardFixture.img]='test battle guidance';D.EN_FLAVOR[hardFixture.img]='test diary content';
let hardRow=ui.dexTabs()[2][1].find(g=>g[2]==='overworld')[1].find(e=>e.k===hardFixture.img);
assert(hardRow&&!hardRow.ok&&hardRow.t.includes('高難易度限定')&&hardRow.t.includes(D.NOTE[hardFixture.img])&&hardRow.t.includes(D.EN_FLAVOR[hardFixture.img]));
ui.dex(2,'overworld');assert(!screen().includes('value="overworld"'));assert(!screen().includes(hardFixture.name));assert(!screen().includes(D.EN_FLAVOR[hardFixture.img]));
ui.meta.z[hardFixture.img]=1;hardRow=ui.dexTabs()[2][1].find(g=>g[2]==='overworld')[1].find(e=>e.k===hardFixture.img);assert(hardRow.ok);
ui.dex(2,'overworld');assert(screen().includes('data-k="'+hardFixture.img+'"'));assert(!screen().includes(D.EN_FLAVOR[hardFixture.img]));
delete ui.meta.z[hardFixture.img];delete D.NOTE[hardFixture.img];delete D.EN_FLAVOR[hardFixture.img];if(previousHard)D.HARD_FINAL_BOSSES.overworld=previousHard;else delete D.HARD_FINAL_BOSSES.overworld;
console.log('OK course-first enemy/elite/boss ordering, complete unique roster, filter, discovery counts, and cross-tab selection');


// Hidden character entries are not shown even as grayed-out previews.
const chars=ui.dexTabs().find(t=>t[0]==='キャラ');
assert.deepEqual(ids(chars[1]),D.CHARS.filter(c=>C.charUnlocked(ui.meta,c.id)).map(c=>'ch_'+(c.id||'hero')));
const achs=ui.dexTabs().find(t=>t[0]==='実績');const idsA=ids(achs[1]);
for(const [i,a] of D.ACH.entries())assert.equal(idsA.includes('md_'+i),C.achievementVisible(ui.meta,a));
console.log('OK character codex and achievement IDs appear only after character unlock');

// The language reference has its own tab, no completion counter or secret names before unlock.
const lang=ui.dexTabs().length, count=ui.dexTabs().flatMap(t=>ids(t[1])).length;ui.dex(lang);assert(screen().includes('>言語</button>'));assert(screen().includes('ネヴラ語'));assert(screen().includes('言葉の組み立て'));assert(screen().includes(ctx.CHANT.NEVRA.enc('esh')));assert(!screen().includes('異界の文字'));for(const q of ['hoshi','luna','curse','ion'])assert(!screen().includes(D.charName(q)));
assert(screen().includes('母音（9）')&&screen().includes('子音（22）'));assert(screen().indexOf('母音（9）')<screen().indexOf('子音（22）'));assert(screen().indexOf('子音（22）')<screen().indexOf('区切り字'));assert(screen().includes('発音の補足'));
ui.meta.c={...ui.meta.c,w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1};ui.dex(lang);for(const q of ['hoshi','luna','curse','ion'])assert(screen().includes(D.charName(q)));assert(screen().includes(D.ION_GLYPHS));assert(screen().includes('異界の文字'));assert(ui.dexTabs().flatMap(t=>ids(t[1])).length>=count);assert.equal(Object.keys(ctx.CHANT.NEVRA.MAP).length,32);assert(D.CHAR_SPELLS.hoshi.text==='esh ren ka');
const charsUnlocked=ui.dexTabs().find(t=>t[0]==='キャラ')[1].flatMap(g=>g[1]);assert(charsUnlocked.find(q=>q.k==='ch_ion').n.includes(D.ION_GLYPHS));assert(charsUnlocked.find(q=>q.k==='ch_neko').n.replace(/<[^>]+>/g,'').includes(D.CHARS.find(c=>c.id==='neko').fullName));assert.equal(D.ION_GLYPHS.length,3);assert.equal(D.ION_YOUNG_GLYPHS.length,2);assert.equal(D.ION_GLYPHS[1],D.ION_EXISTENCE_MARK);assert.equal(D.ION_YOUNG_GLYPHS,D.ION_GLYPHS[0]+D.ION_GLYPHS[2]);assert(charsUnlocked.find(q=>q.k==='ch_ion_young').n.includes(D.ION_YOUNG_GLYPHS));for(const id of ['ch_ion','ch_ion_young'])assert(charsUnlocked.find(q=>q.k===id).t.includes('言語：異界語'));for(const id of ['ch_hoshi','ch_luna','ch_curse'])assert(charsUnlocked.find(q=>q.k===id).t.includes('言語：ネヴラ語'));assert(!charsUnlocked.find(q=>q.k==='ch_hero').t.includes('name-language'));assert(screen().includes('発音されない置き字'));console.log('OK language tab, canonical spell names, otherworld glyphs, late-only discoveries and long formal name');

const ow=D.COURSES.find(c=>c.id==='overworld'), roster=[ow.shot,ow.rush,...D.EXTRA.overworld,...D.ELITE_C.overworld,...D.BL.overworld.flat(),...D.specialFinalBosses('overworld')];assert.equal(roster.length,38+D.specialFinalBosses('overworld').length);
const names=roster.map(q=>D.nameScript(q.name));assert.equal(new Set(names.map(q=>q.glyph)).size,roster.length);
for(const q of names){assert.equal(q.system,'outer');const c=Array.from(q.glyph),base=Object.values(D.OUTER_ALPHABET),marks=Object.values(D.OUTER_MARKS);assert(base.includes(c[0])&&base.includes(c.at(-1)));assert(c.some(x=>marks.includes(x)));assert(c.filter(x=>base.includes(x)).length>=2);assert(q.etymology);}
assert.equal(D.OUTER_ROOTS.length,27);assert(D.OUTER_LEXICON.length>=18);assert(D.OUTER_GRAMMAR.examples.length>=4);
assert.equal(D.nameScript('？？？').glyph,'？？？');assert.equal(D.nameScript('サソリ').system,null);assert.equal(D.nameScript('星の杖の魔女').system,null);assert.equal(D.nameScript('黒い樹皮の呪い師').system,'nevra');assert.equal(D.nameScript('苔の見習い').system,null);
for(const [n,r]of Object.entries(D.NEVRA_TRUE_NAMES)){const q=D.nameScript(n);assert.equal(q.glyph,D.isMirrorNative(n)?D.mirrorRead(r[0]).glyph:ctx.CHANT.NEVRA.enc(r[0]));assert(r[0].split(' ').every(w=>ctx.CHANT.LEXICON[w]));}
assert.equal(Object.keys(D.OUTER_ALPHABET).length,27);assert.equal(Object.keys(D.OUTER_MARKS).length,19);assert.equal(D.OUTER_SOUNDS.length,27);assert.equal(new Set(D.OUTER_SOUNDS.map(q=>q.ipa)).size,27);assert.equal(D.outerRead(D.ION_GLYPHS).reading,D.outerRead(D.ION_YOUNG_GLYPHS).reading);assert.equal(D.outerRead(D.ION_GLYPHS).kana,'イ・オン');assert(names.every(q=>q.reading&&q.kana));for(const q of names)assert(Array.from(q.glyph).every(ch=>Object.values(D.OUTER_ALPHABET).includes(ch)||Object.values(D.OUTER_MARKS).includes(ch)));
const outerRows=ui.dexTabs().slice(0,3).flatMap(t=>t[1].filter(g=>g[2]==='overworld').flatMap(g=>g[1]));assert.equal(outerRows.length,roster.length);for(const row of outerRows){assert.match(row.n,/outer-glyph/);assert.match(row.t,/便宜上の意味/);assert.match(row.t,/class="name-language">言語：異界語/);assert(!roster.some(q=>row.n.includes(q.name)));}
const rareRows=ui.dexTabs()[1][1].find(g=>g[2]==='rare')[1];assert(rareRows.every(q=>q.n.includes('class="nev"')&&q.t.includes('真名の読み')));
ui.meta.z={en_overworld_shot:1};ui.meta.zn=[];ui.dex(0,'overworld');assert(screen().includes(D.nameScript(ow.shot.name).glyph));assert(!screen().includes(ow.shot.name));assert(!screen().includes(D.nameScript(ow.rush.name).glyph));
ui.meta.c={w_mirror:1};ui.meta.z={};ui.dex(lang);assert(screen().includes('異界の文字'));assert(screen().includes('独立した音節文字体系'));assert(screen().includes(D.OUTER_ALPHABET['27']));assert(screen().includes('英語のアルファベットとは対応しない'));assert(screen().includes('<b>イ</b>'));assert(screen().includes('<b>オン</b>'));assert(screen().includes('<small>/ǀɛ/</small>'));assert(!screen().includes('便宜上の転写'));assert(screen().includes(D.OUTER_MARKS.終端));assert(!screen().includes(D.ION_GLYPHS));assert(!screen().includes(D.ION_YOUNG_GLYPHS));
ui.meta.c.w_overworld=1;ui.dex(lang);assert(screen().includes(D.ION_GLYPHS));console.log('OK 38 unique otherworld names and script-only cards, 27 basic signs, 19 tiered existence marks, canonical Nevra, spoiler gates');

assert.deepEqual(D.OUTER_MARK_GROUPS.map(q=>q.marks.length),[7,6,6]);for(const q of [ow.shot,ow.rush,...D.EXTRA.overworld]){const s=D.nameScript(q.name).glyph;assert(!Array.from(s).some(g=>g.codePointAt(0)>=0xe222));}for(const q of D.ELITE_C.overworld)assert(Array.from(D.nameScript(q.name).glyph).some(g=>g.codePointAt(0)>=0xe222&&g.codePointAt(0)<=0xe227));for(const q of [...D.BL.overworld.flat(),...D.specialFinalBosses('overworld')])assert(Array.from(D.nameScript(q.name).glyph).some(g=>g.codePointAt(0)>=0xe228&&g.codePointAt(0)<=0xe22d));console.log('OK common/elite/boss existential marks reflect acquired meaning tiers');

ui.dex(lang);assert(!screen().includes('上位・エリート')&&!screen().includes('極位・ボス'));assert(!screen().includes('>支配<')&&!screen().includes('>記憶<'));for(const k of ['残滓','彼我','万相','寂滅'])assert(screen().includes(k));console.log('OK language table is flat and abstract meaning names replace human rank terminology');

const newCasters=['森の古木ドルイド','花の女王','宝石商の魔導士','蛇使いの魔女','砂あらしの主','雪の妖精の女王','二面の仮面師','歩く小聖堂','つららの妖精姫','合わせ鏡の妖精','黒い樹皮の呪い師','盲目の祈り手','呪われた神官','包帯の魔女','弔いの鐘つき','焼けた修道士','灰の司祭','虚空の神官','宝石みがきの見習い','きのこの番人','つぼの魔法使い','霜の見習い','ガラス職人'];
const enemyRows=ui.dexTabs().slice(0,3).flatMap(t=>t[1].flatMap(g=>g[1]));
for(const n of newCasters){const q=D.nameScript(n),row=enemyRows.find(r=>r.n.includes(q.glyph));assert.equal(q.system,D.isMirrorNative(n)?'mirror':'nevra',n);assert(row,n+' present in codex');assert(row.t.includes('言語：'+(q.system==='mirror'?'反転ネヴラ語':'ネヴラ語')));assert(row.t.includes('真名の読み')&&row.t.includes(q.meaning),n+' retains meaning');}
const oldLeaders=['小悪魔の頭目','千年の大木','トカゲ人の槍隊長','ミイラ兵の隊長','怒れる雪男','いたずらインプ団長'];
for(const name of oldLeaders){const e=Object.values(D.ELITE_C).flat().find(q=>q.name===name),q=D.nameScript(name),row=enemyRows.find(r=>r.k===e.img);assert.equal(q.system,'nevra');assert(ctx.CHANT.NEVRA.read(q.reading)&&row.n.includes(q.glyph)&&row.t.includes(q.meaning)&&row.t.includes(name==='千年の大木'?'真名の読み':'称号の読み'));assert(Array.isArray(ctx.CHANT.T[name]?.g));}
for(const [name,,,id] of [["キノコの王さま", "hal na dær", "食の住まい", "boss_forest_1"], ["星読みの賢者", "ŋær na esh", "星に刻まれた運命", "boss_desert_1_0"], ["ミイラの番人", "hal na velin", "眠りの住まい", "boss_desert_3_1"], ["雪だるま大王", "møra na khai", "氷の光", "boss_glacier_1"], ["雪男の長老", "pøt na khai", "氷の道", "boss_glacier_3_0"], ["鍛冶屋の魔法使い", "sɯl neri", "古き炉", "boss_volcano_1_1"], ["小鬼の親分", "tæl na neth", "影の取り引き", "boss_volcano_3_1"], ["宇宙人の船長", "pøt na esh", "星の道", "boss_space_3_1"], ["石頭の騎士", "thal na gæra", "祈りの石", "el_knight"], ["鐘鳴らしの番人", "døɬ na pøt", "道の鐘", "el_l2_bell"], ["蝋燭の修道鳥", "gæra na tɯn", "残り火の祈り", "el_l2_candlebird"], ["宇宙人の科学者", "məl na ora", "核を見つめる者", "el_space_alien"], ["笑う仮面の道化", "kæm na næv", "ことばの面", "el_mirror_clown"]]){const q=D.nameScript(name),row=enemyRows.find(r=>r.k===id);assert.equal(q.system,D.isMirrorNative(name)?'mirror':'nevra');assert(q.kind==='title'&&(D.isMirrorNative(name)||ctx.CHANT.NEVRA.read(q.reading))&&row.n.includes(q.glyph)&&row.t.includes(q.meaning)&&row.t.includes('称号の読み'));assert(ctx.CHANT.T[name]?.g);}
for(const name of ['暴れ牙の大イノシシ','毒牙の大輪花','ふくれた光スライム','金ぴかミミック','赤毒のサソリ','氷壁のゴーレム'])assert.equal(D.nameScript(name).system,null);
console.log('OK 23 additional casters and daily residents plus nineteen historical elite and boss names have native names, readable meanings, actual codex entries');
const oralLeaders=[['吸血コウモリの長','el_cave_bats'],['白銀のオオカミ','el_glacier_wolf'],['光るスライムの母','boss_cave_2_1'],['隕石のゴーレム王','boss_space_2_1']];
for(const [name,id] of oralLeaders){const q=D.nameScript(name),row=enemyRows.find(r=>r.k===id);assert.equal(q.system,'nevra');assert.equal(q.kind,'title');assert(row?.n.includes(q.glyph)&&row.t.includes('称号の読み')&&row.t.includes(q.meaning)&&row.t.includes('言語：ネヴラ語'));assert(Array.isArray(ctx.CHANT.T[name]?.g));}
console.log('OK four oral-tradition leaders have hereditary native titles');

const daily=[['宝石みがきの見習い','en_cave_gemapprentice','値札'],['きのこの番人','en_cave_mushkeeper','籠を分けて'],['つぼの魔法使い','en_desert_jarmage','つぼ市'],['霜の見習い','en_glacier_frostscribe','返事'],['ガラス職人','en_mirror_glasssmith','磨き直して']];for(const [n,id,w] of daily){assert(D.EN_FLAVOR[id].includes(w));assert.equal(D.nameScript(n).system,D.isMirrorNative(n)?'mirror':'nevra');const row=enemyRows.find(r=>r.k===id);assert(row?.n.includes(D.nameScript(n).glyph));}
for(const n of ['星の杖の魔女', '灰と炎の魔法使い', '天文台の博士', '人形つかい', 'よみの占星術師'])assert.equal(D.nameScript(n).system,null);
console.log('OK selectively names established daily residents, recent mages retain common-world names');

const celestial=[['黒い星','en_space_blackstar'],['化石の星座','en_space_eyecluster'],['黒いほうき星','en_space_darkcomet'],['星座の獣','en_space_beast'],['十二星座の獣','el_space_beast']];
ui.meta.z={};ui.dex(0,'space');for(const [n,id] of celestial){const q=D.nameScript(n),row=enemyRows.find(r=>r.k===id);assert(q.kind==='common'&&row);assert(row.n.includes(q.glyph)&&row.t.includes('ネヴラ語名の読み')&&row.t.includes(q.meaning)&&row.t.includes(q.glyph));assert(!screen().includes(q.glyph));}
for(const [n,id] of celestial)ui.meta.z[id]=1;
ui.dex(0,'space');
for(const [n,id] of celestial.slice(0,4))assert(screen().includes(D.nameScript(n).glyph));
ui.dex(1,'space');assert(screen().includes(D.nameScript(celestial.at(-1)[0]).glyph));
console.log('OK 5 natural-language names in actual discovered dex rows only, Japanese meaning and glyph details');
