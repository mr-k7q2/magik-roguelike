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
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8').replace('window.Battle =','window.testFlow=flow;window.testShoot=shoot;window.testStep=stepEnemy;window.Battle ='),ctx);

(async()=>{
 assert(D.ACH.length>=100);assert.equal(new Set(D.ACH.map(a=>a.k)).size,D.ACH.length);for(const a of D.ACH){assert(fs.existsSync(path.join(base,'assets',a.img+'.webp')),a.img);assert(D.ACH_GROUPS[a.group]);}
 const old={c:{fuse:10,w_forest:1,h_forest:1},z:{ch_hoshi:1}};C.normalizeMeta(old);assert.deepEqual(old.perks.sort(),['fuse','w_forest']);assert.equal(C.permanent(old).crit,.04);assert(!old.perks.includes('h_forest'));assert(C.charUnlocked(old,'hoshi'));
 const meta={c:{}};C.normalizeMeta(meta);assert.equal(D.CHARS.filter(c=>C.charUnlocked(meta,c.id)).length,6);assert(!C.togglePerk(meta,'fuse'));C.count(meta,'fuse');assert(!C.permanent(meta).crit);C.togglePerk(meta,'fuse');
 const r=C.configureRun(C.newRun('forest',5),meta,true);assert.equal(r.perkSnapshot.crit,.02);const P=C.derive(r);C.togglePerk(meta,'fuse');assert.equal(C.derive(r).crit,P.crit);assert(!C.permanent(meta).crit);C.count(meta,'w_space');assert(C.charUnlocked(meta,'hoshi'));assert(!C.charUnlocked(meta,'luna'));C.count(meta,'w_mirror');assert(C.charUnlocked(meta,'luna'));C.count(meta,'clear3curse');assert(C.charUnlocked(meta,'curse'));
 const legacy=C.newRun('forest',5);C.toggleAsc(meta,'hp');assert(C.migrateRun(legacy,old,true));assert.deepEqual(legacy.ascension,[]);
 for(const a of D.ASCENSION)if(!meta.ascension.includes(a.id))C.toggleAsc(meta,a.id);assert.equal(meta.ascension.length,6);
 const mk=asc=>{const r=C.newRun('forest',5);r.balls=[C.mk('fire',1)];r.hp=70;r.ascension=asc;return r};
 async function measure(asc){const run=mk(asc);const Bt=ctx.Battle;await Bt.start({run,node:run.map.flat().find(n=>n.type==='battle'),P:C.derive(run),seed:7,set:{auto:false,soft:true},onEnd:noop});const B=Bt.B;B.manual=true;B.state='play';B.en=[];B.warn=[];B.eb=[];B.t=2;B.flow=ctx.testFlow(B.p.x,B.p.y);const e=Bt.addEnemy('rush',4,6);e.born=2;e.cd=20;const old=e.cd;ctx.testStep(e,.01);const cd=old-e.cd;ctx.testShoot(4,6,0,3,{dmg:9});const out=[e.hp,e.spd,B.dmg,B.total,B.eb[0].vx,cd];Bt.stop();return out;}
 const plain=await measure([]), all=await measure(meta.ascension);for(const [i,f] of [[0,1.25],[1,1.15],[2,1.2],[4,1.2],[5,1.2]])assert(Math.abs(all[i]/plain[i]-f)<1e-6,`${i}: ${all[i]/plain[i]}`);assert(all[3]>=plain[3]+1);
 const rr=mk(meta.ascension);rr.layer=3;rr.hard=true;rr.char='hoshi';rr.curses=['thorn','eye','heart'];const row=C.recordDamage({},C.ballStat(C.mk('fire',1)),600);const events=C.achievementBattle(rr,{win:true,boss:true,hp:8,combo:300,bombs:0,nodmg:true,dodges:10,weaponStats:{fire:row}});for(const k of ['boss_forest_3','bossno','no_bomb','combo100','combo200','combo300','dodge','closecall','wd_fire'])assert(events.some(q=>q[0]===k),k);for(const k of ['char_hoshi','charhard_hoshi','clear3curse','asc_level_6','asc_mod_damage'])assert(C.achievementClear(rr).some(q=>q[0]===k),k);
 // Exercise the cross-branch orb unlock bridge before the new data is cherry-picked.
 D.BALL_UNLOCKS={fire:'combo100'};const locked={c:{}};assert(!C.availableBalls({}).includes('fire'));assert(!C.unlockedBallIds(locked).includes('fire'));C.count(locked,'combo100');const newRun=C.configureRun(C.newRun('forest',6),locked,true);assert(C.availableBalls(newRun).includes('fire'));assert(!C.availableBalls({}).includes('fire'));delete D.BALL_UNLOCKS;
 const ui=fs.readFileSync(path.join(base,'ui.js'),'utf8'), ss=ui.slice(ui.indexOf("let achGroup="),ui.indexOf('function settings(){'));
 const uctx=vm.createContext({C,D,meta,set:{perm:true},scr:{scrollTop:0},page:x=>uctx.html=x,img:id=>'<img src="assets/'+id+'.webp">',title:noop,on:noop,$:()=>({}),saveMeta:noop});vm.runInContext(ss+';achievements();',uctx);assert(uctx.html.includes('装着する'));assert(uctx.html.includes('未達成'));assert(uctx.html.includes('アセンション'));vm.runInContext('ascension();',uctx);assert((uctx.html.match(/data-asc=/g)||[]).length===6);
 console.log('OK metadata: '+D.ACH.length+' real medals, old save, loadout snapshots, 6 ascension effects, unlock gates, events and rendered UI');
})().catch(e=>{console.error(e);process.exitCode=1;});
