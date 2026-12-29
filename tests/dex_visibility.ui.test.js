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
  const rows=q==='.tabs button'?[...screen().matchAll(/<button role="tab" data-tab="(\d+)"[^>]*>/g)]:q==='.dx:not(.no)'?[...screen().matchAll(/<button class="dx" data-k="([^"]+)"/g)]:[];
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
d.ui.dex(lang+1);assert(d.screen().includes('MIRROR')&&d.screen().includes('OVERWORLD')&&d.screen().includes('O3'));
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
