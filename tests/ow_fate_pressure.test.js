'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},mock=new Proxy({},{get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'||k==='createPattern'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:20}):noop});
const els=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],getContext:()=>mock});
const document={body:el(),getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:el,querySelectorAll:()=>[],querySelector:()=>null,addEventListener:noop};
class Image{constructor(){this.width=256;this.height=256;}set src(s){assert(fs.existsSync(path.join(__dirname,'../docs',s.split('?')[0])));this.onload?.();}}
class Matrix{translate(){return this;}scale(){return this;}}
const ctx=vm.createContext({C,D,document,Image,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;
async function battle(co,L=3){
 const r=C.newRun(co,77);r.layer=L;r.room=L-1;r.map=C.makeMap(77,L,co);r.char='';r.balls=[C.mk('fire',3)];r.hp=C.derive(r).maxHp;
 await Bt.start({run:r,node:{type:'battle',r:2},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const b=Bt.B;b.manual=true;b.state='play';b.m=b.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===b.m.length-1?1:0));b.p.x=5.5;b.p.y=8.5;b.p.inv=0;b.en=[];b.warn=[];b.eb=[];b.wave=b.waves.length;b.wT=10000;return b;
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} vs ${b}`);
const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
(async()=>{
 let b=await battle('overworld');const P=Bt.PAT,pr=P.ow_prism_wide,E={x:5.5,y:5.5};assert.equal(pr.multi.length,5);assert(pr.w>=P.prism.w);assert.equal(P.prism.multi.length,3);
 // The displayed rays and live hit checks use a common angle array. Mid-gap safe, as is outside the fan.
 for(const a of pr.multi){b.p.x=E.x+Math.cos(a+Math.PI/2)*3;b.p.y=E.y+Math.sin(a+Math.PI/2)*3;b.hp=70;b.p.inv=0;pr.tick(E,{a:Math.PI/2});assert(b.hp<70,'all five visible beam rays hit');}
 for(const a of [-.84,-.28,.28,.84,1.6]){b.p.x=E.x+Math.cos(a+Math.PI/2)*3.2;b.p.y=E.y+Math.sin(a+Math.PI/2)*3.2;b.hp=70;b.p.inv=0;pr.tick(E,{a:Math.PI/2});assert.equal(b.hp,70,'safe gap or beyond fan');}
 // Swept rays remain governed by the same angle used by the live hit check.
 const sw={base:.2,w:pr.w,t:pr.w};pr.updateTell(E,sw);near(sw.a,-.22);sw.t+=pr.dur;pr.updateTell(E,sw);near(sw.a,.62);
 const nova=P.sp_ow_nova,na={gap:.2,w:nova.w,t:nova.w};b.eb=[];nova.tick(E,na);assert.equal(b.eb.length,27);for(const q of b.eb)assert(Math.abs(norm(Math.atan2(q.vy,q.vx)-na.gap))>.55,'every nova shot outside real warned safe lane');
 const th=P.ow_thread_cross,act={a:.2,w:th.w,t:th.w};b.eb=[];th.tick(E,act);assert.equal(b.eb.length,12);for(let i=0;i<12;i++)near(norm(Math.atan2(b.eb[i].vy,b.eb[i].vx)-act.a),th.multi[i]);act.t+=.51;th.tick(E,act);assert.equal(b.eb.length,24);for(let i=0;i<12;i++)near(norm(Math.atan2(b.eb[12+i].vy,b.eb[12+i].vx)-act.a),th.multi[i]+.15);act.t+=.5;th.tick(E,act);assert.equal(b.eb.length,36);for(let i=0;i<12;i++)near(norm(Math.atan2(b.eb[24+i].vy,b.eb[24+i].vx)-act.a),th.multi[i]+.3);assert(th.multi.every(m=>Math.abs(m)>=.18-1e-9),'center gap preview');
 b.eb=[];const fan=P.ow_warpfan,wa={a:.2};fan.end(E,wa);assert.equal(b.eb.length,11);for(let i=0;i<11;i++)near(norm(Math.atan2(b.eb[i].vy,b.eb[i].vx)-wa.a),fan.multi[i]);
 b.hz=[];P.ow_rain.tick(E,{w:P.ow_rain.w,t:P.ow_rain.w});assert.equal(b.hz[0].r,1.75);assert(b.hz[0].warn>=1.2);
 const vis=Bt.addEnemy('x:ouroboros',5.5,6);vis.act={k:'ow_prism_wide',a:Math.PI/2,w:1.25,t:.2};b.shLog={};Bt.draw();assert(b.shLog.warning_ray&&b.shLog.fx_clay_spark&&!b.shLog.fx_ebeam_sheet,'organic clay beam preview rendered, no beam-shaped warning');vis.act.t=vis.act.w+.1;b.shLog={};Bt.draw();assert(b.shLog.fx_ebeam_sheet,'live beam retains material art');
 vis.act={k:'ow_thread_cross',a:Math.PI/2,w:1,t:.2};b.shLog={};Bt.draw();assert(b.shLog.warning_ray&&b.shLog.fx_clay_spark&&!b.shLog.fx_ebeam_sheet,'organic projectile path rendered');
 Bt.stop();
 // Use actual normal-enemy stepping; the same visible fan offsets yield three real projectiles.
 b=await battle('overworld');let e=Bt.addEnemy('x:oubliette',5.5,4.5);e.born=3;e.cd=0;Bt.tick(1/30);assert.equal(e.rs.k,'tel');assert.equal(e.rs.multi.length,5);for(let i=0;i<3;i++)Bt.tick(1/30);assert.equal(e.tel.multi.length,5);const aim=e.tel.a;for(let i=0;i<28;i++)Bt.tick(1/30);assert(b.eb.length>=5);assert.equal(b.eb.filter(q=>q.home>0).length,1);Bt.stop();
 b=await battle('overworld');e=Bt.addEnemy('x:entropy',5.5,4.5);e.born=3;e.cd=0;Bt.tick(1/30);assert(b.hz.some(h=>h.r===1.6&&h.warn===1.2));Bt.stop();
 b=await battle('overworld');e=Bt.addEnemy('x:ouroboros',5.5,4.5);e.born=3;e.cd=0;Bt.tick(1/30);for(let i=0;i<30;i++)Bt.tick(1/30);assert.equal(b.eb.length,16);Bt.stop();
 // Late floor wake locks marks for a human-readable warning and leaves a reachable tile.
 b=await battle('overworld');e=Bt.addEnemy('x:oubliette',5.5,4.5);e.born=3;e.cd=100;b.owTerrainAt=1e9;b.t=4.6;b.p.x=5.5;b.p.y=8.5;Bt.tick(1/30);const marks=b.hz.filter(h=>h.r===1.45);assert(marks.length>=1);assert(marks.every(h=>h.warn>=1.2));assert([3,4,5,6,7,8].some(x=>[6,7,8,9,10,11].some(y=>Math.hypot(x+.5-b.p.x,y+.5-b.p.y)<=3&&marks.every(h=>Math.hypot(x+.5-h.x,y+.5-h.y)>h.r+.45))));Bt.stop();
 b=await battle('overworld',2);e=Bt.addEnemy('x:oubliette',5.5,4.5);e.born=3;e.cd=100;b.t=4.6;Bt.tick(1/30);assert(!b.hz.some(h=>h.r===1.45));Bt.stop();
 assert(D.BL.overworld[2].every(q=>q.pats.some(k=>k.startsWith('ow_'))));assert(D.BL.overworld[2].every(q=>q.sp.t.startsWith('ow_')));assert(D.ELITE_C.overworld.filter(q=>q.layer===3).every(q=>q.pats.some(k=>k.startsWith('ow_'))));assert(!D.BL.overworld.slice(0,2).flat().some(q=>q.pats.some(k=>k.startsWith('ow_'))));assert(!D.NORMAL_FINAL_BOSSES.overworld.pats.some(k=>k.startsWith('ow_')));assert(!D.HARD_FINAL_BOSSES.overworld.pats.some(k=>k.startsWith('ow_')));
 console.log('PASS Overworld L3 beams/real safe gaps + three visible staggered 12-shot fans + ordinary five shot and ring + wider warned hazards; floor 1/2/4 scope preserved');
})().catch(e=>{console.error(e);process.exitCode=1});
