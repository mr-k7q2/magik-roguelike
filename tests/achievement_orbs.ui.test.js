'use strict';
// Real UI fusion screen and localStorage path, with stub DOM. No new production test hooks.
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const C=require('../docs/core.js'), D=require('../docs/data.js'), src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8')
.replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;")
.replace("return {pause, title, map,","return {startBall, dexTabs, pause, title, map,");
const mem=new Map(), noop=()=>{}, localStorage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
const boot=()=>{
 const els=new Map(), sounds=[];
 const el=()=>({innerHTML:'',hidden:false,classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,append:noop,querySelectorAll:()=>[]});
 const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 const ctx={D,C,localStorage,document:{getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:{vol:noop,play:k=>sounds.push(k)},MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};ctx.window=ctx;
 vm.createContext(ctx);vm.runInContext(src,ctx);return {ui:ctx.__g.UI,els,sounds};
};

const {ui,els}=boot(), screen=els.get('screen'), ids=Object.keys(D.BALL_UNLOCKS);
const dex=()=>ui.dexTabs().find(g=>g[0]==='玉')[1].find(g=>g[0]==='実績で解放する玉')[1];
assert.equal(dex().length,6);for(const q of dex()){assert(!q.ok&&q.requirement);}
const gotten=new Set();
for(let seed=0;seed<120;seed++){
 const r=C.newRun('forest',seed);r.unlockedBalls=['echo'];ui.run=r;ui.startBall();
 for(const k of ids)if(screen.innerHTML.includes('assets/b_'+k+'.webp'))gotten.add(k);
}
assert.deepEqual([...gotten],['echo']);
for(let seed=0;seed<80;seed++){
 const r=C.newRun('forest',seed);delete r.unlockedBalls;ui.run=r;ui.startBall();
 assert(ids.every(k=>!screen.innerHTML.includes('assets/b_'+k+'.webp')));
}
console.log('OK starter snapshot gating and locked codex entries with requirement');
// Codex must not split small inventories into redundant headings, or list migrated bosses as elites.
const all=ui.dexTabs(), tab=n=>all.find(t=>t[0]===n)[1], flatten=x=>x.flatMap(g=>g[1]);
assert.equal(tab('カース').length,1);assert.equal(flatten(tab('カース')).length,Object.keys(D.CURSES).length);
assert.equal(tab('アーティファクト').filter(g=>g[0].startsWith('アイテム')).length,1);
assert.equal(tab('アーティファクト').find(g=>g[0]==='アイテム')[1].length,Object.keys(D.ITEMS).length);
const rare=tab('ボス').find(g=>g[0]==='稀少ボス（全コース）')[1];
assert.equal(rare.length,4);for(const q of D.BOSS_RARE){assert(rare.some(r=>r.k===q.img));assert(!flatten(tab('エリート')).some(r=>r.k===q.img));}
const allkeys=all.flatMap(t=>flatten(t[1])).map(r=>r.k);assert.equal(new Set(allkeys).size,allkeys.length);
console.log('OK flat curse/items groups, rare bosses listed exactly once with no codex ID duplication');
