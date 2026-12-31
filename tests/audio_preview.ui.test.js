'use strict';
// Execute actual DOM callbacks. Rare audio fetch is represented by a delayed completion
// with the same generation-cancellation contract used by rare_bgm.js.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const C=require('../docs/core.js'),D=require('../docs/data.js');
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
const noop=()=>{};
function boot({muted=false,dev=false,full=false,progress={},seen={},snd}={}){
 const mem=new Map(),els=new Map(),listeners=new Map();
 const KP=dev?'mahoudama.dev.':'mahoudama.';
 mem.set(KP+'set',JSON.stringify({music:!muted,sound:false}));
 mem.set(KP+'meta',JSON.stringify({c:progress,z:seen,tut:true,snd:snd||{'bgm_battle_forest':1,'bgm_battle_forest@2':1,'bgm_rare_exile':1}}));
 if(dev)mem.set('mahoudama.dev.opt',JSON.stringify({dex:full}));
 const el=()=>({innerHTML:'',hidden:false,dataset:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener(k,f){this[k]=f},append:noop,querySelector:()=>null,querySelectorAll:()=>[]});
 const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k)};
 let heat=0,pace=1,epoch=0,pending=[],played=[];
 const MUS={songs:['title','battle_forest','battle_overworld','elite_forest'],names:{title:'Title',battle_forest:'Forest',battle_overworld:'Overworld',elite_forest:'七つの根'},titles:{battle_forest:['F1','F2','F3'],battle_overworld:['O1','O2','O3']},floor:1,level:()=>heat,vol:noop,
 heat:n=>heat=n,pace:n=>pace=n,cur:null,stop(){this.cur=null},play(k){if(!this.on)return this.stop();this.cur=k;played.push([k,this.floor]);this.heard(k)}};
 const RAREBGM={info:{rare_exile:{name:'Exile'}},current:null,setVol:noop,stop(){epoch++;this.current=null},start(k){let token=++epoch;return new Promise(ok=>pending.push(()=>{if(token!==epoch||!MUS.on)return ok(false);MUS.stop();this.current=k;this.heard(k);ok(true)}))}};
 const SFX={names:[],vol:noop,play:noop};
 const queryAll=q=>{
   const html=get('screen').innerHTML+get('modal').innerHTML;
   const rows=q==='.sn[data-s]'?[...html.matchAll(/<button class="sn [^"]*" data-s="([^"]+)"/g)].map(r=>({s:r[1]})):
    q==='.sf[data-s]'?[...html.matchAll(/<button class="sf" data-s="([^"]+)" data-f="([^"]+)"/g)].map(r=>({s:r[1],f:r[2]})):
    q==='.heat button'?[...html.matchAll(/<button data-h="([^"]+)"/g)].map(r=>({h:r[1]})):
    q==='.sw2'?[...html.matchAll(/data-k="([^"]+)"/g)].map(r=>({k:r[1]})):[];
   return rows.map(dataset=>({dataset,classList:{toggle:noop},querySelector:()=>({textContent:''}),setAttribute:noop,addEventListener:(k,f)=>listeners.set(q+':'+Object.values(dataset).join(':'),f)}));
 };
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 const ctx={D,C,document:{getElementById:get,querySelectorAll:queryAll,addEventListener:noop,createElement:el,body:el(),title:''},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:dev?'?dev=1&debug':'?debug'},SFX,MUS,RAREBGM,ADAPT:stub(),FX:stub(),RIT:{MIRROR:'m',GROUPS:[],start:noop},Battle:{active:false},setTimeout:noop,console};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 const ui=ctx.__g.UI;
 const click=(q,k)=>{const f=listeners.get(q+':'+k);assert(f,q+':'+k);f()};
 return {ui,MUS,RAREBGM,mem,played,get,click,complete:()=>pending.splice(0).forEach(f=>f()),heat:()=>heat,pace:()=>pace};
}
function dexAudio(b){b.ui.dex(0); // on an empty encyclopedia, the only tab besides language is the recorded BGM.
 const html=b.get('screen').innerHTML,m=html.match(/data-tab="(\d+)"[^>]*>BGM/);assert(m);b.ui.dex(+m[1]);}
for(const muted of [false,true]){
 const b=boot({muted});
 dexAudio(b);assert.equal(b.MUS.on,!muted);
 b.click('.sf[data-s]','battle_forest:2');assert.equal(b.MUS.cur,'battle_forest');
 b.click('.heat button','300');assert.equal(b.heat(),300);b.MUS.pace(.8);
 // Start rare preview, leave before it decodes. Must not steal the title audio.
 b.click('.sn[data-s]','rare_exile');b.get('bk').onclick();b.complete();
 assert.equal(b.RAREBGM.current,null);assert.equal(b.MUS.on,!muted);assert.equal(b.MUS.cur,muted?null:'title');
 assert.equal(b.MUS.floor,1);assert.equal(b.heat(),0);assert.equal(b.pace(),1);
 // A rare preview already playing is stopped too.
 dexAudio(b);b.click('.sn[data-s]','rare_exile');b.complete();assert.equal(b.RAREBGM.current,'rare_exile');b.get('bk').onclick();
 assert.equal(b.RAREBGM.current,null);assert.equal(b.MUS.cur,muted?null:'title');
 // Settings preview doesn't permanently enable BGM; only known floor is selected.
 b.get('se').onclick();b.get('ms').onchange({target:{value:'battle_forest'}});
 assert.equal(b.MUS.cur,'battle_forest');assert.equal(b.MUS.floor,2);
 assert.equal(b.ui.set.music,!muted);b.get('mClose').onclick();assert.equal(b.MUS.on,!muted);assert.equal(b.MUS.cur,muted?null:'title');
 assert.equal(JSON.parse(b.mem.get('mahoudama.set')).music,!muted);
}
const b=boot({dev:true,full:false});b.get('se').onclick();assert(!b.get('modal').innerHTML.includes('value="battle_overworld"'));
const full=boot({dev:true,full:true});full.get('se').onclick();assert(full.get('modal').innerHTML.includes('value="battle_overworld"'));
console.log('PASS actual BGM preview UI: pending and active rare cancellation, mute restoration, heat/floor/pace reset, settings preview nonpersistent, learned floor only, DEV spoiler toggle.');

// Existing clears unlock all actually reached layers without inventing future course progress.
const migrated=boot({progress:{w_forest:1},seen:{el_forest_boar:1},snd:{bgm_battle_forest:1}});dexAudio(migrated);
let migratedHtml=migrated.get('screen').innerHTML;assert(migratedHtml.includes('data-s="battle_forest" data-f="3"'));assert(migratedHtml.includes('data-s="elite_forest"'));assert(!migratedHtml.includes('data-s="battle_overworld"'));
const partial=boot({progress:{boss_forest_2:1},snd:{}});dexAudio(partial);migratedHtml=partial.get('screen').innerHTML;assert(migratedHtml.includes('data-s="battle_forest" data-f="2"'));assert(!migratedHtml.includes('data-s="battle_forest" data-f="3"'));assert(!migratedHtml.includes('data-s="elite_forest"'));
console.log('PASS progress-backed music-layer migration without spoilers or guessed elite unlocks');
