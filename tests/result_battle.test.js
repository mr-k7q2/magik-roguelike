// node tests/result_battle.test.js — browser-free battle simulation (DOM/Canvas stubs, real Battle code)
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
(async()=>{
 const Bt=ctx.Battle,r=C.newRun('forest',5);r.balls=[C.mk('fire',2),C.mk('thunder',2)];r.bomb='firework';r.char='hoshi';r.hp=70;
 let ended; await Bt.start({run:r,node:r.map.flat().find(x=>x.type==='battle'),P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:x=>ended=x});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;
 const f=B.slots[0].s.stat,t=B.slots[1].s.stat,log=B.weaponStats;
 const add=(x,y,h)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=h;e.got=null;e.under=false;e.born=2;return e;};
 const e=add(4,6,50),q=add(4.8,6,40),r2=add(7,12,20),keeper=add(8,2,10000);
 Bt.hurt(e,10,{b:{s:{stat:f},vx:1,vy:0}});Bt.hurt(e,3,{dot:true,src:f});assert.equal(log[f.key].damage,13);assert.equal(log[f.key].dot,3);assert.equal(log[f.key].hits,1);
 Bt.hurt(r2,500,{src:t,sub:true});Bt.hurt(r2,500,{src:t,sub:true});assert.equal(log[t.key].damage,20);assert.equal(log[t.key].kills,1);
 Bt.hurt(keeper,15,{bomb:true,sub:true});const bkey=C.bombStat(B.P.bombT).key;assert.equal(log[bkey].damage,15);
 const before=log[t.key].damage,qhp=q.hp;
 Bt.strike({s:{...B.slots[1].s,chain:2,crit:0,poison:0,burn:0,boom:0,split:0},x:e.x,y:e.y,k:1,n:0,vx:1,vy:0,small:false,dv:0},e);
 assert(q.hp<qhp,'chain damaged adjacent enemy');assert(log[t.key].damage>before+(qhp-q.hp),'direct + chain attributed to same ball');
 // Max potency DoT source + seed/derivative inheritance, actual overkill cap and unrecorded dev forced kill.
 const mini=Bt.miniS(B.slots[0].s);assert.equal(mini.stat.key,f.key);
 const f0=log[f.key].damage;
 Bt.strike({s:{...B.slots[0].s,burn:10,chain:0,crit:0,split:0},x:keeper.x,y:keeper.y,k:1,n:0,vx:1,vy:0,small:false,dv:1},keeper);
 assert.equal(keeper.burnSrc.key,f.key);assert(log[f.key].damage>f0);
 const total=Object.values(log).reduce((a,q)=>a+q.damage,0);Bt.force(true);assert.equal(Object.values(log).reduce((a,q)=>a+q.damage,0),total);
 for(let i=0;i<160&&!ended;i++)Bt.tick(.05);
 assert(ended && ended.win,'finished actual fight');C.mergeFightStats(r,ended);assert.equal(r.weaponStats[t.key].damage,log[t.key].damage);
 // Render actual UI helper templates with known metadata; verify all images exist and no old sc_clear.
 const ui=fs.readFileSync(path.join(base,'ui.js'),'utf8'); const start=ui.indexOf('const statEsc ='),end=ui.indexOf('const medals =',start);
 const tc=vm.createContext({D,C,stat:JSON.parse(JSON.stringify(r)),rimg:(n,c='')=>'<img class="'+c+'" src="assets/'+n+'.webp">'});
 const html=vm.runInContext(ui.slice(start,end)+'\nweaponResults(stat)+victoryParty("hoshi")',tc);
 assert(html.includes('総ダメージ')&&html.includes('炎玉')&&html.includes('雷玉'));assert(!html.includes('sc_clear'));
 assert.equal((html.match(/class="party-member"/g)||[]).length,9);assert(html.includes('assets/hero_hoshi_cheer.webp'));
 for(const [,f] of html.matchAll(/src="assets\/([^"]+)"/g)) assert(fs.existsSync(path.join(base,'assets',f.split('?')[0])),f);
 console.log('OK: real Battle direct/DoT/chain/bomb/overkill, descendants, forced dev kill, persistence, result HTML and 10 cast sprites');
})().catch(e=>{console.error(e);process.exitCode=1;});
