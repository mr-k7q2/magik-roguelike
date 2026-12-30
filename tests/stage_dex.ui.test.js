'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js');
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8').replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
.replace("return {pause, title, map,","return {dexTabs, seen, pause, title, map,");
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

const assertKeys=D.STAGE_GIMMICKS.map(x=>x.id);
assert.equal(new Set(assertKeys).size,14);
assert(D.STAGE_GIMMICKS.every(q=>!/(破線|矢印|予告の円|予告輪|白い輪)/.test(q.desc+' '+q.counter)),'dex describes actual clay cues');
assert(D.STAGE_GIMMICKS.find(q=>q.id==='sg_ow_pulse').counter.includes('青白い光は無害'));
for(const q of D.STAGE_GIMMICKS){assert(fs.existsSync(require('node:path').join(__dirname,'../docs/assets',q.img+'.webp')));assert(D.ASSET_REVISIONS[q.img]);}
const old=boot(),u=old.ui;
const ix=u.dexTabs().findIndex(q=>q[0]==='ステージギミック');
assert(ix>=0);u.meta.c={w_desert:1,w_glacier:1,w_mirror:1,w_overworld:1};u.meta.z={en_desert_shot:1};u.meta.zn=[];
u.dex(0);assert(!old.screen().includes('ステージギミック'));assert(!assertKeys.some(k=>old.screen().includes(k)));
const legacy=boot(false,true,old.mem);legacy.ui.dex(ix);assert(!legacy.screen().includes('ステージギミック'));
u.seen(['sg_desert_current','sg_glacier_slide']);u.seen(['sg_desert_current']);
assert.deepEqual(Array.from(u.meta.zn),['sg_desert_current','sg_glacier_slide']);
u.dex(ix,'desert');assert(old.screen().includes('ステージギミック'));assert(old.screen().includes('sg_desert_current'));assert(!old.screen().includes('data-k="sg_glacier_slide"'));assert(old.screen().includes('value="glacier"'));assert(!old.screen().includes('value="space"'));assert(!old.screen().includes('value="overworld"'));assert(!old.screen().includes('sg_glacier_fissure'));
assert(!old.screen().includes('dexNameMode'));assert(old.screen().includes('<em>NEW</em>'));
old.card('sg_desert_current');assert(old.modal().includes('流砂の流路')&&old.modal().includes('対処法')&&old.modal().includes('回避中は流されない'));old.get('mClose').onclick();
assert.deepEqual(Array.from(u.meta.zn),['sg_glacier_slide']);
old.get('dexCourse').onchange({target:{value:'glacier'}});assert(old.screen().includes('data-k="sg_glacier_slide"')&&!old.screen().includes('data-k="sg_desert_current"'));assert(!old.screen().includes('sg_glacier_fissure'));assert(old.screen().includes('<em>NEW</em>'));assert.equal(u.meta.zn.length,0);
const reload=boot(false,true,old.mem);reload.ui.dex(ix,'all');assert(reload.screen().includes('data-k="sg_desert_current"')&&reload.screen().includes('data-k="sg_glacier_slide"'));assert(!reload.screen().includes('<em>NEW</em>'));assert(!reload.screen().includes('sg_ow_apex'));
const dev=boot(true,true);dev.ui.dex(ix);assert.equal((dev.screen().match(/class="dx" data-k=/g)||[]).length,14);assert(dev.screen().includes('value="overworld"'));
console.log('OK stage catalog: old save no spoilers, discovery save, NEW and course filter, detail, reload, DEV full, unique visual assets');
