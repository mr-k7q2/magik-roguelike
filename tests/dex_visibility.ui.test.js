'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js');
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8').replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
.replace("return {pause, title, map,","return {dexTabs, pause, title, map,");
function boot(dev=false,full=true,mem=new Map()){
 if(dev)mem.set('mahoudama.dev.opt',JSON.stringify({dex:full}));
 const els=new Map(),tab=new Map(),cards=new Map(),noop=()=>{};
 const el=()=>({innerHTML:'',hidden:false,dataset:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener(k,f){this[k]=f},append:noop,querySelectorAll:()=>[]});
 const get=k=>{if(!els.has(k))els.set(k,el());return els.get(k)};
 const screen=()=>get('screen').innerHTML, modal=()=>get('modal').innerHTML;
 const queryAll=q=>{
  const rows=q==='.tabs button'?[...screen().matchAll(/<button role="tab" data-tab="(\d+)"[^>]*>/g)]:q==='.dx:not(.no)'?[...screen().matchAll(/<div class="dx" data-k="([^"]+)"/g)]:[];
  const map=q==='.tabs button'?tab:cards,k=q==='.tabs button'?'tab':'k';map.clear();
  return rows.map(r=>{const e=el();e.dataset[k]=r[1];map.set(r[1],e);return e});
 };
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 const MUS={songs:['title','battle_forest','battle_mirror','battle_overworld'],names:{title:'TITLE',battle_forest:'FOREST',battle_mirror:'MIRROR',battle_overworld:'OVERWORLD'},titles:{battle_forest:['F1','F2','F3'],battle_overworld:['O1','O2','O3']},floor:1,level:()=>0,vol:noop,play(k){this.heard(k)}};
 const SFX={names:['shoot','kill'],vol:noop,play(k){this.heard(k)}};
 const ctx={D,C,document:{getElementById:get,querySelectorAll:queryAll,addEventListener:noop,createElement:el,body:el(),title:""},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:dev?'?dev=1&debug':'?debug'},SFX,MUS,ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../docs/chant.js'),'utf8'),ctx);vm.runInContext(src,ctx);
 return {ui:ctx.__g.UI,screen,modal,get,mem,MUS,SFX,tab:k=>tab.get(String(k))?.click(),card:k=>cards.get(k)?.click()};
}
const b=boot(),{ui}=b,T=ui.dexTabs(),lang=T.length,rawCount=T.flatMap(t=>t[1].flatMap(g=>g[1])).length;
const key=(i,j=0,k=0)=>T[i][1][j][1][k].k;
const ix=t=>T.findIndex(q=>q[0]===t), visible=i=>b.screen().includes('data-tab="'+i+'"'), card=k=>b.screen().includes('data-k="'+k+'"');
const noSlots=()=>assert(!/class="(?:dx|sn) no\b|aria-label="未発見"|aria-label="未解放"/.test(b.screen()));
ui.dex(0);assert(visible(lang));for(let i=0;i<lang;i++)assert(!visible(i),'empty tab '+i);assert(!visible(lang+1)&&!visible(lang+2));assert(b.screen().includes('0 / '+rawCount));noSlots();
const common=T[1][1].find(g=>g[2]==='common')[1][0].k;
ui.meta.z={en_forest_shot:1,[common]:1,b_fire:1};ui.meta.zn=['en_forest_shot',common,'b_fire'];
ui.dex(0);assert(visible(0)&&visible(1)&&visible(3));assert(card('en_forest_shot'));assert(b.screen().includes('<em>NEW</em>'));assert(!b.screen().includes('value="mirror"')&&!b.screen().includes('value="overworld"'));assert(!card('en_forest_rush'));assert(b.screen().includes('3 / '+rawCount));noSlots();
b.tab(1);assert(card(common));assert(!b.screen().includes('森～鏡'));b.card(common);assert(b.modal().includes('dxbig'));assert(!b.modal().includes('森～鏡'));b.get('mClose').onclick();
b.tab(3);assert(card('b_fire'));assert(!b.screen().includes('実績で解放する玉'));assert(!b.screen().includes('形の進化'));assert(!b.screen().includes('組み合わせ'));assert(!card('b_ice'));assert(!ui.meta.zn.length);noSlots();
const hex=key(ix('ヘックス'));
ui.meta.z[hex]=1;ui.meta.zn=[hex];ui.dex(ix('ヘックス'));assert(visible(ix('ヘックス'))&&card(hex));assert(b.screen().includes('高難易度限定'));noSlots();
for(const name of ['カース','キャラ','アーティファクト']){
 const i=ix(name),k=key(i);ui.meta.z[k]=1;ui.dex(i);assert(card(k));assert.equal((b.screen().match(/class="dx" data-k=/g)||[]).length,1);noSlots();
}
const orb=Object.keys(D.BALL_UNLOCKS)[0],ach=D.ACH.find(a=>a.k===D.BALL_UNLOCKS[orb]);ui.meta.c[ach.k]=Math.max(...ach.need);
ui.dex(3);assert(card('b_'+orb));assert(b.screen().includes('実績で解放する玉'));noSlots();
b.MUS.floor=2;b.MUS.play('battle_forest');b.SFX.play('shoot');
ui.dex(lang+1);assert(visible(lang+1)&&visible(lang+2));assert(b.screen().includes('data-s="battle_forest"'));assert(b.screen().includes('F2'));assert(!b.screen().includes('F1')&&!b.screen().includes('F3'));assert(!b.screen().includes('MIRROR')&&!b.screen().includes('OVERWORLD'));noSlots();
b.tab(lang+2);assert(b.screen().includes('data-e="shoot"'));assert(!b.screen().includes('data-e="kill"'));noSlots();
ui.meta.snd.bgm_battle_overworld=1;ui.dex(lang+1);assert(b.screen().includes('O1'));assert(!b.screen().includes('O2')&&!b.screen().includes('O3')); // old saved heard-level fallback
const d=boot(true,true,b.mem);d.ui.dex(0);assert(d.screen().includes('value="mirror"')&&d.screen().includes('value="overworld"')&&d.screen().includes('data-k="en_forest_rush"'));
const devLang=d.ui.dexTabs().length;assert.equal(devLang,lang+1);assert(d.ui.dexTabs().some(t=>t[0]==='異界'));d.ui.dex(devLang+1);assert(d.screen().includes('MIRROR')&&d.screen().includes('OVERWORLD')&&d.screen().includes('O3'));
const off=boot(true,false);off.ui.dex(0);assert(!off.screen().includes('value="mirror"'));off.ui.dex(lang+1);assert(!off.screen().includes('data-s="battle_mirror"'));
console.log('OK clean/empty tabs, actual tab clicks with missing indices, NEW, modal, all collections, unlock, recorded and legacy audio layers, DEV full/off and slot namespace');

// リタの手記: 能力とは別に全11姿の詳細へ。ロック済みの情報は一覧にもモーダルにも出さない。
const chars=ix('キャラ'),charKeys=D.CHARS.map(c=>'ch_'+(c.id||'hero')).concat('ch_ion_young');
const rt=boot(),ri=rt.ui;ri.meta.z=Object.fromEntries(charKeys.slice(0,6).map(k=>[k,1]));
ri.dex(chars);
for(const k of ['ch_hoshi','ch_luna','ch_curse','ch_ion','ch_ion_young'])assert(!rt.screen().includes('data-k="'+k+'"'));
assert(!rt.screen().includes('リタの手記'));
const notes=new Set();
for(const k of charKeys.slice(0,6)){rt.card(k);assert(rt.modal().includes('リタの手記'));const note=rt.modal().match(/class="dex-observation rita-diary"><b>リタの手記<\/b><p>([^<]+)<\/p>/)[1];notes.add(note);assert(rt.modal().includes('初期爆弾'));rt.get('mClose').onclick();}
ri.meta.c={w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1};ri.meta.z=Object.fromEntries(charKeys.map(k=>[k,1]));ri.dex(chars);
for(const k of charKeys.slice(6)){assert(rt.screen().includes('data-k="'+k+'"'));rt.card(k);const note=rt.modal().match(/class="dex-observation rita-diary"><b>リタの手記<\/b><p>([^<]+)<\/p>/)[1];notes.add(note);assert(rt.modal().includes('初期爆弾'));assert(!/師を殺|世界が崩壊|寿命|ネヴラ界出身/.test(note));rt.get('mClose').onclick();}
assert.equal(notes.size,charKeys.length);
d.ui.dex(chars);for(const k of charKeys){d.card(k);assert(d.modal().includes('リタの手記'));d.get('mClose').onclick();}
console.log('OK 11 unique Rita diary entries in detail only, first-person self note, ability and bomb information intact, secret character gates, DEV full');

// 『通常表記／翻訳』は発見済みのネヴラ・異界の名前だけを切り替え、本文と発見を変えない。
const nt=boot(),ni=nt.ui,ne=T[0][1].find(g=>g[2]==='cave')[1].find(q=>q.k==='en_cave_gemapprentice');
const ow=T[0][1].find(g=>g[2]==='overworld')[1][0],nTitle='宝石みがきの見習い';
const owTitle=D.COURSES.find(c=>c.id==='overworld').shot.name,ng=D.nameScript(nTitle).glyph,og=D.nameScript(owTitle).glyph;
ni.meta.z={[ne.k]:1};ni.meta.zn=[ne.k];
ni.dex(0,'cave');assert(nt.screen().includes('通常表記')&&nt.screen().includes(ng));assert(!nt.screen().includes(nTitle));assert(!nt.screen().includes('value="overworld"'));
assert(nt.screen().includes('<em>NEW</em>'));const seenBefore=JSON.stringify(ni.meta.z);
nt.get('screen').scrollTop=777;nt.get('dexNameMode').onclick();
assert(nt.screen().includes('>翻訳 ')&&nt.screen().includes('<b>'+nTitle+'</b>'));assert(!nt.screen().includes(ng));assert(nt.screen().includes('value="cave" selected'));assert.equal(nt.get('screen').scrollTop,777);assert(nt.screen().includes('<em>NEW</em>'));assert.equal(JSON.stringify(ni.meta.z),seenBefore);assert(!nt.screen().includes('value="overworld"'));
nt.card(ne.k);assert(nt.modal().includes('<h1>'+nTitle+'</h1>'));assert(nt.modal().includes('真名の読み')&&nt.modal().includes('意味：')&&nt.modal().includes('通称：'));assert(nt.modal().includes('観察日記'));
const bx={scrollTop:155};nt.get('modal').querySelector=()=>bx;nt.get('dexDetailNameMode').onclick();assert(nt.modal().includes(ng));assert(nt.screen().includes(ng));assert.equal(bx.scrollTop,155);assert.equal(nt.get('screen').scrollTop,777);assert(nt.screen().includes('value="cave" selected'));assert(nt.screen().includes('<em>NEW</em>'));nt.get('mClose').onclick();
ni.meta.z[ow.k]=1;ni.dex(0,'overworld');assert(nt.screen().includes(og));nt.get('dexNameMode').onclick();assert(nt.screen().includes('<b>'+owTitle+'</b>'));assert(!nt.screen().includes(og));assert(!nt.screen().includes('value="mirror"'));
nt.card(ow.k);assert(nt.modal().includes('<h1>'+owTitle+'</h1>')&&nt.modal().includes('便宜上の意味')&&nt.modal().includes('音の目安'));nt.get('mClose').onclick();
const reload=boot(false,true,nt.mem);assert.equal(reload.ui.set.dexTranslated,true);assert(!Object.hasOwn(boot(true,true,nt.mem).ui.set,'dexTranslated'));
ni.meta.c={w_space:1,boss_mirror_1:1,w_mirror:1,w_overworld:1};ni.meta.z=Object.fromEntries(charKeys.map(k=>[k,1]));ni.dex(chars);
for(const [k,word] of [['hoshi','エシュレン'],['luna','イシュメル'],['curse','ネスヴォル'],['ion','イオン'],['ion_young','幼少期のイオン']]){
 assert(nt.screen().includes('<b>'+word+'</b>'));nt.card('ch_'+k);assert(nt.modal().includes('<h1>'+word+'</h1>'));assert(nt.modal().includes('名前の読み')&&nt.modal().includes('発音：')&&nt.modal().includes('リタの手記'));nt.get('mClose').onclick();
}
assert(!nt.screen().includes(D.ION_GLYPHS));nt.get('dexNameMode').onclick();assert(nt.screen().includes(D.ION_GLYPHS)&&nt.screen().includes(D.ION_YOUNG_GLYPHS));
ni.dex(lang);const langOriginal=nt.screen();ni.set.dexTranslated=true;ni.dex(lang);assert.equal(nt.screen(),langOriginal);
for(const i of [1,2]){const r=T[i][1].flatMap(g=>g[1]).find(r=>r.plain&&r.n.includes('class="nev"'));assert(r);ni.meta.z[r.k]=1;ni.dex(i,'all');assert(nt.screen().includes('<b>'+r.plain+'</b>'));nt.get('dexNameMode').onclick();assert(nt.screen().includes('<b>'+r.n+'</b>'));nt.get('dexNameMode').onclick();}
console.log('OK translation toggles both scripts, card+modal sync, scroll+filter+NEW, character spell/diary, unseen gates, language independence, reload + DEV namespace');

const mt=boot(),mi=mt.ui,mirrorName='ガラス職人',mg=D.nameScript(mirrorName),mid='en_mirror_glasssmith';
mi.dex(lang);assert(!mt.screen().includes('<h2>鏡文字</h2>'));
mi.meta.z={[mid]:1};mi.meta.zn=[mid];mi.dex(0,'mirror');assert(mt.screen().includes(mg.glyph));assert(!mt.screen().includes('<b>'+mirrorName+'</b>'));mt.get('dexNameMode').onclick();assert(mt.screen().includes('<b>'+mirrorName+'</b>'));assert(!mt.screen().includes(mg.glyph));mt.card(mid);assert(mt.modal().includes(mg.glyph)&&mt.modal().includes('/'+mg.reading+'/')&&mt.modal().includes('<h1>'+mirrorName+'</h1>'));mt.get('mClose').onclick();mi.dex(lang);assert(mt.screen().includes('<h2>鏡文字</h2>')&&mt.screen().includes(D.mirrorRead('ish mel ka').glyph));assert(!mt.screen().includes('異界の文字'));
console.log('OK independent mirror card and translation detail, discovery-gated language panel');


// Language labels appear only in discovered special-name details, independent of translation.
const names=boot(),u=names.ui;
u.meta.z={el_cave_bats:1,boss_mirror_1_0:1,en_overworld_shot:1,en_forest_shot:1};
const checks=[[1,'cave','el_cave_bats','ネヴラ語'],[2,'mirror','boss_mirror_1_0','反転ネヴラ語'],[0,'overworld','en_overworld_shot','異界語'],[0,'forest','en_forest_shot',null]];
for(const [tab,co,k,language] of checks){
 u.dex(tab,co);assert(!names.screen().includes('name-language'));names.card(k);
 const label=()=>[...names.modal().matchAll(/class="name-language">言語：([^<]+)</g)].map(m=>m[1]);
 assert.deepEqual(label(),language?[language]:[]);names.get('dexDetailNameMode').onclick();assert.deepEqual(label(),language?[language]:[]);
 names.get('mClose').onclick();
}
delete u.meta.z.boss_mirror_1_0;u.dex(2,'mirror');assert(!names.screen().includes('boss_mirror_1_0'));assert(!names.modal().includes('反転ネヴラ語'));
console.log('OK language labels appear only in discovered special names, including translated details');
// All registered catalogue entries, including new content, have non-placeholder detail text.
const entries=d.ui.dexTabs().flatMap(t=>t[1].flatMap(g=>g[1]));
assert(entries.length>1200);
for(const q of entries){assert(q.n&&q.t&&q.t.replace(/<[^>]+>/g,'').trim().length>=4,q.k);assert(!/undefined|null|上位個体|図形|破壊壁|完全踏破|プリズムに異化|未実装|調整案/.test(q.t),q.k);}
for(const c of D.COURSES)for(const e of D.ELITE_C[c.id]){const q=entries.find(q=>q.k==='el_'+e.id);assert(q.t.includes(e.note)&&e.note.length>20,e.name);}
for(const e of D.RIFT_MOBS){const q=entries.find(q=>q.k===e.img);assert(q.t.includes(e.role==='shot'?'予告':'接触するとダメージ')&&q.t.includes('クリアした後'),e.name);}
const young=entries.find(q=>q.k==='ch_ion_young'),adult=entries.find(q=>q.k==='ch_ion');assert(young.t.includes('初期枠：10')&&young.t.includes('虹の閃き')&&young.t.includes('7発'));assert(adult.t.includes('初期枠：10')&&adult.t.includes('ブラックホール'));
const hexEntry=entries.find(q=>q.k==='hx_trial');assert(hexEntry.t.includes('報酬の前にいずれか1つ'));
const g=entries.find(q=>q.k==='sg_ow_shards');assert(g.t.includes('破片はその筋に沿って飛ぶ'));
const anyNatural=entries.find(q=>q.k==='en_space_moonrabbit')||entries.find(q=>q.plain==='月うさぎ');assert(anyNatural&&anyNatural.t.includes('月うさぎ'));
console.log('PASS catalogue detail text, 34 course elite notes, 14 altered mob warnings, Ion bomb, Hex acquisition, stage counter and natural name descriptions',entries.length);
