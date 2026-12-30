'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../docs/core'),D=require('../docs/data'),source=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
const src=source.replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;").replace("return {pause, title, map,","return {balls,bag,ownedOrbs,card,courses,rift,charDisplay,pause,title,map,");
const noop=()=>{},mem=new Map(),els=new Map();
const el=()=>({innerHTML:'',hidden:false,scrollTop:0,classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,append:noop,querySelector:()=>null,querySelectorAll:()=>[]});
const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
const stub=()=>new Proxy({},{get:(o,k)=>o[k]||noop});
const ctx={D,C,localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},document:{body:{append:noop},getElementById,querySelectorAll:()=>[],addEventListener:noop,createElement:el},addEventListener:noop,matchMedia:()=>({matches:false}),location:{search:'?dev=1&debug'},SFX:stub(),MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{},setTimeout:noop,console};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(src,ctx);
const ui=ctx.__g.UI;
ui.courses();
assert.match(getElementById('screen').innerHTML,/<span class="course-word">オーバー<\/span><wbr><span class="course-word">ワールド<\/span>/);
const r=C.newRun('forest',7,true);r.balls=[C.mk('wave',2),C.mk('wave',3)];r.phase='map';ui.run=r;
const getParts=html=>({face:html.slice(0,html.indexOf('</button>')),detail:html.slice(html.indexOf('</button>'))});
let {face,detail}=getParts(ui.card({k:'art',a:'heart',r:1}));
assert(!face.includes('増加分回復'));assert.match(detail,/<button type="button" class="detail-trigger"[^>]*>詳細<\/button>/);assert.match(detail,/増加分回復/);assert(detail.includes('<template class="detail-content">'));
({face,detail}=getParts(ui.card({k:'up',i:0,n:1,r:0})));assert.match(face,/Lv2 → 3/);assert(!face.includes(D.BALLS.wave.desc));assert(detail.replace(/<br>/g,'').includes(D.BALLS.wave.desc));
const before=JSON.stringify(r);ui.balls(noop);let html=getElementById('modal').innerHTML;
assert.match(html,/玉を2つ選ぶ/);assert.match(html,/Lv2以上/);assert.match(html,/>合成の詳細<\/button>/);assert(!html.replace(/<template[\s\S]*?<\/template>/g,'').includes(D.BALLS.wave.desc));assert.equal(JSON.stringify(r),before);
ui.balls(noop,[0,1]);assert.match(getElementById('modal').innerHTML,/形Ⅱへ進化/);
getElementById('fu').onclick();html=getElementById('modal').innerHTML;
assert.match(html,/<p class="say"><b[^>]*>波・形Ⅱ Lv\d+<\/b><br>二連波を放つ<\/p>/);
assert.match(html,/<button type="button" class="detail-trigger"[^>]*>詳細<\/button>/);assert(html.replace(/<br>/g,'').includes(C.ballDesc(ui.run.balls[0])));assert.equal(C.formRank(ui.run.balls[0]),2);
console.log('OK actual card faces, folded explanations, compact fusion selection and successful rank evolution, natural course break.');

// The full name is preserved; only the inter-name delimiter is a permitted wrap.
const fullName=D.CHARS.find(c=>c.id==='neko').fullName;
const formatted=ui.charDisplay(D.CHARS.find(c=>c.id==='neko'));
assert.equal(formatted.replace(/<[^>]+>/g,''),fullName);
assert.deepEqual([...formatted.matchAll(/<span class="name-part">([^<]+)<\/span>/g)].map(m=>m[1]),fullName.split('・').map((q,i,a)=>q+(i<a.length-1?'・':'')));
assert.equal((formatted.match(/<wbr>/g)||[]).length,fullName.split('・').length-1);
const css=fs.readFileSync(require.resolve('../docs/style.css'),'utf8');
assert.match(css,/\.long-character-name \.name-part\{[^}]*white-space:nowrap/);
console.log('OK full name maintained and split only at middle dots; strict Japanese wrapping CSS.');

// New data may provide a longer explanation; old entries use desc unchanged.
const rainbow=D.BALLS.rainbow,priorDetail=rainbow.detail,priorDesc=rainbow.desc;
rainbow.desc='短い効果';rainbow.detail='詳しい効果の説明';
const sample=C.mk('rainbow',2);
assert.equal(C.ballDesc(sample),rainbow.detail);
assert.equal(C.colDesc('rainbow',sample),rainbow.cdetail||rainbow.cdesc||rainbow.detail);
const rainbowCard=getParts(ui.card({k:'ball',b:'rainbow',n:1,r:0}));
assert(rainbowCard.face.includes(rainbow.desc));
assert(!rainbowCard.face.includes(rainbow.detail));
assert(rainbowCard.detail.includes(rainbow.detail));
rainbow.desc=priorDesc;if(priorDetail===undefined)delete rainbow.detail;else rainbow.detail=priorDetail;
console.log('OK concise face, full explanation on demand, fallback for legacy entries.');

// A seven-orb list keeps full mechanics inert; no unrelated shape descriptions on its face.
r.balls=Array.from({length:7},(_,k)=>C.fused(C.mk('wave',3+k%2),C.mk('rainbow',3)));
const list=ui.ownedOrbs(), visible=list.replace(/<template[\s\S]*?<\/template>/g,'');
assert.equal((visible.match(/class="item owned-orb"/g)||[]).length,7);
assert.equal((visible.match(/class="detail-trigger"/g)||[]).length,7);
assert.equal((visible.match(/data-scroll-anchor="owned-orb:/g)||[]).length,7);
assert(!visible.includes(C.colDesc('rainbow',r.balls[0])));
assert(list.replace(/<br>/g,'').includes(C.colDesc('rainbow',r.balls[0])));
assert.match(css,/\.ball-wrap\{height:132px/);
assert.match(css,/\.fusion-mix\{[^}]*height:150px/);
console.log('OK seven owned orbs: concise faces, stable row anchors and full inert detail.');
