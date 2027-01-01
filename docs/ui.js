'use strict';
// 画面（タイトル・マップ・報酬・お店など）と保存
const UI = (() => {
const $ = id => document.getElementById(id), scr = $('screen'), modal = $('modal'), url = n => D.assetUrl(n), rimg = (n, c = '') => `<img src="${url(n)}" alt=""${c ? ` class="${c}"` : ''}>`, img = (n, c = '') => { const ch = (run ? run.char : endCh) || ''; if (ch && /^hero(_(hurt|down|cheer|heal))?$/.test(n)) n = D.heroImg(ch,n.slice(4),run?(C.ionPower(run)?'power':'normal'):endIonMode); return rimg(n, c); }; /* 主人公の絵は、選んだキャラの絵に */
let endCh = '', endIonMode='power';
// 電波が弱くて絵が届かなかったときは、間をあけて取り直す（1・2・4・8秒後と、通信がもどったとき）
const again = im => { if (!im.isConnected) return; const s = im.getAttribute('src').replace(/([?&])r=\d+(?=&|$)/,'$1').replace(/[?&]$/,''); im.dataset.r = +(im.dataset.r || 0) + 1; im.src = `${s}${s.includes('?')?'&':'?'}r=${im.dataset.r}`; };
document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG' || !/^assets\//.test(im.getAttribute('src') || '')) return; im.dataset.bad = 1; const n = +(im.dataset.r || 0); if (n < 4) setTimeout(() => again(im), 1000 * 2 ** n); }, true);
document.addEventListener('load', e => { if (e.target.tagName === 'IMG') delete e.target.dataset.bad; }, true);
addEventListener('online', () => document.querySelectorAll('img[data-bad]').forEach(im => { im.dataset.r = 0; again(im); }));
// つぎの画面で使う絵を、先に1枚ずつ取っておく
const ahead = async () => { for (const n of ['bt_back', 'bt_home', 'bt_gear', 'bt_close', ...D.COURSES.slice(0, Math.max(1, C.opened(meta))).map(c => 'card_' + c.id), ...Object.keys(D.NODES).map(k => 'node_' + k)]) await new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = url(n); }); };
addEventListener('load', () => setTimeout(ahead, 600));
// ?dev=1 で開いたときだけ開発者モード。保存場所を丸ごと分けるので、ふつうのセーブには触らない
const DEV = /[?&]dev=1(&|$)/.test(location.search), KP = DEV ? 'mahoudama.dev.' : 'mahoudama.';
/* データ1は旧キーそのもの。移動・削除・コピー不要のため、以前のプレイヤーをそのまま継続できる。
   データ2/3だけ新しい名前空間を持つ。設定は全データ共通、DEVはすべて別領域。 */
const slotKey=(n,k)=>KP+(n===1?'':'slot'+n+'.')+k;
const rawRead=k=>{try{const raw=localStorage.getItem(k);return {ok:true,exists:raw!==null,value:raw===null?null:JSON.parse(raw)};}catch(e){return {ok:false,exists:true,value:null};}};
const slotNumber=n=>[1,2,3].includes(n)?n:1;
let outcomeStage=false,outcomeRecovery=null;
let practiceSession=null; // 図鑑の再戦。一切本編に記録しない。
let labSession=null; // 一切セーブしない、一時的な開発実験室
let activeSlot=slotNumber(rawRead(KP+'selectedSlot').value), slotReadIssue=false, slotLoading=true;
const slotWriteFailures=new Set();
const K={get run(){return slotKey(activeSlot,'run');},get meta(){return slotKey(activeSlot,'meta');},get last(){return slotKey(activeSlot,'lastPlayed');},set:KP+'set',selected:KP+'selectedSlot',dev:'mahoudama.dev.opt'};
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function savedRouteOK(r){
 // 旧版も同じ v1 の地図形式。欠けた地図や遷移先のない保存を、空データ扱いしない。
 if(!Array.isArray(r.map)||!r.map.length||r.map.some(row=>!Array.isArray(row)||!row.length||row.some(n=>!record(n)||typeof n.id!=='string'||!Array.isArray(n.next)||!Object.hasOwn(D.NODES,n.type))))return false;
 const ns=r.map.flat(),ids=new Set(ns.map(n=>n.id));
 if(ids.size!==ns.length||ns.some(n=>n.next.some(k=>!ids.has(k))))return false;
 if(!['start','node','map','reward','rewindRetry'].includes(r.phase))return false;
 if(r.pos!=null&&!ids.has(r.pos)||r.node!=null&&!ids.has(r.node))return false;
 if(['node','reward','rewindRetry'].includes(r.phase)&&!ids.has(r.node))return false;
 if(r.phase==='reward'){
   const w=r.reward,direct=record(w)&&w.directDescent===true&&w.boss===true&&r.hard===true&&r.course==='overworld'&&r.layer===3&&r.node==='boss';
   if(!record(w)||(!Array.isArray(w.cards)&&!direct))return false;
 }
 return true;
}
const outcomeCopy=v=>JSON.parse(JSON.stringify(v));
function persistOutcome(j){
 // 一つの記録に確定した実績と次の冒険状態を書く。2件目以降が失敗しても同じ内容を再適用できる。
 try{
  localStorage.setItem(slotKey(j.slot,'meta'),JSON.stringify({...j.meta,battleOutcome:{v:1,run:j.run}}));
  if(j.run===null)localStorage.removeItem(slotKey(j.slot,'run'));else localStorage.setItem(slotKey(j.slot,'run'),JSON.stringify(j.run));
  localStorage.setItem(slotKey(j.slot,'meta'),JSON.stringify(j.meta));
  return true;
 }catch(_){return false;}
}
function slotData(n){
 const rr=rawRead(slotKey(n,'run')),mm=rawRead(slotKey(n,'meta')),tt=rawRead(slotKey(n,'lastPlayed'));
 let r=rr.value,m=mm.value;
 let journal=null;
 // durable marker is authoritative even when prior run was not yet overwritten.
 if(mm.ok&&record(m)&&Object.hasOwn(m,'battleOutcome')){
   const q=m.battleOutcome;const clean={...m};delete clean.battleOutcome;
   if(!record(q)||q.v!==1||!Object.hasOwn(q,'run'))return {run:null,meta:null,last:null,bad:true};
   r=q.run;m=clean;journal={slot:n,run:r,meta:m};
 }
 // 壊れたJSON・異なる版・予期しない構造は空セーブと見なして上書きしない。
 const runOK=(rr.ok||!!journal)&&(r===null||(record(r)&&r.v===1&&!!C.course(r.course)&&Array.isArray(r.balls)&&Array.isArray(r.arts)&&Array.isArray(r.path)&&record(r.stats)&&savedRouteOK(r)));
 const metaOK=mm.ok&&(m===null||(record(m)&&(m.c===undefined||record(m.c))&&(!m.z||record(m.z))&&(!m.zn||Array.isArray(m.zn))));
 return {run:runOK?r:null,meta:metaOK&&m?m:null,last:tt.ok&&Number.isFinite(tt.value)&&tt.value>0?tt.value:null,bad:!runOK||!metaOK,journal:runOK&&metaOK?journal:null};
}
const read=(k,d)=>{const q=rawRead(k);return q.ok&&q.value!==null?q.value:d;};
function write(k,v){
 if(labSession||practiceSession)return false; // 実験・再戦中の保存経路を二重に遮断
 const data=k===K.run||k===K.meta;
 if(outcomeStage&&(data||k===K.last))return true;
 if(data&&(slotReadIssue||outcomeRecovery))return false;
 try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));slotWriteFailures.delete(k);return true;}
 catch(e){if(data){const first=!slotWriteFailures.has(k);slotWriteFailures.add(k);if(first&&!slotLoading){try{say('保存に失敗しました。データはそのままです。空き容量を確認してください。');}catch(_){}}}return false;}
}
const freshMeta=()=>DEV?{c:Object.fromEntries(D.COURSES.map(c=>['w_'+c.id,1])),tut:true}:{c:{},tut:false};
let run=null,meta=freshMeta(),set=Object.assign({auto:true,perm:true,hard:false,shake:true,sound:true,music:true,mvol:.6,soft:matchMedia('(prefers-reduced-motion:reduce)').matches},read(K.set,{}));
function loadSlot(q){
 slotLoading=true;slotReadIssue=q.bad;slotWriteFailures.clear();run=q.run;meta=Object.assign(freshMeta(),q.meta||{});
 outcomeRecovery=null;
 if(q.journal&&!persistOutcome(q.journal)){outcomeRecovery={journal:q.journal,after:()=>title()};slotLoading=false;return;}
 // 旧DEVセーブの c が新コースの初期開放を上書きしていた。通常セーブには影響させない。
 if(DEV&&!slotReadIssue){meta.c||={};for(const c of D.COURSES){const k='w_'+c.id;meta.c[k]=Math.max(1,Number(meta.c[k])||0);}}
 if(run?.char&&!(run.phase==='start'&&run.setupDraft)){meta.z||={};meta.z['ch_'+run.char]=1;}C.normalizeMeta(meta);
 // 読込不良なら元データを保存し直さない。正常な旧セーブだけ従来の移行処理を適用。
 if(!slotReadIssue){write(K.meta,meta);if(C.migrateRun(run,meta,set.perm))write(K.run,run);if(C.upgradeOmenRewards(run,C.permanent(meta,set.perm)))write(K.run,run);if(C.normalizeHexes(run))write(K.run,run);if(C.upgradeMap(run))write(K.run,run);if(C.normalizeIonBalls(run))write(K.run,run);}
}
loadSlot(slotData(activeSlot));
const slotHasPlay=(r,m)=>!!(r||m?.storyPending||m?.tut||Object.values(m?.c||{}).some(n=>Number(n)>0));
const touchSlot=()=>{if(!slotLoading&&!slotReadIssue&&slotHasPlay(run,meta))write(K.last,Date.now());};
const dev = Object.assign({form: true, recorded: true, god: true, pow: false, rar: -1, el: -1, bo: -1, dex: true, co: 'mirror', hard: false}, DEV ? read(K.dev, {}) : {god: false, dex: false}), saveDev = () => write(K.dev, dev);
const save = () => { C.normalizeIonBalls(run);if(!write(K.run,run))return false; touchSlot(); if (run&&!(run.phase==='start'&&run.setupDraft)) seen([...run.balls.flatMap(b => [C.dexKey(b), C.jackpotKey(b), C.formDexKey(b),...C.els(b).map(k=>'b_'+k)].filter(Boolean)), ...run.arts.map(a => 'art_' + a), ...(run.curses || []).map(c => 'cu_' + c), ...C.hexes(run).map(h=>'hx_'+h), ...(run.bomb ? ['bo_' + run.bomb] : [])]); return true; }, saveMeta = (touch=true) => {if(write(K.meta,meta)&&touch)touchSlot();}, perm = () => run?.perkSnapshot ?? C.permanent(meta, set.perm), P = () => C.derive(run, perm());
const luck = () => P().luck, R = salt => C.rng(C.hash(run.seed, run.node, salt));
// 図鑑に載ったもの（z）と、まだ図鑑で見ていないもの（zn）。meta と一緒に保存される
// BGMと効果音は、ゲームの中で一度鳴ったら図鑑で聴ける（開発者モードは全部）
const heard = k => { if(labSession||practiceSession)return; meta.snd = meta.snd || {}; if (!meta.snd[k]) { meta.snd[k] = 1; saveMeta(false); } }, canHear = k => (DEV && dev.dex) || !!(meta.snd || {})[k];
SFX.heard = k => heard('se_' + k); MUS.heard = (k,f=MUS.floor) => { const key='bgm_'+k, layered=!!MUS.titles?.[k]?.length; if(layered&&meta.snd?.[key]&&!Object.keys(meta.snd).some(q=>q.startsWith(key+'@')))heard(key+'@1'); heard(key); if(layered)heard(key+'@'+Math.max(1,f||1)); }; if (window.RAREBGM) RAREBGM.heard = k => heard('bgm_' + k); /* 低確率の強敵の専用曲も、聴いたら図鑑に */
function seen(keys){ if(labSession||practiceSession)return; meta.z = meta.z || {}; meta.zn = meta.zn || []; let n = 0; for (const k of keys) if (!meta.z[k]) { meta.z[k] = 1; meta.zn.push(k); n++; } if (n) saveMeta(false); }
function slotSeen(){ if(outcomeRecovery){slotLoading=false;return;} // 旧セーブの図鑑補完。新しいデータには以前のデータの進捗を混ぜない。
 for (const c of D.COURSES) if (!DEV && meta.c['w_' + c.id]) seen([`en_${c.id}_shot`, `en_${c.id}_rush`]);
 if (run&&!(run.phase==='start'&&run.setupDraft)) seen([...run.balls.flatMap(b=>[C.dexKey(b),C.jackpotKey(b),C.formDexKey(b),...C.els(b).map(k=>'b_'+k)].filter(Boolean)),...run.arts.map(a=>'art_'+a),...(run.curses||[]).map(c=>'cu_'+c),...C.hexes(run).map(h=>'hx_'+h),...(run.bomb?['bo_'+run.bomb]:[])]);
 slotLoading=false;
}
slotSeen();
SFX.on = set.sound !== false; SFX.vol(set.svol ?? .8); MUS.on = set.music !== false; MUS.vol(set.mvol ?? .6); ADAPT.setVol(set.mvol ?? .6); if (window.RAREBGM) RAREBGM.setVol(set.mvol ?? .6); ADAPT.on = !!(DEV && dev.adapt); MUS.form = !(DEV && dev.form === false); MUS.setRecorded?.(!DEV||dev.recorded!==false); /* 3層の長い形式の曲（開発版では、ふつうはこちら。開発メニューで前の曲に戻せる） */
let busy = false, nextArrival = false; FX.soft = !!set.soft;
// Screens are identified by the actual interaction, not by shared CSS classes/titles.
let screenKey=null,modalKey=null;
const roomKey=k=>[activeSlot,k,run?.seed,run?.course,run?.layer,run?.node].join(':');
const mapKey=()=>[activeSlot,run?.seed,run?.course,run?.layer,run?.pos,run?.path?.length].join(':');
const scrollAttrs=['data-scroll-anchor','data-id','data-k','data-ch','data-c','data-asc','data-perk','data-at','data-color','data-omen','data-d','data-s','data-e','id'];
const scrollSelector=scrollAttrs.map(k=>'['+k+']').join(',');
function scrollCandidates(root){
 return Array.from(root?.querySelectorAll?.(scrollSelector)||[]).flatMap(el=>{if(!el.getBoundingClientRect)return [];const k=scrollAttrs.find(k=>el.hasAttribute?.(k));return k?[{el,key:k+':'+el.getAttribute(k)}]:[];});
}
function scrollSnapshot(root){
 const top=Math.max(0,+root?.scrollTop||0),rect=root?.getBoundingClientRect?.();
 if(!rect||!top)return {top};
 const list=scrollCandidates(root),counts=new Map();let anchor=null;
 for(const q of list){
  const occurrence=counts.get(q.key)||0;counts.set(q.key,occurrence+1);
  const r=q.el.getBoundingClientRect();if(r.height<=0||r.bottom<=rect.top||r.top>=rect.bottom)continue;
  const offset=r.top-rect.top;
  if(!anchor||Math.abs(offset)<Math.abs(anchor.offset))anchor={key:q.key,occurrence,offset};
 }
 return {top,anchor};
}
function restoreScroll(root,snapshot){
 if(!root)return;
 const q=typeof snapshot==='number'?{top:snapshot}:snapshot||{top:0};
 const clamp=v=>{const max=Number.isFinite(root.scrollHeight)&&Number.isFinite(root.clientHeight)?Math.max(0,root.scrollHeight-root.clientHeight):Infinity;return Math.min(max,Math.max(0,+v||0));};
 root.scrollTop=clamp(q.top);
 if(q.anchor){const el=scrollCandidates(root).filter(x=>x.key===q.anchor.key)[q.anchor.occurrence]?.el,rect=root.getBoundingClientRect?.();if(el&&rect){const r=el.getBoundingClientRect();if(r.height>0)root.scrollTop=clamp(root.scrollTop+r.top-rect.top-q.anchor.offset);}}
}
const modalBox=()=>modal.querySelector?.('.box')||modal.firstChild||null;
function page(html, cls = 'page', key=null){
 const arrive=nextArrival,same=key!==null&&key===screenKey&&!arrive;
 const snap=same?scrollSnapshot(scr):null,nested=same?scrollSnapshot(scr.querySelector?.('.mapscroll')):null;
 if(typeof playPayoff==='function')playPayoff.cancel?.();
 FX.stop();busy=false;scr.classList.remove('busy','hard');nextArrival=false;screenKey=key;
 scr.innerHTML=`<div class="${cls}${arrive&&cls==='page'?(set.soft?' entry-arrive entry-soft':' entry-arrive'):''}">${html}</div>`;
 restoreScroll(scr,snap);if(same&&nested)restoreScroll(scr.querySelector?.('.mapscroll'),nested);return same;
}
function on(sel, f, root = document){ root.querySelectorAll(sel).forEach((e, i) => e.addEventListener('click', () => f(e, i))); }
function open(html,key=null,restore){
 const snap=restore??(key!==null&&key===modalKey&&!modal.hidden?scrollSnapshot(modalBox()):null);
 modal.innerHTML=`<div class="box">${html}</div>`;modal.hidden=false;modalKey=key;restoreScroll(modalBox(),snap);
}
function close(){ modal.hidden=true;modal.innerHTML='';modalKey=null; }
const head = (t, id = 'mClose') => `<div class="top"><h1>${t}</h1><button class="round" id="${id}" aria-label="閉じる">${img('bt_close')}</button></div>`;
function say(t){ const d = document.createElement('div'); d.className = 'say1'; d.textContent = t; $('toasts').append(d); setTimeout(() => d.remove(), 2000); }
// 実績。got に残しておき、クリア・ゲームオーバー画面でまとめて見せる（quiet のときは上からの知らせは出さない）
function ach(k, n = 1, quiet){ if(labSession||practiceSession)return; const r = C.count(meta, k, n); saveMeta(); if (!r) return; if (run) (run.got = run.got || []).push([k, r.tier, r.before]); if (!quiet) toast(r); }
function toast(r){ SFX.play('ach'); const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `${img('ui_ach')}${img(r.a.img,'tm')}<div><b>${r.a.name} ${'★'.repeat(r.tier)}</b>${r.a.t(r.a.per * r.tier)}・次の冒険から装着可能${C.rewardUnlocks(r.a.k,r.before??r.tier-1,r.tier).map(q=>'<br>'+q.kind+'解放：'+q.name).join('')}</div>`; toastQ.push(d); if (toastQ.length === 1) nextToast(); }
const toastQ = []; let toastSlotEpoch=0; function nextToast(){ const epoch=toastSlotEpoch,d = toastQ[0]; if (!d) return; $('toasts').append(d); setTimeout(() => { if (epoch===toastSlotEpoch&&d.isConnected) FX.burst(innerWidth / 2 - 90, 62, {n: 14, v: 260}); }, 260); setTimeout(() => { d.remove(); if(epoch===toastSlotEpoch){toastQ.shift();nextToast();} }, 2200); } // 1枚ずつ順に出す
// カードを選んだ: 中身はもう保存ずみ。弾けて、行き先へ吸い込まれてから次へ（約0.45秒）
function pick(el, r, go){
  if (set.instant) return go(); if (busy) return; busy = true; FX.stop(); scr.classList.add('busy'); const [x, y] = FX.mid(el), to = $('bb') || scr.querySelector('[data-bag]'), [tx, ty] = to ? FX.mid(to) : [innerWidth / 2, innerHeight + 60];
  el.style.setProperty('--tx', tx - x + 'px'); el.style.setProperty('--ty', Math.max(-y - 40, Math.min(innerHeight + 40 - y, ty - y)) + 'px'); el.classList.add('took'); (el.closest?.('.cards')||el.parentNode).querySelectorAll('.card').forEach(c => c !== el && c.classList.add('lost')); FX.burst(x, y, {n: 16 + r * 14, c: FX.RC[r], v: 360 + r * 90}); FX.ring(x, y, FX.RC[r][0], 150 + r * 40); if (r > 1) FX.flash(r === 4 ? '#1a2408' : r > 2 ? '#fff0b0' : '#e0b8ff', r > 2 ? .5 : .25, .25);
  setTimeout(() => { FX.burst(Math.max(20, Math.min(innerWidth - 20, tx)), Math.max(20, Math.min(innerHeight - 20, ty)), {n: 10, c: FX.RC[r], v: 220, s: 6}); go(); }, FX.soft ? 240 : 450);
}
// カードを順に登場させる
const deal = (rs, from = 120) => { scr.querySelectorAll('.cards .card').forEach((e, i) => { const t = from + i * 130; e.classList.add('in', 'r' + rs[i]); e.style.setProperty('--d', t + 'ms'); FX.at(t + 190, () => { FX.reveal(e.querySelector('.frame') || e, rs[i]); SFX.play('reveal', {n: i + rs[i]}); if (rs[i] >= 3 && ADAPT.on) ADAPT.se('rare_reward', {duck: 1.5}); }); }); };
addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled) { if(DEV&&(b.id==='labEntry'||b.id==='devLab'))return; if (b.classList.contains('card')) SFX.play('pick', {n: +((b.className.match(/\br(\d)\b/) || [])[1] || 0)}); else if (!b.closest('#cv')) SFX.play('click'); b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing'); } });

// ---------- タイトル ----------
let titleSeen = false, gateGo = false;
/* タイトルの6人は3つの組で待つ（RIT.GROUPS）。組ごとに1枚の絵で、足（下のまん中）を段の上に置く。
   大きさは段の奥行きで決まる（原画1画素あたり k px）。同じ段なら原画どうしの体格の比がそのまま出る */
function castOn(ft){const box=$('cast');if(!box||!window.RIT)return;const all=[...box.children], art=box.parentNode,menu=art.parentNode.querySelector('.menu');
  let last='',observer,iv;
  const cleanup=()=>{removeEventListener('resize',lay);observer?.disconnect();if(iv)clearInterval(iv);};
  const lay=()=>{if(!box.isConnected){cleanup();return;}if(RIT.state.go)return;
    const r=box.getBoundingClientRect();if(!r.width||!r.height)return;
    // ボタン自身は押下アニメーションで上下する。最上段ボタンの不安定な
    // clientRectではなく、静止しているmenuの箱とpaddingから表示領域を求める。
    const mr=menu?.getBoundingClientRect(), ms=menu?getComputedStyle(menu):null;
    const floor=mr?(mr.top+(parseFloat(ms.paddingTop)||0)-r.top-8)/r.height:1;
    const left=mr?(mr.left+(parseFloat(ms.paddingLeft)||0)-r.left)/r.width:0;
    const key=[r.width,r.height,floor,left].map(v=>v.toFixed(5)).join('/');
    if(key===last&&!all.some(el=>el.dataset.titleRelayout))return;last=key;RIT.setFloor(floor,left);const G=RIT.geometry(r.width,r.height);
    // 背景・鏡・足アンカーを同じ測定からこのフレームで更新。
    art.style.setProperty('--ground-fit',G.groundFit);
    all.forEach((el,i)=>{const q=RIT.GROUPS.find(x=>x.id===el.dataset.g),[x,y,k]=G.groups[q.id];
      delete el.dataset.titleRelayout;el.style.left=x*r.width+'px';el.style.top=y*r.height+'px';el.style.width=q.size[0]*k+'px';el.style.height=q.size[1]*k+'px';el.style.zIndex=String(10+Math.round(y*100));el.style.setProperty('--dl',(i*.05+(ft?.30:0))+'s');el.classList.add('on');
      if(el._wind){el._wind.reset();el._wind.step(performance.now()/1000);}
    });
    art.style.setProperty('--mx',G.c[0]+'px');art.style.setProperty('--my',G.c[1]+'px');
    const m=art.querySelector('.cgate');if(m)Object.assign(m.style,{left:G.gate[0]+'px',top:G.gate[1]+'px',width:G.gw+'px'});
    const sw=art.querySelector('.cswirl');if(sw)Object.assign(sw.style,{left:G.c[0]+'px',top:G.c[1]+'px',width:G.gh*3.4+'px',height:G.gh*3.4+'px'});const h=art.querySelector('.choly');Object.assign(h.style,{left:G.c[0]+'px',top:G.c[1]+'px',width:G.gh*2.6+'px',height:G.gh*2.6+'px'});
  };lay();all.forEach(el=>RIT.prepare(el,RIT.GROUPS.find(q=>q.id===el.dataset.g)));
  // CSSの安全領域・メニューの折返し変更はwindow.resizeが無くても検出。
  if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(lay);observer.observe(box);if(menu)observer.observe(menu);}
  addEventListener('resize',lay);iv=setInterval(()=>{if(!box.isConnected)cleanup();},1000);
}
/* 開いた瞬間はブラウザの決まりで音が出せない。音が止められているときだけ、最初に「タップしてはじめる」を出し、さわったら曲と入りの演出をはじめる */
function tapGate(ft, go){ const a = window.SFX && SFX.ctx ? SFX.ctx() : null; if (!ft || !SFX.on || !a || a.state === 'running') { go(); return; }
  const el = document.createElement('button'); el.id = 'tap'; el.className = 'tapstart'; el.innerHTML = '<b>タップして開始</b>'; $('screen').appendChild(el);
  el.onclick = () => { el.remove(); MUS.play('title'); go(); }; }
function primeEntry(){ const names = ['bt_back','bt_home','card_forest','ui_clear','ic_trophy', ...D.COURSES.slice(0,C.opened(meta)).map(c=>'card_'+c.id)];
  if (!meta.tut) names.push('tu_move','tu_fire','tu_wall','tu_fuse','tu_map','tu_item');
  if (run) names.push(...Object.keys(D.NODES).map(k=>'node_'+k), D.heroImg(run.char||'','',C.ionPower(run)?'power':'normal'));
  for (const n of new Set(names)) { const im = new Image(); im.src=url(n); if (im.decode) im.decode().catch(()=>{}); }
}
function slotDate(t){return t?new Date(t).toLocaleString('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'未記録';}
function slotRow(n){
 const q=slotData(n),current=n===activeSlot, r=current?run:q.run, m=current?meta:(q.meta||{}), bad=current?slotReadIssue:q.bad, played=slotHasPlay(r,m);
 const cc=D.COURSES.filter(c=>Number(m.c?.['w_'+c.id])>0).length, medals=D.ACH.filter(a=>(m.c?.[a.k]||0)>=a.need[0]).length, c=r?C.course(r.course):null;
 const state=bad?'読込エラー':r?'冒険中':m.storyPending?'結果確認待ち':played?'冒険なし':'未使用';
 const last=q.last?slotDate(q.last):played?'未記録':'—';
 return `<button class="save-slot${current?' current':''}" data-slot="${n}" aria-pressed="${current}" ${bad&&!current?'disabled':''}><div class="save-slot-head"><b>データ ${n}</b><small>${current?'選択中':'切り替え'}</small></div><strong class="save-slot-state">${state}</strong>${bad?'<small>読み込めません。元のデータは保持されています。</small>':played?`<span>${c?c.name+'・第'+(r.layer||1)+'層 / HP '+Math.max(0,Math.round(r.hp||0))+' / '+r.path.length+'マス目':'コースクリア '+cc+'/'+D.COURSES.length}</span><small>クリア ${cc}/${D.COURSES.length}　実績 ${medals}/${D.ACH.length}</small>`:'<span>新しいデータで始める</span>'}<small class="save-slot-date">最終更新：${last}</small></button>`;
}
function slotsMenu(message=''){
 if(gateGo||Battle.active)return;
 open(`${head(DEV?'開発者 セーブデータ':'セーブデータ')}<p class="save-slot-help">冒険・実績・図鑑・解放状況はデータごとに保存。設定は共通。</p>${message?'<p class="save-slot-error" role="alert">'+message+'</p>':''}<div class="save-slot-list">${[1,2,3].map(slotRow).join('')}</div><button class="btn" id="slotClose">戻る</button>`, "slots");
 $('mClose').onclick=$('slotClose').onclick=close;on('#modal [data-slot]:not(:disabled)',e=>switchSlot(+e.dataset.slot));
}
function ensureSlotWritable(){
 if(slotReadIssue)return false;
 if(!slotWriteFailures.size)return true;
 if(write(K.run,run)&&write(K.meta,meta))return true;
 say('セーブできないため冒険を開始できません。空き容量を確認してください。');return false;
}
function switchSlot(n){
 if(outcomeRecovery||gateGo||Battle.active||![1,2,3].includes(n))return false;
 if(n===activeSlot){close();return true;}
 const q=slotData(n);
 if(q.bad){slotsMenu('このデータは読み込めません。元のデータは上書きしていません。');return false;}
 // 直前の保存で失敗した場合にもここで再試行。成功しないまま冒険を切り替えない。
 if(!slotReadIssue&&(!write(K.run,run)||!write(K.meta,meta))){slotsMenu('保存できません。空き容量を確認して、もう一度お試しください。');return false;}
 if(!write(K.selected,n)){slotsMenu('切り替えを記録できません。現在のデータを保持しました。');return false;}
 MUS.stop();if(window.RAREBGM)RAREBGM.stop();ADAPT.stop();FX.stop();
 toastSlotEpoch++;toastQ.length=0;const to=$('toasts');if(to)to.innerHTML='';
 activeSlot=n;endCh='';endIonMode='power';nextArrival=false;achGroup='all';achStatus='all';loadSlot(q);slotSeen();close();title();return true;
}
// Preview is temporary. In particular, cancel an asynchronous rare track even if it has
// not finished decoding; otherwise it can replace the title soundtrack after navigation.
function restoreTitleAudio(){ if(window.RAREBGM)RAREBGM.stop(); MUS.on=set.music!==false; MUS.floor=1; MUS.heat?.(0); MUS.pace?.(1); }
function title(){ restoreTitleAudio(); if(outcomeRecovery)return outcomeSaveScreen();if(!labSession&&!slotReadIssue&&(resumeRewind()||resumeStoryClear()))return; MUS.play('title');
  const ft = !titleSeen; titleSeen = true; /* 起動して1回目だけ濃い演出。2回目からは短く */
  page(`<div class="art"><div class="cworld" aria-hidden="true"><picture class="rbg"><source media="(orientation:portrait)" srcset="${url(RIT.INTEGRATED_RIFT?'ground_bg_nevra_tall':'ground_bg_tall')}">${rimg(RIT.INTEGRATED_RIFT?'ground_bg_nevra_wide':'ground_bg_wide')}</picture>${RIT.INTEGRATED_RIFT?'<div class="clay-storm">':''}<img class="ccloud ccloud-dark" src="${url('title_c_clouddark')}" alt=""><img class="ccloud ccloud-light" src="${url('title_c_cloudlight')}" alt="">${['far','mid'].map(k=>`<div class="cband cb-${k}">${Array(8).fill(`<img src="${url(k==='far'?'title_c_cloudlight':'title_c_clouddark')}" alt="">`).join('')}</div>`).join('')}${RIT.INTEGRATED_RIFT?'</div>':''}${RIT.INTEGRATED_RIFT?'':`<img class="cgate" src="${url(RIT.TITLE_GATE||RIT.MIRROR)}" alt="">`}<img class="crock cr1" src="${url('title_c_rock1')}" alt=""><img class="crock cr2" src="${url('title_c_rock2')}" alt=""><img class="crock cr3" src="${url('title_c_rock3')}" alt=""></div><canvas id="rfx" aria-hidden="true"></canvas><div class="cast" id="cast">${RIT.GROUPS.map(q => `<span data-g="${q.id}" data-pose="${q.wait}" data-members="${q.members.join(',')}" data-n="${q.members.length}"${q.lift ? ` data-lift="${RIT.asset(q.lift)}"` : ''} data-leap="${RIT.asset(q.leap)}"><img src="${RIT.asset(q.wait)}" alt="" width="${q.size[0]}" height="${q.size[1]}" fetchpriority="high" decoding="async"></span>`).join('')}</div><div class="cmist" aria-hidden="true"><div class="cswirl">${[0,1].map(()=>`<i>${Array(3).fill(`<img src="${url('title_c_clouddark')}" alt="">`).join('')}</i>`).join('')}</div></div><div class="clight" aria-hidden="true"><div class="choly"></div></div><canvas id="rfg" aria-hidden="true"></canvas><img class="cfront" aria-hidden="true" src="${url('title_c_front')}" alt=""><div class="sky"><h1 class="logo logoF"><img src="${url('little-hexes-logo-clay-v9')}" alt="リトルヘックス LITTLE HEXES" width="1512" height="1040"></h1></div></div><div class="menu"><div class="go">
    ${run ? `<button class="btn main" id="go" ${slotReadIssue?'disabled':''}>続きから<small>${C.course(run.course).name}${run.hard ? '（高難易度）' : ''}　${run.path.length}マス目　HP ${run.hp}</small></button><button class="btn" id="nw" ${slotReadIssue?'disabled':''}>新しく始める</button>` : `<button class="btn main" id="nw" ${slotReadIssue?'disabled':''}>はじめる</button>`}</div>
    <div class="row"><button class="btn" id="zu">図鑑${(meta.zn || []).length ? '<i class="dot"></i>' : ''}</button><button class="btn" id="ac">実績</button><button class="btn" id="se">設定</button><button class="btn" id="tu">遊び方</button></div>${DEV?'<button class="btn lab-title-btn" id="labEntry">実験室（DEV）</button>':''}<div class="title-save-footer"><button type="button" class="save-select" id="saveSelect" aria-label="セーブデータを選択">セーブデータ ${activeSlot} <span aria-hidden="true">▾</span></button><span class="ver">v${D.VERSION}${DEV?'　DEV':''}</span></div>${slotReadIssue?'<p class="save-slot-error" role="alert">選択中のデータを読み込めません。別のセーブを選んでください。</p>':slotWriteFailures.size?'<p class="save-slot-error" role="alert">セーブの書き込みに失敗しました。空き容量を確認してください。</p>':''}</div>`, 'title rit scene-c scene-ground' + (RIT.INTEGRATED_RIFT?' title-nevra-rift title-nevra-integrated':RIT.TITLE_GATE==='title_nevra_gate'?' title-nevra-rift':'') + (ft ? ' ft' : '') + (set.soft ? ' c-soft' : ''));
  if (window.RIT) { const o = {first: ft, soft: set.soft, fg: $('rfg')}; RIT.start($('rfx'), o); castOn(ft); tapGate(ft, () => RIT.start($('rfx'), o)); }
  const gate = f => () => { if (gateGo) return; gateGo = true; scr.classList.add('busy'); primeEntry();
    const done = () => { nextArrival = true; try { f(); } finally { gateGo = false; nextArrival = false; scr.classList.remove('busy'); } };
    if (window.RIT) RIT.enter(done); else {SFX.play('gate');done();} }; /* 3組（6人）がネヴラ界への空の裂け目を越えてから次へ。 */
  if (run) $('go').onclick = () => {if(ensureSlotWritable())gate(resume)();}; $('saveSelect').onclick=()=>slotsMenu(); $('nw').onclick = () => { if(!ensureSlotWritable())return;if (run) confirmBox('現在の冒険を終了して、新しい冒険を始めますか？', 'はじめる', gate(courses)); else if (!meta.tut) gate(() => { courses(); tutorial(); })(); else gate(courses)(); };
  if(DEV&&$('labEntry'))$('labEntry').onclick=labEnter;
  $('zu').onclick = () => dex(0); $('ac').onclick = achievements; $('se').onclick = settings; $('tu').onclick = () => tutorial();
}
function confirmBox(t, yes, f){ open(`${head('確認')}<p class="say">${t}</p><div class="row grow"><button class="btn" id="no">やめる</button><button class="btn main" id="yes">${yes}</button></div>`); $('mClose').onclick = $('no').onclick = close; $('yes').onclick = () => { close(); f(); }; }
// カードの演出中に再読込すると、受け取った報酬は保存済みだが層の移動だけが残る。
const pendingDescent=r=>r?.phase==='map'&&r.pos==='boss'&&r.path?.at(-1)==='boss'&&r.layer<C.finalLayer(r);
function resume(){ if(resumeRewind())return;if(C.heroBlessingPending(run))return heroBlessingResume(); if(pendingDescent(run))return deeper(); if(run.phase==='node'&&(C.rareGateSelection(run,meta)||C.rareGateOptions(run,run.node,meta).length))return room(); if (run.phase === 'start') return run.setupAtCourse?courses(true):Object.hasOwn(run,'char')?startBall():charPick(); if (run.phase === 'reward') return reward(true); if (run.phase === 'node' && !['battle', 'elite', 'boss'].includes(C.node(run, run.node).type)) return room(); map(); }
function courses(reuseDraft=false){
  const n = C.opened(meta), ho = C.hardOpen(meta), hard = ho && set.hard, ultimate=hard&&n===D.COURSES.length&&C.ascPts(C.ascSelection(meta,DEV))>=30;
  page(`<div class="top"><h1>コース選択</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>${ho ? `<div class="diff"><div class="seg"><button data-h="0" aria-pressed="${!hard}">通常</button><button data-h="1" aria-pressed="${hard}">高難易度</button></div><p>${hard ? '敵が強くなり、数も増える<br>玉のレベル上限 Lv10（Lv7以降は範囲も成長）<br>金貨1.5倍・レア出現率アップ・<b>高難易度限定「ヘックス」出現</b><br>カースも出現' : '通常'}</p></div>` : ''}${hard?`<section class="asc-course-hard" aria-label="追加の試練"><button class="btn asc-launch" id="ascOpen">アセンション ${C.ascPts(C.ascSelection(meta,DEV))}pt<small>目標 ${C.ascGoal(meta)||'全達成'}${C.ascGoal(meta)?'pt':''}</small></button>${ultimate?'<p class="ultimate-warning"><b>終極試練</b><br>オーバーワールド・高難易度・30ptは最上位の挑戦。後半の精鋭とボスに相転移防壁が加わり、第3層の攻撃と空間変化が激化します。連続被弾で裂傷が重なります（5秒無傷・ジャスト回避で解除）。戦闘中に飲む回復の薬の効果は半分。</p>':''}</section>`:''}<div class="courses">${D.COURSES.slice(0, Math.max(6, n+1)).map((c, i) => i < n ? `<button class="course ${c.id}" data-c="${c.id}">${img('card_' + c.id, 'c')}${ultimate&&c.id==='overworld'?'<span class="ultimate-badge">終極試練</span>':''}<span class="lab"><b>${c.id==='overworld'?'<span class="course-word">オーバー</span><wbr><span class="course-word">ワールド</span>':c.name}</b><span>難易度 ${c.id==='mirror'?(hard?15:8):c.id==='overworld'?(hard?20:10):(hard?c.lv+6:c.lv)}</span></span>${meta.c[(hard ? 'h_' : 'w_') + c.id] ? img('ic_trophy', 'win') : ''}</button>` : `<button class="course lock" disabled aria-label="未解放のコース">${img('card_' + D.COURSES[0].id, 'c')}<span class="q">？</span><span class="lab"><b>？</b>${i === n ? `<span>${D.COURSES[i - 1].name}クリアで解放</span>` : ''}</span></button>`).join('')}</div>`, 'page', "courses");
  scr.classList.toggle('hard', hard); on('.diff .seg button', e => { const h = e.dataset.h === '1'; if (h === hard) return; set.hard = h; write(K.set, set); courses(reuseDraft); if (h) { FX.flash('#3a0a14', .5, .35); FX.quake(); } });
  $('bk').onclick = title; if(hard) $('ascOpen').onclick=()=>{const pos=scrollSnapshot(scr);ascension(()=>{courses(reuseDraft);restoreScroll(scr,pos);},true);}; on('.course:not(.lock)', e => { if(!ensureSlotWritable())return;const prior=run,returning=reuseDraft&&prior?.phase==='start'&&prior.setupAtCourse===true;
   const same=returning&&prior.course===e.dataset.c&&!!prior.hard===!!hard&&JSON.stringify(prior.ascension||[])===JSON.stringify(hard?C.ascSelection(meta,DEV):[]);
   if(same){run=outcomeCopy(prior);delete run.setupAtCourse;}
   else{
    run=C.newRun(e.dataset.c,returning?prior.seed:(Math.random()*2**31)|0,hard);C.configureRun(run,meta,set.perm,DEV);
    if(DEV){run.unlockedOmens=Object.keys(D.OMENS);run.devOmen=dev.omen||'';}
    run.gold+=perm().gold0||0;C.prepareAscRun(run);run.hp=P().maxHp;
   }
   run.setupDraft=true;if(!save()){run=prior;say('新しい冒険は保存できませんでした。以前のデータは保持しています。');return;}nextArrival=true;charPick(); });
}
// Setup navigation is a small bounded undo stack. A checkpoint is the
// complete pre-choice run, without recursively embedding its own history.
// It includes gifts, HP, the deterministic offer seed and provisional Hex.
const setupHeader=(titleText)=>`<div class="top setup-top"><h1>${titleText}</h1><div class="setup-nav"><button class="round" id="setupBack" aria-label="前の選択に戻る">${img('bt_back')}</button><button class="round" id="bk" aria-label="タイトルへ">${img('bt_home')}</button></div></div>`;
function rememberSetup(prior,step){
 if(run.phase!=='start'){delete run.setupHistory;delete run.setupAtCourse;delete run.setupDraft;return;}
 const before=outcomeCopy(prior);delete before.setupHistory;delete before.setupAtCourse;
 run.setupDraft=true;run.setupHistory=[...(Array.isArray(prior.setupHistory)?prior.setupHistory:[]),{step,before}].slice(-6);
}
function setupDiscoveries(){
 if(run?.phase!=='map')return;
 seen(['ch_'+(run.char||'hero'),...C.activeOmens(run).map(x=>'omen_'+x)]);
}
function setupCourseBack(){
 if(busy||!run||run.phase!=='start')return;
 const prior=run;run=outcomeCopy(prior);run.setupAtCourse=true;run.setupDraft=true;
 if(!save()){run=prior;return;} courses(true);
}
function resetLegacySetup(prior){
 // Pre-feature saves have no exact inverse for one-time gifts. The run is
 // still at departure, so safely return to a clean character selection in
 // the same deterministic course while preserving its original unlock/asc
 // snapshots. Never approximate by subtracting rewards from an old save.
 const r=C.newRun(prior.course,prior.seed,!!prior.hard);
 const keys=['perkSnapshot','perkIds','ascension','unlockedBalls','unlockedOmens','unlockedArtifacts','omenLimit','riftEligible','riftMobEligible','abyssEnabled','rareGateMirrorCleared','devOmen'];
 for(const k of keys)if(Object.hasOwn(prior,k)&&prior[k]!==undefined)r[k]=outcomeCopy(prior[k]);
 r.gold+=(r.perkSnapshot||{}).gold0||0;C.prepareAscRun(r);r.hp=C.derive(r,r.perkSnapshot||{}).maxHp;r.setupDraft=true;
 return r;
}
function setupUndo(){
 if(busy||!run||run.phase!=='start')return;
 const prior=run,hist=Array.isArray(prior.setupHistory)?prior.setupHistory:[],last=hist.at(-1),before=last?.before;
 const valid=record(before)&&before.v===prior.v&&before.phase==='start'&&before.seed===prior.seed&&before.course===prior.course&&!!before.hard===!!prior.hard&&Array.isArray(before.balls)&&Array.isArray(before.arts)&&record(before.stats)&&savedRouteOK(before);
 if(valid){run=outcomeCopy(before);run.setupDraft=true;if(hist.length>1)run.setupHistory=hist.slice(0,-1);}
 else run=resetLegacySetup(prior);
 if(!save()){run=prior;return;} resume();
}

/* キャラ選択（2026-12-27。能力は仮で、最初の玉の選択肢にその子の玉が必ず入るだけ） */
const ionNormalText='追加属性ごとに威力 +8%（最大24%）';
const charDisplay=(c,mode='power')=>c.id==='ion'?`<span class="outer-glyph" aria-label="イオン">${mode==='normal'?D.ION_YOUNG_GLYPHS:D.ION_GLYPHS}</span><span class="name-reading">${mode==='normal'?'幼少期のイオン':'イオン'}</span>`:c.fullName?`<span class="long-character-name">${c.fullName.split('・').map((part,i,a)=>`<span class="name-part">${part}${i<a.length-1?'・':''}</span>`).join('<wbr>')}</span>`:D.CHAR_SPELLS[c.id]&&window.CHANT?`<span class="nev true-character-name" aria-label="${c.name}">${CHANT.NEVRA.enc(D.CHAR_SPELLS[c.id].text)}</span><span class="name-reading">${c.name}</span>`:c.name;
const fullCharName=c=>'';
const spellMark=id=>D.CHAR_SPELLS[id]&&window.CHANT?`<span class="nev char-spell" aria-label="${D.CHAR_SPELLS[id].text}">${CHANT.NEVRA.enc(D.CHAR_SPELLS[id].text)}</span>`:'';
const affinityName=k=>D.BALLS[k]?.name||k;
const affinityTiers=[['superGood','超得意'],['good','得意'],['poor','苦手'],['superPoor','超苦手']];
const affinityRate=r=>((r>=1?'+':'')+Math.round((r-1)*100)+'%');
const affinityNumber=r=>Number((r*100).toFixed(3))+'%';
function charAffinityText(id,mode='power'){
 const a=C.characterAffinity(id,mode);if(!a)return '';
 return '<div class="affinity-detail"><h3 class="ih">武器相性</h3>'+affinityTiers.filter(([k])=>[].concat(a[k]||[]).length).map(([k,label])=>`<div class="affinity-row ${D.AFFINITY_RATES[k]>1?'affinity-good':'affinity-poor'}"><b>${label} ${affinityRate(D.AFFINITY_RATES[k])}</b><span>${[].concat(a[k]).map(el=>`<span class="affinity-chip">${img('b_'+el)}${affinityName(el)}</span>`).join('')}</span></div>`).join('')+(a.superPoor==null&&!a.poor.length?'<div class="affinity-row affinity-neutral"><b>苦手なし</b></div>':'')+'<small>その他の武器は100%。合成と進化では、含まれる属性の倍率がすべて掛け合わされます。同じ属性は1回だけ。例：125% × 110% = 137.5%。独立した爆弾・キャラ特性・月の小玉には適用されません。</small></div>';
}
function charAffinitySummary(id,mode){
 const a=C.characterAffinity(id,mode);return a?`<small class="char-affinity-summary"><span>超得意：${affinityName(a.superGood)}</span><span>${a.superPoor?'超苦手：'+affinityName(a.superPoor):'苦手なし'}</span></small>`:'';
}
function activeOrbAffinity(b){return run&&b?C.weaponAffinity(b,run.char||'',C.ionPower(run)?'power':'normal'):null;}
function affinityBadge(b){
 const a=activeOrbAffinity(b);return a?`<small class="orb-affinity-badge ${a.multiplier>1?'affinity-good':a.multiplier<1?'affinity-poor':'affinity-neutral'}">相性・威力${affinityNumber(a.multiplier)}</small>`:'';
}
function orbAffinityDetail(b){
 const a=activeOrbAffinity(b);if(!a)return '';
 const rated=a.entries.filter(q=>q.rate!==1);
 return `<div class="affinity-detail"><h3 class="ih">このキャラとの武器相性</h3><b>威力 ${affinityNumber(a.multiplier)}${rated.length?'（概算表示）':''}</b><small>${rated.length?rated.map(q=>affinityName(q.k)+' '+affinityNumber(q.rate)).join(' × '):'すべて通常の相性'}</small><small>合成・進化の実際の属性ごとに1回ずつ乗算しています。</small></div>`;
}
function charPick(keepScroll=false){
  const ionMode=set.ionMode==='normal'?'normal':'power',ionUnlocked=C.charUnlocked(meta,'ion');
  const ionControls=ionUnlocked?`<div class="ion-mode" aria-label="イオンの姿"><div class="seg"><button id="ionNormal" aria-pressed="${ionMode==='normal'}">幼少期</button><button id="ionPower" aria-pressed="${ionMode==='power'}">覚醒</button></div><small>${ionMode==='normal'?'アセンション対象':'アセンション対象外'}</small></div>`:'';
  const last=C.charUnlocked(meta,set.ch||'')?set.ch||'':'';
  const cards=D.CHARS.filter(c=>C.charUnlocked(meta,c.id)).map(c=>{
    const bomb=D.initialBomb(c.id,ionMode);
    const card=`<button class="chr${c.id===last?' on':''}" data-ch="${c.id}" style="--cc:${c.col}">${rimg(D.heroImg(c.id,'',ionMode),'pc')}<b>${charDisplay(c,ionMode)}</b>${c.ball?`<span class="cb">${rimg(C.ballImg(C.mk(c.ball,1)))}</span>`:''}<span class="cbo">${rimg(D.bombImg(bomb))}</span><small class="ctr">${c.id==='ion'&&ionMode==='normal'?ionNormalText:c.tr}</small><small class="cbn">爆弾: ${D.BOMBS[bomb].name}</small>${charAffinitySummary(c.id,ionMode)}</button>`;
    const affinity=fold(charAffinityText(c.id,ionMode),'相性',c.name+'の武器相性');
    return c.id==='ion'?`<div class="ion-card-wrap${c.id===last?' on':''}" style="--cc:${c.col}">${card}${ionControls}${affinity}</div>`:`<div class="char-affinity-wrap">${card}${affinity}</div>`;
  }).join('');
  page(`${setupHeader('キャラクター選択')}<div class="chars">${cards}</div>`, 'page', roomKey("charPick"));
  if(ionUnlocked){const choose=mode=>{if(mode===ionMode)return;set.ionMode=mode;write(K.set,set);charPick(true);};$('ionNormal').onclick=()=>choose('normal');$('ionPower').onclick=()=>choose('power');}
  $('bk').onclick = title; $('setupBack').onclick=setupCourseBack; on('.chr:not(:disabled)', e => { if(busy||run.phase!=='start'||!C.charUnlocked(meta,e.dataset.ch||''))return;const prior=outcomeCopy(run);run.char=e.dataset.ch||'';if(run.char==='ion')run.ionMode=ionMode;else delete run.ionMode;const bomb=D.initialBomb(run.char,ionMode);if(bomb)run.bomb=bomb;else delete run.bomb;rememberSetup(prior,'character');if(!save()){run=prior;return;}set.ch=run.char;write(K.set,set);nextArrival=true;startBall(); });
}
// 最初の玉の前に最大3択、クリア状況に応じて契約を1～3枚選ぶ。
const omenText=q=>'<span class="gb good">'+q.good+'</span>';
const hexFace=(id)=>{const q=D.HEXES[id];if(!q)return '';const bad=run.char==='curse'?q.inv:q.bad;return `<div class="item">${img(q.img)}<div><b>${q.name}</b><small>この冒険中は解除できない</small><span class="gb good">${q.good}</span><span class="gb ${run.char==='curse'?'good inv':'bad'}">${bad}</span></div></div>`;};

const omenFace=q=>'<span class="gb good">'+shortCardText(q.good)+'</span>'+fold(detailLines(q.good),'詳細',q.name+'の詳細');
const omenInfo=run=>C.activeOmens(run).map(id=>D.OMENS[id]?'<div class="omen-active">'+img(D.OMENS[id].img)+'<div><small>旅の契約</small><b>'+D.OMENS[id].name+'</b>'+omenFace(D.OMENS[id])+'</div></div>':'').join('');
function omenPick(){
 const options=C.omenDeal(run),all=C.ionPower(run),chosen=C.activeOmens(run),limit=C.omenLimit(run),hx=C.contractHexOffer(run);
 if(!options.length||C.omenChosen(run))return startBall();
 const selected=chosen.length?'<div class="omen-picked" aria-label="結んだ契約"><small>選んだ契約 '+chosen.length+'種</small>'+chosen.map(id=>'<span>'+img(D.OMENS[id].img)+'<b>'+D.OMENS[id].name+'</b></span>').join('')+'</div>':'';
 const cards=options.map(id=>{const q=D.OMENS[id],inside=img(q.img)+'<span><b>'+q.name+'</b><span class="gb good">'+shortCardText(q.good)+'</span></span>';return '<div class="omen-card-wrap">'+(all?'<div class="omen-card">'+inside+'</div>':'<button class="omen-card" data-omen="'+id+'">'+inside+'</button>')+fold(detailLines(q.good),'詳細',q.name+'の詳細')+'</div>';}).join('');
 page(`${setupHeader('旅の契約')}<p class="say">${all?'解放済みの契約で出発':limit===1?'契約を1つ選ぶ':'契約 '+(chosen.length+1)+' / '+limit+'　次の契約を選ぶ'}</p>${selected}${hx?`<p class="say">最初の契約を結ぶと、ヘックスも1つ受けます。</p>${hexFace(hx)}`:run.contractHex?`<small>契約で受けたヘックス：${D.HEXES[run.contractHex]?.name||''}</small>`: ''}<div class="omen-cards">${cards}</div>${all?'<button class="btn main" id="allOmens">すべての契約で出発</button>':'<button class="btn" id="skipOmen">'+(chosen.length?'この契約で進む':'契約を結ばずに進む')+'</button>'}`, 'page', roomKey('omenPick'));
 $('bk').onclick=title;$('setupBack').onclick=setupUndo;const choose=id=>{if(busy)return;const prior=outcomeCopy(run);if(!C.chooseOmen(run,id,perm()))return;rememberSetup(prior,'contract');if(!save()){run=prior;return;}SFX.play('confirm');nextArrival=true;startBall();};
 if(all)$('allOmens').onclick=()=>choose('all');else{on('[data-omen]',e=>choose(e.dataset.omen));$('skipOmen').onclick=()=>choose(null);}
}
function startBall(){
 if(C.omenDeal(run).length&&!C.omenChosen(run))return omenPick();
 const cs=C.initialBallChoices(run),total=C.initialBallCount(run),i=run.balls.length;
 page(`${setupHeader(total===2?'最初の玉 '+(i+1)+' / 2':'最初の玉を選ぶ')}${total===2&&i?'<p class="say">1個目：'+C.ballName(run.balls[0])+'<br>別の候補から2個目を選ぶ</p>':''}${C.omenHas(run,'focus')?'<p class="say">契約の効果：Lv3で獲得</p>':''}<div class="cards">${cs.map(c => card(c)).join('')}</div><div class="scene">${img('sc_event', 'bg')}${img('hero', 'npc l')}</div>`, 'page', roomKey('startBall:'+i));
 $('bk').onclick=title;$('setupBack').onclick=setupUndo; on('.card', (e, i) => {if(busy)return;const prior=outcomeCopy(run);if(!C.chooseInitialBall(run,cs[i].b,perm()))return;rememberSetup(prior,'orb');if(!save()){run=prior;return;}setupDiscoveries();pick(e,0,()=>{nextArrival=true;run.phase==='start'?startBall():map();});});deal(cs.map(()=>0),60);
}
/* 薬の色: もとの赤い小びんの絵の色を回して作る */
const potF = col => { const n = parseInt(col.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < .12) return 'grayscale(1) brightness(1.55)'; let h = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn); h = (h * 60 + 360) % 360; return `hue-rotate(${Math.round(h - 4)}deg) saturate(1.2)`; };
const pimg = (i, cls) => i.col && i.img === 'ic_potion' ? `<img src="${url('ic_potion')}" alt="" ${cls ? `class="${cls}"` : ''} style="filter:${potF(i.col)}">` : img(i.img, cls);
const itImg = it => img(C.itemImg(it, run));
/* マップで使うアイテム。使えないときは null を返し、なくならない */
function useMap(it){ const r = R('item' + (run.itemN = (run.itemN || 0) + 1)), pm = perm(), up = n => { const c = run.balls.filter(b => b.lv < C.levelCap(run)); if (!c.length) return null; const b = C.pick(r, c); b.lv = Math.min(C.levelCap(run), b.lv + n); return b; };
  switch (it.p) {
    case 'loupe': { const n = run.items.filter(C.isPot).flatMap(q => C.identify(run, q)); return n.length ? '鑑定結果：' + n.map(k => D.POTIONS[k].name).join('、') : (say('鑑定できる薬がありません'), null); }
    case 'cat': run.sale = .5; return '次のショップで全品半額';
    case 'ckey': { const a = C.artCard(run, r, new Set()); if (!a) { run.gold += 80; return '宝箱から80金を発見'; } C.apply(run, a, pm); seen(['art_' + a.a]); return D.ARTS[a.a].name + 'を手に入れた！'; }
    case 'amulet': run.guard1 = true; return '次の戦闘中、被ダメージ50%軽減';
    case 'whet2': { const b = up(1); return b ? `${C.ballName(b)}が Lv${b.lv} になった` : (say('強化できる玉がない'), null); }
    case 'morph': { const c = run.balls.filter(x => x.c === null && x.e === null); if (!c.length) return (say('変換できる基本玉がない'), null); const b = C.pick(r, c), old = C.ballName(b), no = run.balls.map(x => x.b); const nx = C.availableBalls(run).filter(x => !no.includes(x)); if (!nx.length) return (say('未入手の基本玉がない'), null); b.b = C.pick(r, nx); delete b.fr; return `${old}が ${C.ballName(b)}に変わった`; }
    case 'reroll': run.reroll = (run.reroll || 0) + 1; return '次の報酬を1回引き直せる';
    case 'goldbag': run.gold += 50; return '50金獲得';
    case 'oldmap': run.chestPlus = (run.chestPlus || 0) + 1; return '次の宝箱で選べる報酬 +1';
    case 'candle': { if (!(run.curses || []).length) return (say('解除できるカースがない'), null); const cu = C.pick(r, run.curses); run.curses = run.curses.filter(k => k !== cu); return `「${D.CURSES[cu].name}」が消えた`; }
    case 'fruit': run.stats.hp += 8; run.hp += 8; return '最大HP +8';
    case 'fusec': run.fuseUp = (run.fuseUp || 0) + 1; return '次の合成結果のLv +1';
    case 'eyejar': { const c = Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k)); if (!c.length) return (say('未入手のカースがない'), null); const cu = C.pick(r, c); C.apply(run, {k: 'curse', c: cu, r: 4}, pm); seen(['cu_' + cu]); SFX.play('curse'); const card = C.cards(run, r, 1, {force: 3})[0]; C.apply(run, card, pm); return `「${D.CURSES[cu].name}」を受けた。${C.cardInfo(run, card).name}を手に入れた`; }
    case 'bloodink': { if (C.derive(run, pm).maxHp <= 30) return (say('最大HPが不足しています'), null); const b = up(2); if (!b) return (say('強化できる玉がない'), null); run.stats.hp -= 10; run.hp = Math.min(run.hp, C.derive(run, pm).maxHp); return `${C.ballName(b)}が Lv${b.lv} になった。最大HP -10`; }
  } return null; }
function card(c, o = {}){
  const i=C.cardInfo(run,c),q=D.RAR[c.r],tag=shortCardText(i.tag),desc=c.k==='up'?'':shortCardText(i.desc);
  const good=i.bad?shortCardText(i.good):'',bad=i.bad?shortCardText(i.bad):'';
  const affinityOrb=c.k==='ball'?C.mk(c.b,1):c.k==='up'?run.balls[c.i]:c.k==='evo'&&D.EVOS[c.e]?{b:D.EVOS[c.e].els[0],e:c.e,lv:1}:null;
  // Replacing a bomb is consequential enough to remain on the face, even without full parentheses.
  const faceTag=c.k==='bomb'&&run.bomb?'爆弾・入れ替え':(tag.replace(/（|）/g,'')+(i.tag.includes('空きなし')&&!tag.includes('空きなし')?'・空きなし':''));
  const detail=i.bad?((good!==i.good||bad!==i.bad||c.k==='hex')?i.good+'<br>'+i.bad+(c.k==='hex'?'<br>選択は任意。この冒険中は解除できない':''):''):((faceTag!==i.tag||desc!==i.desc||(i.detail&&i.detail!==i.desc))?i.tag+'<br>'+(i.detail||i.desc):'');
  return `<div class="card-wrap"><button class="card r${c.r} ${c.k==='hex'?'curse hex':c.k==='curse'?'curse':''}" style="--c:${c.k==='hex'?'#b977ff':q.col}" ${o.dis?'disabled':''}><span class="frame">${img('frame_'+q.k)}<span>${pimg(i)}</span></span><span class="tx"><span class="tg">${c.k==='hex'?'ヘックス・高難易度限定':q.name}</span><br><span class="nm">${i.name}</span><br><span class="ds">${i.bad?`<span class="gb good">${good}</span><span class="gb ${i.inverted?'good inv':'bad'}">${bad}</span>${c.k==='hex'?'<small>解除不可</small>':''}`:`${faceTag}${desc?'<br>'+desc:''}${affinityBadge(affinityOrb)}`}</span></span>${o.reason?`<span class="tg">${o.reason}</span>`:''}${o.price!==undefined?`<span class="pr">${o.sold?'売り切れ':img('ic_coin')+o.price}</span>`:''}</button>${detail?fold(detailLines(detail),'詳細',i.name+'の詳細'):''}</div>`;
}
function shortCardText(x=''){
  // Keep the source wording in the foldout, including nested parentheses.
  let out='',depth=0;
  for(const ch of x){if(ch==='（'||ch==='('){depth++;continue;}if(ch==='）'||ch===')'){if(depth){depth--;continue;}}if(!depth)out+=ch;}
  const plain=(out.replace(/<br\s*\/?>(?:\s*)/gi,'／').trim()||x).replace(/／$/,'');
  if([...plain].length<=42)return plain;
  const cut=[...plain].slice(0,40).join(''),last=Math.max(cut.lastIndexOf('。'),cut.lastIndexOf('／'));
  return (last>=14?cut.slice(0,last+1):cut)+'…';
}
// Detail buttons are separate from the action buttons. The original DOM (including
// selection, scroll, and uncommitted shop/material choices) remains underneath the popup.
const detailEsc=x=>String(x??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function fold(html,label='詳細',accessible=''){
 if(!html)return '';
 return `<div class="detail-slot"><button type="button" class="detail-trigger" aria-haspopup="dialog"${accessible?` aria-label="${detailEsc(accessible)}"`:''}>${label}</button><template class="detail-content">${html}</template></div>`;
}
let detailPopup=null;
function closeDetailPopup(restoreFocus=true){
 if(!detailPopup)return;
 const q=detailPopup;detailPopup=null;q.observer?.disconnect();q.el.remove();
 for(const [el,inert] of q.background)el.inert=inert;
 if(restoreFocus&&q.trigger?.isConnected)q.trigger.focus?.({preventScroll:true});
}
function openDetailPopup(trigger){
 const data=trigger.parentElement.querySelector('.detail-content');if(!data)return;
 closeDetailPopup(false);
 const el=document.createElement('div');el.id='detailPopup';el.className='detail-overlay';
 el.innerHTML='<section class="box detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detailPopupTitle"><div class="top detail-head"><h1 id="detailPopupTitle"></h1><button type="button" class="round detail-close" aria-label="詳細を閉じる">'+img('bt_close')+'</button></div><div class="detail-body" tabindex="0"></div></section>';
 const title=el.querySelector('#detailPopupTitle');title.textContent=trigger.getAttribute('aria-label')||trigger.textContent.trim()||'詳細';
 el.querySelector('.detail-body').append(data.content.cloneNode(true));
 const background=[scr,modal].filter(x=>x).map(x=>[x,!!x.inert]);for(const [x] of background)x.inert=true;
 detailPopup={el,trigger,background};document.body.append(el);
 el.querySelector('.detail-close').onclick=()=>closeDetailPopup();el.addEventListener('click',e=>{if(e.target===el)closeDetailPopup();});
 if(typeof MutationObserver!=='undefined'){const observer=new MutationObserver(()=>{if(detailPopup?.el===el&&!trigger.isConnected)closeDetailPopup(false);});observer.observe(scr,{childList:true,subtree:true});observer.observe(modal,{childList:true,subtree:true});detailPopup.observer=observer;}
 el.querySelector('.detail-close').focus({preventScroll:true});
}
document.addEventListener('click',e=>{const t=e.target?.closest?.('.detail-trigger');if(!t)return;e.preventDefault();e.stopImmediatePropagation();if(!t.disabled&&!t.closest('.busy'))openDetailPopup(t);},true);
document.addEventListener('keydown',e=>{if(!detailPopup)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeDetailPopup();}else if(e.key==='Tab'){const a=[...detailPopup.el.querySelectorAll('button:not(:disabled),[tabindex="0"],a[href]')];if(a.length&&(e.shiftKey&&document.activeElement===a[0]||!e.shiftKey&&document.activeElement===a.at(-1))){e.preventDefault();(e.shiftKey?a.at(-1):a[0]).focus({preventScroll:true});}}},true);

const curses = () => run.curses || [], chips = () => `<button class="stat" data-bag aria-label="もちもの・玉を見る"><span class="chip bagLabel">もちもの・玉</span><span class="chip" data-current-hp aria-live="polite">${img('ic_heart')}HP ${run.hp}/${P().maxHp}</span><span class="chip">${img('ic_coin')}${run.gold}</span>${run.rareGateKey===true?'<span class="chip rare-key-chip" title="異端の鍵">'+img('rare_gate_key')+'異端の鍵</span>':''}${(run.items || []).map(it => `<span class="chip it">${itImg(it)}</span>`).join('')}${run.arts.map(a => `<span class="chip" title="${D.ARTS[a].name}">${img(D.ARTS[a].img)}</span>`).join('')}${curses().map(c => `<span class="chip cu">${img(D.CURSES[c].img)}</span>`).join('')}${C.hexes(run).map(h=>`<span class="chip hx" title="ヘックス：${D.HEXES[h].name}">${img(D.HEXES[h].img)}</span>`).join('')}${C.pendingDrinks(run).length ? '<span class="chip prepared">次の戦闘：薬 ' + C.pendingDrinks(run).length + '種</span>' : ''}${C.pendingItems(run).length?'<span class="chip prepared">次の戦闘：アイテム '+C.pendingItems(run).length+'種</span>':''}${C.ascPts(run.ascension)?'<span class="chip asc-chip">試練 '+C.ascPts(run.ascension)+'pt</span>':''}${C.activeOmens(run).length?'<span class="chip omen-chip">契約：'+(C.activeOmens(run).length===1?D.OMENS[C.activeOmens(run)[0]].name:C.activeOmens(run).length+'種')+'</span>':''}${run.hard ? '<span class="chip hd">高難易度</span>' : ''}</button>`;
const ORB_SHORT={fire:'炎上',ice:'減速・凍結',thunder:'連鎖電撃',pierce:'貫通',split:'小玉',bomb:'範囲爆発',poison:'継続毒',star:'会心',rainbow:'威力上昇',moon:'追尾',vamp:'吸血',accel:'速度上昇',laser:'貫通光線',bug:'追尾虫',rang:'往復攻撃',blade:'貫通斬撃',grav:'引き寄せ',wind:'吹き飛ばし',mirror:'敵弾消去',seed:'花の援護',barrier:'バリア',wave:'弧状波',aura:'継続範囲攻撃',bolt:'全体雷撃',tornado:'吸引竜巻',sat:'旋回攻撃',quake:'地割れ',chain:'鎖攻撃',egg:'寄生',virus:'感染',echo:'残響',clock:'敵弾減速',deflect:'吸収反撃',comet:'光の尾',seal:'封印',resonance:'発射短縮'};
const COLOR_SHORT={wave:'押し流し',aura:'光の輪',bolt:'追加落雷',tornado:'小竜巻',sat:'小衛星',quake:'減速',chain:'拘束',egg:'寄生',virus:'感染',barrier:'バリア'};
function detailLines(t){return String(t??'').replace(/／/g,'／<br>').replace(/。(?!<br>)/g,'。<br>');}
function orbSummary(b){return C.fusionParts(b).map(q=>q.kind==='base'?(q.role==='color'&&COLOR_SHORT[q.k]||ORB_SHORT[q.k]||q.name):shortCardText(q.desc).split(/[。／]/)[0].slice(0,14)).join('・');}
const orbVisibleName=b=>C.ballName(b).replace(/・形[ⅠⅡⅢ]$/,'');
const orbMeta=b=>`Lv${b.lv}${C.formRank(b)?'・'+C.formLabel(b):''}${C.temperBonus(b)?'・威力+'+C.temperBonus(b)+'%':''}`;
const ownedOrbs = (heading=true) => `${heading?`<h3 class="ih owned-heading">所持玉 ${run.balls.length} / ${C.slots(run)}</h3>`: ""}<div class="items owned-orbs">${run.balls.map((b,k)=>`<div class="item owned-orb" data-scroll-anchor="owned-orb:${k}">${img(C.ballImg(b))}<div class="owned-orb-copy"><b>${orbVisibleName(b)}</b><small class="owned-orb-meta">${orbMeta(b)}<span aria-hidden="true">　</span>${orbSummary(b)}</small>${affinityBadge(b)}</div>${fold(orbFullDetail(b),'詳細',C.ballName(b)+'の詳細')}</div>`).join('')||'<p class="say">未所持</p>'}</div>`;

const orbPeekBtn = () => '<button class="btn mini" data-orb-peek>所持玉</button>';
function orbPeek(){open(head('所持玉 '+run.balls.length+'/'+C.slots(run))+ownedOrbs(false));$('mClose').onclick=close;}
const fusable = () => run.balls.some((a, i) => run.balls.some((b, j) => i !== j && C.canFuse(run, a, b))); /* 順番どちらでも */
const characterSummary = () => { const c=D.CHARS.find(c=>c.id===(run.char||''))||D.CHARS[0], key=run.bomb||D.initialBomb(c.id,C.ionPower(run)?'power':'normal'), b=D.BOMBS[key]; return `<div class="item character-summary">${img('hero')}<div><b>${charDisplay(c,C.ionPower(run)?'power':'normal')}</b>${fullCharName(c)}<small>特性：${shortCardText(c.id==='ion'&&!C.ionPower(run)?ionNormalText:c.tr)}</small>${fold(detailLines(c.id==='ion'&&!C.ionPower(run)?ionNormalText:c.tr),'詳細',c.name+'の特性')}${fold(charAffinityText(c.id,C.ionPower(run)?'power':'normal'),'武器相性',c.name+'の武器相性')}${b?`<small class="character-bomb">${img(D.bombImg(key))}<span><b>爆弾：${b.name}</b><br>${shortCardText(b.desc)}</span></small>${fold(detailLines(b.desc),'詳細',b.name+'の詳細')}`:''}</div></div>`; };
function bag(restore){ const p = P(), n = [['HP', run.hp + ' / ' + p.maxHp], ['玉の威力', D.pct(p.atk*(p.ionPower?2:1))], ['玉の速さ', D.pct(p.bspd*(p.ionPower?1.5:1))], ...(p.ionPower?[['玉の範囲','160%']]:[]), ['会心', D.pct(p.crit)], ['小玉', p.small], ['反射回数', p.bounce], ['移動', D.pct(p.spd / 3.5)], ['被ダメージ軽減', D.pct(p.def)], ['戦闘後の回復', p.regen], ['爆弾', p.bombs]];
  open(`${head('もちもの')}${ownedOrbs()}${characterSummary()}<div class="nums">${n.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}</div>${omenInfo(run)}${items()}${C.pendingDrinks(run).length ? '<div class="preparedList"><b>次の戦闘で発動（1回限り）</b><br>' + C.pendingDrinks(run).map(k => D.POTIONS[k].name + '：' + D.POTIONS[k].drink).join('<br>') + '</div>' : ''}${C.pendingItems(run).length?'<div class="preparedList"><b>準備したアイテム（次の戦闘で発動）</b><br>'+C.pendingItems(run).map(k=>D.ITEMS[k].name+'：'+D.ITEMS[k].desc).join('<br>')+'</div>':''}<h3 class="ih">アーティファクト・カース</h3><div class="items">${run.arts.map(a => `<div class="item">${img(D.ARTS[a].img)}<div><b>${D.ARTS[a].name}</b><small>${a==='rift_prism'?'段階 '+C.prismRank(run)+'/3':shortCardText(D.ARTS[a].desc)}${a === 'charm' && run.revived ? '（使用済み）' : ''}</small>${fold(detailLines(a==='rift_prism'?C.prismDescription(C.prismRank(run))+(C.prismRank(run)<3?'<br>次の試練で強化':'<br>最大段階'):D.ARTS[a].desc),'詳細',D.ARTS[a].name+'の詳細')}</div></div>`).join('') || '<p class="say">未所持</p>'}${curses().map(c => `<div class="item cu">${img(D.CURSES[c].img)}<div>${D.CURSES[c].name}<small><span class="gb good">${shortCardText(D.CURSES[c].good)}</span><span class="gb ${run.char==='curse'?'good':'bad'}">${shortCardText(run.char==='curse'?D.CURSE_INV[c]:D.CURSES[c].bad)}</span></small>${fold(detailLines(D.CURSES[c].good+'／'+(run.char==='curse'?D.CURSE_INV[c]:D.CURSES[c].bad)),'詳細',D.CURSES[c].name+'の詳細')}</div></div>`).join('')}</div>${run.hard?`<h3 class="ih">ヘックス（別枠・この冒険中は解除不可）</h3><div class="items">${C.hexes(run).map(h=>{const q=D.HEXES[h],inv=run.char==='curse';return `<div class="item hx">${img(q.img)}<div>${q.name}<small><span class="gb good">${shortCardText(q.good)}</span><span class="gb ${inv?'good inv':'bad'}">${shortCardText(inv?q.inv:q.bad)}</span></small>${fold(detailLines(q.good+'／'+(inv?q.inv:q.bad)+'。この冒険中は解除できない'),'詳細',q.name+'の詳細')}</div></div>`;}).join('')||'<p class="say">未所持</p>'}</div>`:''}`, 'bag:'+roomKey('inventory'), restore); $('mClose').onclick = close; itemOn(); } /* アイテムを上に（使うものなので先に見える。春さん 2026-12-27） */
/* アイテム: もちもので見る・使う（マップで使うもの）・捨てる・壺でまぜる。戦闘のものは戦闘の中の右下から */
let mixSel = null;
const retryPrep = () => !Battle.active && !!scr.querySelector('.mapwrap');
function prepButton(it, k){
  if(!C.isPot(it)){
    if(D.ITEMS[it.p]?.kind==='battle'){
      const q=C.preItemPlan(run,it,retryPrep());
      return q.ok?`<button class="btn mini main" data-prep-item="${k}">次の戦闘で使う</button>`:`<small class="prepReason">${q.reason}</small>`;
    }
    return D.ITEMS[it.p]?.kind==='map'&&it.p!=='pot'?`<button class="btn mini main" data-use="${k}">使う</button>`:'';
  }
  const q = C.preDrinkPlan(run, it, perm(), retryPrep());
  return q.ok ? `<button class="btn mini main" data-drink="${k}">今飲む</button>` : `<small class="prepReason">${q.reason}</small>`;
}
const items = () => { const l = run.items || [], pot = l.some(x => x.p === 'pot'); return `${run.rareGateKey===true?`<div class="item rare-key-owned">${img('rare_gate_key')}<div><b>異端の鍵</b><small>第3層の門で使う（専用枠）</small></div>${fold(detailLines(D.ITEMS.rare_gate_key.desc),'詳細','異端の鍵の詳細')}</div>`:''}<h3 class="ih">アイテム ${l.length} / ${C.itemMax(run)}</h3>${l.length?fold(detailLines('鑑定済みの薬は戦闘前にも飲める。回復・毒はすぐに、時限効果は次の戦闘で1回発動。自分に使うアイテムも1種類につき1つ準備できる。未鑑定の薬や、対象・設置場所を選ぶアイテムは戦闘中に使う。'),'アイテムの使い方'):''}<div class="items">${l.map((it, k) => `<div class="item ${mixSel === k ? 'sel' : ''}" data-scroll-anchor="item:${k}">${itImg(it)}<div>${C.itemName(run, it)}<small>${shortCardText(C.itemDesc(run,it))}</small>${fold(detailLines(C.itemDesc(run,it)),'詳細',C.itemName(run,it)+'の詳細')}<span class="row">${prepButton(it, k)}${pot && C.isPot(it) && it.p !== 'mix' ? `<button class="btn mini" data-mix="${k}">${mixSel === null ? '壺に入れる' : mixSel === k ? 'やめる' : 'これとまぜる'}</button>` : ''}<button class="btn mini" data-drop="${k}">捨てる</button></span></div></div>`).join('') || '<p class="say">未所持</p>'}</div>`; };
// もちものを操作しても、背後のHP・金貨・品切れ/所持枠等が古いままにならない。
// ショップは選択肢を変えずに描画し直し、スクロール位置を維持する。
function refreshBagOrigin(){
  const pos=scrollSnapshot(scr);
  if (C.inRoom(run, 'shop') && $('h')) shop();
  else if (C.inRoom(run, 'altar') && $('life')) altar();
  else if (C.inRoom(run, 'rest') && $('a')) rest();
  else scr.querySelectorAll('[data-bag]').forEach(el => el.outerHTML = chips());
  restoreScroll(scr,pos);
}
function itemOn(){
  document.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { const k = +b.dataset.use, it = run.items[k], t = useMap(it); if (t === null) return; run.items.splice(k, 1); seen(['it_' + it.p]); mixSel = null; save(); SFX.play('item'); refreshBagOrigin(); bag(); say(t); });
  document.querySelectorAll('[data-prep-item]').forEach(b=>b.onclick=()=>{
    const k=+b.dataset.prepItem,it=run.items[k],q=C.preItemPlan(run,it,retryPrep());if(!q.ok)return;
    const priorScroll=scrollSnapshot(modalBox()),back=()=>bag(priorScroll);
    open(`${head('アイテムを準備')}<p class="say">${D.ITEMS[q.key].name}を次の戦闘で使いますか？<br>${q.desc}<br><small>1つ消費。次の戦闘が始まると発動。</small></p><div class="row grow"><button class="btn" id="no">やめる</button><button class="btn main" id="yes">準備する</button></div>`);
    $('mClose').onclick=$('no').onclick=back;
    $('yes').onclick=()=>{if(run.items[k]!==it)return back();const prevItems=[...run.items],prevQueue=run.preItems,r=C.prepareItemBeforeBattle(run,k,retryPrep());if(!r.ok)return back();
      if(!save()){run.items=prevItems;if(prevQueue===undefined)delete run.preItems;else run.preItems=prevQueue;return back();}
      seen(['it_'+r.key]);mixSel=null;SFX.play('item');refreshBagOrigin();back();say('準備完了：'+D.ITEMS[r.key].name);
    };
  });
  document.querySelectorAll('[data-drink]').forEach(b => b.onclick = () => {
    const k = +b.dataset.drink, it = run.items[k], q = C.preDrinkPlan(run, it, perm(), retryPrep()); if (!q.ok) return;
    const name = C.itemName(run, it);
    const priorScroll=scrollSnapshot(modalBox()),back=()=>bag(priorScroll);
    open(`${head('薬を飲む')}<p class="say">${name} を飲みますか？<br>${q.effects.join('<br>')}${q.poison ? '<br><b>注意：毒でHPが減る</b>' : ''}<br><small>薬を1つ消費。準備した効果は次の戦闘の初回のみ発動。</small></p><div class="row grow"><button class="btn" id="no">やめる</button><button class="btn main" id="yes">飲む</button></div>`);
    $('mClose').onclick = $('no').onclick = back; $('yes').onclick = () => { if (run.items[k] !== it) return back(); const r = C.drinkBeforeBattle(run, k, perm(), retryPrep()); if (!r.ok) return back(); seen(r.keys.map(key => 'it_' + key).concat(it.p === 'mix' ? ['it_pot'] : [])); mixSel = null; save(); SFX.play('drink'); refreshBagOrigin(); back(); say(r.effects.join('／')); };
  });
  document.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => { run.items.splice(+b.dataset.drop, 1); mixSel = null; save(); refreshBagOrigin(); bag(); });
  document.querySelectorAll('[data-mix]').forEach(b => b.onclick = () => { const k = +b.dataset.mix; if (mixSel === null) mixSel = k; else if (mixSel === k) mixSel = null; else { const z = C.mix(run, mixSel, k); mixSel = null; if (z) { SFX.play('fuse'); save(); seen(['it_pot']); refreshBagOrigin(); say(`${C.itemName(run, z)}ができた！`); } } bag(); });
}
scr.addEventListener('click', e => { if (!run)return; if(e.target.closest('[data-orb-peek]'))orbPeek();else if(e.target.closest('[data-bag]'))bag(); });
const ballBtn = () => `<button class="btn ${fusable() ? 'gold' : ''}" id="bb">玉・合成</button>`;

// ---------- マップ ----------
function bagGiftPick(){
 const cs=C.bagGiftCards(run);
 page(`<div class="top"><h1>旅人の大かばん</h1><button class="round" id="giftHome" aria-label="タイトルへ">${img('bt_home')}</button></div><p class="say">かばんの贈り物　あと${run.bagGift}回<br><small>${cs.length?(cs[0].k==='ball'?'新しいLv3の玉を1つ選ぶ':'玉の枠に空きがないため、好きな玉のLv +2'):'強化できる玉がないため、100金を受け取る'}</small></p>${cs.length?'<div class="cards">'+cs.map(c=>card(c)).join('')+'</div>':'<button class="btn main" id="giftGold">100金を受け取る</button>'}`);
 const current=run,count=run.bagGift;const choose=i=>{if(busy||run!==current||run.bagGift!==count)return;const prior=JSON.parse(JSON.stringify(run));if(!C.chooseBagGift(run,i,perm()))return;if(!save()){run=prior;return;}SFX.play('pickup');map();};
 $('giftHome').onclick=title;if(cs.length)on('.card',(e,i)=>choose(i));else $('giftGold').onclick=()=>choose(-1);
}
const alteredElites=()=>Object.values(D.RIFT_ELITES||{});
const alteredEligible=m=>C.riftEligible?.(m)||[];
const discoveredAltered=m=>alteredElites().some(e=>m?.z?.[e.img])||(D.RIFT_MOBS||[]).some(e=>m?.z?.[e.img]);
const riftKnown=m=>!!(m?.z?.node_rift||m?.c?.rift_win||discoveredAltered(m));
const abyssKnown=m=>!!(m?.z?.node_abyss||C.abyssUnlocked?.(m));
const isAlteredElite=e=>!!e&&alteredElites().some(q=>q.id===(typeof e==='string'?e:e.id));
const alteredPair=pair=>Array.isArray(pair)&&pair.length===2&&pair.every(isAlteredElite);
const challengeAccepted=r=>!!(C.abyssAccepted?.(r)||(r?.phase==='node'&&r.st?.riftAccepted&&C.node(r,r.node)?.type==='rift'));
const revealedFoeName=e=>isAlteredElite(e)&&!meta.z?.[e.img]&&!(DEV&&dev.dex)?'未知のエリート':enemyName(e.name);
const NODE_DETAILS = {
 battle:'敵を倒すと金貨と報酬を入手。',
 elite:'強敵との戦闘。通常より豪華な報酬とアーティファクトを入手。',
 rest:'HPを回復するか、玉を1つ強化。',
 chest:'宝箱から好きな報酬を選ぶ。',
 event:'何が起きるか分からない部屋。選択によって報酬や危険が変わる。',
 shop:'玉・アイテム・アーティファクトの購入やHPの回復。',
 workshop:'玉の色を無料で追加・交換、または魔力注入で威力を強化。欲張るほど失敗の危険が増える。',
 rift:'亀裂の試練。勝つと異界のプリズムを入手・強化。攻略済みのコースに応じて、異化した敵も現れる。',
 abyss:'危険：エリート2体との同時戦闘。ほかの敵も順に姿を現す。亀裂を避け、両方倒すと専用のアーティファクトを入手。挑戦は任意。',
 altar:'供物と引き換えに祝福を得る。何も捧げずに去ってもよい。',
 boss:'層の最後の強敵。倒すと次の層へ。最終層ならクリア。'
};
function mapDetail(k, back=close){
 if(k==='hero'){
  const c=D.CHARS.find(c=>c.id===(run.char||''))||D.CHARS[0], key=run.bomb||D.initialBomb(c.id,C.ionPower(run)?'power':'normal'), b=D.BOMBS[key];
  open(`${head(charDisplay(c,C.ionPower(run)?'power':'normal'))}<div class="map-detail-picture">${img('hero')}</div>${fullCharName(c)}<h3 class="ih">特性</h3><p class="say">${c.id==='ion'&&!C.ionPower(run)?ionNormalText:c.tr}</p>${charAffinityText(c.id,C.ionPower(run)?'power':'normal')}${b?`<h3 class="ih">現在の爆弾</h3><div class="item">${img(D.bombImg(key))}<div><b>${b.name}</b><small>${b.desc}</small></div></div>`:''}${ownedOrbs()}`);
 }else if(NODE_DETAILS[k])open(`${head(D.NODES[k])}<div class="map-detail-picture">${img('node_'+k)}</div><p class="say">${NODE_DETAILS[k]}</p>`);
 else return;
 $('mClose').onclick=back;
}
function bindMapDetails(root,peek){
 on('[data-map-detail]',e=>{
  const k=e.dataset.mapDetail;
  if(!peek)return mapDetail(k);
  const pos=scrollSnapshot(root.querySelector('.mapscroll'));
  mapDetail(k,()=>{map(true);restoreScroll(modal.querySelector('.mapscroll'),pos);});
 },root);
}
function courseMapMusic(){if(!run||!MUS.on)return;if(MUS.playBattle&&MUS.recordedEnabled!==false){MUS.heat(0);MUS.playBattle(run.course,run.layer||1,'battle');}else MUS.play('map');}
function map(peek){ peek = peek === true; /* ボタンから呼ぶとクリックの印が来るので、true のときだけ */ if(!peek&&challengeAccepted(run))return room();if(!peek&&C.heroBlessingPending(run))return heroBlessingResume();if(!peek&&pendingDescent(run))return deeper();if(!peek&&run.phase==='map'){if(C.initBagGift(run))save();if(run.bagGift>0)return bagGiftPick();} if (!peek) courseMapMusic(); /* peek: イベントの途中に見るだけの地図（春さん 2026-12-27） */
  const co = C.course(run.course), can = C.choices(run), H = (run.layer===4?125:96), top = 110, N = run.map.length - 1, total = top + N * H + 70, x = n => n.type === 'boss' ? 50 : 11 + n.c * 19.5 + (C.hash(run.seed, n.id) % 5 - 2) * .6, y = n => n.type === 'boss' ? top - 20 : top + (N - n.r) * H - 10 + (C.hash(run.seed, n.id, 'y') % 21 - 10), all = run.map.flat(), id = Object.fromEntries(all.map(n => [n.id, n])), cur = run.pos ? id[run.pos] : null, went = [...run.path];
  let reach = new Set(), q = [...can]; while (q.length) { const i = q.pop(); if (!reach.has(i)) { reach.add(i); q.push(...id[i].next); } }
  const lines = all.flatMap(n => n.next.map(i => {
    const m=id[i], done=went.includes(n.id)&&went[went.indexOf(n.id)+1]===i, go=cur===n&&can.includes(i);
    const stroke=co.mirror?(done?'#f0a020':go?'#2a4a9a':'#4a6aa8'):(done?'#ffd34a':go?'#fff8d8':'#fff3dc');
    const opacity=done||go?1:reach.has(n.id)?.8:.3, width=done||go?6:4, dash=done?'':'2 10';
    const coords=`x1="${x(n)}%" y1="${y(n)}" x2="${x(m)}%" y2="${y(m)}" stroke-dasharray="${dash}" stroke-linecap="round"`;
    // Same route geometry, visibility and traversal; the clay bead gets body and rim.
    return `<g class="clay-route" opacity="${opacity}"><line ${coords} stroke="#593b33" stroke-width="${width+1.4}" opacity=".56"/><line class="route-body" ${coords} stroke="${stroke}" stroke-width="${width}"/><line ${coords} stroke="#fff9dd" stroke-width="${width*.32}" opacity="${co.mirror?.43:.67}" transform="translate(0 -.72)"/></g>`;
  })).join('');
  const visualLayer=Math.min(3,run.layer||1),deep = (visualLayer>1||co.id==='ruins'||co.id==='space')&&(D.DEEP_ART[co.id]||[]).includes(visualLayer)?`map_${co.id}_L${visualLayer}`:null; /* 深い層の専用の景色（縦にくり返せる絵） */ const singleScene=co.id==='overworld'&&!deep; const isles = deep ? [`<div class="deepmap" style="background-image:url(${url(deep)})"></div>`] : []; if (!deep&&!singleScene) for (let k = 0, s = 246; k * s < total; k++) isles.push(`<img class="isle" src="${url('map_'+co.id)}" alt="" style="top:calc(${k} * min(66vw, 370px));${k % 2 ? `transform:scale${co.mirror ? 'Y' : 'X'}(-1)` : ''}">`);
  const gateNode=n=>C.rareGateOptions(run,n.id,meta).length===4||C.rareGateSelection(run,meta)?.node===n.id;
  const board = `<div class="mapscroll ${co.id} L${run.layer || 1}${singleScene?' single-scene':''}"${singleScene?` style="background-image:url(${url('map_'+co.id)})"`:''}><div class="board" style="height:${total}px;overflow:hidden">${isles.join('')}${(run.layer || 1) > 1 && !deep ? '<i class="dk"></i>' : ''}<svg aria-hidden="true">${lines}</svg>${all.map(n => `<button class="nd ${n.type === 'boss' ? 'boss' : n.type==='abyss'?'abyss':''} ${gateNode(n)?'rare-gate-node':''} ${can.includes(n.id) ? 'can' : 'off'} ${went.includes(n.id) ? 'was' : ''} ${!reach.has(n.id) && !went.includes(n.id) ? 'gone' : ''}" data-n="${n.id}" style="left:${x(n)}%;top:${y(n)}px" aria-label="${gateNode(n)?'異端の門：稀少ボス選択':n.type==='abyss'?'異界の深淵：危険、'+'エリート2体':n.trialElite?'試練の精鋭（通常報酬）':D.NODES[n.type]}" ${can.includes(n.id) ? '' : 'disabled'}><i>${gateNode(n)?'異端の門':n.trialElite?'試練の精鋭':D.NODES[n.type]}</i>${img(gateNode(n)?'node_rift':'node_' + n.type)}${gateNode(n)?img('rare_gate_key','rare-gate-node-key'):''}${n.type==='abyss'?'<span class="abyss-danger" aria-hidden="true">危険</span>':''}</button>`).join('')}${cur ? `<button class="me" data-map-detail="hero" aria-label="キャラクター詳細" style="left:${x(cur)}%;top:${y(cur) + 20}px">${img('hero')}</button>` : ''}</div></div>
   <div class="legend">${Object.entries(D.NODES).filter(([k])=>k!=='abyss'||all.some(n=>n.type==='abyss')).map(([k, v]) => `<button data-map-detail="${k}" aria-label="${v}の説明">${img('node_' + k)}${v}${k==='abyss'?'<small class="abyss-legend-danger">危険</small>':''}</button>`).join('')}`;
  if (peek) { open(`${head('地図')}<div class="peekmap" style="--mb:${co.bg}">${board.replace(/ disabled>/g, '>').replace(/data-n=/g, 'tabindex="-1" data-n=')}</div></div>`); $('mClose').onclick = close; const sc = modal.querySelector('.mapscroll'), t = y(cur || id[can[0]]); sc.scrollTop = t - sc.clientHeight * .6; bindMapDetails(modal,true); return; }
  const preserved=page(`<div class="maphead"><div class="top"><h1>${co.name.length > 3 ? co.name : co.name + 'のマップ'}<small class="ly">${run.layer===4?'第4層・'+D.OW_FINAL_ZONE:D.LAYERS[(run.layer||1)-1].name+(co.depthNames?'・'+co.depthNames[(run.layer||1)-1]:'')}</small></h1>${ballBtn()}<button class="round" id="hm" aria-label="タイトルへ">${img('bt_home')}</button><button class="round" id="se" aria-label="設定">${img('bt_gear')}</button></div>${chips()}</div>
${board}</div>`, 'mapwrap', 'map:'+mapKey());
  scr.firstChild.style.setProperty('--mb', co.bg); const sc = scr.querySelector('.mapscroll'), t = y(id[can[0]]); if(!preserved)sc.scrollTop = t - sc.clientHeight * .6;
  $('hm').onclick = title; $('se').onclick = settings; $('bb').onclick = () => balls(map); on('.nd.can', e => enter(e.dataset.n)); bindMapDetails(scr,false);
}
function enter(id){ if(resumeRewind())return;if(run.layer===4&&!C.choices(run).includes(id))return;
  if(challengeAccepted(run))return room();
  if(C.rareGateOptions(run,id,meta).length===4){if(!C.choices(run).includes(id))return;const prior=outcomeCopy(run);C.enter(run,id);if(!save()){run=prior;return;}return room();}
  if(C.node(run,id)?.type==='abyss'){
    if(!C.choices(run).includes(id))return;
    const prior=outcomeCopy(run);C.enter(run,id);
    if(!save()){run=prior;return;}
    if(C.abyssEncounter(run))seen(['node_abyss']);
    return room();
  }
  C.enter(run, id); save(); room();
}
function room(){ const t = C.node(run, run.node).type; ({battle: fight, elite: fight, boss: ()=>C.rareGateOptions(run,run.node,meta).length===4?rareBossGate():fight(), rest, chest, shop, event, workshop, rift, abyss, altar})[t](); }

// A real walkable, unarmed field. Tapping a portal requests movement to
// its threshold; it never commits the encounter or teleports the player.
function rareBossGate(startPos=null){
  if(C.rareGateSelection(run,meta))return fight();
  const options=C.rareGateOptions(run,run.node,meta);
  if(options.length!==4)return fight();
  const snapshot=run,at=run.node,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  // World coordinates are CSS pixels, independent of the phone viewport.
  // Each entrance is a floor anchor, not the centre of its tall illustration.
  const worldW=800,worldH=1080,margin=40;
  const layouts={l3_exile:[150,675,230,300],l3_towerknight:[400,535,300,600],l3_nighthunter:[650,665,250,360],l3_storykeeper:[210,925,280,260]};
  const points=options.map((boss,i)=>{const [x,y,w,h]=layouts[boss.id]||[200+i*125,700,240,300];return {boss,x,y,w,h,px:x,py:y+22};});
  let pos={x:clamp(startPos?.x??400,margin,worldW-margin),y:clamp(startPos?.y??795,margin,worldH-margin)},target={...pos},camera={x:0,y:0},near=null,frame=0,last=0,tracking=null;
  const hero=D.heroImg(run.char||'','',C.ionPower(run)?'power':'normal'),floor=Object.hasOwn(D.ASSET_REVISIONS,'rare_gate_ruined_floor')?'rare_gate_ruined_floor':'terrain_'+run.course+'_L3';
  page(`<div class="top"><h1>異端の門</h1>${orbPeekBtn()}<button class="btn mini evmap" id="evmap">地図</button></div>
    <div id="rareGateField" class="rare-gate-field" tabindex="0" role="group" aria-label="異端の門の広場。タップまたは指を滑らせて移動。矢印キーも使用できます。">
      <div id="rareGateWorld" class="rare-gate-world" style="width:${worldW}px;height:${worldH}px;--rare-floor:url('${url(floor)}')">
        ${points.map(({boss:q,x,y,w,h})=>`<div class="rare-field-building ${q.id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${Math.round(y)}">${img('rare_gate_'+q.id.slice(3),'rare-field-arch')}<button type="button" class="rare-field-door" data-rare-door="${q.id}" aria-label="${q.name}の門へ移動" aria-pressed="false"></button></div>`).join('')}
        <div id="rareGatePlayer" class="rare-field-player" aria-hidden="true" style="left:${pos.x}px;top:${pos.y}px"><i></i>${img(hero,'rare-field-hero')}</div>
      </div>
    </div>
    <div class="rare-field-action"><span id="rareGateStatus" class="rare-field-sr" aria-live="polite">門に近づいてください</span><button class="btn main" id="rareGateEnter" disabled>門に入る</button></div>`, 'page rare-gate-page rare-field-page',roomKey('rareBossGate'));
  $('evmap').onclick=()=>map(true);
  const field=$('rareGateField'),world=$('rareGateWorld'),player=$('rareGatePlayer'),status=$('rareGateStatus'),confirm=$('rareGateEnter');
  const valid=()=>run===snapshot&&run.node===at&&field.isConnected!==false&&!busy;
  const doors=Array.from(field.querySelectorAll('[data-rare-door]'));
  const metrics=()=>{const r=field.getBoundingClientRect();return {w:field.clientWidth||r.width||320,h:field.clientHeight||r.height||430,left:(r.left||0)+(field.clientLeft||0),top:(r.top||0)+(field.clientTop||0)};};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function desiredCamera(){const m=metrics();return {x:clamp(pos.x-m.w*.50,0,Math.max(0,worldW-m.w)),y:clamp(pos.y-m.h*.68,0,Math.max(0,worldH-m.h))};}
  function cameraFrame(snap=false,dt=1/60){
    const goal=desiredCamera(),blend=snap?1:1-Math.exp(-12*dt);
    camera.x+= (goal.x-camera.x)*blend;camera.y+=(goal.y-camera.y)*blend;
    if(dist(camera,goal)<.5)camera=goal;
    world.style.transform=`translate3d(${-camera.x}px,${-camera.y}px,0)`;
    return dist(camera,goal)>.5;
  }
  const nearDoor=()=>{
    let result=null,min=34;
    for(const q of points){const d=dist(pos,{x:q.px,y:q.py});if(d<=min){result=q;min=d;}}
    return result;
  };
  function render(moving){
    player.style.left=pos.x+'px';player.style.top=pos.y+'px';player.style.zIndex=String(Math.round(pos.y)+2);
    player.classList.toggle('moving',moving);
    // A tall foreground structure must not hide the walking character when
    // the player circles behind it. Only that occluding building is faded.
    for(const door of doors){const q=points.find(p=>p.boss.id===door.dataset.rareDoor);if(q)door.parentElement?.classList.toggle('occluding',pos.y<q.y&&pos.y>q.y-q.h+30&&Math.abs(pos.x-q.x)<q.w*.38);}
    const next=moving?null:nearDoor();
    if(next!==near){
      near=next;
      for(const door of doors){const here=near?.boss.id===door.dataset.rareDoor;door.classList.toggle('near',here);door.setAttribute('aria-pressed',String(here));}
      status.textContent=near?near.boss.name:'門に近づいてください';
    }
    confirm.disabled=moving||!near;
  }
  function walk(t){
    frame=0;if(!valid())return;
    const dx=target.x-pos.x,dy=target.y-pos.y,d=Math.hypot(dx,dy),dt=last?clamp((t-last)/1000,0,.05):1/60;last=t;
    const step=245*dt,arrived=d<=step||d<.1;
    if(arrived)pos={...target};else pos={x:pos.x+dx/d*step,y:pos.y+dy/d*step};
    render(!arrived);
    const cameraMoving=cameraFrame(false,dt);
    if(!arrived||cameraMoving)frame=requestAnimationFrame(walk);else last=0;
  }
  function move(x,y){
    if(!valid())return;
    target={x:clamp(x,margin,worldW-margin),y:clamp(y,margin,worldH-margin)};
    if(dist(pos,target)<.5){pos={...target};render(false);cameraFrame(true);return;}
    render(true);
    if(!frame){last=0;frame=requestAnimationFrame(walk);}
  }
  function point(e){const m=metrics();return {x:e.clientX-m.left+camera.x,y:e.clientY-m.top+camera.y};}
  for(const door of doors)door.addEventListener('click',()=>{
    const q=points.find(q=>q.boss.id===door.dataset.rareDoor);if(q)move(q.px,q.py);
  });
  field.addEventListener('pointerdown',e=>{
    if(!valid()||e.target.closest('[data-rare-door]')||e.button>0)return;
    tracking=e.pointerId;field.setPointerCapture?.(e.pointerId);const p=point(e);move(p.x,p.y);e.preventDefault();
  });
  field.addEventListener('pointermove',e=>{if(tracking!==e.pointerId)return;const p=point(e);move(p.x,p.y);});
  const end=e=>{if(tracking===e.pointerId)tracking=null;};
  field.addEventListener('pointerup',end);field.addEventListener('pointercancel',end);field.addEventListener('lostpointercapture',end);
  field.addEventListener('keydown',e=>{
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!dir)return;e.preventDefault();move(target.x+dir[0]*48,target.y+dir[1]*48);
  });
  cameraFrame(true);render(false);
  if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{if(field.isConnected===false){observer.disconnect();return;}cameraFrame(true);});observer.observe(field);}
  confirm.onclick=()=>{
    const chosen=nearDoor();
    if(!chosen||near!==chosen||dist(pos,target)>.5||!valid())return;
    const prior=outcomeCopy(run);if(!C.chooseRareGate(run,chosen.boss.id,meta))return;
    if(!save()){run=prior;rareBossGate(pos);say('保存できませんでした。鍵は消費されていません。');return;}
    seen(['it_rare_gate_key']);SFX.play('gate');fight();
  };
}

// ---------- 鏡の世界の物語（原画スプライトを使用） ----------
const STORY = {
 hoshi:{bg:'sc_hoshi_gate',hero:'hero_hoshi',heading:'星の向こうから',line:'……あれ？　静かな宇宙に、エシュレンが現れた。',ritual:'エシュレンは星々を集め、静かに呪文を唱える。',next:'鏡の世界への道が開いた！　エシュレンが仲間になった。',duration:5900,cue:1000},
 lunaPrison:{bg:'sc_luna_prison',hero:'hero_luna',heading:'鏡の牢獄',line:'鏡の奥に、囚われたイシュメルの姿が……。',next:'結界を破るには、この層のボスを倒さなければ。',duration:4200,cue:600},
 lunaRescue:{bg:'sc_luna_prison',hero:'hero_luna',heading:'月の救出',line:'ボスの魔力が消え、結界がほどけていく。',next:'イシュメルが自由になった！　次の冒険から選べる。',duration:4400,cue:1300}
};
function storyScene(k,next){
 const q=STORY[k];if(!q)return next();
 const soft=!!set.soft;let finished=false,timer=null,cue=null,ritualCue=null;close();MUS.play('event_amb');
 page(`<section id="storyScene" class="story-scene ${k}${soft?' story-soft':''}" aria-label="${q.heading}"><header><span>忘れられた世界</span><h1>${q.heading}</h1></header><div class="story-stage">${rimg(q.bg,'story-bg')}<i class="story-glimmer" aria-hidden="true"></i>${rimg(q.hero,'story-character')}${k.startsWith('luna')?rimg('fx_luna_prison','story-cage'):''}${k==='hoshi'?`<div class="story-ritual" aria-hidden="true">${[0,1,2].map(i=>rimg('fx_star','story-star s'+i)).join('')}${rimg('fx_hoshi_mirror','story-mirror')}</div>`:''}</div><div class="story-copy"><p>${q.line}</p>${q.ritual?`<p class="story-ritual-copy">${q.ritual}</p>`:''}<strong>${q.next}</strong></div><button class="btn story-skip" id="storySkip">スキップ　›</button></section>`,'page story-page');
 const el=$('storyScene');
 const finish=()=>{if(finished||$('storyScene')!==el)return;finished=true;clearTimeout(timer);clearTimeout(cue);clearTimeout(ritualCue);next();};
 $('storySkip').onclick=finish;
 cue=setTimeout(()=>{if(!finished&&$('storyScene')===el)SFX.play(k==='lunaPrison'?'opening':k==='lunaRescue'?'heal':'reveal',{n:0});},q.cue);
 if(k==='hoshi')ritualCue=setTimeout(()=>{if(!finished&&$('storyScene')===el)SFX.play('gateFinal');},3500);
 timer=setTimeout(finish,q.duration);
}
// 結果を保存してから物語へ入る。途中リロードでは同じ演出・結果を再開するだけで、勝利は二重計上しない。
function resumeStoryClear(){
 const q=meta.storyPending;
 if(!q || q.k!=='hoshi' || !q.s || !q.r)return false;
 if(run&&run.seed===q.s.seed&&run.course===q.s.course){run=null;save();}
 const done=()=>{C.finishStory(meta,q.k);delete meta.storyPending;saveMeta();cleared(q.s,q.r,q.nw?C.course(q.nw):null,q.nh,'hoshi');};
 if(meta.storySeen?.hoshi)done();else storyScene('hoshi',done);
 return true;
}
// ---------- 最終ボス戦・一度だけの時の巻き戻し ----------
function resumeRewind(){
  if(labSession||!run)return false;
  if(run.rewindPending){rewindChoice();return true;}
  if(run.phase==='rewindRetry'&&run.rewindRetry){rewindChant();return true;}
  return false;
}
function rewindChoice(){
  const lost=run;if(!lost?.rewindPending)return;
  MUS.play('event_amb');
  const saved=write(K.run,lost);
  page(`<section class="rewind-scene"><h1>もう一度だけ</h1>${img('hero_luna','rewind-portrait')}<p class="say">イシュメルが、時を戻そうとしている。</p><small>ボス戦の直前に戻る。この冒険で一度だけ。</small>${saved?'<button class="btn main" id="rewindYes">時を戻す</button><button class="btn" id="rewindNo">諦める</button>':'<p class="say">保存できませんでした。</p><button class="btn main" id="rewindSaveRetry">保存を再試行</button>'}</section>`,'page rewind-page');
  if(!saved){$('rewindSaveRetry').onclick=rewindChoice;return;}
  $('rewindYes').onclick=()=>{
    if(run!==lost||busy)return;const restored=C.restoreRewind(lost);if(!restored)return;
    busy=true;if(!write(K.run,restored)){busy=false;return rewindChoice();}
    run=restored;SFX.play('confirm');rewindChant();
  };
  $('rewindNo').onclick=()=>{
    if(run!==lost||busy)return;busy=true;
    // 敗北を含め、結果ジャーナルで一度だけ確定する。保存失敗時も巻戻し選択を元のまま残す。
    const result=lost.rewindPending;delete lost.rewindPending;delete lost.rewindCheckpoint;lost.rewindUsed=true;ended(result,true);
  };
}
function rewindChant(){
  const restored=run,spell={text:'rɯŋ mel ka',meaning:'忘れられた時よ、返れ'}; // ネヴラ語：rɯŋ（忘れられた時間）＋mel（返す）＋ka（祈願）
  const glyph=window.CHANT?CHANT.NEVRA.enc(spell.text):spell.text;
  page(`<section class="rewind-scene rewind-cast"><h1>時の返礼</h1><div class="rewind-ring">${img('hero_luna','rewind-portrait')}</div><div class="rewind-words"><span class="nev">${glyph}</span><small>「${spell.meaning}」</small></div><button class="btn main" id="rewindFight">再挑戦</button></section>`,'page rewind-page');
  $('rewindFight').onclick=()=>{
    if(run!==restored||busy)return;busy=true;restored.phase='node';
    if(!write(K.run,restored)){restored.phase='rewindRetry';busy=false;return rewindChant();}
    SFX.play('gate');fight();
  };
}
// ---------- 戦闘 ----------
function fight(){
  if(resumeRewind())return;
  const pending=C.storyKind(meta,run,'beforeBoss');
  if(pending){const r=run,id=run.node;return storyScene(pending,()=>{if(run!==r||run.node!==id)return;C.finishStory(meta,pending);saveMeta();fight();});}
  const n = C.node(run, run.node); $('tray').innerHTML = run.balls.map(b => `<span class="slot">${img(C.ballImg(b))}${dots(b)}<em>${b.lv}${C.formRank(b)>1?["","","Ⅱ","Ⅲ"][C.formRank(b)]:""}</em></span>`).join(''); $('tray').style.setProperty('--n', run.balls.length>8?6:Math.max(6,run.balls.length)); $('tray').classList.toggle('many-orbs',run.balls.length>8); $('tray').classList.toggle('wide-tray',run.balls.length>6); $('tray').scrollLeft=0; page('<p class="say" style="margin:auto">準備中…</p>');
  if (n.type === 'boss' && run.arts.includes('neck')) run.hp = P().maxHp; /* ボスの首飾り */
  const p = P(); if (DEV && dev.pow) { p.atk *= 10; p.bpow *= 10; }
  if (DEV && dev.ra && !['abyss','rift'].includes(n.type)) run.forceRare = dev.ra; /* 開発用: 低確率の強敵を必ず出す */
  const savedRetry=run.rewindRetry,retry=savedRetry&&savedRetry.course===run.course&&savedRetry.layer===run.layer&&savedRetry.node===run.node?savedRetry:null;if(savedRetry&&!retry)delete run.rewindRetry;
  const priorCP=run.rewindCheckpoint,before=priorCP?.before;
  const savedCP=C.rewindEligible(run)&&before?.seed===run.seed&&before.course===run.course&&before.layer===run.layer&&before.node===run.node&&!!before.hard===!!run.hard?priorCP:null;
  // 古い保存で準備薬だけ消されていた場合も、決戦の元の記録から取り戻す。
  if(savedCP&&!Object.hasOwn(run,'preDrinks')&&Array.isArray(savedCP.before.preDrinks))run.preDrinks=[...savedCP.before.preDrinks];
  if(savedCP&&!Object.hasOwn(run,'preItems')&&Array.isArray(savedCP.before.preItems))run.preItems=[...savedCP.before.preItems];
  const encounter=n.type==='abyss'?C.abyssEncounter(run):n.type==='rift'?C.riftEncounter?.(run):null;
  const seed=encounter?.seed??retry?.seed??savedCP?.seed??((run.layer || 1)>1?C.hash(run.seed,run.node,'arena',run.layer):C.hash(run.seed,run.node,'arena')),big=retry?.big??savedCP?.big??(!DEV?-1:n.type==='elite'?dev.el:n.type==='boss'?dev.bo:-1);
  if(!labSession&&C.rewindEligible(run)){
    const prior=run.rewindCheckpoint;run.rewindCheckpoint=savedCP||C.rewindCheckpoint(run,seed,big);
    if(!write(K.run,run)){run.rewindCheckpoint=prior;page('<p class="say">ボス戦の記録を保存できませんでした。</p><button class="btn main" id="re">再試行</button>');$('re').onclick=fight;return;}
  }
  const checkpoint=run.rewindCheckpoint,combatSeed=encounter?.combatSeed??(checkpoint||retry?C.hash(seed,'rewind-combat'):undefined);
  // The new normal-boss recording must not even start fetching for a rare
  // boss. Battle.start selects the encounter synchronously, before its asset
  // loading promise settles; keep the rare intro's own existing music clock.
  const normalBossCue=n.type==='boss'&&['cave','desert','glacier'].includes(run.course)&&MUS.recordedEnabled;
  if(!normalBossCue)music();
  const started=Battle.start({run, node: n, P: p, big, onSeen: k => seen([k]), seed, combatSeed,bossKey:C.rareGateSelection(run,meta)?.bossKey??retry?.bossKey??checkpoint?.bossKey,onBossSelected:checkpoint?key=>{checkpoint.bossKey=key;return write(K.run,run);}:undefined, set, onPreparedDrinks: () => { if(checkpoint||retry)return;const snap = read(K.run, null); if (snap) { delete snap.preDrinks; delete snap.preItems; write(K.run, snap); } }, onEnd: ended}); if(normalBossCue){if(Battle.B?.rareBoss)MUS.stop();else music();} started.then(() => { if (DEV && Battle.B) Battle.B.god = dev.god; }).catch(e => { Battle.stop(); page(`<p class="say" style="margin:auto">読み込みに失敗しました。接続を確認して再試行してください。</p><button class="btn main" id="re">もう一度</button>`); $('re').onclick = fight; console.error(e); });
}
const music = () => { if (!run) return; if(!MUS.on){MUS.stop();if(window.RAREBGM)RAREBGM.stop();ADAPT.stop();return;} if (window.Battle && Battle.B && Battle.B.rareBgm && window.RAREBGM) { if (MUS.on) RAREBGM.start(Battle.B.rareBgm,{phase:Battle.B.rareBgmPhase||0}); else RAREBGM.stop(); return; } /* 低確率の強敵の専用曲 */ const n = C.node(run, run.node); MUS.heat(0); if (ADAPT.on && run.course === 'forest') { MUS.stop(); ADAPT.start('forest'); return; } if(MUS.playBattle){MUS.playBattle(run.course,run.layer||1,n?.type||'battle');}else{MUS.floor = Math.min(3,run.layer||1); MUS.play(n && n.type === 'elite' && run.course !== 'overworld' ? 'elite' : (n && n.type === 'boss' ? 'boss_' : 'battle_') + run.course);} }; // 戦闘はコースの曲、エリートはハウス、ボスはボスの曲
function outcomeSaveScreen(){
 page('<div class="plate"><b>戦闘結果の保存</b></div><p class="say">戦闘結果を保存できませんでした。空き容量を確認して再試行してください。</p><button class="btn main" id="outcomeSaveRetry">保存を再試行</button>');
 $('outcomeSaveRetry').onclick=retryOutcome;
}
function retryOutcome(){
 const q=outcomeRecovery;if(!q||q.journal.slot!==activeSlot)return;
 if(!persistOutcome(q.journal))return outcomeSaveScreen();
 outcomeRecovery=null;slotWriteFailures.clear();touchSlot();return q.after();
}
function commitBattleOutcome(apply){
 if(outcomeRecovery)return outcomeSaveScreen();
 if(labSession)return apply()();
 // UI is synchronous up to the returned continuation. No achievements escape the staged commit.
 outcomeStage=true;let after;
 try{after=apply();}finally{outcomeStage=false;}
 outcomeRecovery={journal:{slot:activeSlot,run:outcomeCopy(run),meta:outcomeCopy(meta)},after};
 return retryOutcome();
}
function ended(r,abandoned=false){
  if(r?.abyss&&!C.abyssAccepted?.(run))return;
  if(!abandoned&&!labSession&&C.rewindLoss(run,r)){run.rewindPending=JSON.parse(JSON.stringify(r));Battle.stop();ADAPT.stop();return rewindChoice();}
  return commitBattleOutcome(()=>applyBattleOutcome(r));
}
// Presentation-only numbers, captured from the resolved battle before merging records.
function victorySnapshot(run,meta,r){
 const positive=v=>Number.isFinite(v)&&v>0?Math.floor(v):0;
 const damage=Object.values(r.weaponStats||{}).reduce((n,w)=>n+(Number.isFinite(w?.damage)?Math.max(0,w.damage):0),0);
 const old=C.characterRecord(meta,C.recordCharacterKey(run));
 const measured=r.record?.v===1&&!r.lab&&!r.forcedWin&&!r.forcedRecord;
 const best=measured&&old.battles>0&&(positive(r.combo)>old.maxCombo&&old.maxCombo>0);
 return {kills:positive(r.kills),damage:Math.round(damage),hasDamage:!!Object.keys(r.weaponStats||{}).length,combo:positive(r.combo),bestCombo:!!best};
}
function applyBattleOutcome(r){
  if(run){delete run.rewindCheckpoint;delete run.rewindRetry;}
  const abyssNode=run&&C.node(run,run.node)?.type==='abyss';
  if(abyssNode&&r.win&&(!C.abyssAccepted(run)||!C.abyssEncounter(run)||run.arts.includes('abyss_core')||r.win!==true||r.abyss!==true||r.abyssDefeated!==2||r.boss!==false||r.lab||r.forcedWin)){
    Battle.stop();ADAPT.stop();return ()=>abyssRetry();
  }
  if(!labSession&&C.recordBossPast(meta,run,r)){meta.z||={};meta.z[r.bossKey]=1;meta.zn=[...new Set([...(meta.zn||[]),r.bossKey])];saveMeta();}
  const story=r.win&&r.boss?C.storyKind(meta,run,'victory'):null;
  const payoff=r.win?victorySnapshot(run,meta,r):null;const previousRun=C.characterRecord(meta,C.recordCharacterKey(run));
  Battle.stop(); ADAPT.stop(); if (r.win) courseMapMusic(); const growth=C.mergeFightStats(run,r)||[]; if(!labSession)for(const [k,n] of C.recordCharacterBattle(meta,run,r))ach(k,n,!r.win||r.boss); run.time += r.time; run.kills += r.kills; run.combo = Math.max(run.combo || 0, r.combo || 0); const end = !r.win || r.boss; for(const [k,n] of C.achievementBattle(run,r))ach(k,n,end); if (r.kills) ach('kill', r.kills, end); if (r.bombK) ach('bombk', r.bombK, end);
  if (!r.win) { if(!labSession)C.finalizeCharacterRun(meta,run);const s = run; run = null; save(); return ()=>over(s, r); }
  run.hp = r.hp; const pactVictory=C.omenVictory(run,r,perm());run.gold+=pactVictory.gold;if(pactVictory.gold||pactVictory.heal)say('旅の契約：'+[pactVictory.gold?'+'+pactVictory.gold+'金':'',pactVictory.heal?'HP +'+pactVictory.heal:''].filter(Boolean).join('・')); const curseLoss=C.curseWinCost(run); if (r.nodmg) ach('nodmg', 1, end); if (r.big) ach('big', 1, end); if (r.rareWin) ach('rare', 1, end); delete run.forceRare;
  const n = C.node(run, run.node), p = P();
  if(n.type==='abyss'){
    oathCut();
    // Keep only picked-up coins and existing passive victory benefits.
    const gold=Math.round(r.coins*p.gold*(run.hard?D.HARD.gold:1))+(run.arts.includes('tree')?8:0);
    const h=p.regen?C.heal(run,p.regen,perm()):0;
    let egg='';
    if(run.arts.includes('egg')&&(run.eggN=(run.eggN||0)+1)%3===0){
      const c=run.balls.filter(b=>b.lv<C.levelCap(run));if(c.length){const b=C.pick(R('abyss-egg'),c);b.lv++;egg=C.ballName(b)+' Lv'+b.lv;}
    }
    run.gold=Math.max(0,run.gold+gold);
    const prize=C.abyssComplete(run,r);
    if(!prize){save();return ()=>abyssRetry();}
    save();return ()=>abyssWin(prize,{growth,gold,curseLoss,h,egg});
  }
  if (n.type === 'rift') {
    const er = R('egg'), rank = C.riftComplete(run), abyssWasOpen=!!C.abyssUnlocked?.(meta);
    if (!rank) { save(); return ()=>map(); } ach('rift_win',1,true); ach('visit_rift',1,true); const abyssNew=!abyssWasOpen&&!!C.abyssUnlocked?.(meta);
    oathCut(); const h = p.regen ? C.heal(run, p.regen, perm()) : 0, gold = Math.round(r.coins * p.gold * (run.hard ? D.HARD.gold : 1)) + (run.arts.includes('tree') ? 8 : 0); run.gold = Math.max(0, run.gold + gold);
    let egg = ''; if (run.arts.includes('egg') && (run.eggN = (run.eggN || 0) + 1) % 3 === 0) { const c = run.balls.filter(b => b.lv < C.levelCap(run)); if (c.length) { const b = C.pick(er, c); b.lv++; egg = `／卵：${C.ballName(b)} Lv${b.lv}`; } }
    save(); return ()=>{SFX.play('jackpot');return done(`<b>異界のプリズム</b><br>段階 ${rank}/3<br>威力 +15%・反射回数 +1<br>新効果：${D.PRISM_EFFECTS[rank-1].name}<br><small>金貨 ${gold >= 0 ? '+' : ''}${gold}${curseLoss?'／狩られる者 -'+curseLoss+'金':''}${h ? '／HP +' + h : ''}${egg}</small>${abyssNew?'<br><small>異界の深淵が解放された。次の旅から第2・3層にまれに現れる。</small>':''}`, ['sc_room_rift', 'hero_cheer'], null, fold(C.prismDescription(rank)));};
  }
  // Overworld Layer 3 now leads directly to three consecutive preparation rooms. No extra card/art roll or automatic layer heal.
  if(r.boss&&run.course==='overworld'&&run.layer===3&&C.finalLayer(run)===4){
    oathCut();const gold=Math.round((60+r.coins)*p.gold*(run.hard?D.HARD.gold:1)*C.hexRewardGold(run,true)*C.curseEliteGold(run));run.gold=Math.max(0,run.gold+gold);if(run.hard&&C.hexPool(run).length){run.phase='reward';run.reward={boss:true,directDescent:true,gold,curseLoss};run.reward.hexChoices=C.bossHexChoices(run);save();return ()=>reward(true);}C.leave(run);C.nextLayer(run,{gold,curseLoss});save();return ()=>finalDescent(gold,curseLoss);
  }
  if (r.boss && (run.layer || 1) < C.finalLayer(run)) { const rr = R('boss'), gold = Math.round((60 + r.coins) * p.gold * (run.hard ? D.HARD.gold : 1) * C.hexRewardGold(run,true) * C.curseEliteGold(run)); oathCut(); run.gold = Math.max(0,run.gold+gold); run.phase = 'reward'; run.reward = {payoff,gold, curseLoss, h: 0, boss: true, ...C.materialRewardPlan(run,r,n), growth, nodmg: r.nodmg, cards: C.cards(run, rr, C.ascRewardCount(run), {boss:true,luck: p.luck + .5, min: 2, boost: 1, curse: D.HARD.curseElite, force: DEV ? dev.rar : -1})}; if(!C.HERO_BLESSING_REPLACE_BOSS_ART){ const u = new Set(run.reward.cards.filter(c => c.k === 'art').map(c => c.a)), as = []; for (let k = 0; k < 3; k++) { const a = C.artCard(run, rr, u, 3, 2) || C.artCard(run, rr, u); if (a) as.push(a); } if (as.length) run.reward.arts = as; } if(story==='lunaRescue')run.reward.story=story;run.reward.hexChoices=C.bossHexChoices(run); /* 層のボス: 通常カード・素材。アーティファクトの廃止は独立した仮スイッチ。 */ save(); return ()=>reward(true); } // 層のボス: いい報酬をもらって次の層へ
  if (r.boss) { const measuredRun=!labSession&&C.finalizeCharacterRun(meta,run);if(measuredRun&&previousRun.completedRuns>0){const latest=C.characterRecord(meta,C.recordCharacterKey(run));payoff.bestRunDamage=previousRun.maxRunDamage>0&&latest.maxRunDamage>previousRun.maxRunDamage;payoff.bestRunKills=previousRun.maxRunKills>0&&latest.maxRunKills>previousRun.maxRunKills;}run.clearPayoff=payoff;oathCut(); const o = C.opened(meta), ho = C.hardOpen(meta); C.recordAscClear(meta,run); ach('w_' + run.course, 1, true); if (run.hard) ach('h_' + run.course, 1, true); for(const [k,n] of C.achievementClear(run))ach(k,n,true); const s = run, nw=C.opened(meta)>o?D.COURSES[C.opened(meta)-1]:null, nh=C.hardOpen(meta)&&!ho;
    if(story==='hoshi'){meta.storyPending={k:'hoshi',s,r,nw:nw?.id||null,nh};saveMeta();run=null;save();return ()=>resumeStoryClear();}
    run=null;save();return ()=>cleared(s,r,nw,nh,['curse','ion'].includes(story)?story:null); }
  oathCut(); const rr = R('reward'), gold = Math.round((10 + n.r * 1.5 + rr() * 8 + r.coins + (C.rewardElite(n) ? 35 : 0)) * p.gold * (run.hard ? D.HARD.gold : 1) * C.hexRewardGold(run,C.rewardElite(n)) * (C.rewardElite(n)?C.curseEliteGold(run):1)) + (run.arts.includes('tree') ? 8 : 0) /* 金のなる木 */, h = p.regen ? C.heal(run, p.regen, perm()) : 0; run.gold = Math.max(0,run.gold+gold); let egg = null; if (run.arts.includes('egg') && (run.eggN = (run.eggN || 0) + 1) % 3 === 0) { const c = run.balls.filter(b => b.lv < C.levelCap(run)); if (c.length) { egg = C.pick(R('egg'), c); egg.lv++; } } /* ふしぎな卵 */
  run.phase = 'reward'; run.reward = {payoff,gold, curseLoss, h, elite: C.rewardElite(n), trialElite: !!n.trialElite, ...C.materialRewardPlan(run,r,n), growth, nodmg: r.nodmg, cards: C.cards(run, rr, C.ascRewardCount(run), {luck: p.luck + (run.hard ? D.HARD.luck : 0), min: C.rewardElite(n) ? 2 : 0, max: C.rewardElite(n) ? 2 : 3, boost: 0, /* エリート: カードはエピック（春さんの決め）。アーティファクトはレア以上 */ curse: C.rewardElite(n) ? D.HARD.curseElite : D.HARD.curse, force: DEV ? dev.rar : -1}), egg: egg ? `${C.ballName(egg)} Lv${egg.lv}` : null}; if (C.rewardElite(n)) { const u = new Set(run.reward.cards.filter(c => c.k === 'art').map(c => c.a)), as = C.eliteArtCards(run,rr,u); if (as.length) run.reward.arts = as; } if (r.rareWin) rareReward(r, rr); save(); return ()=>reward(true);
}
/* 低確率の強敵を倒したときの、特別な報酬（お金の上乗せ・アーティファクト3択・放浪者は専用のアーティファクトも） */
function rareReward(r, rr){ const q = D.RARE[r.rareWin], w = run.reward; if (!q) return; const add = Math.round(w.gold * (q.gold - 1)); run.gold += add; w.gold += add; const u = new Set((w.cards || []).filter(c => c.k === 'art').map(c => c.a)), as = []; for (let k = 0; k < 3; k++) { const a = (q.legend && k === 0 ? C.artCard(run, rr, u, 3, 3) : null) || C.artCard(run, rr, u, 3, q.artMin) || C.artCard(run, rr, u); if (a) as.push(a); } if (as.length) w.arts = as; w.rare = q.id; if (q.art && !run.arts.includes(q.art)) { w.art = q.art; seen(['art_' + q.art]); } }
/* 灰の誓い: 戦闘勝利のたびに最大HP -4。30より下がらない */
function oathCut(){ if (!(run.curses || []).includes('oath')) return; if (run.char === 'curse') { run.oathUp = Math.min(20, (run.oathUp || 0) + 1); return; } /* 呪いの子: 灰の誓いの反転 */ const m = P().maxHp; if (m > 30) { run.stats.hp -= Math.min(4, m - 30); run.hp = Math.min(run.hp, P().maxHp); } }
function bossHexPick(){
 const w=run.reward,choices=C.bossHexChoices(run);if(!choices.length)return reward();
 const quiet=!!set.soft||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 page(`<section class="hex-curse-page${quiet?' hex-curse-quiet':''}"><div class="hex-residue" aria-hidden="true">${rimg('title_c_clouddark','hex-fog hex-fog-back')}${img('hero_hurt','hex-residue-hero')}${rimg('title_c_cloudlight','hex-fog hex-fog-front')}</div><div class="hex-curse-content"><h1>呪いが宿った</h1><p class="say">ヘックスを1つ選ぶ</p><div class="hex-choice-list">${choices.map((h,i)=>`<button class="hex-choice" id="hexChoice${i}" aria-label="${D.HEXES[h].name}を選ぶ">${hexFace(h)}</button>`).join('')}</div><small>この冒険中は解除できない</small></div></section>`,'page',roomKey('bossHex'));
 if(!quiet)SFX.play('dark');
 const choose=id=>{if(busy||run.reward!==w)return;const prior=outcomeCopy(run);if(!C.chooseBossHex(run,id,perm()))return;if(!save()){run=prior;bossHexPick();return;}SFX.play('curse');reward();};
 choices.forEach((h,i)=>{$('hexChoice'+i).onclick=()=>choose(h);});
}
const playedVictoryRewards=new WeakSet();
function playRewardVictory(w,show){
 if(!show||!w||playedVictoryRewards.has(w)||!MUS.recordedEnabled||!MUS.on)return;
 const r=run,n=C.node(r,r.node),variant=(Number(n?.r)||0)+(Number(r.layer)||0);
 const id=w.elite||w.trialElite||w.boss?'victory_elite':variant%2?'victory_a':'victory_b';
 if(!window.RECORDEDBGM?.resolve(id,r.layer||1))return;
 playedVictoryRewards.add(w);
 const resume=()=>{if(run===r&&run.reward===w&&run.phase==='reward'&&MUS.on)courseMapMusic();};
 MUS.play(id,{floor:r.layer||1,fallbackId:'map',onNaturalEnd:resume,onUnavailable:resume});
}
function reward(show){
  const existing=run.reward,old=existing?.boss?outcomeCopy(run):null;
  if(C.removeBossArtRewards(run)&&save()===false){run=old;page('<p class="say">報酬を保存できませんでした。</p><button id="bossRewardRetry" class="btn main">再試行</button>');$('bossRewardRetry').onclick=()=>reward(show);return;}
  if(C.bossHexChoices(run).length)return bossHexPick();
  if(run.reward?.story==='lunaRescue'){
    const r=run,w=run.reward,done=()=>{if(run!==r||run.reward!==w)return;C.finishStory(meta,'lunaRescue');delete w.story;w.rescuedLuna=true;saveMeta();save();reward(show);};
    if(!meta.storySeen?.lunaRescue)return storyScene('lunaRescue',done);
    delete w.story;w.rescuedLuna=true;save();
  }
  if(run.reward?.directDescent){const w=run.reward,prior=outcomeCopy(run);C.leave(run);C.nextLayer(run,{gold:w.gold,curseLoss:w.curseLoss});if(!save()){run=prior;page('<p class="say">進行を保存できませんでした。</p><button class="btn main" id="hexRetry">再試行</button>');$('hexRetry').onclick=()=>reward();return;}return finalDescent(w.gold,w.curseLoss);}
  const w = run.reward, lose = w.art && !run.arts.includes(w.art); if (lose) {const prior=outcomeCopy(run);C.apply(run,{k:'art',a:w.art,r:1},perm());if(save()===false){run=prior;page('<p class="say">報酬を保存できませんでした。</p><button id="rewardRetry" class="btn main">再試行</button>');$('rewardRetry').onclick=()=>reward();return;}} /* 前のセーブ: 自動でもらうアーティファクト */
  if(w.cardDone&&w.materialPending&&!w.materialDone)return materialPick();
  if (w.cardDone && w.arts && !w.artDone) return artPick();
  // Legacy save was paused on a boss artifact selection. The ordinary
  // reward is already settled; continue without reclaiming the old artifact.
  if(C.HERO_BLESSING_REPLACE_BOSS_ART&&w.boss&&w.cardDone){const prior=outcomeCopy(run);leaveTracked();if(save()===false){run=prior;page('<p class="say">報酬を保存できませんでした。</p><button id="bossRewardRetry" class="btn main">再試行</button>');$('bossRewardRetry').onclick=()=>reward(show);return;}return deeper();}

  playRewardVictory(w,show);
  page(`${w.payoff&&typeof payoffMarkup==='function'?payoffMarkup(w.payoff,{gold:w.gold,elite:w.elite||w.trialElite,boss:w.boss,nodmg:w.nodmg,rare:w.rare,growth:(w.growth||[]).length},!!show):`<div class="plate">${img('ui_clear')}<b>${w.boss ? 'ボス撃破！' : w.nodmg ? '無傷で勝利！' : '勝利！'}</b></div>`}${w.rescuedLuna?`<div class="story-unlock">${rimg('hero_luna','story-unlock-hero')}<div><small>新しい仲間！</small><b>イシュメル</b><span>次の冒険から選べる</span></div></div>`:''}<div class="row">${w.payoff&&typeof payoffMarkup==='function'?'':`<span class="chip">${img('ic_coin')}${w.gold>=0?'+':''}${w.gold}</span>`}${w.curseLoss?'<span class="chip cu">狩られる者 -'+w.curseLoss+'金</span>':''}${w.h ? `<span class="chip">${img('fx_heal')}HP +${w.h}</span>` : ''}${w.art ? `<span class="chip">${img(D.ARTS[w.art].img)}${D.ARTS[w.art].name}　${D.ARTS[w.art].desc}</span>` : ''}${w.egg ? `<span class="chip">${img('node_chest')}卵から… ${w.egg}</span>` : ''}${(w.growth||[]).map(g=>`<span class="chip orb-growth">${img(g.img)} Lv${g.from}→${g.to}</span>`).join('')}</div><p class="say">報酬を1つ選ぶ${w.materialPending?'<br><small>次は玉の素材を'+C.materialProgress(w).total+'つ選べます</small>':''}${w.trialElite?'<br><small>精鋭の世界：通常戦相当の報酬</small>':''}${C.hasAsc(run,'narrow')?'<br><small>狭き門：報酬'+w.cards.length+'択</small>':''}</p><div class="cards">${w.cards.map(c => card(c,{dis:!!C.shopBlockReason(run,c),reason:C.shopBlockReason(run,c)})).join('')}</div><div class="row">${ballBtn()}${run.reroll ? `<button class="btn" id="rr">引き直す<small>残り${run.reroll}回</small></button>` : ''}<button class="btn" id="sk">見送る<small>+15金</small></button></div>${chips()}`, 'page', roomKey("reward"));
  if ($('rr')) $('rr').onclick = () => { if (busy||run.reward!==w||w.cardDone)return;const prior=outcomeCopy(run);run.reroll--; w.cards = C.cards(run, R('reroll' + run.reroll + (run.itemN || 0)), C.ascRewardCount(run), {boss:!!w.boss,luck:P().luck+(w.boss?.5:run.hard?D.HARD.luck:0),min:w.boss||w.elite?2:0,max:w.elite?2:3,boost:w.boss?1:0,curse:w.elite||w.boss?D.HARD.curseElite:D.HARD.curse,excludeArts:(w.arts||[]).map(a=>a.a)}); if(save()===false)run=prior;reward(); }; /* 引き直しの札 */
  if (show) { scr.firstChild.classList.add('show'); if(w.payoff&&typeof playPayoff==='function')playPayoff(false);else deal(w.cards.map(c => c.r), 160); }
  on('.card', (e, i) => { if (busy||run.reward!==w||w.cardDone||C.shopBlockReason(run,w.cards[i]))return;const prior=outcomeCopy(run),c=w.cards[i], material = w.materialPending&&!w.materialDone, more = material||w.arts&&!w.artDone, nx = material?materialPick:more?artPick:w.boss?deeper:map; C.apply(run, c, perm()); w.cardDone = true; if (!more) leaveTracked();if(save()===false){run=prior;reward();return;} if (c.k === 'curse'||c.k==='hex') SFX.play('curse'); else if (c.k === 'item') SFX.play('pickup'); pick(e, c.r, nx); }); $('sk').onclick = () => { if(busy||run.reward!==w||w.cardDone)return;const prior=outcomeCopy(run),material=w.materialPending&&!w.materialDone,more=material||w.arts&&!w.artDone,nx=material?materialPick:more?artPick:w.boss?deeper:map; run.gold += 15; w.cardDone = true; if(!more)leaveTracked();if(save()===false){run=prior;reward();return;}nx(); }; $('bb').onclick = () => balls(() => { fixCards(w.cards); reward(); });
}
// Extra material choice, independent of the ordinary rarity roll. The pack is
// saved on first opening and survives restart/inspection/fusion without reroll.
function materialPick(){
 const w=run.reward,{total,taken,remaining}=C.materialProgress(w);
 if(!w||!remaining)return;
 // Keep the original salt for ordinary choices. Each subsequent selection
 // receives a fresh independent pack after the last choice is committed.
 if(!Array.isArray(w.materialCards)){w.materialCards=C.rewardMaterialCards(run,R('material-pack-'+run.layer+(taken?'-'+taken:'')),C.hasAsc(run,'narrow')?3:4);save();}
 const cards=w.materialCards,valid=()=>run.reward===w&&!w.materialDone&&w.materialCards===cards&&C.materialProgress(w).taken===taken;
 const more=w.arts&&!w.artDone,nx=remaining>1?materialPick:more?artPick:w.boss?deeper:map;
 const finish=prior=>{
   if(remaining>1){w.materialTaken=taken+1;delete w.materialCards;}
   else{w.materialDone=true;if(w.materialTotal)w.materialTaken=total;if(!more)leaveTracked();}
   if(save()===false){run=prior;materialPick();return false;}return true;
 };
 const draw=()=>materialPick(),bonus=(w.materialBonuses||[]).map(id=>id==='collector'?D.OMENS.collector.name:D.ARTS.copybox.name);
 page(`<div class="plate">${img('ui_clear')}<b>追加素材</b></div><p class="say">${total>1?'素材 '+(taken+1)+' / '+total+'　玉を1つ選ぶ':'玉を1つ選ぶ'}${bonus.length?'<br><small>'+bonus.join('・')+'：追加 '+bonus.length+'つ</small>':''}${run.balls.length>=C.slots(run)?'<br><small>玉の枠に空きがない。合成して空けよう</small>':''}</p><div class="cards material-cards">${cards.map(c=>card(c,{dis:!C.materialRewardLegal(run,c)})).join('')}</div><div class="row">${ballBtn()}<button class="btn" id="materialSkip">${remaining>1?'この素材を見送る':'見送る'}</button></div>${chips()}`, 'page', roomKey('material:'+taken));
 deal(cards.map(c=>c.r),160);
 on('.material-cards .card',(e,i)=>{if(busy||!valid()||!C.materialRewardLegal(run,cards[i]))return;const prior=JSON.parse(JSON.stringify(run)),c=cards[i];C.apply(run,c,perm());if(finish(prior))pick(e,c.r,nx);});
 $('materialSkip').onclick=()=>{if(busy||!valid())return;const prior=JSON.parse(JSON.stringify(run));if(finish(prior))nx();};
 $('bb').onclick=()=>balls(draw);
}
// エリートとボスの2つめの報酬: アーティファクトを3つから1つ
function artPick(){
  const w = run.reward; page(`<div class="top"><h1>${w.rare ? enemyName(D.RARE[w.rare].name) + 'の宝' : w.boss ? 'ボスの宝' : 'エリートの宝'}</h1>${orbPeekBtn()}</div><p class="say">アーティファクトを1つ選ぶ</p><div class="cards">${w.arts.map(c => card(c)).join('')}</div>${chips()}`, 'page', roomKey('artPick')); deal(w.arts.map(c => c.r), 200);
  on('.card', (e, i) => { if(busy||run.reward!==w||w.artDone||C.shopBlockReason(run,w.arts[i]))return;const prior=outcomeCopy(run),c=w.arts[i];C.apply(run,c,perm());w.artDone=true;leaveTracked();if(save()===false){run=prior;artPick();return;}pick(e, c.r, w.boss ? deeper : map); });
}
function finalDescent(gold,curseLoss){
  if(!save()){page('<p class="say">第4層へ進む記録を保存できませんでした。</p><button class="btn main" id="finalSaveRetry">保存を再試行</button>');$('finalSaveRetry').onclick=()=>finalDescent(gold,curseLoss);return;}
  return heroBlessingIntro(true);
}
// Persist the two-step screen independently of the boss rewards and the
// next-layer map. Reload at either step returns to the same pending choice.
function heroBlessingResume(){const q=C.heroBlessingPending(run);return q?.stage==='choose'?heroBlessingPick():heroBlessingIntro();}
function heroBlessingIntro(effects=false){
 const q=C.heroBlessingPending(run);if(!q)return map();if(q.stage==='choose')return heroBlessingPick();
 const co=C.course(run.course),L=D.LAYERS[run.layer-1],next=run;
 courseMapMusic();page(`<div class="deep L${run.layer} ${co.id}"><p class="dn">${co.name}</p><h1>${run.layer===4?'第4層<br>'+D.OW_FINAL_ZONE:co.depthNames?L.name+'<br>'+co.depthNames[run.layer-1]:L.name}</h1>${q.gold!==undefined?`<p class="say deep-gain"><small>金貨 +${q.gold}${q.curseLoss?'／金貨 -'+q.curseLoss:''}</small></p>`:q.heal>0?`<p class="say deep-gain"><small>HP +${q.heal}</small></p>`:''}<button class="btn main" id="nx">進む</button></div>`,'page',roomKey('heroBlessingIntro'));
 if(effects){SFX.play(run.layer>=3?'descend3':'descend2');if(run.layer!==4)FX.at(80,()=>FX.flash(co.mirror?'#fff6d8':co.id==='space'?'#3a0a5a':run.layer>2?'#3a0008':'#24002a',.7,.6));}
 $('nx').onclick=()=>{if(run!==next||C.heroBlessingPending(run)!==q)return;const prior=outcomeCopy(run);if(!C.heroBlessingOpen(run))return;if(save()===false){run=prior;heroBlessingIntro();return;}$('nx').disabled=true;setTimeout(()=>{if(run===next&&C.heroBlessingPending(run)===q)heroBlessingPick();},260);};
}
function heroBlessingPick(){
 const q=C.heroBlessingPending(run);if(!q)return map();if(q.stage==='intro')return heroBlessingIntro();
 const next=run,choices=C.heroBlessingChoices(run),art=D.ASSET_REVISIONS?.hero_blessing_ghost?rimg('hero_blessing_ghost','hero-blessing-ghost'):'';
 page(`<section class="hero-blessing-page"><h1>英雄の亡霊</h1><div class="hero-blessing-art">${art}</div><p class="say">祝福を1つ選ぶ</p><div class="hero-blessing-choices">${choices.map((id,i)=>{const b=C.HERO_BLESSINGS[id];return `<button class="btn hero-blessing-choice" id="heroBlessing${i}" aria-label="${b.name}を選ぶ">${rimg(b.img)}<span><b>${b.name}</b><small>${b.desc}</small></span></button>`;}).join('')}</div><small>この冒険中のみ有効</small></section>`,'page',roomKey('heroBlessingPick'));
 choices.forEach((id,i)=>{$('heroBlessing'+i).onclick=()=>{if(busy||run!==next||C.heroBlessingPending(run)!==q)return;const prior=outcomeCopy(run);if(!C.takeHeroBlessing(run,id,perm()))return;if(save()===false){run=prior;heroBlessingPick();return;}SFX.play('confirm');choices.forEach((_,j)=>{$('heroBlessing'+j).disabled=true;});busy=true;setTimeout(()=>{if(run===next&&!C.heroBlessingPending(run))map();},320);};});
}
// Intermediate boss: ordinary missing-HP heal occurs exactly once, then the
// next-layer intro and the separately persisted one-time blessing.
function deeper(){
 if(!pendingDescent(run))return map();
 const p=P(),hp0=run.hp,hk=/[?&](dev|debug)\b/.test(location.search)&&(location.search.match(/[?&]heal=(\d+)/)||[])[1],h=C.heal(run,Math.round((p.maxHp-run.hp)*(hk?+hk/100:.75)),perm());
 window.__deep={L:run.layer,before:hp0,max:p.maxHp};C.nextLayer(run,{heal:h});if(window.__deep){window.__deep.after=run.hp;window.__deep.h=h;(window.__deeps=window.__deeps||[]).push(window.__deep);window.__deep=null;}const next=run;
 const show=()=>{if(run!==next)return;if(!save()){page('<p class="say">次の層へ進む記録を保存できませんでした。</p><button class="btn main" id="descentSaveRetry">保存を再試行</button>');$('descentSaveRetry').onclick=show;return;}heroBlessingIntro(true);};show();
}
// 合成で玉の並びが変わったあと、使えなくなった強化カードを入れかえる
function fixCards(cs){ cs.forEach((c, i) => { if ((c.k === 'up' && (!run.balls[c.i] || (run.balls[c.i].c === null && run.balls[c.i].e === null) || c.img !== C.ballImg(run.balls[c.i])))) cs[i] = {k: 'stat', s: 'atk', r: c.r}; }); save(); }

// ---------- 部屋 ----------
const scene = (bg, npc, cls = '') => `<div class="scene">${img(bg, 'bg')}${npc ? img(npc, 'npc ' + cls) : ''}</div>`;
function leaveTracked(){const k=C.node(run,run.node)?.type;if(['rest','event','shop','workshop','rift','altar'].includes(k))ach('visit_'+k,1,true);const g=run.gold;C.leave(run);if(run.gold>g)say('旅の契約：+'+(run.gold-g)+'金');}
function done(text, pic, how, detail=''){ if (run.phase === 'node') leaveTracked(); save(); page(`${scene(pic ? pic[0] : 'sc_event', pic ? pic[1] : 'hero_cheer', 'l').replace('class="scene"', pic && /^sc_ev_/.test(pic[0]) ? 'class="scene evs"' : 'class="scene"')}<p class="say">${text}</p>${detail}${chips()}<div class="row"><button class="btn main" id="nx">マップへ</button></div>`); $('nx').onclick = map; scr.firstChild.classList.add('show'); FX.at(60, () => { const n = scr.querySelector('.npc'), [x, y] = FX.mid(n); if (how === 'heal') { FX.hearts(x, y - 10, 14); FX.ring(x, y, '#ffb0c0', 130); } else if (/hurt/.test(n.src)) { FX.quake(); FX.burst(x, y, {n: 10, c: ['#8a7a6a', '#c8b8a0'], v: 200}); } else { FX.burst(x, y, {n: 26, v: 400}); FX.ring(x, y, '#ffe27a', 150); } }); }
// マップ専用の選択部屋。プレビューではランを書き換えず、確定でのみ C.leave と保存を行う。
function specialLeave(){ if (run.phase !== 'node') return; leaveTracked(); save(); map(); }
function roomHead(name){ return `<div class="top"><h1>${name}</h1>${orbPeekBtn()}<button class="btn mini evmap" id="evmap">地図</button></div>`; }
function specialNav(){ $('evmap').onclick = () => map(true); if ($('nx')) $('nx').onclick = specialLeave; }
function workshop(i = -1, at = -1, color = '', tap = {}){
  if(C.temperState(run))return workshopTemper();
  MUS.play('shop'); const b = run.balls[i], opts = C.workshopSlots(b), known=C.workshopKnown(run,meta,DEV&&dev.dex), z = C.workshopPreview(b, at, color,run,known), list = C.workshopColors(b, at,run,known);
  page(`${roomHead('魔法工房')}${scene('sc_room_workshop', 'npc_gear')}<p class="say">色を1回、無料で追加・交換。<small>形・Lv・進化は変わりません。発見・解放済みの属性だけ選べます。玉・属性の詳細は各ボタン。</small></p>
    <div class="balls">${run.balls.map((q, k) => ballTile(q, false, {sel: i === k ? '選択' : '', inspect: true, locked: !C.workshopSlots(q).length})).join('')}</div>
    ${b ? `<h3 class="ih">加工する色</h3><div class="row grow">${opts.map(k => `<button class="btn ${at === k ? 'main' : ''}" data-at="${k}">${C.els(b)[k] ? D.BALLS[C.els(b)[k]].name + 'を交換' : '色を追加'}</button>`).join('')}</div>` : ''}
    ${list.length ? `<h3 class="ih">新しい色を選ぶ</h3><div class="room-colors">${list.map(k=>`<div class="room-color-wrap"><button class="btn mini ${color===k?'main':''}" data-color="${k}">${img('b_'+k)}${D.BALLS[k].name}</button>${fold(attributeFullDetail(k,b),'詳細',D.BALLS[k].name+'の属性詳細')}</div>`).join('')}</div>` : (b&&opts.includes(at)?'<p class="say">交換・追加できる色がない。</p>':'')}
    ${z ? `<h3 class="ih">加工前 → 加工後</h3><div class="balls room-preview">${ballTile(b, false, {inspect:true})}${ballTile(z, false, {inspect:true})}</div><button class="btn main" id="make">この色にする</button>` : ''}
    <div class="temper-offer"><h3 class="ih">魔力注入</h3><p class="say">玉に魔力を注いで威力を強化。注ぎすぎると魔力が暴走する。</p><button class="btn main" id="temperMode" ${run.balls.some(q=>C.temperBonus(q)<C.TEMPER_CAP)?'':'disabled'}>魔力を注ぐ</button></div><button class="btn" id="nx">加工せずに去る</button>${chips()}`, 'page', roomKey("workshop"));
  specialNav();const temperMode=$('temperMode');if(temperMode)temperMode.onclick=()=>workshopTemper();on('.balls:not(.room-preview) .ball', (e, k) => {
    const slots = C.workshopSlots(run.balls[k]); if(!slots.length || i===k)return;
    workshop(k, slots.length === 1 ? slots[0] : -1, '', tap);
  });
  on('[data-at]', e => workshop(i, +e.dataset.at)); on('[data-color]', e => {
    const k=e.dataset.color;
    if(!list.includes(k))return;
    if(color!==k)workshop(i,at,k,tap);
  });
  if ($('make')) $('make').onclick = () => { const made = C.workshopApply(run, i, at, color,C.workshopKnown(run,meta,DEV&&dev.dex)); if (!made) return; ach('visit_workshop',1,true);ach('work_done'); save(); SFX.play('fuse'); done(`${C.ballName(made)} Lv${made.lv} に加工した！`, ['sc_room_workshop', 'hero_cheer']); };
}
function workshopTemper(i=-1){
 const st=C.temperState(run), current=run, roomId=run.node;
 if(!C.inRoom(run,'workshop'))return;
 MUS.play('shop');
 if(!st){
  const b=run.balls[i],eligible=!!b&&C.temperBonus(b)<C.TEMPER_CAP;
  page(`${roomHead('魔法工房')}${scene('sc_room_workshop','npc_gear')}<p class="say">魔力を注ぐ玉を選ぶ。<small>色の加工とはどちらか1つ。Lvや属性は変えません。</small></p><div class="balls temper-select">${run.balls.map((q,k)=>ballTile(q,false,{sel:i===k?'選択':'',inspect:true,locked:C.temperBonus(q)>=C.TEMPER_CAP})).join('')}</div>
  ${eligible?`<p class="say">最初は安全に威力+${Math.min(10,C.TEMPER_CAP-C.temperBonus(b))}%。その後も続けるか決められる。</p><button class="btn main" id="temperBegin">魔力注入を開始</button>`:''}
  <button class="btn" id="temperBack">色の加工へ戻る</button>${chips()}`, 'page',roomKey('workshop-temper'));
  $('evmap').onclick=()=>map(true);$('temperBack').onclick=()=>workshop();
  on('.temper-select .ball',(e,k)=>{if(C.temperBonus(run.balls[k])<C.TEMPER_CAP)workshopTemper(k);});
  if(eligible)$('temperBegin').onclick=()=>{if(run!==current||run.node!==roomId||C.temperState(run))return;const prior=outcomeCopy(run);if(!C.temperBegin(run,i))return;if(!save()){run=prior;workshopTemper(i);return;}SFX.play('fuse');workshopTemper();};
  return;
 }
 const b=run.balls[st.i],preview={...b,temper:st.total};
 page(`${roomHead('魔法工房')}${scene('sc_room_workshop','npc_gear')}<div class="temper-pot"><div class="temper-stage">魔力注入 ${st.stage+1}/4</div><div class="balls room-preview">${ballTile(preview,false,{inspect:true})}</div><strong class="temper-gain">威力 +${st.gain}%</strong><small>確定すると威力 +${st.total}%</small></div>
 ${st.nextChance!=null?`<div class="temper-risk"><b>次の魔力注入：威力 +${st.next-st.base}%</b><small>成功 ${st.nextChance}%・失敗 ${100-st.nextChance}%</small><div class="temper-meter" role="img" aria-label="成功率${st.nextChance}%"><span style="width:${st.nextChance}%"></span></div><p>失敗すると今回の強化をすべて失う。玉と以前の強化は残る。</p></div><button class="btn" id="temperPush">さらに魔力を注ぐ</button>`:''}
 <button class="btn main" id="temperBank">魔力を定着させて帰る</button>${chips()}`, 'page',roomKey('workshop-temper'));
 $('evmap').onclick=()=>map(true);
 const valid=()=>run===current&&run.node===roomId&&C.temperState(run)?.stage===st.stage;
 if(st.nextChance!=null)$('temperPush').onclick=()=>{if(!valid())return;const prior=outcomeCopy(run),r=C.temperPush(run);if(!r)return;if(!save()){run=prior;workshopTemper();return;}if(r.failed){ach('visit_workshop',1,true);SFX.play('curse');done('暴走した魔力が消えた。今回の強化は失われたが、玉は無事だ。',['sc_room_workshop','hero_hurt']);}else {SFX.play('fuse');workshopTemper();}};
 $('temperBank').onclick=()=>{if(!valid())return;const prior=outcomeCopy(run),r=C.temperBank(run);if(!r)return;if(!save()){run=prior;workshopTemper();return;}ach('visit_workshop',1,true);SFX.play('infuse_bank');done(`${C.ballName(r.orb)}の威力が+${r.gain}%！`,['sc_room_workshop','hero_cheer']);};
}
function rift(){
  if (run.st.riftAccepted && C.prismRank(run) < 3) return fight(); // リロードでも承諾済みの試練を再開
  MUS.play('event_amb'); const rank = C.prismRank(run), foe=C.riftEnemy?.(run);
  seen(['node_rift']);
  const detail=C.riftDescription(run), safeDetail=foe?detail.split(foe.name).join(revealedFoeName(foe)):detail;
  page(`${roomHead('異界の裂け目')}${scene('sc_room_rift', 'npc_mirror')}<p class="say">${foe?'エリート1体が待ち構えている。'+(C.riftMobPool(run).length?' 敵が順に加わる。':''):'亀裂の先には異界の試練が待つ。'}<br><small>亀裂を避けて敵を倒そう。敗北すると旅は終わる。</small></p>${fold(safeDetail,'試練の詳細')}<div class="item">${img('ar_rift_prism')}<div>異界のプリズム<small>${rank>=3?'最大段階 3/3':`勝利で段階 ${rank} → ${rank+1}／3<br>威力 +15%・反射回数 +1<br>新効果：${D.PRISM_EFFECTS[rank].name}`}</small></div></div>${fold(C.prismDescription(Math.min(3,rank+1))+(rank<3?'<br>効果は積み重なる。プリズムはこの部屋限定。通常報酬はない。':''))}<div class="row grow"><button class="btn main" id="challenge" ${rank >= 3 ? 'disabled' : ''}>試練に挑む</button><button class="btn" id="nx">挑戦せず去る</button></div>${chips()}`, 'page', roomKey('rift'));
  const current=run,id=run.node;specialNav(); $('challenge').onclick = () => { if(run!==current||run.node!==id)return;const prior=outcomeCopy(run);if (!C.riftAccept(run)) return; if(!save()){run=prior;rift();return;}fight(); };
}
// 特別な部屋。承諾前だけ引き返せる。承諾を保存してから同じ戦闘を開始。
function abyss(){
  if(C.abyssAccepted(run))return fight();
  MUS.play('event_amb');
  const artifact=D.ARTS.abyss_core,encounter=C.abyssEncounter(run);
  if(!encounter)return abyssRetry();
  const current=run,id=run.node, rules=D.ABYSS_RULES, foes=C.abyssPair(run);
  const altered=alteredPair(foes),names=foes.map(revealedFoeName),swarm=altered&&C.riftMobPool(run).length>0;
  const detail='相手：'+(names.length===2&&names.every(n=>n==='未知のエリート')?'未知のエリート2体':names.join('・'))+'<br>'+(swarm?'ほかの敵が順に加わる。すべて倒すと勝利。<br>':'')+(swarm&&run.hard?'危険な亀裂が短い間隔で開く。1.05秒前の予告を見て離れよう。':'およそ'+rules.interval+'秒ごとに亀裂が開く。'+rules.warning+'秒前の予告を見て、光った範囲から離れよう。');
  page(`${roomHead('異界の深淵')}${scene('sc_room_abyss')}<p class="say abyss-intro"><b>エリート2体が同時に襲う。</b><br>亀裂の予告を見て避けよう。<br><small>敗北すると旅は終わる。挑戦は任意。</small></p>${fold(detail,'試練の詳細')}<div class="item">${img(artifact.img)}<div><b>${artifact.name}</b><small>${swarm?'すべて倒すと手に入る。':'2体を倒すと手に入る。'}</small></div></div>${fold(artifact.desc,'共鳴核の効果')}<button class="btn main" id="challenge" ${run.arts.includes('abyss_core')?'disabled':''}>深淵に挑む</button><div class="row grow"><button class="btn" id="abyssBack">地図に戻る</button><button class="btn" id="abyssSkip">挑戦せず通過</button></div>${chips()}`, 'page', roomKey('abyss'));
  const valid=()=>run===current&&run.node===id&&run.phase==='node'&&!C.abyssAccepted(run);
  const move=act=>{if(!valid())return;const prior=outcomeCopy(run);if(!act(run))return;if(!save()){run=prior;abyss();return;}map();};
  $('evmap').onclick=()=>map(true);
  $('abyssBack').onclick=()=>move(C.abyssBack);
  $('abyssSkip').onclick=()=>move(C.abyssSkip);
  $('challenge').onclick=()=>{if(!valid())return;const prior=outcomeCopy(run);if(!C.abyssAccept(run))return;if(!save()){run=prior;abyss();return;}fight();};
}
function abyssRetry(){
  page('<p class="say">深淵の試練はまだ終わっていない。</p><button class="btn main" id="abyssRetry">再挑戦</button>');
  $('abyssRetry').onclick=()=>{if(C.abyssAccepted(run))fight();else {close();map();}};
}
function abyssWin(prize,{growth=[],gold=0,curseLoss=0,h=0,egg=''}={}){
  const artifact=D.ARTS[prize];SFX.play('jackpot');courseMapMusic();
  page(`<div class="plate">${img('ui_clear')}<b>深淵を抜けた</b></div>${scene('sc_room_abyss','hero_cheer','l')}<div class="item abyss-prize">${img(artifact.img)}<div><b>${artifact.name}</b><small>手に入れた！</small></div></div>${fold(artifact.desc,'共鳴核の効果')}${(growth.length||gold||curseLoss||h||egg)?'<div class="row">'+(gold?'<span class="chip">'+img('ic_coin')+'+'+gold+'</span>':'')+(curseLoss?'<span class="chip cu">狩られる者 -'+curseLoss+'金</span>':'')+(h?'<span class="chip">'+img('fx_heal')+'HP +'+h+'</span>':'')+(egg?'<span class="chip">卵から… '+egg+'</span>':'')+growth.map(g=>`<span class="chip orb-growth">${img(g.img)} Lv${g.from}→${g.to}</span>`).join('')+'</div>':''}${chips()}<button class="btn main" id="nx">マップへ</button>`);
  $('nx').onclick=map;
}
function altar(){
  MUS.play('event_amb'); const max = P().maxHp;
  page(`${roomHead('代償の祭壇')}${scene('sc_room_altar', 'npc_mirror')}<p class="say">供物を捧げ、祝福を1つ得る。<small>代償は元に戻りません。</small></p><div class="cards" style="flex-direction:column"><button class="btn gold" id="life" ${C.altarMaxCost(run, perm()) ? '' : 'disabled'}>生命を捧げる<small>最大HP ${max} → ${max - 15} ／ 威力 +50%</small></button><button class="btn gold" id="orb" ${run.balls.length >= 2 ? '' : 'disabled'}>玉を捧げる<small>選んだ玉1つを失う ／ 毎戦闘の爆弾 +2・小玉 +2<br>最後の1つは捧げられない</small></button></div><button class="btn" id="nx">何も捧げず去る</button>${chips()}`, 'page', roomKey('altar'));
  specialNav();
  $('life').onclick = () => confirmBox(`最大HP -15、威力 +50%。現在HPが新しい上限を超える場合のみ減る。`, '生命を捧げる', () => { if (!C.altarApply(run, 'life', 0, perm())) return; ach('visit_altar',1,true);ach('altar_paid');save(); done('生命の代償：威力 +50%', ['sc_room_altar', 'hero_cheer']); });
  $('orb').onclick = () => { open(`${head('供物にする玉を選択')}<div class="balls">${run.balls.map(b => ballTile(b, run.balls.length < 2)).join('')}</div>`); $('mClose').onclick = close; on('#modal .ball', (e, i) => { if (e.disabled) return; const b = run.balls[i]; close(); confirmBox(`${C.ballName(b)} Lv${b.lv} を失います。以降の戦闘で爆弾 +2・小玉 +2。`, 'この玉を捧げる', () => { if (!C.altarApply(run, 'orb', i, perm())) return; ach('visit_altar',1,true);ach('altar_paid');save(); done('玉の代償：爆弾 +2・小玉 +2', ['sc_room_altar', 'hero_cheer']); }); }); };
}
function rest(){ MUS.play('rest');
  const p = P(), n = C.ascRestAmount(run,p), up = run.balls.some(b => b.lv < C.levelCap(run)), cannotHeal=(run.curses||[]).includes('greed')&&run.char!=='curse', skip=run.layer===4||cannotHeal&&!up;
  page(`<div class="top"><h1>休憩</h1></div>${scene('sc_rest', 'npc_granny')}<p class="say">「暖炉のそばで休んでおいき。」</p><div class="row grow"><button class="btn main" id="a" ${(run.curses || []).includes('greed') && run.char !== 'curse' ? 'disabled' : ''}>休む<small>${(run.curses || []).includes('greed') && run.char !== 'curse' ? '欲深き指輪：回復不可' : 'HP +' + Math.min(p.maxHp-run.hp,Math.round(n*p.heal))}</small></button><button class="btn gold" id="b" ${up ? '' : 'disabled'}>玉を磨く<small>玉ひとつ Lv+${run.arts.includes('whet') ? 2 : 1}</small></button></div><div class="row">${ballBtn()}</div>${skip?'<button class="btn" id="prepSkip">何もせず進む</button>':''}${chips()}`, 'page', roomKey("rest"));
  if(skip)$('prepSkip').onclick=()=>done('準備を終えた。');
  $('a').onclick = () => { const h = C.heal(run, n, perm()); SFX.play('heal'); done(`ひと息ついた。HP +${h}`, ['sc_rest', 'hero_heal'], 'heal'); }; $('bb').onclick = () => balls(rest);
  $('b').onclick = () => { open(`${head('強化する玉を選択')}<div class="balls">${run.balls.map(b => ballTile(b, b.lv >= C.levelCap(run))).join('')}</div>`); $('mClose').onclick = close; on('#modal .ball', (e, i) => { const b = run.balls[i]; b.lv = Math.min(C.levelCap(run), b.lv + (run.arts.includes('whet') ? 2 : 1)); /* 魔法の砥石 */ SFX.play('fuse'); close(); done(`${C.ballName(b)}が Lv${b.lv} になった！`, ['sc_rest', 'hero_cheer']); }); };
}
function chest(){
  const fresh = !run.st.cs; if (fresh) { const prior=outcomeCopy(run),r = R('chest'), cs = C.cards(run, r, 3, {luck: luck() + .3, min: 1}); let na = 0; for (let i = 0; i < cs.length; i++) if (cs[i].k === 'art' && na++ >= 1) cs[i] = {k: 'stat', s: ['atk', 'hp', 'small'][i], r: cs[i].r}; /* 2026-12-26 宝箱はレア以上の品から。アーティファクトは多くても1つ（手に入りすぎたので） */ run.st = {cs, left: Math.min(3, (run.arts.includes('key') ? 2 : 1) + (run.arts.includes('tmap') ? 1 : 0) + (run.chestPlus || 0) + ((run.curses || []).includes('hunted') ? 1 : 0))}; run.chestPlus=0; /* 古い地図 */ if(save()===false){run=prior;page('<p class="say">宝箱を保存できませんでした。</p><button id="chestRetry" class="btn main">再試行</button>');$('chestRetry').onclick=chest;return;}ach('chest'); }
  const s = run.st; page(`<div class="top"><h1>宝箱</h1>${orbPeekBtn()}</div><div class="scene">${img('sc_event', 'bg')}${img('npc_keeper', 'npc l')}<img src="${url('node_chest')}" alt="" class="npc box1" style="height:62%;bottom:12%"></div><p class="say">「好きなものを${['ひとつ', 'ふたつ', 'みっつ'][s.left - 1] || s.left + 'つ'}選んでおくれ。」</p><div class="cards">${s.cs.map(c=>card(c,{dis:!!C.shopBlockReason(run,c),reason:C.shopBlockReason(run,c)})).join('')}</div><div class="row">${ballBtn()}<button class="btn" id="chestSkip">残りを見送る</button></div>${chips()}`, 'page', roomKey("chest"));
  if (fresh) { const b = scr.querySelector('.box1'); b.classList.add('opening'); FX.at(360, () => { SFX.play('chest'); const [x, y] = FX.mid(b); FX.flash('#fff2b8', .6, .4); FX.rays(x, y, '#ffe27a', 320, 1.1); FX.pillar(x, '#ffe27a', 90, .9); FX.burst(x, y, {n: 46, up: 1, v: 620, s: 9}); FX.coins(x, y, 12); }); deal(s.cs.map(c => c.r), 460); }
  const left=s.left,valid=()=>run.st===s&&run.phase==='node'&&s.left===left&&left>0;
  on('.card',(e,i)=>{if(busy||!valid()||C.shopBlockReason(run,s.cs[i]))return;const prior=outcomeCopy(run),c=s.cs.splice(i,1)[0],nm=C.cardInfo(run,c).name;C.apply(run,c,perm());const more=--s.left>0&&s.cs.length>0;if(!more)leaveTracked();if(save()===false){run=prior;chest();return;}pick(e,c.r,()=>more?chest():done(nm+'を手に入れた！'));});
  $('bb').onclick=()=>balls(()=>{fixCards(s.cs);chest();});
  $('chestSkip').onclick=()=>{if(busy||!valid())return;const prior=outcomeCopy(run);leaveTracked();if(save()===false){run=prior;chest();return;}map();};
}
function shop(){ MUS.play('shop');
  /* 2026-12-26 春さんの決め: 棚に並べる。玉・アイテム・アーティファクトを5つずつ（数字は仮） */
  if (!run.st.cs || Array.isArray(run.st.cs)) { const prior=outcomeCopy(run),r = R('shop'), L = luck() + .3, ua = new Set(), ui = new Set(), balls = C.cards(run, r, 5, {only: 'ball', luck: L}), items = [], arts = [];
    for (let k = 0; k < 12 && items.length < 5; k++) { const p = C.itemPick(run, r); if (ui.has(p)) continue; ui.add(p); items.push({k: 'item', it: {p}, r: C.rollRar(r, L, 0, 0, 2)}); }
    for (let k = 0; k < 5; k++) { const a = C.artCard(run, r, ua); if (a) arts.push(a); }
    run.st = {cs: {ball: balls, item: items, art: arts}, sold: [], healed: false, sale: run.sale || 1}; run.sale=0;if(save()===false){run=prior;page('<p class="say">品物を保存できませんでした。</p><button id="shopRetry" class="btn main">再試行</button>');$('shopRetry').onclick=shop;return;} } /* まねき猫: このショップだけ半額 */
  const pr = c => Math.round(C.price(c, run) * (run.st.sale || 1)), s = run.st, p = P(), hn = Math.round(p.maxHp * .3), hc=C.shopPrice(35,run), healGain = Math.max(0, Math.min(p.maxHp - run.hp, Math.round(hn * p.heal))), full = c => !!C.shopBlockReason(run,c);
  const shelf = (k, t) => `<div class="shelf"><h3>${t}</h3><div class="row5">${s.cs[k].map((c, i) => { const id = k + i, i2 = C.cardInfo(run, c), q = D.RAR[c.r], sold = s.sold.includes(id), poor = !sold && (run.gold < pr(c) || full(c)); /* 買えないものは暗く */ return `<button class="good r${c.r}${sold ? ' sold' : ''}${poor ? ' poor' : ''}" data-id="${id}" style="--c:${q.col}" ${sold ? 'disabled' : ''}><span class="gi">${pimg(i2)}</span><span class="gp">${sold ? '売り切れ' : img('ic_coin') + pr(c)}</span></button>`; }).join('')}</div></div>`;
  const rareKeyShelf=C.rareGateShopEligible(run,meta)?`<div class="shelf rare-key-shelf"><h3>特別な品</h3><button class="rare-key-buy" id="buyRareGateKey" ${run.rareGateKey===true||run.rareGateFight||run.gold<C.RARE_GATE_PRICE?'disabled':''}>${img('rare_gate_key')}<span><b>異端の鍵</b><small>第3層で稀少ボスを選べる</small></span><strong>${run.rareGateKey===true?'所持中':run.rareGateFight?'使用済み':img('ic_coin')+C.RARE_GATE_PRICE}</strong></button>${fold(detailLines(D.ITEMS.rare_gate_key.desc),'詳細','異端の鍵の詳細')}</div>`:'';
  page(`<div class="top"><h1>ショップ</h1>${ballBtn()}</div>${scene('sc_shop', 'npc_merchant')}${chips()}${shelf('ball', '玉')}${shelf('item', 'アイテム')}${shelf('art', 'アーティファクト')}${rareKeyShelf}<div class="row grow"><button class="btn" id="h" ${s.healed || run.gold < hc || run.hp >= p.maxHp ? 'disabled' : ''}>${s.healed ? '手当て済み' : '手当て'}<small>${s.healed ? '1店舗につき1回' : run.hp >= p.maxHp ? 'HP全快' : `${hc}金で HP +${healGain}`}</small></button><button class="btn main" id="nx">店を出る</button></div>`, 'page', roomKey("shop"));
  if($('buyRareGateKey'))$('buyRareGateKey').onclick=()=>{
    if(run.st!==s||busy)return;const prior=outcomeCopy(run),before=$('buyRareGateKey').parentElement?.getBoundingClientRect?.()||$('buyRareGateKey').getBoundingClientRect?.(),scroll=scrollSnapshot(scr);
    // The pressed clay button translates by 5px. Anchor the stationary shelf,
    // not the temporarily transformed button. Preserve the offset after paint.
    const redraw=()=>{
      shop();const pane=scr.firstElementChild;
      const keep=()=>{const after=$('buyRareGateKey')?.parentElement?.getBoundingClientRect?.()||$('buyRareGateKey')?.getBoundingClientRect?.();if(!before||!after||!Number.isFinite(before.top)||!Number.isFinite(after.top)){restoreScroll(scr,scroll);return;}
        const want=Math.max(0,scr.scrollTop+after.top-before.top);let max=Math.max(0,scr.scrollHeight-scr.clientHeight);
        if(want>max&&pane?.style&&typeof getComputedStyle==='function'){pane.style.paddingBottom=(parseFloat(getComputedStyle(pane).paddingBottom)||0)+want-max+2+'px';max=Math.max(0,scr.scrollHeight-scr.clientHeight);}
        scr.scrollTop=Math.min(max,want);};
      keep();if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{if(scr.firstElementChild===pane){keep();requestAnimationFrame(()=>{if(scr.firstElementChild===pane)keep();});}});
    };
    if(!C.buyRareGateKey(run,meta))return;if(!save()){run=prior;redraw();return;}seen(['it_rare_gate_key']);SFX.play('coin');say('異端の鍵を手に入れた');redraw();
  };
  scr.querySelectorAll('.good').forEach(e => e.onclick = () => { const id = e.dataset.id, k = id.replace(/\d+$/, ''), c = s.cs[k][+id.slice(k.length)], cost = pr(c), no = s.sold.includes(id) ? '売り切れ' : run.gold < cost ? '所持金不足' : C.shopBlockReason(run,c);
    open(`${head('品物')}<div class="cards">${card(c, {price: cost})}</div><div class="row grow"><button class="btn main" id="buy" ${no ? 'disabled' : ''}>${no || '買う'}</button></div>`); $('mClose').onclick = close;
    if (!no) $('buy').onclick = () => { const reason=s.sold.includes(id)?'売り切れ':run.gold<cost?'所持金不足':C.shopBlockReason(run,c);if(reason){close();say(reason);shop();return;}if(run.st!==s)return;const prior=outcomeCopy(run),nm=C.cardInfo(run,c).name;close();run.gold-=cost;C.apply(run,c,perm());s.sold.push(id);if(save()===false){run=prior;shop();return;}SFX.play('coin'); say(`${nm}を買った`); shop(); }; });
  $('h').onclick = () => { if(run.st!==s||s.healed||run.gold<hc||run.hp>=P().maxHp)return;const prior=outcomeCopy(run),xy = FX.mid($('h')).slice(0, 2); run.gold -= hc; s.healed = true; const h=C.heal(run,hn,perm());if(save()===false){run=prior;shop();return;}shop(); SFX.play('heal'); say('HP +' + h + '　' + run.hp + '/' + P().maxHp); FX.hearts(...xy, 10); }; $('nx').onclick=()=>{if(run.st!==s)return;const prior=outcomeCopy(run),gold=run.gold;C.leave(run);if(save()===false){run=prior;shop();return;}if(run.gold>gold)say('旅の契約：+'+(run.gold-gold)+'金');ach('visit_shop',1,true);map();}; $('bb').onclick = () => balls(() => shop());
}
function markEventSeen(ks){seen(ks);}
function event(){
  const eventNode=run.node,eventRun=run,eventForce=run.evForce;const r = R('event'), L = run.layer || 1, can = e => !e.layer || L >= e.layer, hid = D.EVENTS.filter(e => e.hidden && can(e)), nor = D.EVENTS.filter(e => !e.hidden && can(e)), ev = D.EVENTS.find(e => e.id === run.evForce) || (hid.length && r() < (L >= 3 ? .3 : .15) ? C.pick(r, hid) : nor[Math.floor(r() * nor.length)]) /* 深い層では、ときどき隠しイベント */; delete run.evForce; if (ev.hidden) SFX.play('dark'); MUS.play(['fortune', 'mirror', 'stone', 'shrine', 'fountain', 'altar', 'bonealtar', 'ashaltar', 'pilgrim', 'grave', 'bell'].includes(ev.id) ? 'event_amb' : 'event'); const hasEl = k => run.balls.some(b => C.els(b).includes(k)), ops = ev.ops.filter(o => !o.need || hasEl(o.need)) /* 持っている玉で増える選択肢（FTLの青い選択肢） */; /* ふしぎな話はアンビエント、にぎやかな話はポップ */ const hx=C.eventHexOffer(run,ev.id);if(hx){const q=D.HEXES[hx],bad=run.char==='curse'?q.inv:q.bad;ops.splice(ops.length-1,0,{t:'ヘックス「'+q.name+'」を受ける',s:q.good+'／'+bad+'／この冒険中は解除不可',go:'take_hex'});} const low = ops.map(o => (o.cost && run.gold < o.cost) || (o.hp && run.hp <= o.hp) || (['sink', 'sac'].includes(o.go) && run.balls.length < 2) || (o.go === 'shrine_cu' && Object.keys(D.CURSES).every(k => (run.curses || []).includes(k))) || (o.go === 'uncurse' && !(run.curses || []).length) || (o.go === 'bone_item' && !(run.items || []).length) || (['bone_dark', 'pil_cup'].includes(o.go) && (run.items || []).length >= C.itemMax(run)) || (o.go === 'bone_life' && run.hp <= 1) || (o.go === 'ash_gold' && run.gold < 50) || (o.go === 'pil_moon' && !(run.curses || []).length) || (o.go === 'ash_burn' && (!(run.curses || []).length || run.hp <= 20)) || (['pil_ash', 'ash_curse', 'bell_sleep'].includes(o.go) && Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k)).length < (o.go === 'ash_curse' ? 2 : 1)));
  page(`<div class="top"><h1>${ev.name}</h1>${ev.hidden ? '<small class="hidev">隠されたできごと</small>' : ''}${orbPeekBtn()}<button class="btn mini evmap" id="evmap">地図</button></div>${scene(ev.bg || 'sc_event', ev.npc, 'mid').replace('class="scene"', ev.bg ? `class="scene evs${ev.hidden ? ' hid' : ''}"` : ev.layer ? 'class="scene dark"' : 'class="scene"')}<p class="say">${ev.text}</p><div class="cards" style="flex-direction:column">${ops.map((o, i) => `<button class="btn${o.need ? ' need' : ''}" ${low[i] ? 'disabled' : ''}>${o.need ? `<em>${D.BALLS[o.need].name}の玉</em>` : ''}${o.t}${o.s ? `<small>${o.s}</small>` : ''}</button>`).join('')}</div>${chips()}`);
  $('evmap').onclick = () => map(true);
  on('.cards .btn', (e, i) => { if(run!==eventRun||run.node!==eventNode||busy||low[i]||!ops[i])return;const prior=outcomeCopy(run),retry=()=>{run=prior;if(eventForce!==undefined)run.evForce=eventForce;event();},marked=[],seen=ks=>marked.push(...ks),finish=()=>{const gold=run.gold;C.leave(run);if(save()===false){retry();return false;}if(run.gold>gold)say('旅の契約：+'+(run.gold-gold)+'金');ach('visit_event',1,true);if(marked.length)markEventSeen(marked);return true;},o=ops[i],pm=perm();if(o.cost) run.gold -= o.cost; if (o.hp) run.hp -= o.hp; const ball = () => { const c = run.balls.filter(b => b.lv < C.levelCap(run)); return c.length ? C.pick(r, c) : null; }, art = () => { const a = C.artCard(run, r, new Set()); if (!a) { run.gold += 80; return 'かわりに 80金'; } C.apply(run, a, pm); return `${D.ARTS[a.a].name}（${D.ARTS[a.a].desc}）`; }; let b, t = '';
    switch (o.go){
      case 'take_hex': {if(!C.acceptEventHex(run,ev.id,hx,pm))return;if(!finish())return;SFX.play('curse');return done('「'+D.HEXES[hx].name+'」を受けた。',[ev.bg||'sc_event','hero_cheer'],null,hexFace(hx));}
      case 'leave': if(finish())map();return;
      case 'gamble': if (r() < .5) { run.gold += 70; t = '大当たり！ 70金獲得'; } else { run.hp = Math.max(1, run.hp - 10); t = 'はずれ… HP -10'; } break;
      case 'draw': { const c = C.cards(run, r, 1, {min: 1, luck: pm.luck || 0})[0], i2 = C.cardInfo(run, c); C.apply(run, c, pm); t = `${D.RAR[c.r].name}「${i2.name}」を引いた！<br>${i2.desc}`; break; }
      case 'tune': b = ball(); if (b) { b.lv++; t = `${C.ballName(b)}が Lv${b.lv} になった！`; } else { run.gold += 40; t = '強化できる玉がなく、40金を獲得'; } break;
      case 'parts': run.stats.small += 2; t = '小玉 +2'; break;
      case 'swap': { const c = run.balls.filter(x => x.c === null && x.e === null); if (!c.length) { run.gold += 50; t = '鏡は曇ったまま。足元に50金。'; break; } b = C.pick(r, c); const old = C.ballName(b), no = run.balls.filter(x => x.c === null && x.e === null).map(x => x.b); const pool=C.availableBalls(run).filter(x=>!no.includes(x));if(!pool.length){t='交換できる玉がありません。';break;}b.b=C.pick(r,pool);delete b.fr; b.lv = Math.min(C.levelCap(run), b.lv + 1); t = `${old}が ${C.ballName(b)} Lv${b.lv} になった！`; break; }
      case 'polish': run.gold += 60; t = '鏡が輝きを取り戻した。60金獲得'; break;
      case 'heal20': t = `近道を抜け、ひと息ついた。HP +${C.heal(run, 20, pm)}`; break;
      case 'mapart': run.stats.hp -= 8; run.hp = Math.min(run.hp, C.derive(run, pm).maxHp); t = art() + 'を手に入れた！'; break;
      case 'pray': C.apply(run, {k: 'stat', s: 'hp', r: 0}, pm); t = '石碑がほのかに光る。最大HP +10'; break;
      case 'offer': t = art() + 'を手に入れた！'; break;
      case 'tea': t = `温かな茶が体に染みる。HP +${C.heal(run, C.derive(run, pm).maxHp * .3, pm)}`; break;
      case 'draw2': { const c = C.cards(run, r, 1, {min: 2, luck: pm.luck || 0})[0], i2 = C.cardInfo(run, c); C.apply(run, c, pm); t = `星の光で ${D.RAR[c.r].name}「${i2.name}」が浮かんだ！<br>${i2.desc}`; break; }
      case 'tune2': { const c = run.balls.filter(b => b.lv < C.levelCap(run)), n = []; for (let k = 0; k < 2 && c.length; k++) { b = c.splice(Math.floor(r() * c.length), 1)[0]; b.lv++; n.push(`${C.ballName(b)} Lv${b.lv}`); } t = n.length ? n.join('、') + ' になった！' : (run.gold += 40, '強化できる玉がなく、40金を獲得'); break; }
      case 'tune3': b = ball(); if (b) { b.lv = Math.min(C.levelCap(run), b.lv + 2); t = `鏡に月が浮かんだ。${C.ballName(b)}が Lv${b.lv} になった！`; } else { run.gold += 50; t = '鏡は静かなまま。足元に50金。'; } break;
      case 'fire': t = `焚き火のそばで休んだ。HP +${C.heal(run, 999, pm)}`; break;
      case 'iced': run.stats.hp += 15; run.hp += 15; t = '冷たい茶で力が戻る。最大HP +15'; break;
      case 'shrine_hp': run.stats.hp -= 12; run.hp = Math.min(run.hp, C.derive(run, pm).maxHp); b = ball(); if (b) { b.lv = Math.min(C.levelCap(run), b.lv + 2); t = `祠に力を奪われた。${C.ballName(b)}が Lv${b.lv} になった！`; } else { run.gold += 60; t = '祠の前に60金が残った'; } break;
      case 'shrine_cu': { const c = Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k)), cu = C.pick(r, c); C.apply(run, {k: 'curse', c: cu, r: 4}, pm); seen(['cu_' + cu]); SFX.play('curse'); let a = null; for (let k = 0; k < 8 && !(a && D.ARTS[a.a].r >= 2); k++) a = C.artCard(run, r, new Set()); /* レア以上をねらう */ let an = 'かわりに 80金'; if (a) { C.apply(run, a, pm); an = D.ARTS[a.a].name; seen(['art_' + a.a]); } else run.gold += 80; t = `「${D.CURSES[cu].name}」を受けた（${D.CURSES[cu].good}／${D.CURSES[cu].bad}）<br>${an}を手に入れた！`; break; }
      case 'uncurse': { const cu = C.pick(r, run.curses); run.curses = run.curses.filter(k => k !== cu); t = `「${D.CURSES[cu].name}」が消えた`; break; }
      case 'coin': t = `泉がきらめく。HP +${C.heal(run, C.derive(run, pm).maxHp * .5, pm)}`; break;
      case 'drink': if (r() < .5) { run.stats.hp += 8; run.hp += 8; t = '力が満ちる。最大HP +8'; } else { run.hp = Math.max(1, run.hp - 10); t = 'はずれ……泉の毒にあたった。HP -10'; } break;
      case 'sink': { b = C.pick(r, run.balls); run.balls = run.balls.filter(x => x !== b); run.gold += 140; run.stats.hp += 10; run.hp += 10; t = `${C.ballName(b)}が 泉に消えた。140金・最大HP +10`; break; }
      case 'blood': run.balls.forEach(x => x.lv = Math.min(C.levelCap(run), x.lv + 1)); t = '玉が赤く光る。全ての玉のLv +1'; break;
      case 'sac': { b = C.pick(r, run.balls); run.balls = run.balls.filter(x => x !== b); t = `${C.ballName(b)}を ささげた。<br>` + art() + '<br>' + art() + 'を手に入れた！'; break; }
      case 'smash': run.gold += 100; run.stats.bomb = (run.stats.bomb || 0) + 1; t = '祭壇から100金を獲得。爆弾 +1'; break;
      case 'blanket': run.stats.def += .06; t = '柔らかな毛布に包まれた。被ダメージ -6%'; break;
      /* 深い層のできごと（数値は仮） */
      case 'bone_item': { const it = C.pick(r, run.items); run.items = run.items.filter(x => x !== it); const c = C.cards(run, r, 1, {min: 2, luck: pm.luck || 0})[0], i2 = C.cardInfo(run, c); C.apply(run, c, pm); t = `${C.itemName(run, it)}が 骨のあいだに消えた。<br>${D.RAR[c.r].name}「${i2.name}」が残った<br>${i2.desc}`; SFX.play('dark'); break; }
      case 'bone_life': { run.hp = 1; const c = run.balls.filter(x => x.lv < C.levelCap(run)), n = []; for (let k = 0; k < 2 && c.length; k++) { b = c.splice(Math.floor(r() * c.length), 1)[0]; b.lv = Math.min(C.levelCap(run), b.lv + 2); n.push(`${C.ballName(b)} Lv${b.lv}`); } t = '意識が遠のく…… HP 1<br>' + (n.length ? n.join('、') + ' になった' : (run.gold += 80, '強化できる玉がなく、80金を獲得')); SFX.play('dark'); break; }
      case 'bone_dark': { const k = C.pick(r, Object.keys(D.ITEMS).filter(q => D.ITEMS[q].dark)); (run.items = run.items || []).push({p: k}); seen(['it_' + k]); t = `骨の中から「${D.ITEMS[k].name}」が出てきた<br>${D.ITEMS[k].desc}`; break; }
      case 'ash_gold': { const g = run.gold; run.gold = 0; t = `${g}金が灰となった。<br>` + art() + '<br>' + art() + 'を手に入れた！'; SFX.play('dark'); break; }
      case 'ash_curse': { const n = []; for (let k = 0; k < 2; k++) { const c = Object.keys(D.CURSES).filter(q => !(run.curses || []).includes(q)); if (!c.length) break; const cu = C.pick(r, c); C.apply(run, {k: 'curse', c: cu, r: 4}, pm); seen(['cu_' + cu]); n.push(D.CURSES[cu].name); } SFX.play('curse'); const c = C.cards(run, r, 1, {min: 3, luck: pm.luck || 0})[0], i2 = C.cardInfo(run, c); C.apply(run, c, pm); t = `「${n.join('」「')}」を受けた<br>${D.RAR[c.r].name}「${i2.name}」<br>${i2.desc}`; break; }
      case 'ash_burn': { run.hp = Math.max(1, run.hp - 20); const n = run.curses.length; run.curses = []; t = `灰と共にカース${n}つが消えた。HP -20`; break; }
      case 'pil_ash': { const cu = C.pick(r, Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k))); C.apply(run, {k: 'curse', c: cu, r: 4}, pm); seen(['cu_' + cu]); SFX.play('curse'); run.gold += 60; b = ball(); if (b) b.lv = Math.min(C.levelCap(run), b.lv + 2); t = `「${D.CURSES[cu].name}」を受けた（${D.CURSES[cu].good}／${D.CURSES[cu].bad}）<br>${b ? `${C.ballName(b)}が Lv${b.lv} になった。` : ''}60金獲得`; break; }
      case 'pil_cup': (run.items = run.items || []).push({p: 'ashcup'}); seen(['it_ashcup']); t = `灯の中から「${D.ITEMS.ashcup.name}」を受けとった<br>${D.ITEMS.ashcup.desc}`; break;
      case 'pil_moon': { const cu = C.pick(r, run.curses); run.curses = run.curses.filter(k => k !== cu); run.stats.hp += 6; run.hp += 6; t = `月明かりで「${D.CURSES[cu].name}」が消えた。最大HP +6`; break; }
      case 'grave_dig': if (r() < .7) { let a = null; for (let k = 0; k < 10 && !(a && D.ARTS[a.a].r >= 2); k++) a = C.artCard(run, r, new Set()); if (a) { C.apply(run, a, pm); seen(['art_' + a.a]); t = `墓の中に ${D.ARTS[a.a].name}（${D.ARTS[a.a].desc}）`; } else { run.gold += 100; t = '墓から100金を発見'; } } else if (!(run.curses || []).includes('wrath')) { C.apply(run, {k: 'curse', c: 'wrath', r: 4}, pm); seen(['cu_wrath']); SFX.play('curse'); t = `はずれ……騎士の怒りに触れた。「${D.CURSES.wrath.name}」（${D.CURSES.wrath.bad}）`; } else { run.hp = Math.max(1, run.hp - 15); t = 'はずれ……錆びた剣に手を切られた。HP -15'; } break;
      case 'grave_flower': { const h = C.heal(run, C.derive(run, pm).maxHp * .3, pm); let cu = null; if ((run.curses || []).length) { cu = C.pick(r, run.curses); run.curses = run.curses.filter(k => k !== cu); } t = `花の香りがした。HP +${h}${cu ? `<br>「${D.CURSES[cu].name}」が消えた` : ''}`; break; }
      case 'grave_sword': run.stats.atk += .08; t = '剣が静まった。玉の威力 +8%'; break;
      case 'bell_ring': { run.stats.hp -= 8; run.hp = Math.min(run.hp, C.derive(run, pm).maxHp); SFX.play('dark'); const c = C.cards(run, r, 1, {min: 3, luck: pm.luck || 0})[0], i2 = C.cardInfo(run, c); C.apply(run, c, pm); t = `音なき鐘が胸に響く。最大HP -8<br>${D.RAR[c.r].name}「${i2.name}」<br>${i2.desc}`; break; }
      case 'bell_sleep': { const h = C.heal(run, 999, pm), cu = C.pick(r, Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k))); C.apply(run, {k: 'curse', c: cu, r: 4}, pm); seen(['cu_' + cu]); SFX.play('curse'); t = `深い眠りについた。HP +${h}<br>夢の中で「${D.CURSES[cu].name}」を受けた（${D.CURSES[cu].bad}）`; break; }
      case 'bell_break': run.gold += 120; run.stats.bomb = (run.stats.bomb || 0) + 1; t = '鐘が砕けた。120金獲得・爆弾 +1'; break;
    } if(!finish())return;const hl = /HP \+\d/.test(t) && !/最大HP/.test(t); done(t, [ev.bg || 'sc_event', /はずれ/.test(t) ? 'hero_hurt' : hl ? 'hero_heal' : 'hero_cheer'], hl ? 'heal' : ''); });
}

// ---------- 玉と合成 ----------
const dots = b => { const d = C.ballDots(b); return d.length ? `<i class="dots">${d.map(c => `<s style="background:${c}"></s>`).join('')}</i>` : ''; }; // 3つめ・4つめの属性
// A selection button and its independent detail button share one fixed-size cell.
const ballTile = (b, dis, o = {}) => `<div class="ball-wrap" data-scroll-anchor="orb:${detailEsc(C.ballName(b))}:${b.lv}"><button class="ball ${o.sel?'sel':''}${o.locked?' inspect-locked':''}" ${dis?'disabled':''}><span class="lv">${orbMeta(b)}</span>${o.sel?`<span class="mk">${o.sel}</span>`:''}<span class="bim">${img(C.ballImg(b))}${dots(b)}</span><b>${orbVisibleName(b)}</b></button>${fold(orbFullDetail(b),'詳細',C.ballName(b)+'の詳細')}</div>`;
function attributeFullDetail(k,ball){
 const q=D.BALLS[k];if(!q)return '';
 return `<div class="item orb-detail"><span class="bim">${img('b_'+k)}</span><div><b>形にした場合</b><small>${detailLines(q.detail||q.desc)}</small><b>色として加えた場合</b><small>${detailLines(C.colDesc(k,ball))}</small></div></div>`;
}
function orbFullDetail(b){
 if(!b)return '';
 const parts=C.fusionParts(b),rank=C.formRank(b);
 return `<div class="item orb-detail"><span class="bim">${img(C.ballImg(b))}${dots(b)}</span><div><b>${orbVisibleName(b)} ${orbMeta(b)}</b><small>${detailLines(C.ballDesc(b))}${C.rangeLabel(b.lv)}</small>${C.growthLabel(b)?`<small>${C.growthLabel(b)}</small>`:''}</div></div>${orbAffinityDetail(b)}<h3 class="ih">合成枠 ${C.fusionCount(b)} / ${C.MAXEL}</h3><div class="items">${parts.map(q=>`<div class="item orb-detail">${img(q.img)}<div><b>${q.role==='shape'?'形':'色'}：${q.name}</b><small>${detailLines(q.kind==='evo'?q.ingredients.map(k=>D.BALLS[k].name).join('＋')+'（進化）':q.role==='color'?C.colDesc(q.k,b):q.desc)}</small></div></div>`).join('')}</div>`;
}
function fusionPreview(i,j,bad,z,unknown,evo,shapeEvo,need){
 const a=run.balls[i],b=run.balls[j],cell=(q,label)=>`<div class="fusion-cell fusion-input">${q?`${img(C.ballImg(q))}<b>${orbVisibleName(q)}</b><small>${orbMeta(q)}</small>`:`<small class="fusion-empty">${label}</small>`}</div>`;
 const result=z?`<div id="mixPreview" class="fusion-preview${evo?' evo':''}${unknown?' unk':''}"><span class="fusion-preview-art">${unknown?'<span class="secret-orb" aria-hidden="true">？</span>':img(C.ballImg(z))+dots(z)}</span><b>${unknown?'？？？':orbVisibleName(z)}</b><small>${unknown?'未知の玉':orbMeta(z)+'・枠 '+C.fusionCount(z)+'/'+C.MAXEL}</small>${shapeEvo?`<small class="fusion-evolution">${C.formLabel(z)}に進化</small>`:evo?'<small class="fusion-evolution">進化</small>':''}${affinityBadge(z)}</div>${unknown?'':fold(orbFullDetail(z),'詳細',C.ballName(z)+'の詳細')}`:`<div class="fusion-preview fusion-empty"><b>${bad?'合成できない':i===undefined?'玉を2つ選ぶ':'もう1つ選ぶ'}</b><small>${bad?shortCardText(C.whyNot(run,a,b)):i===undefined?'Lv'+need+'以上':'形＋色'}</small></div>${bad?fold(detailLines(C.whyNot(run,a,b)),'詳細','合成条件の詳細'):''}`;
 return `<div class="mix fusion-mix">${cell(a,'形')}<b class="fusion-sign">＋</b>${cell(b,'色')}<b class="fusion-sign">→</b><div class="fusion-cell fusion-out">${result}</div></div>`;
}
function balls(back, sel = [], tap = {}, scroll){
  // 最初に選んだ玉が形、2番目が色。進化玉を色にしても選択順を変えない。
  const need = run.arts.includes('scroll') ? 1 : 2, [i, j] = sel, bad = j !== undefined && !C.canFuse(run, run.balls[i], run.balls[j]), z = j !== undefined && !bad ? C.fusionPreview(run,run.balls[i],run.balls[j]).orb : null; const scar=C.hasHex(run,'scar'),cost=C.fusionHexCost(run,perm());if(z&&z.j&&!(meta.z||{})['jackpot_'+z.j])delete z.j; const shapeEvo=!!z&&C.formMerge(run.balls[i],run.balls[j]);const evo = !!z && z.e !== null && C.dexKey(z) !== C.dexKey(run.balls[i]) && C.dexKey(z) !== C.dexKey(run.balls[j]), known = !!z && !!(meta.z || {})[C.dexKey(z)], unknown=!!z&&((evo&&!known)||(shapeEvo&&!(meta.z||{})[C.formDexKey(z)])); /* 進化するか。まだ作ったことのない進化は、合成するまで影だけ */
  if (z) { const jp = C.jackpotMatch(z); if (jp && (meta.z || {})['jackpot_' + jp]) z.j = jp; }
  open(`${head('玉と合成')}<small class="inspect-hint">玉を選ぶ／詳細は各ボタン</small><div class="balls fusion-grid">${run.balls.map((b,k)=>ballTile(b,false,{sel:k===i?'形':k===j?'色':'',compact:true})).join('')}${Array.from({length:Math.max(0,C.slots(run)-run.balls.length)},()=>'<span class="ball none">あき</span>').join('')}</div>
   ${fusionPreview(i,j,bad,z,unknown,evo,shapeEvo,need)}
   <div class="fusion-options">${fold(`形1つ＋色3つ（合成枠上限4）<br>進化した玉は新しい1枠。色枠はリセットされる<br>進化玉も色1つとして合成できる<br>同じ形を合成：高い方の段階＋1（最大Ⅲ）<br>同じ属性は重複しない<br>枠 ${run.balls.length} / ${C.slots(run)}　Lv上限 ${C.levelCap(run)}`,'合成の詳細')}${scar?`<small class="fusion-cost">血刻：結果Lv +1 ／ 最大HP ${cost>0?'-'+cost:cost<0?'+'+(-cost):'変化なし'}</small>`:''}${z&&!shapeEvo&&[run.balls[i],run.balls[j]].some(q=>C.formRank(q)>1&&C.formBase(q)!==C.formBase(z))?'<small class="fusion-cost">色の形段階は失われる</small>':''}</div><button class="btn main${evo||shapeEvo?' gold':''}" id="fu" ${z?'':'disabled'}>${shapeEvo?'形を進化させる':evo?'進化させる':'合成する'}</button>`, 'fusion:'+roomKey('balls'), scroll);
  $('mClose').onclick = () => { close(); back(); };
  const pos=()=>scrollSnapshot(modalBox());
  on('#modal button.ball', (e,k)=>{const b=run.balls[k];if(sel.includes(k))return balls(back,sel.filter(x=>x!==k),tap,pos());if(!C.canMat(run,b))return say(C.fusionCount(b)>=C.MAXEL?`合成枠上限：${C.MAXEL}`:`合成にはLv${need}以上が必要`);balls(back,sel.length===2?[k]:[...sel,k],tap,pos());});
  if (z) $('fu').onclick = () => { const prior=outcomeCopy(run),ma = {...run.balls[i]}, mb = {...run.balls[j]}, q = C.fuse(run, i, j,perm()); if (!q) return; const jk = C.jackpotKey(q), freshJP = jk && !(meta.z || {})[jk];if(save()===false){run=prior;balls(back,sel,tap,pos());return;}const nv = q.e !== null && C.dexKey(q) !== C.dexKey(ma) && C.dexKey(q) !== C.dexKey(mb); SFX.play(freshJP ? 'jackpot' : q.e2 != null && nv ? 'ultimate' : nv||shapeEvo ? 'evolve' : 'fuse', {els: C.els(q)}); /* 進化の音は、できた玉の属性で少し変わる。色を足しただけなら合成の音 */ ach('fuse'); if(nv)ach(q.e2!=null?'ultimate':'evo');if(freshJP)ach('jackpot');if(C.els(q).length>=4)ach('fourcolor');save(); const lg = nv; seen([C.dexKey(q)]); open(`${head(freshJP ? '合成大成功！' : q.e2 != null && nv ? '極み玉へ進化！' : shapeEvo?'形の進化成功！':lg ? '進化成功！' : '合成成功！')}<div class="forge${freshJP ? ' jackpot-forge' : ''}"><i></i>${img(C.ballImg(ma), 'm1')}${img(C.ballImg(mb), 'm2')}${img(C.ballImg(q), 'mz')}</div><p class="say"><b style="font-size:22px">${C.ballName(q)} Lv${q.lv}</b>${shapeEvo?'<br>'+C.formRankDesc(q):''}${freshJP ? '<br><b class="jackpot-note">秘伝の組み合わせを発見！ 図鑑に登録</b>' : ''}</p>${fold(orbFullDetail(q),'詳細',C.ballName(q)+'の詳細')}<button class="btn main" id="ok">OK</button>`); FX.at(300, () => { const f = document.querySelector('.forge'); if (!f) return; const [x, y] = FX.mid(f); { FX.flash('#fff', .6, .3); FX.rays(x, y, '#ffe9a8', 260, .9); FX.burst(x, y, {n: 44, c: [C.ballCol(q), '#fff', '#ffe27a'], v: 520, s: 10}); FX.ring(x, y, C.ballCol(q), 210); if (freshJP) { FX.rays(x, y, '#ffc750', 320, 1.2); FX.burst(x,y,{n:60,c:['#fff','#ffe27a',C.ballCol(q)],v:650,s:12}); FX.ring(x,y,'#ffc750',295); } } }); $('mClose').onclick = $('ok').onclick = () => { close(); back(); }; };
}

// ---------- おわり ----------
// 結果を順にドンと出す。ボタンは最初から押せる
const slam = (big, label, i) => `<div class="slam" style="--d:${i}ms"><span>${label}</span><b>${big}</b></div>`;
const ascResult=s=>{const ids=C.ascIds(s.ascension);if(!ids.length)return '';const r=s.ascResult,pts=C.ascPts(ids);if(C.ionPower(s))return '<div class="asc-final"><b>アセンション '+pts+' pt</b><p>覚醒イオンはアセンションの記録・目標・実績の対象外。</p></div>';return '<div class="asc-final"><b>'+(s.char==='ion'?'幼少期のイオン・':'')+'アセンション '+pts+' pt</b><small>'+D.ASCENSION.filter(a=>ids.includes(a.id)).map(a=>a.name).join('・')+'</small><p>'+(r?'クリア記録：'+r.pts+' pt ／ 最高 '+r.best+' pt'+(r.best>r.prior?'（新記録！）':''):'未クリア：記録なし')+'</p>'+(r?.targets.length?'<p>達成した目標：'+r.targets.join('・')+'pt</p>':'')+(r?.unlocked.length?'<p>新たな試練：'+r.unlocked.map(k=>D.ASCENSION.find(q=>q.id===k).name).join('・')+'</p>':'')+'</div>';};
const results = (s, t0) => `${omenInfo(s)}${ascResult(s)}${s.curseLostGold?'<p class="say">狩られる者：累計 -'+s.curseLostGold+'金</p>':''}<div class="slams">${slam(`${(s.past || 0) + s.path.length + 1}<small>/${C.totalRooms(s)}マス</small>`, '到達', t0)}${slam(`${s.kills}<small>体</small>`, '撃破数', t0 + 170)}${slam(`${Math.floor(s.time / 60)}<small>分</small>${Math.floor(s.time % 60)}<small>秒</small>`, '戦闘時間', t0 + 340)}${s.combo ? slam(`${s.combo}<small>HIT</small>`, '最大コンボ', t0 + 510) : ''}</div>`;
/* 結果の内訳: 画面を左右に広げず、スマホでも武器名・数値を読める。旧セーブは今回からの記録だけを明示。 */
const statEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enemyName=(n,inDex=false)=>{const q=inDex?D.nameScript(n):D.gameNameScript(n,!!set.dexTranslated);return q.system?'<span class="'+(q.system==='outer'?'outer-glyph':q.system==='mirror'?'mirror-glyph':'nev')+'">'+statEsc(q.glyph)+'</span>':statEsc(n);};
const nameLanguage=system=>({nevra:'ネヴラ語',mirror:'反転ネヴラ語',outer:'異界語'})[system]||'';
const languageLabel=system=>nameLanguage(system)?'<small class="name-language">言語：'+nameLanguage(system)+'</small>':'';
const enemyNameDetails=n=>{const q=D.nameScript(n);return languageLabel(q.system)+(q.system==='outer'?'<small>音の目安：'+statEsc(q.kana)+' /'+statEsc(q.reading)+'/</small><small>便宜上の意味：'+statEsc(q.meaning)+'（置き字は発音しない）</small>'+(q.etymology?'<small>語源：'+statEsc(q.etymology)+'</small>':'') :q.system==='mirror'?'<small><span class="mirror-glyph">'+statEsc(q.glyph)+'</span><br>'+(q.kind==='common'?'反転ネヴラ語名':q.kind==='title'?'称号':'真名')+'の読み：/'+statEsc(q.reading)+'/<br>意味：'+statEsc(q.meaning)+'<br>通称：'+statEsc(n)+'</small>':q.system==='nevra'?'<small>' +(q.kind==='common'?'<span class="nev">'+statEsc(q.glyph)+'</span><br>ネヴラ語名':q.kind==='title'?'称号':'真名')+'の読み：'+statEsc(q.reading)+(q.kana||window.CHANT?.NEVRA.read(q.reading)?'（'+statEsc(q.kana||window.CHANT.NEVRA.read(q.reading))+'）':'')+'<br>意味：'+statEsc(q.meaning)+'<br>通称：'+statEsc(n)+'</small>':'');};
const enemyDevName=n=>{const q=D.nameScript(n);return q.system?q.glyph+' ／ '+n:n;};

const fmtStat = v => Math.round(Number.isFinite(v) ? v : 0).toLocaleString('ja-JP');
function weaponResults(s) {
  const entries = Object.values(s.weaponStats || {}).filter(q => q && typeof q === 'object').sort((a,b) => (b.damage || 0) - (a.damage || 0));
  if (!entries.length) return '<section class="weapon-results empty" aria-label="戦いの記録"><h2>戦いの記録</h2><p>武器別の記録は次の戦闘から。</p></section>';
  const total = entries.reduce((a,q) => a + (Number.isFinite(q.damage) ? Math.max(0,q.damage) : 0),0), fs = s.fightStats || {};
  const cells = entries.map((q,i) => {
    const pct = total ? Math.max(0,Math.min(100,(q.damage || 0) / total * 100)) : 0, im = /^[a-z0-9_]+$/i.test(q.img || '') ? q.img : 'ic_bomb';
    return `<article class="weapon-stat ${i === 0 && total ? 'top-weapon' : ''}"><div class="weapon-icon">${rimg(im)}</div><div class="weapon-body"><div class="weapon-head"><b>${statEsc(q.name)}</b><strong>${fmtStat(q.damage)}<small> ダメージ</small></strong></div><div class="weapon-meter" aria-label="総ダメージの ${pct.toFixed(1)}%"><span style="width:${pct.toFixed(2)}%"></span></div><div class="weapon-detail"><span>${pct.toFixed(1)}%</span><span>命中 ${fmtStat(q.hits)}</span><span>撃破 ${fmtStat(q.kills)}</span><span>最高 ${fmtStat(q.max)}</span>${q.dot ? `<span>継続 ${fmtStat(q.dot)}</span>` : ''}${q.shots ? `<span>発射・使用 ${fmtStat(q.shots)}</span>` : ''}</div></div></article>`;
  }).join('');
  return `<section class="weapon-results" aria-label="戦いの記録"><div class="weapon-title"><h2>戦いの記録</h2><span>攻撃の内訳</span></div><div class="weapon-total"><div><small>総ダメージ</small><strong>${fmtStat(total)}</strong></div><div><small>平均DPS${s.statsPartial ? '（参考）' : ''}</small><b>${fmtStat(total / Math.max(1,s.time || 0))}</b></div></div><div class="weapon-overview"><span>被ダメージ <b>${fmtStat(fs.taken)}</b></span><span>爆弾使用 <b>${fmtStat(fs.bombs)}</b></span><span>ジャスト回避 <b>${fmtStat(fs.dodges)}</b></span></div><div class="weapon-list">${cells}</div><p class="weapon-note">敵の残りHPを超えたダメージは除外。継続ダメージは最も威力の高い武器に集計し、命中数には含まない。進化・合成後は別の武器として記録。${s.statsPartial ? '<br>途中から記録を開始。以前の戦闘は含まない。' : ''}</p></section>`;
}
// A reward summary never mutates progress. Values remain exact and visible even
// with animations unavailable, after a reload, or with reduced motion enabled.
function payoffQuiet(){return !!set.soft||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches);}
function payoffMarkup(q,opts={},animate=true){
 const grand=!!opts.grand,quiet=payoffQuiet()||!animate;
 const number=(label,n,t,unit='',best=false)=>`<div class="payoff-number${best?' payoff-best':''}" style="--payoff-delay:100ms"><span>${label}</span><strong aria-label="${fmtStat(n)}${unit}"><span data-payoff-value="${Math.max(0,Math.round(n||0))}" data-payoff-time="${t}" aria-hidden="true">${fmtStat(n)}</span><small>${unit}</small></strong>${best?'<em>自己記録更新！</em>':''}</div>`;
 const header=grand?'':`<header class="payoff-heading">${rimg(opts.boss||opts.rare?'ic_trophy':'fx_star')}<h2>${opts.boss?'ボス撃破！':opts.rare?'強敵撃破！':opts.elite?'精鋭撃破！':'勝利！'}</h2>${opts.nodmg?'<b>無傷！</b>':''}</header>`;
 const payout=grand?(opts.nextName?`<b>新たな道</b><span>${statEsc(opts.nextName)}</span>`:opts.newChar?`<b>新しい仲間</b><span>${statEsc(opts.newChar)}</span>`:opts.medalCount?`<b>獲得実績</b><span>${opts.medalCount} 件</span>`:'<b>旅を終えた証</b>'):`<b>${img('ic_coin')}戦利金</b><strong><span data-payoff-value="${Math.max(0,Math.round(opts.gold||0))}" data-payoff-time="920">${fmtStat(opts.gold)}</span><small>金</small></strong>${opts.growth?`<span>玉の成長 ${opts.growth} つ</span>`:''}`;
 return `<section class="victory-payoff${grand?' payoff-grand':''}${quiet?' payoff-settled':' payoff-animate'}" id="victoryPayoff" aria-label="${grand?'今回の旅の記録':'今回の戦いの記録'}">${header}<div class="payoff-grid">${number('撃破',q.kills,140,'体',q.bestRunKills)}${q.hasDamage?number(grand?'総ダメージ':'ダメージ',q.damage,345,'',q.bestRunDamage):''}${q.combo?number('最大コンボ',q.combo,565,'HIT',q.bestCombo):''}</div><div class="payoff-payout" style="--payoff-delay:${grand?1150:920}ms">${payout}</div><div class="payoff-vfx" aria-hidden="true">${grand?rimg('clear_vfx_trophy_burst','payoff-trophy-burst'):''}${[0,1,2,3].map(i=>rimg('clear_vfx_burst_'+i,'payoff-impact-frame f'+i)).join('')}${[0,1,2,3,4,5].map(i=>rimg(['clear_vfx_star','clear_vfx_coin','clear_vfx_petals','clear_vfx_gem','clear_vfx_coin','clear_vfx_streamer'][i],'payoff-particle p'+i)).join('')}</div>${quiet||grand?'':'<button type="button" class="payoff-skip" id="payoffSkip">演出をスキップ</button>'}</section>`;
}
// The local Anime.js timeline interpolates just presentation values, not game
// state, random rolls, audio cues, unlocks or rewards. CSS/FX remains a safe
// independent fallback if the optional vendor script cannot load.
function payoffTimeline(rows,live,format){
 const api=globalThis.anime;if(typeof api?.createTimeline!=='function')return null;
 let timeline;
 try{
   timeline=api.createTimeline({autoplay:false});
   for(const row of rows){
     const n=+row.e.dataset.payoffValue;if(!Number.isFinite(n)||row.to<=row.from)continue;
     const state={progress:0};
     const render=()=>{if(!live()||row.locked)return;const p=Math.max(0,Math.min(.999999,state.progress));const value=format(n>0?Math.min(n-1,Math.round(n*(1-(1-p)**1.7))):0);if(row.e.textContent!==value)row.e.textContent=value;};
     timeline.add(state,{progress:[0,1],duration:row.to-row.from,ease:'linear',onRender:render},row.from);
   }
   timeline.play();return timeline;
 }catch(_){try{timeline?.cancel();}catch(_ignored){}return null;}
}
function payoffLockTween(row,live){
 // Fired in the same exact callback as the lock sound. The flexible clay
 // squash/settle is separate from the count timeline: it cannot shift a beat.
 const api=globalThis.anime,ink=row.e.closest?.('strong');if(!api?.createTimeline||!ink?.style)return null;
 let timeline;const state={x:1,y:1,shine:1};
 const draw=()=>{if(live()){ink.style.transform=`scale(${state.x},${state.y})`;ink.style.filter=`brightness(${state.shine})`;}};
 const restore=()=>{ink.style.removeProperty('transform');ink.style.removeProperty('filter');};
 try{
   timeline=api.createTimeline({autoplay:false,onComplete:restore});
   timeline.add(state,{x:.96,y:.84,shine:1.08,ease:'outQuad',duration:34,onRender:draw},0)
     .add(state,{x:1.065,y:1.15,shine:1.30,ease:'outQuad',duration:68,onRender:draw},34)
     .add(state,{x:1,y:1,shine:1,ease:'outCubic',duration:138,onRender:draw},102);
   timeline.play();return {cancel(){try{timeline.cancel();}finally{restore();}}};
 }catch(_){try{timeline?.cancel();}catch(_ignored){}restore();return null;}
}
function playPayoff(grand=false){
 const root=scr.querySelector?.('#victoryPayoff');if(!root||payoffQuiet()||!root.classList?.contains('payoff-animate'))return ()=>{};
 playPayoff.cancel?.();
 let stopped=false,countTimeline=null;const locks=[];const live=()=>!stopped&&scr.querySelector?.('#victoryPayoff')===root;
 const nodes=[...root.querySelectorAll('[data-payoff-value]')],numberFormat=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:0}),format=v=>numberFormat.format(Math.round(v));
 const finish=()=>{if(stopped)return;stopped=true;if(playPayoff.cancel===finish)delete playPayoff.cancel;try{countTimeline?.cancel();}catch(_ignored){}for(const t of locks)try{t.cancel();}catch(_ignored){}for(const e of nodes){e.textContent=format(+e.dataset.payoffValue);e.closest?.('.payoff-number,.payoff-payout')?.classList.remove('payoff-rolling','payoff-lock','payoff-anime-lock');}root.classList.remove('payoff-animate');root.classList.add('payoff-settled');const b=root.querySelector('.payoff-skip');if(b)b.hidden=true;};
 playPayoff.cancel=finish;
 const skip=root.querySelector('.payoff-skip');if(skip)skip.onclick=finish;for(const e of root.querySelectorAll('.payoff-grid,.payoff-payout')){if(e?.addEventListener)e.addEventListener('click',finish,{once:true});}
 const cue=(t,fn)=>FX.at(t,()=>{if(live())fn();});
 const stats=nodes.filter(e=>+e.dataset.payoffTime<920),cash=nodes.find(e=>+e.dataset.payoffTime===920);
 // All visible statistic reels roll together, then settle one by one with the exact recorded count.
 const start=grand?140:110,interval=50,firstStop=grand?740:510,gap=grand?300:210;
 const rows=stats.map((e,i)=>({e,from:start,to:firstStop+i*gap,idx:i,cash:false,locked:false}));
 const lastStat=rows.at(-1)?.to||firstStop;
 if(cash)rows.push({e:cash,from:lastStat+90,to:lastStat+440,idx:stats.length,cash:true,locked:false});
 const end=rows.at(-1)?.to||lastStat, tickTimes=new Set();
 for(const row of rows)row.e.textContent='0';
 countTimeline=payoffTimeline(rows,live,format);
 for(const row of rows){
   const {e,from,to,idx,cash}=row,n=+e.dataset.payoffValue;if(!Number.isFinite(n))continue;
   const tile=e.closest?.('.payoff-number,.payoff-payout');
   cue(from,()=>tile?.classList.add('payoff-rolling'));
   for(let t=from;t<to;t+=interval){const x=(t-from+interval)/(to-from);tickTimes.add(t);
     // Keep the old timer-driven display as the offline/dependency-less fallback.
     if(!countTimeline)cue(t,()=>{e.textContent=format(n>0?Math.min(n-1,Math.round(n*(1-(1-Math.min(.999,x))**1.7))):0);});
   }
   cue(to,()=>{row.locked=true;e.textContent=format(n);tile?.classList.remove('payoff-rolling');tile?.classList.add('payoff-lock');const pulse=payoffLockTween(row,live);if(pulse){tile?.classList.add('payoff-anime-lock');locks.push(pulse);}SFX.play(cash?'payoff_payout':'payoff_lock',{n:idx});});
 }
 // Single continuous chattering stream, never three overlapping rolls. Stops are tied to the numbers.
 const times=[...tickTimes].sort((a,b)=>a-b);let last=-Infinity;for(const [i,t] of times.entries()){if(t-last<40||rows.some(row=>Math.abs(t-row.to)<24))continue;last=t;cue(t,()=>SFX.play('payoff_roll',{n:i}));}
 // The full-course screen ends with exactly its three metric lock hits, without bonus hits.
 if(!grand)cue(0,()=>SFX.play('payoff_impact'));
 cue(grand?Math.max(end+360,1700):end+260,finish);return finish;
}
// 旅の節目ごとの言葉。札と扉の演出は同じ短文を使う。
const journeyWord=course=>({
  forest:['森を','抜けた'],
  cave:['闇を','抜けた'],
  desert:['砂の','果てへ'],
  glacier:['氷を','越えた'],
  volcano:['炎を','越えた'],
  ruins:['深海から','浮上した'],
  space:['混沌の','彼方へ'],
  mirror:['鏡を','越えた'],
  overworld:['境界の','先へ']
}[course]||['旅の','節目']);
/* イラストに描き直さず、キャラ選択・実戦と同じ個別の絵を集合させる。前列にプレイ中のキャラ。 */
const victoryParty = (ch,m=null,course='forest',mode='power') => {
  const others = D.CHARS.filter(c => c.id !== ch && (!m||C.charUnlocked(m,c.id))), n=others.length, rear=Math.ceil(n/2), front=n-rear;
  const cast = others.map((c,i) => {
    let pos=i<rear?[rear===1?50:11+i*78/(rear-1),25]:[front===1?23:front===2?[22,78][i-rear]:(i-rear)<Math.ceil(front/2)?13+(i-rear)*17:70+(i-rear-Math.ceil(front/2))*17,53];
    return `<span class="party-member" style="--px:${pos[0]}%;--py:${pos[1]}%;--delay:${.45+i*.085}s"><img src="${D.assetUrl(D.heroImg(c.id, '_cheer'))}" alt="${statEsc(c.name)}"></span>`;
  }).join('');
  return `<div class="party victory-party" style="--stage-art:url('${D.assetUrl('terrain_'+course+'_L3')}')"><i class="sun"></i><i class="victory-halo"></i><i class="grand-arch"></i><i class="grand-floor"></i><div class="grand-lights" aria-hidden="true"><i></i><i></i><i></i></div><div class="grand-trophy">${rimg('ic_trophy')}<i></i></div><div class="party-cast">${cast}</div>${rimg(D.heroImg(ch,'_cheer',mode),'hop victory-hero')}<span class="victory-ribbon">旅の証</span><div class="grand-reveal" aria-hidden="true"><div class="grand-gate grand-gate-left"><i></i><i></i><i></i></div><div class="grand-gate grand-gate-right"><i></i><i></i><i></i></div><div class="grand-bigword">${journeyWord(course).map(word=>`<span>${word}</span>`).join('')}</div><div class="grand-crest">${rimg('ic_trophy')}<i></i></div></div><div class="grand-stars" aria-hidden="true">${[0,1,2,3,4,5,6,7].map(i=>`<i style="--i:${i};--sx:${4+i*13}%;--sy:${12+(i%3)*9}%"></i>`).join('')}</div></div>`;
};
const medals = (s,t0)=>{const m=new Map();for(const [k,t,b] of s.got||[]){const a=m.get(k);m.set(k,{t:Math.max(t,a?.t||0),b:Math.min(b??t-1,a?.b??Infinity)});}return m.size?`<p class="say gott">獲得実績</p><div class="gots">${[...m].map(([k,{t,b}],i)=>{const a=D.ACH.find(x=>x.k===k);if(!a)return '';return '<div class="gmd" style="--d:'+(t0+Math.min(i,8)*160)+'ms">'+img(a.img)+'<b>'+'★'.repeat(t)+'</b><span>'+a.name+'</span><small>'+a.t(a.per*t)+'</small>'+C.rewardUnlocks(k,b,t).map(q=>'<small class="unlock-got">'+q.kind+'解放：'+q.name+'</small>').join('')+'</div>';}).join('')}</div>`:'';};
const ballRow = s => `<div class="row">${s.balls.map(b => `<span class="slot">${img(C.ballImg(b))}${dots(b)}<em>${b.lv}${C.formRank(b)>1?["","","Ⅱ","Ⅲ"][C.formRank(b)]:""}</em></span>`).join('')}</div>`;
const boom = win => { // それぞれの「ドン」に火花を合わせる
  scr.querySelectorAll('.slam').forEach(e => FX.at(parseInt(e.style.getPropertyValue('--d')) + 130, () => { const [x, y] = FX.mid(e); if(win&&(y<0||y>innerHeight))return; FX.burst(x, y, {n: 12, v: 300, c: win ? FX.RC[3] : FX.RC[0]}); FX.quake(); })); scr.querySelectorAll('.gmd').forEach(e => FX.at(parseInt(e.style.getPropertyValue('--d')) + 330, () => { const [x, y] = FX.mid(e.firstChild); if (y < innerHeight + 40) { FX.burst(x, y, {n: 18, v: 330}); FX.ring(x, y, '#ffe27a', 90); } })); };
function over(s, r){ endCh = s.char || '';endIonMode=C.ionPower(s)?'power':'normal'; SFX.play('lose'); MUS.play('over');
  page(`<div class="plate">${img('ui_clear')}<b>旅の終わり</b></div>${img('sc_over_cut', 'end lose')}${r.name ? `<p class="say">${s.hard ? '<b class="hdt">高難易度</b>　' : ''}${enemyName(r.name)}に敗れた……</p>` : ''}${results(s, 300)}${medals(s, 800)}${weaponResults(s)}${ballRow(s)}<p class="say" style="font-size:14px">装着した実績の強化は次の冒険にも引き継ぐ</p><div class="row ends"><button class="btn main" id="a">もう一度</button><button class="btn" id="b">タイトルへ</button></div>`, 'page show fin');
  $('a').onclick = courses; $('b').onclick = title; boom(false);
}
function cleared(s, r, nw, nh, newChar=null){
  endCh=s.char||'';endIonMode=C.ionPower(s)?'power':'normal';MUS.play('clear');
  const co=C.course(s.course),quiet=payoffQuiet(),p=s.clearPayoff||{},sum=Object.values(s.weaponStats||{}).reduce((a,w)=>a+(Number.isFinite(w?.damage)?Math.max(0,w.damage):0),0);
  const clearSummary={kills:s.kills||0,damage:Math.round(sum),hasDamage:!!Object.keys(s.weaponStats||{}).length&&!s.statsPartial,combo:s.combo||0,bestCombo:false,bestRunDamage:!!p.bestRunDamage,bestRunKills:!!p.bestRunKills};
  page(`<section id="grandOpening" class="grand-opening${quiet?' grand-settled':' grand-sequence'}"><div class="grand-heading"><span class="grand-kicker">✦　旅の節目　✦</span><div class="plate">${img('ui_clear')}<h1>${co.name}<strong>${journeyWord(s.course).join('')}</strong></h1></div><p class="grand-verdict">${s.hard?'<b>高難易度</b>':''}${r.rareBoss?'<b>稀少ボス</b>':''}${enemyName(r.name)}を倒した</p></div>${victoryParty(endCh,meta,s.course,endIonMode)}${payoffMarkup(clearSummary,{grand:true,nextName:nw?.name,newChar:newChar?D.CHARS.find(c=>c.id===newChar)?.name:null,medalCount:new Set((s.got||[]).map(q=>q[0])).size},!quiet)}<div class="grand-actions"><button class="grand-details-btn" id="grandDetailsBtn">旅の記録を見る <span>↓</span></button>${quiet?'':'<button class="grand-skip-btn" type="button" id="grandSkip">演出をスキップ</button>'}</div></section>
  <section id="grandDetails" class="grand-results"><header class="grand-result-head"><h2>旅の記録</h2></header>${results(s,1650)}</section>${nw ? `<div class="unlock"><span class="uc">${img('card_' + nw.id, 'c')}<em class="${nw.name.length > 3 ? 'ln' : ''}">${nw.name}</em><i>？</i>${img('ar_key', 'ukey')}</span><p class="say new">新たな行き先<br><b>「${nw.name}」${nw.name.length > 3 ? '<br>' : ''}への道が開いた</b>${nw.id==='overworld'?'<br><small>世界の外側。異なる命、次元、概念の境界が溶け合う混沌の地。</small>':''}</p></div>` : ''}${nh ? '<p class="say new nh"><b>高難易度</b>解放（全コース）</p>' : ''}${newChar?`<div class="story-unlock">${rimg(D.heroImg(newChar),'story-unlock-hero')}<div><small>新しい仲間！</small><b>${D.CHARS.find(c=>c.id===newChar).name}</b><span>${newChar==='ion'?'世界の境界を越え、外界から同行する者。<br>':''}次の冒険から選べる</span></div></div>`:''}${medals(s,nw?2750:2400)}${weaponResults(s)}${ballRow(s)}<div class="row ends"><button class="btn main" id="a">次の旅へ</button><button class="btn" id="b">タイトルへ</button></div>`, 'page show win fin grand-clear');
  // ボタンは演出の終了を待たず、最初から有効。統計・解放・保存は従来通り。
  let skipped=false,settlePayoff=playPayoff(true)||(()=>{});
  const settle=()=>{if(skipped)return;skipped=true;settlePayoff();FX.stop();FX.clear();const e=$('grandOpening');e.classList.remove('grand-sequence');e.classList.add('grand-settled');const skip=$('grandSkip');if(skip)skip.hidden=true;const page=scr.querySelector('.grand-clear');if(page)page.classList.add('grand-skip-complete');};
  $('a').onclick=()=>{settle();courses();};$('b').onclick=()=>{settle();title();};
  if(!quiet)$('grandSkip').onclick=settle;
  $('grandDetailsBtn').onclick=()=>{settle();$('grandDetails').scrollIntoView({behavior:quiet?'instant':'smooth',block:'start'});};
  if(!quiet)FX.at(1900,settle);

}


// ---------- 図鑑 ----------
// 1件 = {k:鍵, im:絵, n:名前, t:説明(HTML), ok:開いたか}
// リタが仲間と過ごすうちに書き留めた印象。世界の真相や、本人しか知らない過去は書かない。
const RITA_NOTE = {
 hero:'町を歩いて、知っている顔にあいさつするのが好きだった。今は知らない場所ばかりだけど、またあの道をみんなと歩きたい。',
 yuki:'スニェルヴュルは涼しい顔で無茶をするから、けがをしてないかいつも気になる。ポッポに肩を貸していた日は、ふたりとも妙に静かだった。',
 kinoko:'ンバルカは真剣な話の途中でも、いつもと同じ顔をしている。何を考えているのか聞いたら、私の顔をじっと見返してきた。',
 goggle:'ポッポのかばんからカチカチ音がすると、つい一歩下がってしまう。それでも一緒にいると、怖い道が少しだけ楽しくなる。',
 neko:'ネロの名前を最後まで覚えようとしたけど、途中で息が切れた。黙ってそばに来てくれるときは、その長い名前を呼ばなくても大丈夫。',
 mocha:'モカはンバルカが転んだとき、ネロと一緒に駆け寄ってくれた。私が先を急いでしまっても、モカが振り返ると少し立ち止まれる。',
 hoshi:'あんなに静かな宇宙でエシュレンに出会うなんて思わなかった。星に向かって何かを唱える姿は、見ているだけで息をひそめたくなる。',
 luna:'鏡の牢獄から出てきたイシュメルは、こちらの顔を順番によく見ていた。あのとき、急かさず待っていてよかったと思う。',
 curse:'ネスヴォルの近くに立つと、初めは言葉を選んでしまった。でも、黙ったまま一緒に休む時間は、案外気まずくない。',
 ion:'イオンは私の言葉がちゃんとわかるのに、見ているものが少し違う気がする。ふとこちらを見るときの顔で、やっと少し安心する。',
 ion_young:'幼い姿のイオンは、何かを見つけるたびにこちらを見上げる。そのたびに、私も初めて見るような気持ちになる。',
};
// 表記の設定は図鑑のみ。通常／DEVの設定領域は従来どおり分離し、全セーブで共通。
const dexTranslated = () => set.dexTranslated === true;
const dexName = x => dexTranslated()&&x.plain!==undefined?x.plain:x.n;
const dexEnemyName = n => dexTranslated()&&D.nameScript(n).system?statEsc(n):enemyName(n,true);
const dexNameSwitch = id => `<div class="dex-name-switch"><span>名前の表記</span><button class="btn" id="${id}" type="button" aria-label="翻訳表示" aria-pressed="${dexTranslated()}">${dexTranslated()?'翻訳':'通常表記'} <span aria-hidden="true">⇄</span></button></div>`;
function toggleDexTranslation(){set.dexTranslated=!dexTranslated();write(K.set,set);}
const dexIonSpelling = young => {const g=young?D.ION_YOUNG_GLYPHS:D.ION_GLYPHS;return languageLabel('outer')+'<small>名前の読み：イオン<br><span class="outer-glyph">'+statEsc(g)+'</span><br>発音：'+statEsc(D.outerRead(g).reading)+'</small>';};
const dexCharSpell = c => {if(c.id==='ion')return dexIonSpelling(false);const q=D.CHAR_SPELLS[c.id],N=window.CHANT?.NEVRA;return q?languageLabel('nevra')+`<small>名前の読み：${statEsc(c.name)}${N?'<br><span class="nev">'+statEsc(N.enc(q.text))+'</span>':''}<br>呪文：${statEsc(q.meaning)}<br>発音：${statEsc(q.text)}</small>`:'';};
const ritaDiary = k => '<section class="dex-observation rita-diary"><b>リタの手記</b><p>'+RITA_NOTE[k]+'</p></section>';
function dexTabs(){
  const diary = k => D.EN_FLAVOR[k] ? '<section class="dex-observation"><b>'+(C.charUnlocked(meta,'ion')?'イオンの観察日記':'観察日記')+'</b><p>'+D.EN_FLAVOR[k]+'</p></section>' : '';
  const z = meta.z || {}, all = DEV && dev.dex, has = k => all || !!z[k], el = k => D.BALLS[k].name + (D.BALLS[k].notama ? '' : '玉'), it = (k, im, n, t, o, plain) => {const q=D.nameScript(n);return {k,im,n:q.system?enemyName(n,true):n,plain:q.system?statEsc(n):plain,t:(q.system?enemyNameDetails(n):'')+diary(k)+(t||''),ok:o===undefined?has(k):all||o};};
  // 共通敵の所属範囲からも、まだ出会っていない世界名を明かさない。
  const mirrorKnown = all || Object.keys(z).some(k => z[k] && (k.startsWith('en_mirror_') || (D.ELITE_C.mirror || []).some(e => k === 'el_'+e.id) || D.BL.mirror.flat().some(e => k === e.img) || D.specialFinalBosses('mirror').some(e => k === e.img)));
  const commonRange = mirrorKnown ? '（森～鏡）' : '', commonDetail = mirrorKnown ? '森～鏡・' : '';
  const fu = D.OLD_ELS.flatMap(a => D.OLD_ELS.filter(b => b !== a && C.evoOf(a, b) < 0).map(b => { const x = {b: a, c: b, e: null, lv: 1}; return it(`f_${a}_${b}`, `f_${a}_${b}`, C.ballName(x), `${C.ballDesc(x)}<small>${el(a)}（形）＋ ${el(b)}（色）</small>`); }));
  const foundAltered=alteredElites().filter(e=>has(e.img)).map(e=>it(e.img,e.img,e.name,(e.note||'')+gm(e)+'<small>異界の裂け目・異界の深淵／攻略済みのコースや出会った共通エリートに応じて出現</small>'));
  const foundAlteredMobs=D.COURSES.map(c=>[c.name+'・異化した敵',(D.RIFT_MOBS||[]).filter(e=>e.course===c.id&&has(e.img)).map(e=>it(e.img,e.img,e.name+'（異化）',e.note+'<small>異界の裂け目・異界の深淵／'+c.name+'をクリアした後の冒険で出現</small>',true))]).filter(g=>g[1].length);
  const seenAbyssRoom=has('node_abyss'),seenRiftRoom=all||riftKnown(meta);
  const otherworldRooms=[
    ...(seenRiftRoom?[it('node_rift','node_rift','異界の裂け目',NODE_DETAILS.rift+'<p>亀裂の予告から離れよう。</p>',true)]:[]),
    ...(seenAbyssRoom?[it('node_abyss','node_abyss','異界の深淵',NODE_DETAILS.abyss+'<small>第2・3層にまれに出現</small><p>亀裂の予告を見て距離を取ろう。</p>',true)]:[])
  ];
  return [
    ['敵', [...D.COURSES.map(c => [c.name, [1, 2, 3].flatMap(L => [...(L === 1 ? ['shot', 'rush'].map(k => it(`en_${c.id}_${k}`, `en_${c.id}_${k}`, c[k].name, D.NOTE[`en_${c.id}_${k}`] + `<small>${c.name}の1層</small>`)) : []), ...(D.EXTRA[c.id] || []).filter(q => q.layer === L).map(q => it(`en_${c.id}_${q.id}`, D.exImg(c.id, q), q.name, (D.NOTE[`en_${c.id}_${q.id}`] || D.ROLES[q.role]) + (q.origin?`<small>由来：${Object.values(D.BL).flat(2).find(b=>b.img===q.origin)?.name||'かつての覇者'}</small>`:'') + `<small>${c.name}の${L}層</small>`))]), c.id]), ['特殊敵（共通）', [it('ex_thief', 'sp_thief', '盗っ人', '接触すると金貨を奪い、5秒で逃走する。撃破すれば盗まれた金貨の2倍を取り戻せる。<small>全コース・第2層以降</small>'), it('ex_glut', 'sp_glutton', '食いしんぼう', '玉を飲み込み巨大化し、弾と共に吐き出す。玉を飲み込んでいる間は他の玉のダメージ1.5倍。<small>全コース・第2層以降</small>')], 'special']]],
    ['エリート', [...D.COURSES.map(c => [c.name, [...(D.ELITE_C[c.id] || [])].sort((a,b)=>a.layer-b.layer).map(e => it('el_' + e.id, e.img, e.name, `${e.note || (e.base+'の上位個体。')}${gm(e)}<small>${c.name}の${e.layer}層${c.strictDepth?'限定':'以降'}</small>`)), c.id]), ['共通エリート'+commonRange,D.ELITE_LAYERS.flat().map(e=>it(e.img,e.img,e.name,D.NOTE[e.img]+gm(e)+`<small>${commonDetail}第${e.layer}層限定</small>`)), 'common'], ['異端者'+commonRange, Object.values(D.RARE).map(q => it(q.img, q.img, q.name, D.NOTE[q.img] + `<small>${q.layer}層目にまれに出現${q.at === 'battle' ? '（通常戦闘に乱入）' : '（エリートと入れ替わり）'}</small>`)), 'rare']]],
    ['ボス', [...D.COURSES.map(c => [c.name, [...D.BL[c.id].flatMap((bs,L)=>bs.map(b=>it(b.img,b.img,b.name,D.NOTE[b.img]+gm(b,c.id)+`<small>${c.name}の${L+1}層・ボス</small>`))),...D.specialFinalBosses(c.id).map(b=>it(b.img,b.img,b.name,D.NOTE[b.img]+gm(b,c.id)+`<small>${c.name}の第4層・${b===D.HARD_FINAL_BOSSES[c.id]?'高難易度':'通常難易度'}限定</small>`))], c.id]), ['稀少ボス'+commonRange,D.BOSS_RARE.map(b=>it(b.img,b.img,b.name,D.NOTE[b.img]+gm(b)+'<small>'+(mirrorKnown?'森～鏡の':'')+'大迷宮の第3層ボスとまれに入れ替わる</small>')), 'rare']]],
    ['玉', [['基本', D.ELS.filter(b => !D.BALL_UNLOCKS[b]).map(b => it('b_' + b, 'b_' + b, el(b), D.BALLS[b].detail||D.BALLS[b].desc))], ['実績で解放する玉', Object.keys(D.BALL_UNLOCKS).map(b => ({...it('b_'+b,'b_'+b,el(b),(D.BALLS[b].detail||D.BALLS[b].desc)+'<small>解放：'+D.UNLOCKABLE_BALLS[b]+'</small>', (C.unlockedBallIds ? C.unlockedBallIds(meta) : []).includes(b)), requirement:D.UNLOCKABLE_BALLS[b]}))], ['進化', D.EVOS.map((e, i) => it('evo_' + i, e.tmp ? 'b_' + e.els[0] : 'evo_' + i, e.name, `${e.desc}<small>${e.els.map(el).join(' ＋ ')}${e.ordered ? '（この順番）' : ''}</small>`))], ['形の進化',D.RANK_FORMS.flatMap(k=>[2,3].map(fr=>{const b={...C.mk(k,2),fr};return it(C.formDexKey(b),C.ballImg(b),C.ballName(b),C.formRankDesc(b)+'<small>同じ形の玉を合成（段階不問）</small>');}))], ['合成', fu], ['合成大成功', Object.entries(D.JACKPOTS).map(([k,q]) => it('jackpot_'+k,'b_'+q.base,q.name,q.desc+'<small>形：'+el(q.base)+'／色：'+q.colors.map(el).join(' ＋ ')+'</small>'))], ['極み', [...new Set([...D.EVOS.slice(0,34).flatMap((x,a)=>D.EVOS.slice(0,34).map((y,b)=>[a,b]).filter(([a,b])=>a<b&&D.EVOS[a].els.length===2&&D.EVOS[b].els.length===2&&!D.EVOS[a].els.some(k=>D.EVOS[b].els.includes(k))).map(v=>v.join('_'))),...Object.keys(meta.z||{}).filter(k=>/^u_\d+(?:_\d+){1,3}$/.test(k)).map(k=>k.slice(2))])].map(k=>k.split('_').map(Number)).filter(ids=>ids.every(i=>D.EVOS[i])).map(([a,b,...more])=>{const u={b:null,e:a,e2:b,eMore:more,lv:1}; return it(C.ultKey(u), C.ballImg(u), C.ultName(u), `${C.ballDesc(u)}<small>${C.evoIds(u).map(i=>D.EVOS[i].name).join(' ＋ ')}</small>`); })], ['組み合わせ', [['melt', 'b_fire', 'とける', '凍った敵に炎の玉。1.6倍で、とけた敵は濡れる'], ['shatter', 'b_ice', '砕ける', '凍った敵に、氷と炎いがいの玉。2.5倍'], ['steam', 'b_ice', '蒸気', '燃えている敵に氷の玉。まわりの敵にも当たり、みんな濡れる'], ['shock', 'b_thunder', '感電', '濡れた敵に雷の玉。1.8倍で、電気が遠くまで3回とび、少し止まる'], ['ignite', 'b_poison', '引火', '毒が2つ以上の敵に炎の玉。毒が多いほど大きく爆発']].map(([k, im, n, t]) => it('rx_' + k, im, n, t))]]],
    ['アーティファクト', [['', Object.entries(D.ARTS).filter(([k])=>k!=='abyss_core'||all||C.abyssUnlocked?.(meta)||has('art_abyss_core')).map(([k, a]) => it('art_' + k, a.img, a.name, `${a.desc}<small>${D.RAR[a.r].name}${k === 'rift_prism' ? '／異界の裂け目限定' : k==='abyss_core'?'／異界の深淵限定':k==='forbid'?'／禁呪の放浪者の勝利報酬':a.unlock?'／'+D.ACH.find(q=>q.k===a.unlock).cond+'で解放':''}</small>`))], ['アイテム', Object.entries(D.ITEMS).map(([k, q]) => it('it_' + k, C.itemImg({p: k}), q.kind === 'potion' && k !== 'mix' ? q.name : q.name, (q.kind === 'potion' && k !== 'mix' ? `飲む: ${q.drink}<br>投げる: ${q.thr}<small>薬の色と効果は冒険ごとに変化。使用または鑑定で判明。鑑定済みの薬は戦闘前にも飲める</small>` : q.desc + `<small>${{battle: '戦闘の中で使う', map: 'マップのもちもので使う', passive: '持っているだけで効く', potion: '戦闘の中で、飲むか投げる'}[q.kind]}${q.dark ? '・不穏な品' : ''}</small>`)))], ['爆弾', Object.entries(D.BOMBS).map(([k, b]) => it('bo_' + k, D.bombImg(k), b.name, `${b.desc}<small>${b.ch ? 'キャラの最初の爆弾（報酬やお店には出ない）' : b.r === 3 ? 'レジェンド限定の報酬で出る' : 'エピック以上の報酬で出る'}／装備上限：1種類</small>`))]]],
    ['カース', [['',Object.entries(D.CURSES).map(([k,c])=>it('cu_'+k,c.img,c.name,`<span class="gb good">${c.good}</span><span class="gb bad">${c.bad}</span>${all||C.charUnlocked(meta,'curse')?`<small>ネスヴォルの場合は代償の代わりに：</small><span class="gb good inv">${D.CURSE_INV[k]}</span>`:''}`))]]],
    ['ヘックス', [['高難易度限定',Object.entries(D.HEXES).map(([k,q])=>it('hx_'+k,q.img,q.name,`<small>高難易度限定。旅の契約や一部のできごとで得られる。次の層へ進むボスに勝つと、報酬の前にいずれか1つを受ける。この冒険中は解除できない</small><span class="gb good">${q.good}</span><span class="gb bad">${q.bad}</span>${all||C.charUnlocked(meta,'curse')?`<small>ネスヴォルの場合は代償の代わりに：</small><span class="gb good inv">${q.inv}</span>`:''}`))]]],
    ['キャラ', [['', [...D.CHARS.filter(c=>all||C.charUnlocked(meta,c.id)).map(c => it('ch_' + (c.id || 'hero'), D.heroImg(c.id), charDisplay(c), `${dexCharSpell(c)}${ritaDiary(c.id||'hero')}${c.tr}${charAffinityText(c.id,'power')}<small>${c.id==='ion'?'玉の初期枠：10。':''}初期爆弾： ${D.BOMBS[c.bomb].name}（${D.BOMBS[c.bomb].desc}）${c.ball ? '・最初の玉の選択肢に ' + D.BALLS[c.ball].name + (D.BALLS[c.ball].notama ? '' : '玉') : ''}</small>`,undefined,(c.id==='ion'||D.CHAR_SPELLS[c.id])?statEsc(c.name):undefined)), ...(all||C.charUnlocked(meta,'ion')?[it('ch_ion_young',D.heroImg('ion','','normal'),charDisplay(D.CHARS.find(c=>c.id==='ion'),'normal'),dexIonSpelling(true)+ritaDiary('ion_young')+ionNormalText+charAffinityText('ion','normal')+'<small>玉の初期枠：10。イオンの解放後、出発時に選択可能。初期爆弾：虹の閃き（'+D.BOMBS.rainbow_flash.desc+'）</small>',true,'幼少期のイオン')]:[])]]]],
    ['実績', [['', D.ACH.map((a,i)=>({a,i})).filter(({a})=>all||C.achievementVisible(meta,a)).map(({a,i}) => { const t = C.tier(meta, a); return it('md_' + i, a.img, a.name, `${a.cond}　${a.need.join('・')}${a.unit||'回'}で★<br>${a.t(a.per * Math.max(1, t))}<small>現在：${'★'.repeat(t) || '★なし'}</small>${C.rewardUnlocks(a.k).map(q=>'<small>★'+q.tier+'で'+q.kind+'解放：'+q.name+(t>=q.tier?'（解放済み）':'')+'</small>').join('')}`, t > 0); })]]],
    ['旅の契約', [['', Object.entries(D.OMENS).map(([id,q])=>({...it('omen_'+id,q.img,q.name,omenText(q)+'<small>解放：'+C.omenRequirement(q)+'／次の冒険から適用</small>',C.unlockedOmens(meta).includes(id)),requirement:C.omenRequirement(q)}))]]],
    ['ステージギミック', D.COURSES.map(c=>[c.name,D.STAGE_GIMMICKS.filter(q=>q.co===c.id).map(q=>it(q.id,q.img,q.name,q.desc+'<small>'+q.where+'</small>'+(q.hard?'<p>'+q.hard+'</p>':'')+'<section class="dex-observation"><b>対処法</b><p>'+q.counter+'</p></section>')),c.id]).filter(g=>g[1].length)],
    ...(otherworldRooms.length||foundAltered.length||foundAlteredMobs.length?[['異界', [['試練の場所',otherworldRooms],['異化エリート',foundAltered],...foundAlteredMobs].filter(g=>g[1].length)]]:[]),
  ];
}
// 図鑑の「BGM」「効果音」: 押すと鳴る。集める数には入れない
const BGM_NOTE = {rare_exile:'135→148→156BPM｜独立した導入。復活するたび本編を変奏',rare_towerknight:'4/4拍子・137BPM｜独立した導入、本編と対旋律',rare_nighthunter:'4/4拍子・163→166→172→180BPM｜独立した導入、復活による変奏',rare_storykeeper:'4/4拍子・140BPM｜独立した導入、低弦と暗い余韻',rare_masked: '7/8拍子（2+2+3）・124BPM｜ハープシコード、ファゴット、ハープ、木管、弦。サビでキックとオーボエ', rare_orbit: '5/4拍子・144BPM｜オーボエ、ホルン、チェロ、ピチカート、合唱。視線が回るような対旋律', rare_wanderer: '4/4拍子・148BPM｜足音のような拍にホルン、合唱、チェロ、鐘。最後は呪文のような合奏', title: 'パッド／ベル｜静かな幕開け', map: 'UKガレージ｜シェイカー、タンバリン、ガラージ・ベース', battle_forest: '7/8拍子｜木製鍵盤・打楽器、笛、スラップベース', battle_cave: '5/4拍子｜深いキック、リム、リースベース、水滴', battle_desert: 'ドリアン／フリジアン｜ダルブッカ、指シンバル、808ベース', battle_glacier: '6/8拍子｜チップチューンのアルペジオ、指鳴らし、三角波ベース', battle_volcano: 'ハーフタイム｜和太鼓、カウベル、スーパーソウ、歪んだ808ベース', battle_space: 'アンビエント｜浮遊する音響、テルミン風の音色', battle_mirror: '逆再生スネア、アシッドベース｜左右反転するフレーズ', battle_overworld:'変拍子を横断する有機音と電子音｜層ごとに102・142・166BPM、深くなるにつれて異化する音色', boss_overworld:'同じ時空の交錯をより激しくするボス用アレンジ', clear: '金管・弦・合唱、鐘と太鼓の大勝利ファンファーレ', over: '下降するリード', event: 'ポップ｜四つ打ち、手拍子、ボーカルチョップ', event_amb: 'アンビエント｜持続音、遠いベル', shop: '4/4拍子・108BPM｜ベース、交差打音、アコースティックギター', rest: 'ローファイR&B｜ハイハット、指鳴らし', elite: 'ハウス｜四つ打ち、裏拍ハイハット、オルガン'};
const SE_NAME = {descend2:'第2層への下降',descend3:'第3層への下降',gateLift:'門の導き',gateStep:'門をくぐる魔法',gateFinal:'冒険への出発',growl: '怒りの予兆', wobble: '分裂の予兆', armorhit: '鎧防御', deflect: '結界反射', appear: '透明化解除', regen: '再生開始', backstab: '背後攻撃', mikiri: '必殺技見切り', beat: '瀕死時の心音', tel: '敵の構え', lunge: '敵の突進', opening: '好機', punish: '反撃', dodge: 'ジャスト回避', confirm: '決定', shoot: '発射', hit: '命中', crit: '会心', wall: '壁反射', kill: '撃破', chain: '連鎖', combo: 'コンボ', hurt: 'ダメージ', shield: '盾', bomb: '爆弾', place: '設置', coin: '金貨', heal: '回復', warn: '警告', boss: 'ボス登場', elite: 'エリート登場', win: '勝利', lose: '敗北', clear: 'クリア', hitmax: 'コンボ上限', jackpot: 'コンボボーナス', grow: '壁生成', fever: 'フィーバー', click: 'ボタン操作', pick: '選択', reveal: 'カード出現', fuse: '合成', chest: '宝箱', ach: '実績達成', brk: 'ブレイク', down: 'ダウン中', crumble: '柱破壊', burst: '破片飛散', sp_warn: '必殺技の前兆', sp_go: '必殺技の発動', sp_hit: '必殺技の着弾', trap: '危険床', danger: '瀕死', roll: '回避', blank: '弾消去', rx: '属性反応', item: 'アイテム', drink: '服用', throw: '投擲', curse: 'カース', dark: '不穏な品', evolve: '進化', ultimate: '極み玉', pickup: '取得', steal: '盗難', gulp: '吸引', pop: 'くす玉', roar: '怒り', vanish: '消滅', squish: '分裂', clank: '盾反射', thorn: 'トゲ'};
/* 図鑑: 詠唱。人型はセリフ、人外はネヴラ文字。読みと意味は、開いたときだけ */
const chx = (b, co) => { if (!window.CHANT) return ''; const r = ['sp', 'g'].map(k => [k, CHANT.chantOf(b.name, k, co || b.course, b.gim)]).filter(q => q[1]); if (!r.length) return ''; const N = CHANT.NEVRA;
  return fold(`${r.map(([k, c]) => `<div><small>${k === 'sp' ? '必殺技' : '固有能力'}</small>${c.j ? `「${c.j}」` : `<span class="${c.system==='outer'?'outer-glyph':c.system==='mirror'?'mirror-glyph':'nev'}">${c.g}</span><br>${c.system==='mirror'||c.system==='outer'?'/'+c.n+'/':c.n+'（'+N.read(c.n)+'）'}<br>「${c.m}」`}</div>`).join('')}`,'詠唱'); };
const gm = (b, co) => (b.gims || (b.gim?[b.gim]:[])).map(k=>`<span class="gm"><b>固有能力：${D.GIM[k].name}</b>${D.GIM[k].desc}</span>`).join('') + (b.gim2 ? `<span class="gm"><b>第3層で追加：${D.GIM[b.gim2].name}</b>${D.GIM[b.gim2].desc}</span>` : '') + (b.sp ? `<span class="gm sp"><b>必殺技「${b.sp.name}」</b>${D.SPECIAL[b.sp.t]}</span>` : '') + chx(b, co); // 図鑑: ギミックと必殺技
const sCur = () => (window.RAREBGM && RAREBGM.current) || MUS.cur, sName = k => window.RAREBGM && RAREBGM.info[k] ? RAREBGM.info[k].name : MUS.names[k];
const dexAll = () => DEV && dev.dex;
const dexFlat = t => t[1].flatMap(g=>g[1]), dexNum = l => l.filter(x=>x.ok).length;
// Historical progress proves a course layer was reached even before per-layer listening flags existed.
const reachedLayer=co=>{
 const c=meta.c||{},cap=C.finalLayer(co);
 let n=(!DEV&&(Number(c['w_'+co])>0||Number(c['h_'+co])>0))?Math.min(cap,3):0;
 for(let f=1;f<=cap;f++)if(Number(c['boss_'+co+'_'+f])>0)n=Math.max(n,f);
 if(run?.course===co)n=Math.max(n,Number(run.layer)||1);
 return Math.min(cap,n);
};
const eliteSeen=co=>reachedLayer(co)>0&&(D.ELITE_C?.[co]||[]).some(e=>meta.z?.['el_'+e.id]);
const dexHeard = k => dexAll() || !!meta.snd?.[k] || (k.startsWith('bgm_elite_')&&eliteSeen(k.slice(10))) || (k.startsWith('bgm_battle_')&&!k.includes('@')&&(reachedLayer(k.slice(11))>0||Object.keys(meta.snd||{}).some(q=>q.startsWith(k+'@')&&meta.snd[q])));
const dexBgmOrder = () => { const songs=Array.isArray(MUS.songs)?MUS.songs:[]; return ['title','map','event','event_amb','shop','rest',...songs.filter(k=>k.startsWith('battle_')),'elite',...songs.filter(k=>k.startsWith('elite_')),...(window.RAREBGM?Object.keys(RAREBGM.info):[]),...songs.filter(k=>k.startsWith('boss_')),'clear','over']; };
const recordedNote=(k)=>{const r=window.RECORDEDBGM;if(!r?.enabled)return '';const a=r.keys().filter(x=>x===k||x.startsWith(k+'@')&&dexFloorHeard(k,+x.split('@')[1]));return a.length?a.map(x=>{const e=r.entry(x),f=x.split('@')[1];return (f?'第'+f+'層：':'')+e.bpm+' BPM・録音BGM';}).join('｜'):'';};
const dexSeOrder = () => Array.isArray(SFX.names)?SFX.names:[];
function dexNav(T){
 const all=dexAll(),zn=new Set(meta.zn||[]);
 return [...T.map((t,i)=>{const l=dexFlat(t),n=dexNum(l);return {i,name:t[0],visible:all||n>0,count:n+'/'+l.length,fresh:l.some(x=>x.ok&&zn.has(x.k))};}),
 {i:T.length,name:'言語',visible:true},{i:T.length+1,name:'BGM',visible:all||dexBgmOrder().some(k=>dexHeard('bgm_'+k))},{i:T.length+2,name:'効果音',visible:all||dexSeOrder().some(k=>dexHeard('se_'+k))},{i:T.length+3,name:'戦績',visible:true}].filter(t=>t.visible);
}
const dexTabbar = (T,i) => '<div class="tabs" role="tablist">'+dexNav(T).map(t=>`<button role="tab" data-tab="${t.i}" aria-selected="${i===t.i}">${t.name}${t.count?`<small>${t.count}</small>`:''}${t.fresh&&i!==t.i?'<i></i>':''}</button>`).join('')+'</div>';
const bindDexTabs = () => on('.tabs button',e=>dex(+e.dataset.tab));
const dexProgress = T => {const l=T.flatMap(dexFlat),n=dexNum(l);return `<div class="dexbar"><span class="meter"><i style="width:${n/Math.max(1,l.length)*100}%"></i></span><b>${n} / ${l.length}</b></div>`;};
const dexFloorHeard = (k,f) => dexAll() || dexHeard('bgm_'+k+'@'+f) || (k.startsWith('battle_')&&reachedLayer(k.slice(7))>=f) || (f===1 && !!meta.snd?.['bgm_'+k] && !Object.keys(meta.snd||{}).some(q=>q.startsWith('bgm_'+k+'@'))); // 旧セーブは聴いた曲の最初の編曲のみ補完
function sounds(T, i){
  const bgm = i === T.length+1, H = [0, 100, 200, 300], order = dexBgmOrder(), seOrder=dexSeOrder(), nb=order.reduce((n,k)=>n+(MUS.titles[k]?.length?MUS.titles[k].filter((_,f)=>dexFloorHeard(k,f+1)).length:Number(dexHeard('bgm_'+k))),0), nt=order.reduce((n,k)=>n+(MUS.titles[k]?.length||1),0), masters=window.RECORDEDBGM?.enabled?RECORDEDBGM.keys():[], unlockedMasters=masters.filter(key=>{const [k,f]=key.split('@');return f?dexFloorHeard(k,+f):dexHeard('bgm_'+k);}).length, ne=seOrder.filter(k=>dexHeard('se_'+k)).length;
  page(`<div class="top"><h1>図鑑</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>
    ${dexProgress(T)}${dexTabbar(T,i)}
    ${bgm ? `<div class="heat"><span>コンボ別アレンジ</span>${H.map((n, j) => `<button data-h="${n}" aria-pressed="${MUS.level() === j}">${n} HIT</button>`).join('')}</div><p class="say" id="bgmStatus" aria-live="polite"></p><h2 class="dh">解放済み楽曲<small>${nb}/${nt}</small></h2>${masters.length?`<p class="say">新音源 ${unlockedMasters}/${masters.length} 曲</p>`:''}
      <div class="snd">${order.filter(k=>dexHeard('bgm_'+k)).map(k => `<div class="sound-card-wrap"><button class="sn ${sCur() === k ? 'on' : ''}" data-s="${k}"><i>${sCur() === k ? '■' : '▶'}</i><b>${sName(k)}</b></button>${(recordedNote(k)||BGM_NOTE[k] || k.startsWith('boss_')) ? `${fold('<p>'+detailLines(recordedNote(k)||BGM_NOTE[k]||'速度・音の密度を強化｜4小節ごとの拍子変化')+'</p>','詳細',sName(k)+'の詳細')}` : ''}</div>${MUS.titles[k] ? `<div class="sfl">${MUS.titles[k].map((t, f) => dexFloorHeard(k,f+1)?`<button class="sf" data-s="${k}" data-f="${f + 1}"><small>${f + 1}層</small>${t}</button>`:'').join('')}</div>` : ''}`).join('')}</div>`
    : `<h2 class="dh">解放済み効果音<small>${ne}/${seOrder.length}</small></h2><div class="snd se">${seOrder.filter(k=>dexHeard('se_'+k)).map(k => `<button class="sn" data-e="${k}"><i>▶</i><b>${SE_NAME[k] || k}</b></button>`).join('')}</div>`}`, 'page', 'dex:sounds:'+i);
  $('bk').onclick = title; bindDexTabs();
  const updateBgmStatus=()=>{const el=$('bgmStatus');if(!el)return;const t=MUS.transport;if(!t)return;
   const name=t.id?(MUS.titles[t.id]?.[t.floor-1]||MUS.names[t.id]||''):'';
   el.textContent=window.RAREBGM?.current?'専用曲を再生中':({loading:'新音源を読み込み中（従来曲で待機）',recorded:'録音BGMを再生中',fallback:'新音源を再生できませんでした（従来曲）',legacy:'従来曲を再生中',idle:'再生していません'}[t.phase]||'')+(name?'：'+name:'');
  };
  MUS.onTransport=updateBgmStatus;updateBgmStatus();
  const mark = () => { updateBgmStatus();document.querySelectorAll('.sn[data-s]').forEach(b => { const on = sCur() === b.dataset.s; b.classList.toggle('on', on); b.querySelector('i').textContent = on ? '■' : '▶'; }); document.querySelectorAll('.heat button').forEach((b, j) => b.setAttribute('aria-pressed', MUS.level() === j)); }; // 画面を作り直さず、表示だけ書きかえる（スクロールの位置が動かないように）
  on('.sf[data-s]', e => { if (window.RAREBGM) RAREBGM.stop(); MUS.on = true; MUS.form = !(DEV && dev.form === false); MUS.floor = +e.dataset.f; MUS.stop(); MUS.play(e.dataset.s); setTimeout(mark, 30); }); /* 図鑑: 層ごとの曲名を押すと、その層の編曲で鳴る */
  on('.sn[data-s]', e => { const k = e.dataset.s, rare = window.RAREBGM && RAREBGM.info[k]; if (sCur() === k || (!rare&&MUS.transport?.id===k&&['loading','fallback'].includes(MUS.transport.phase))) { if (rare) RAREBGM.stop(); else MUS.stop(); } else if (rare) { MUS.on = true; MUS.stop(); RAREBGM.start(k).then(() => setTimeout(mark, 30)); } else { if (window.RAREBGM) RAREBGM.stop(); MUS.on = true; if(MUS.titles[k]?.length&&!dexFloorHeard(k,MUS.floor||1))MUS.floor=MUS.titles[k].findIndex((_,f)=>dexFloorHeard(k,f+1))+1||1; MUS.play(k); } setTimeout(mark, 30); }); /* 専用曲は RAREBGM で鳴らす（ほかの曲を鳴らすときは止める） */
  on('.heat button', e => { MUS.heat(+e.dataset.h); mark(); });
  on('.sn[data-e]', e => { const o = SFX.on; SFX.on = true; SFX.play(e.dataset.e, {n: 12}); SFX.on = o; });
}
// 言語の資料は図鑑の収集数に含めない。未解放の仲間の名前はネタバレしない。
function languageDex(T,i){
 const all=DEV&&dev.dex,N=window.CHANT?.NEVRA,lex=window.CHANT?.LEXICON||{};
 const phonemes=keys=>keys.map(k=>`<div><span class="nev">${N.enc(k)}</span><small>/${N.PHONEMES[k]}/</small></div>`).join('');
 const alphabet=N?`<h4>母音（9）</h4><div class="lang-alphabet phonemes">${phonemes(N.VOWELS)}</div><h4>子音（22）</h4><div class="lang-alphabet phonemes">${phonemes(Object.keys(N.PHONEMES).filter(k=>!N.VOWELS.includes(k)))}</div><h4>区切り字</h4><div class="lang-separator"><span class="nev">${N.enc('·')}</span><small>語や句の区切り。発音しない。</small></div>${fold(Object.entries(N.SOUNDS).map(([k,v])=>`<div class="lang-sound-explain"><span class="nev">${N.enc(k)}</span><small>/${N.PHONEMES[k]}/　${v}</small></div>`).join(''),'発音の補足')}`:'';

 const wordCards=N?Object.entries(lex).map(([w,m])=>`<div><span class="nev">${N.enc(w)}</span><b>${w}</b><small>${m}</small></div>`).join(''):'';
 const example=N?['mira orva ka','ish mel ka','esh-en ren ka'].map((w,j)=>`<div class="lang-example"><span class="nev">${N.enc(w)}</span><b>${w}</b><small>${['命よ、目覚めよ','鏡よ、返せ','星々よ、巡れ'][j]}</small></div>`).join(''):'';
 const names=D.CHARS.filter(c=>D.CHAR_SPELLS[c.id]&&(all||C.charUnlocked(meta,c.id))).map(c=>{const q=D.CHAR_SPELLS[c.id];return `<div class="lang-example">${spellMark(c.id)}<b>${c.name}</b><small>${q.text}／${q.meaning}</small></div>`;}).join('');
 const outerAlphabet=D.OUTER_SOUNDS.map(q=>'<div><span class="outer-glyph">'+q.glyph+'</span><b>'+q.kana+'</b><small>/'+q.ipa+'/</small></div>').join(''),outerMarks='<div class="lang-alphabet">'+Object.entries(D.OUTER_MARKS).map(([k,g])=>'<div><span class="outer-glyph">'+g+'</span><small>'+k+'</small></div>').join('')+'</div>';
 const NG=window.CHANT?.NEVRA_GRAMMAR,OG=D.OUTER_GRAMMAR;
 const langDetails=(title,body)=>fold(body,title);
 const grammar=(g,fn)=>g?langDetails('起源・発音・文法',Object.entries({origin:'起源',phonology:'音韻',morphology:'形態',syntax:'文法',aspect:'相と時間',negation:'否定と疑問',register:'日常語と儀礼語',writing:'書記'}).filter(([k])=>g[k]).map(([k,n])=>`<h4>${n}</h4><p>${g[k]}</p>`).join('')+fn):'';
 const nevExtra=NG?grammar(NG,
  '<h4>文法の標識</h4><div class="lang-words">'+[...NG.pronouns,...NG.particles].map(q=>`<div><span class="nev">${N.enc(q.form)}</span><b>${q.form}</b><small>${q.meaning}</small></div>`).join('')+'</div>')+langDetails('例文',NG.examples.map(q=>`<div class="lang-example"><span class="nev">${N.enc(q.text)}</span><b>${q.text}</b><small>${q.meaning}<br>${q.gloss}（${q.register}）</small></div>`).join('')):'';
 const hiddenAlteredGlyphs=new Set(all?[]:alteredElites().filter(e=>!meta.z?.[e.img]).map(e=>D.nameScript(e.name).glyph));
 const alienExtra=grammar(OG,'<h4>文法の標識</h4><div class="lang-words">'+OG.particles.map(q=>`<div><span class="outer-glyph">${q.glyph}</span><small>${q.meaning}</small></div>`).join('')+'</div>')+langDetails('語根・語彙', '<div class="lang-words">'+[...D.OUTER_ROOTS,...D.OUTER_LEXICON].filter(q=>!hiddenAlteredGlyphs.has(q.glyph)&&(q.glyph!==D.ION_YOUNG_GLYPHS||all||C.charUnlocked(meta,'ion'))).map(q=>`<div><span class="outer-glyph">${q.glyph}</span><b>/${q.reading}/</b><small>${q.meaning}</small></div>`).join('')+'</div>')+langDetails('例文',OG.examples.map(q=>`<div class="lang-example"><span class="outer-glyph">${q.glyph}</span><small>/${q.reading}/<br>${q.meaning}<br>${q.analysis}</small></div>`).join(''));
 const mirrorKnown=all||!!meta.c?.w_mirror||Object.entries(meta.z||{}).some(([k,v])=>v&&/^(en|el|boss)_mirror_/.test(k));
 const mirrorSample=D.mirrorRead('ish mel ka');
 const mirror=mirrorKnown&&N?`<section class="language-panel"><h2>鏡文字</h2><p>衝突で鏡に取り込まれたネヴラ界の住人が使う、反転した文字と声。鏡に元からいた者の言語は分かっていない。</p><div class="mirror-language-sample"><div class="lang-example"><small>ネヴラ文字</small><span class="nev">${N.enc('ish mel ka')}</span><b>/${N.phonemic('ish mel ka')}/</b></div><div class="lang-example"><small>鏡の写し</small><span class="mirror-glyph">${mirrorSample.glyph}</span><b>/${mirrorSample.reading}/</b></div></div><small>意味：鏡よ、返せ。写しの対応が知られている例。</small></section>`:'';
 const outer=all||meta.c?.w_mirror||C.charUnlocked(meta,'ion')?`<section class="language-panel"><h2>異界の文字</h2><p>オーバーワールドでは概念と存在が融合している。存在することで意味を獲得し、その意味が再び自らの存在を規定する。</p>${alienExtra}<h3>独立した音節文字体系</h3><p>27の音節字を連ねて発音する。英語のアルファベットとは対応しない。カナと発音記号は音を記録するための目安。</p><div class="lang-alphabet">${outerAlphabet}</div><h3>置き字（発音しない）</h3><p>存在が獲得した意味を示す。いくつもの意味が名に同居することもある。</p>${outerMarks}<h3>存在を証明する名前</h3><p>獲得した意味が、名前の中に発音されない置き字として現れる。存在が変われば名前の字形も変わるが、読みは変わらない。</p>${all||C.charUnlocked(meta,'ion')?`<div class="outer-examples"><div class="outer-word"><small>幼少期</small><span class="outer-glyph" aria-label="イオン">${D.ION_YOUNG_GLYPHS}</span><b>イオン</b></div><div class="outer-word"><small>覚醒後</small><span class="outer-glyph" aria-label="イオン">${D.ION_GLYPHS}</span><b>イオン</b></div></div><div class="lang-example"><span class="outer-glyph" aria-label="発音されない置き字">${D.ION_EXISTENCE_MARK}</span><b>置き字</b><small>覚醒後に得た、存在の意味を現す証明。音としては読まない。名前の発音は音節字だけで決まる。個々の存在に宿る意味は、こちらの世界からは完全に解明できない。</small></div>`:''}</section>`:'';
 page(`<div class="top"><h1>図鑑</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>${dexProgress(T)}${dexTabbar(T,i)}<div class="language-page"><section class="language-panel"><h2>ネヴラ語</h2><p>かつて交易路の集落で使われた自然言語。今も古い詠唱に残る。発音記号は音の記録であり、英語との対応ではない。</p><h3>文字と発音</h3>${alphabet}<h3>言葉の組み立て</h3>${nevExtra}${langDetails('語彙','<div class="lang-words">'+wordCards+'</div>')}${names?`<h3>受け継がれた名前</h3>${names}`:''}</section>${mirror}${outer}</div>`, 'page', 'dex:language');$('bk').onclick=title;bindDexTabs();
}
// One selected character and compact stats; the potentially long weapon list is paginated in a modal.
let recordSelected='hero';
const recordChoices=()=>D.CHARS.filter(c=>dexAll()||C.charUnlocked(meta,c.id)).flatMap(c=>c.id==='ion'?[{key:'ion_young',name:'幼少期のイオン',img:D.heroImg('ion','','normal')},{key:'ion',name:'イオン（覚醒）',img:D.heroImg('ion')}]:[{key:c.id||'hero',name:c.name,img:D.heroImg(c.id)}]);
const recordNumber=n=>Math.floor(Number.isFinite(n)?Math.max(0,n):0).toLocaleString('ja-JP');
const recordedWeaponRows=r=>Object.values(r.weapons||{}).filter(w=>w&&typeof w.name==='string'&&Number.isFinite(w.max)&&w.max>0).sort((a,b)=>b.max-a.max||b.battle-a.battle||a.name.localeCompare(b.name,'ja'));
function characterRecordWeapons(c,p=0,mode='max'){
 const r=C.characterRecord(meta,c.key), a=recordedWeaponRows(r);
 if(mode==='battle')a.sort((a,b)=>b.battle-a.battle||b.max-a.max);
 if(mode==='run')a.sort((a,b)=>(b.run||0)-(a.run||0)||b.max-a.max);
 const size=10,n=Math.max(1,Math.ceil(a.length/size));p=Math.max(0,Math.min(n-1,p));
 open(`${head(c.name+'の武器記録')}<p class="small record-hint">武器ごと（合成で別の武器になった場合は別記録）。実際に減らした敵HP。</p><label class="dex-course-picker"><span>並び順</span><select id="recordSort"><option value="max" ${mode==='max'?'selected':''}>最高一撃</option><option value="battle" ${mode==='battle'?'selected':''}>1戦の最高合計</option><option value="run" ${mode==='run'?'selected':''}>1ランの最高合計</option></select></label><div class="record-weapons">${a.slice(p*size,(p+1)*size).map(w=>`<div class="record-weapon">${rimg(/^[a-z0-9_]+$/i.test(w.img||'')?w.img:'ic_bomb')}<div><b>${statEsc(w.name)}</b><small>最高一撃 <strong>${recordNumber(w.max)}</strong> ／ 1戦の最高合計 <strong>${recordNumber(w.battle)}</strong><br>1ランの最高合計 <strong>${recordNumber(w.run)}</strong></small></div></div>`).join('')||'<p class="say">まだダメージ記録はありません</p>'}</div><div class="record-page-buttons"><button id="recordPrev" class="btn mini" ${p===0?'disabled':''}>前へ</button><b>${p+1} / ${n}</b><button id="recordNext" class="btn mini" ${p>=n-1?'disabled':''}>次へ</button></div>`,'record-weapons:'+c.key+':'+mode+':'+p);
 $('mClose').onclick=close;$('recordSort').onchange=e=>characterRecordWeapons(c,0,e.target.value);
 $('recordPrev').onclick=()=>characterRecordWeapons(c,p-1,mode);$('recordNext').onclick=()=>characterRecordWeapons(c,p+1,mode);
}
function characterRecordsDex(T,i){
 const chars=recordChoices(),c=chars.find(q=>q.key===recordSelected)||chars[0];recordSelected=c.key;
 const r=C.characterRecord(meta,c.key),a=recordedWeaponRows(r),best=a[0],battleBest=a.reduce((b,w)=>!b||w.battle>b.battle?w:b,null),runBest=a.reduce((b,w)=>!b||(w.run||0)>(b.run||0)?w:b,null);
 const stat=(label,val,unit='')=>`<div class="record-cell"><small>${label}</small><strong>${recordNumber(val)}<span>${unit}</span></strong></div>`;
 page(`<div class="top"><h1>図鑑</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>${dexProgress(T)}${dexTabbar(T,i)}<section class="character-records"><label class="dex-course-picker"><span>キャラクター</span><select id="recordChar">${chars.map(q=>`<option value="${q.key}" ${q.key===c.key?'selected':''}>${statEsc(q.name)}</option>`).join('')}</select></label><div class="record-hero">${rimg(c.img)}<div><h2>${statEsc(c.name)}</h2><small>記録した戦闘 ${recordNumber(r.battles)}戦 ／ ${recordNumber(r.wins)}勝<br>記録したラン ${recordNumber(r.completedRuns)}回</small></div></div><div class="record-grid">${stat('累計撃破',r.kills,'体')}${stat('累計被ダメージ',r.taken)}${stat('無傷の連続撃破',r.noDamage,'体')}${stat('最大コンボ',r.maxCombo,'HIT')}${stat('コンボ最高合計',r.maxComboDamage)}${stat('最高コンボDPS',r.maxComboDps)}${stat('1ランの最高撃破',r.maxRunKills,'体')}${stat('1ランの最高総ダメージ',r.maxRunDamage)}</div><div class="record-best"><div><small>最高一撃</small><strong>${recordNumber(best?.max)}</strong><span>${best?statEsc(best.name):'—'}</span></div><div><small>1戦の最高武器ダメージ</small><strong>${recordNumber(battleBest?.battle)}</strong><span>${battleBest?statEsc(battleBest.name):'—'}</span></div><div><small>1ランの最高武器ダメージ</small><strong>${recordNumber(runBest?.run)}</strong><span>${runBest?.run?statEsc(runBest.name):'—'}</span></div></div><div class="record-actions"><button class="btn" id="recordWeapons" aria-haspopup="dialog">武器ごとの記録（${a.length}）</button><button class="btn mini" id="recordHow" aria-haspopup="dialog">集計方法</button></div>${!r.battles?'<p class="record-hint">このキャラクターの記録はこれから。戦闘を終えると記録される。</p>':''}</section>`,'page','dex:record:'+c.key);
 $('bk').onclick=title;bindDexTabs();$('recordChar').onchange=e=>{recordSelected=e.target.value;characterRecordsDex(T,i);};$('recordWeapons').onclick=()=>characterRecordWeapons(c);$('recordHow').onclick=()=>{open(`${head('戦績の集計方法')}<div class="record-rules"><p><b>撃破・無傷の連続撃破</b> 倒した敵を数える。戦闘中の実際の被ダメージで途切れる。同じ冒険の戦闘をまたいで続く。</p><p><b>被ダメージ</b> 敵や地形から実際に減ったHP。盾で防いだ攻撃、アイテムやカースのHP代償は含まない。</p><p><b>武器のダメージ</b> 防御を差し引き、敵の残りHPまでを計上。一撃、1戦合計、1ラン合計を別に記録。1ランは冒険開始からコース制覇または敗北まで。全戦闘の武器・効果による実ダメージ合計と撃破数を記録し、冒険の途中放棄やこの版より前に始めたランは含まない。</p><p><b>コンボDPS</b> 1秒以上続いた2 HIT以上のコンボで、最初から最後のダメージまでの秒数で実ダメージ合計を割った平均の最高値。</p><p>完了した戦闘を集計（敗北も含む）。時を戻して破棄された試行、実験室、開発用強制終了は含まない。以前の版のキャラ別記録は復元できない。覚醒イオンの記録は実績には加算されない。</p></div>`,'record-rules');$('mClose').onclick=close;};
}
let dexCourse = 'all';
function dex(i, course = dexCourse, retainedNew = null){
  const T = dexTabs(), nav=dexNav(T); if(!nav.some(t=>t.i===i)){if(i<3)dexCourse='all'; i=nav[0].i; course=dexCourse;} if(i===T.length)return languageDex(T,i); if(i===T.length+3)return characterRecordsDex(T,i); if(i>T.length)return sounds(T, i);
  const zn = retainedNew || new Set(meta.zn || []);
  const courseTab = i < 3 || T[i][0]==='ステージギミック', nameTab = i < 3 || T[i][0]==='キャラ'||T[i][0]==='異界', conceal = !dexAll();
  // 総進捗には全件を使うが、各分類の表示には発見済みだけを渡す。空の分類もDOMに出さない。
  const groups = T[i][1].map(([n,l,k])=>[n,conceal?l.filter(x=>x.ok):l,k]).filter(g=>g[1].length);
  const groupCount = l => conceal ? String(l.length) : dexNum(l)+'/'+l.length;
  const currentCourse = courseTab && groups.some(g=>g[2]===course) ? course : 'all';
  if (courseTab) dexCourse = currentCourse;
  const shown = courseTab && currentCourse !== 'all' ? groups.filter(g=>g[2]===currentCourse) : groups;
  const coursePicker = courseTab && groups.length ? `<label class="dex-course-picker" for="dexCourse"><span>コース</span><select id="dexCourse"><option value="all">すべてのコース</option>${groups.map(([n,l,k])=>`<option value="${k}"${currentCourse===k?' selected':''}>${n}　${groupCount(l)}${l.some(x=>zn.has(x.k))?' • NEW':''}</option>`).join('')}</select></label>` : '';
  page(`<div class="top"><h1>図鑑</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>${dexProgress(T)}
    ${dexTabbar(T,i)}
    ${nameTab?dexNameSwitch('dexNameMode'):''}${coursePicker}${conceal&&!shown.length?'<p class="say">未発見</p>':''}${shown.map(([n, l]) => `${n ? `<h2 class="dh">${n}<small>${groupCount(l)}</small></h2>` : ''}<div class="dex">${l.map(x => x.ok ? `<div class="dx" data-k="${x.k}"><img src="${url(x.im)}" alt="" loading="lazy" ${x.im === 'ic_potion' ? 'style="filter:grayscale(1) brightness(1.55)"' : ''}><b>${dexName(x)}</b>${zn.has(x.k) ? '<em>NEW</em>' : ''}<button type="button" class="dex-detail-btn" aria-haspopup="dialog">詳細</button></div>` : '').join('')}</div>`).join('')}`, 'page', 'dex:'+i+':'+currentCourse);
  $('bk').onclick = title; bindDexTabs(); if (coursePicker) $('dexCourse').onchange = e => dex(i,e.target.value); const l = shown.flatMap(g=>g[1]); if (l.some(x => (meta.zn||[]).includes(x.k))) { const s = new Set(l.map(x => x.k)); meta.zn = meta.zn.filter(k => !s.has(k)); saveMeta(); }
  const redraw = nameTab ? () => dex(i,currentCourse,zn) : null;
  if(redraw)$('dexNameMode').onclick=()=>{toggleDexTranslation();redraw();$('dexNameMode')?.focus?.({preventScroll:true});};
  on('.dx:not(.no)', e => { const x = l.find(q => q.k === e.dataset.k); if(x?.ok)dexDetail(x,false,redraw); });
}
function dexDetail(x,pastPage=false,redraw=null,memoryIndex=0){
  if(!x?.ok)return;
  const memory=C.bossPast(x.k), unlocked=C.bossPastUnlocked(meta,x.k);pastPage=!!(pastPage&&unlocked);
  const tabs=unlocked?`<div class="dex-past-tabs" role="tablist" aria-label="姿の切り替え"><button class="btn" id="dexCurrent" role="tab" aria-selected="${!pastPage}">現在の姿</button><button class="btn" id="dexPast" role="tab" aria-selected="${pastPage}">かつての姿</button></div>`:'';
  const author=C.charUnlocked(meta,'ion')?'イオンの観察日記':'観察日記';
  const gallery=pastPage?[{img:memory.img,label:'かつての姿',diary:memory.diary,view:'portrait'},...(memory.images||[])]:[];
  memoryIndex=Math.max(0,Math.min(gallery.length-1,memoryIndex));
  const mentorPast=pastPage&&x.k===D.NORMAL_FINAL_BOSSES.overworld.img;
  const thumbs=!mentorPast&&gallery.length>1?'<div class="dex-memory-gallery">'+gallery.map((q,i)=>`<button class="btn dex-memory" id="dexMemory${i}" aria-pressed="${i===memoryIndex}">${img(q.img)}<small>${statEsc(q.label)}</small></button>`).join('')+'</div>':'';
  const t=pastPage?`<section class="dex-observation"><b>${author}</b><p>${gallery[memoryIndex]?.diary||memory.diary}</p></section>${memory.name?enemyNameDetails(memory.name):''}`:x.t;
  const memoryView=mentorPast?(()=>{
    const q=gallery[memoryIndex],nameInfo=memory.name?enemyNameDetails(memory.name):'';
    return `<section class="mentor-memories" aria-label="師の記憶"><div class="mentor-memory-select" role="group" aria-label="記憶を選ぶ">${gallery.map((m,i)=>`<button type="button" class="btn mentor-memory-button" id="dexMemory${i}" aria-pressed="${i===memoryIndex}">${statEsc(m.label)}</button>`).join('')}</div><figure class="mentor-memory-figure" data-view="${q.view||'portrait'}"><div class="dxbig mentor-memory-art"><img src="${url(q.img)}" alt="${statEsc(q.label)}"></div><figcaption><strong>${statEsc(q.label)}</strong><span>${String(memoryIndex+1).padStart(2,'0')} / ${String(gallery.length).padStart(2,'0')}</span></figcaption></figure><div class="dxt mentor-memory-copy"><section class="dex-observation mentor-memory-diary" aria-live="polite"><b>${author}</b><p>${statEsc(q.diary)}</p></section>${nameInfo?fold(nameInfo,'名前の読み・意味','名前の読み・意味'):''}</div></section>`;
  })():'';
  const rematch=practiceBoss(x.k);
  const recordPick=x.k.startsWith('ch_')&&recordChoices().some(c=>c.key===x.k.slice(3));
  open(`${head(pastPage&&memory.name?dexEnemyName(memory.name):dexName(x))}${redraw?dexNameSwitch('dexDetailNameMode'):''}${tabs}${mentorPast?memoryView:`<div class="dxbig ${x.k.startsWith('cu_')?'cu':''}">${img(pastPage?gallery[memoryIndex].img:x.im)}</div>${thumbs}<div class="dxt">${t}</div>`}${recordPick?'<button class="btn" id="dexCharRecords">このキャラクターの戦績</button>':''}${rematch?'<button class="btn main" id="dexRareRematch">再戦する<small>本編に影響しない練習戦</small></button>':''}`, 'dex-detail:'+x.k);
  $('mClose').onclick=close;
  if(rematch)$('dexRareRematch').onclick=()=>practiceEnter(x,pastPage,redraw,memoryIndex);
  if(recordPick)$('dexCharRecords').onclick=()=>{recordSelected=x.k.slice(3);close();dex(dexTabs().length+3);};
  if(redraw)$('dexDetailNameMode').onclick=()=>{toggleDexTranslation();redraw();dexDetail(x,pastPage,redraw,memoryIndex);$('dexDetailNameMode')?.focus?.({preventScroll:true});};
  if(pastPage)gallery.forEach((q,i)=>{if(gallery.length>1)$('dexMemory'+i).onclick=()=>{dexDetail(x,true,redraw,i);if(mentorPast)$('dexMemory'+i)?.focus?.({preventScroll:true});};});
  if(unlocked){$('dexCurrent').onclick=()=>dexDetail(x,false,redraw);$('dexPast').onclick=()=>dexDetail(x,true,redraw);}
}

// Encountered homage bosses only. The DEV catalogue's reveal-all flag does
// not unlock practice, nor do generic rare anomalies.
function practiceBoss(key){return meta.z?.[key]&&D.BOSS_RARE.find(b=>b.img===key)||null;}
const practiceChars=()=>D.CHARS.filter(c=>C.charUnlocked(meta,c.id)).flatMap(c=>c.id==='ion'?[{key:'ion_young',id:'ion',mode:'normal',name:'幼少期のイオン'},{key:'ion',id:'ion',mode:'power',name:'イオン（覚醒）'}]:[{key:c.id||'hero',id:c.id,mode:'normal',name:c.name}]);
function practiceEnter(x,pastPage,redraw,memoryIndex){
 const b=practiceBoss(x.k);if(!b||practiceSession||labSession||Battle.B||gateGo||outcomeRecovery||slotReadIssue)return;
 const useCurrent=!!(run?.balls?.length&&C.charUnlocked(meta,run.char||''));
 const original=useCurrent?outcomeCopy(run):null,chars=practiceChars();
 const preferred=chars.find(c=>c.id===(set.ch||''))||chars[0];
 practiceSession={b,x,pastPage,redraw,memoryIndex,seed:(Math.random()*2**31)|0,original,mode:original?'current':'preset',char:preferred.key,epoch:0,floor:MUS.floor};
 close();practiceSetup();
}
function practiceBuild(ss){
 const ch=practiceChars().find(c=>c.key===ss.char)||practiceChars()[0],current=ss.mode==='current'&&ss.original;
 let r=current?outcomeCopy(ss.original):C.newRun('forest',ss.seed,false);
 if(!current){
   r.char=ch.id;if(ch.id==='ion')r.ionMode=ch.mode;
   // A modest end-of-course practice build using only basic unlocked orbs.
   // Original character bomb and one affinity orb preserve each play style.
   const c=D.CHARS.find(c=>c.id===ch.id),ballIds=[c?.ball,'split','fire','ice','blade','vamp','mirror'].filter(Boolean);
   r.balls=[...new Set(ballIds)].slice(0,6).map(id=>C.mk(id,5,r));
   r.stats={...r.stats,hp:50,atk:.65,spd:.19,bspd:.18,crit:.10,small:2,bounce:3,def:.12,bomb:2};
   r.bomb=D.initialBomb(ch.id,ch.mode);r.perkSnapshot={};r.arts=['shield','heart'];r.items=[{p:'heal'}];
 }
 // Preserve the copied current build and difficulty where a rare boss can
 // occur. On a final-world or otherwise unsupported arena use the Forest.
 if(!D.bossPool(r.course,3,!!r.hard).some(q=>q.img===ss.b.img))r.course='forest';
 r.seed=ss.seed;r.layer=3;r.map=C.makeMap(r.seed,3,r.course);r.node=r.map.flat().find(n=>n.type==='boss').id;r.phase='node';
 r.st={};r.path=[];r.pos=null;r.revived=false;
 delete r.forceRare;delete r.rareSeen;delete r.rewindCheckpoint;delete r.rewindPending;delete r.rewindRetry;delete r.characterRecordStreak;delete r.characterRunRecord;
 C.normalizeIonBalls(r);const p=C.derive(r,{});r.hp=p.maxHp;
 return {r,p,n:C.node(r,r.node)};
}
function practiceSetup(){
 const ss=practiceSession;if(!ss)return;close();
 const chars=practiceChars(),{r,p}=practiceBuild(ss),ch=D.CHARS.find(c=>c.id===(r.char||''))||D.CHARS[0];
 page('<div class="top"><h1>稀少ボス・再戦</h1><button class="round" id="practiceBack" aria-label="図鑑へ戻る">'+img('bt_back')+'</button></div>'+
 '<div class="dxbig">'+rimg(ss.b.img)+'</div><h2 class="say">'+enemyName(ss.b.name)+'</h2><p class="say small">鍵や金貨は不要。勝敗やアイテム使用は本編・戦績・実績に反映されません。</p>'+
 (ss.original?'<label class="dex-course-picker"><span>装備</span><select id="practiceMode"><option value="current" '+(ss.mode==='current'?'selected':'')+'>今の冒険の装備</option><option value="preset" '+(ss.mode==='preset'?'selected':'')+'>練習用の装備</option></select></label>':'')+
 (ss.mode==='preset'?'<label class="dex-course-picker"><span>魔法使い</span><select id="practiceChar">'+chars.map(c=>'<option value="'+c.key+'" '+(c.key===ss.char?'selected':'')+'>'+statEsc(c.name)+'</option>').join('')+'</select></label>':'')+
 '<div class="record-hero">'+rimg(D.heroImg(r.char,'',C.ionPower(r)?'power':'normal'))+'<div><b>'+statEsc(ch.name)+'</b><small>　HP '+p.maxHp+' ／ 玉 '+r.balls.length+'個<br>'+C.course(r.course).name+'・第3層'+(r.hard?'・高難易度':'')+'</small></div></div><div class="row">'+r.balls.map(b=>'<span class="slot">'+rimg(C.ballImg(b))+'<em>Lv'+b.lv+'</em></span>').join('')+'</div>'+
 '<button class="btn main" id="practiceStart">挑む</button>','page','rare-practice:'+ss.b.id);
 $('practiceBack').onclick=practiceExit;
 if(ss.original)$('practiceMode').onchange=e=>{ss.mode=e.target.value==='current'?'current':'preset';practiceSetup();};
 if(ss.mode==='preset')$('practiceChar').onchange=e=>{ss.char=e.target.value;practiceSetup();};
 $('practiceStart').onclick=practiceStart;
}
function practiceStop(){
 if(practiceSession)practiceSession.epoch++;
 Battle.stop();ADAPT.stop();if(window.RAREBGM)RAREBGM.stop();MUS.stop();MUS.heat?.(0);
}
function practiceExit(){
 const ss=practiceSession;if(!ss)return;close();practiceStop();MUS.floor=ss.floor;
 // Restore the real dex page and detail with the write guard still active.
 // The original adventure has never been replaced by the practice run.
 const zn=meta.zn;try{(ss.redraw||(()=>dex(2)))();meta.zn=zn;dexDetail(ss.x,ss.pastPage,ss.redraw,ss.memoryIndex);MUS.play('title');}
 finally{practiceSession=null;}
}
function practiceStart(){
 const ss=practiceSession;if(!ss||!practiceBoss(ss.b.img))return;
 close();practiceStop();const epoch=++ss.epoch,{r,p,n}=practiceBuild(ss);
 const tray=$('tray');tray.innerHTML=r.balls.map(b=>'<span class="slot">'+rimg(C.ballImg(b))+dots(b)+'<em>'+b.lv+'</em></span>').join('');tray.style.setProperty('--n',r.balls.length>8?6:Math.max(6,r.balls.length));tray.classList.toggle('many-orbs',r.balls.length>8);tray.classList.toggle('wide-tray',r.balls.length>6);tray.scrollLeft=0;
 page('<p class="say" style="margin:auto">再戦を準備中…</p><button class="btn" id="practiceCancel">図鑑に戻る</button>');$('practiceCancel').onclick=practiceExit;
 MUS.floor=3;MUS.heat?.(0);
 const big=D.bossPool(r.course,3,!!r.hard).findIndex(q=>q.img===ss.b.img);
 // Ordinary boss rules, dedicated intro, music and all mechanics; no lab
 // god mode, shortcuts, extra random specials or outcome-saving callback.
 Battle.start({run:r,node:n,P:p,seed:ss.seed,combatSeed:C.hash(ss.seed,'rare-practice'),big,bossKey:ss.b.img,practice:true,set:{...set},onSeen:()=>{},onEnd:result=>{if(practiceSession===ss&&ss.epoch===epoch)practiceResult(result);}})
 .catch(e=>{if(practiceSession!==ss||ss.epoch!==epoch)return;practiceStop();practiceSetup();say('再戦を読み込めませんでした。もう一度お試しください。');console.error(e);});
}
function practiceResult(result){
 const ss=practiceSession;if(!ss)return;practiceStop();MUS.play('title');
 const total=Object.values(result.weaponStats||{}).reduce((n,q)=>n+(Number.isFinite(q?.damage)?q.damage:0),0);
 page('<div class="top"><h1>'+ (result.win?'再戦・勝利':'再戦・敗北')+'</h1></div><div class="dxbig">'+rimg(ss.b.img)+'</div><p class="say">'+enemyName(ss.b.name)+'</p><div class="record-grid"><div class="record-cell"><small>総ダメージ</small><strong>'+fmtStat(total)+'</strong></div><div class="record-cell"><small>最大コンボ</small><strong>'+fmtStat(result.combo)+' HIT</strong></div></div><p class="say small">本編への記録・報酬はありません。</p><button class="btn main" id="practiceRetry">もう一度挑む</button><button class="btn" id="practiceSetup">装備を確認</button><button class="btn" id="practiceLeave">図鑑に戻る</button>','page','rare-practice-result');
 $('practiceRetry').onclick=practiceStart;$('practiceSetup').onclick=practiceSetup;$('practiceLeave').onclick=practiceExit;
}
function practicePause(){
 if(!practiceSession||!Battle.active)return;Battle.paused=true;
 open(head('再戦・一時停止')+'<p class="say small">本編の冒険はそのままです。</p><button class="btn main" id="practiceResume">再開</button><button class="btn" id="practiceRetry">最初から再戦</button><button class="btn" id="practiceLeave">図鑑に戻る</button>');
 $('mClose').onclick=$('practiceResume').onclick=()=>{close();Battle.paused=false;};$('practiceRetry').onclick=practiceStart;$('practiceLeave').onclick=practiceExit;
}

// ---------- 開発者モード ----------
// ---------- DEV専用実験室（本編run/meta/setとは別のメモリ領域） ----------
const labChoice=(id,value,choices)=>`<select id="${id}"${id==='labEnemy'?' class="enemy-script-select"':''}>${choices.map(([k,n])=>`<option value="${k}" ${String(k)===String(value)?'selected':''}>${n}</option>`).join('')}</select>`;
const labOrbDefaults=()=>({mode:'basic',base:'quake',lv:1,fr:1,colors:['','',''],e:0,e2:1,j:Object.keys(D.JACKPOTS)[0]});
const labEltOpts=D.ELS.map(k=>[k,D.BALLS[k].name]);
const labEvoOpts=D.EVOS.map((q,i)=>[i,q.name]);
const labOtherEvo=i=>D.EVOS.map((q,j)=>[j,q.name]).filter(([j])=>i!==j&&D.EVOS[i]&&!D.EVOS[i].els.some(k=>D.EVOS[j].els.includes(k)));
function labOrb(d){
  const lv=C.clamp(+d.lv||1,1,10);let b;
  if(d.mode==='evo'||d.mode==='ult'){
    const i=+d.e,e=D.EVOS[i]||D.EVOS[0];b={b:e.els[0],c:e.els[1]||null,x:e.els.slice(2),e:D.EVOS[i]?i:0,lv};
    if(d.mode==='ult'){const ops=labOtherEvo(b.e),j=ops.some(([k])=>k===+d.e2)?+d.e2:ops[0]?.[0];if(j!=null){const q=D.EVOS[j];b=C.fused(b,{b:q.els[0],c:q.els[1],x:[],e:j,lv});}}
  }else if(d.mode==='secret'){
    const j=D.JACKPOTS[d.j]||Object.values(D.JACKPOTS)[0];b={b:j.base,c:j.colors[0],x:j.colors.slice(1),e:null,lv};
  }else b=C.mk(D.ELS.includes(d.base)?d.base:D.ELS[0],lv,{hard:true});
  for(const k of d.colors||[]){const i=String(k).startsWith('evo:')?+k.slice(4):-1,q=D.EVOS[i],mat=q?{b:q.a,c:q.b,x:q.els.slice(2),e:i,lv}:D.ELS.includes(k)?C.mk(k,lv,{hard:true}):null;if(mat&&C.fusedEls(b,mat)&&C.fusionCount(b)+C.fusionCount(mat)<=C.MAXEL)b=C.fused(b,mat);}
  const jp=C.jackpotMatch(b);if(jp)b.j=jp;b.lv=lv;if(C.formBase(b)&&+d.fr>1)b.fr=C.clamp(+d.fr,1,3);return b;
}
const layerOpts=cid=>Array.from({length:C.finalLayer(cid)},(_,i)=>[i+1,'第'+(i+1)+'層']);
function labEnemyOpts(c){
  if(c.target==='elite')return D.elitePool(c.course,+c.layer).map((q,i)=>[i,enemyDevName(q.name)]);
  if(c.target==='boss')return D.bossPool(c.course,+c.layer,!!c.hard).map((q,i)=>[i,enemyDevName(q.name)]);
  return [['rush',enemyDevName(C.course(c.course).rush.name)],['shot',enemyDevName(C.course(c.course).shot.name)],...(D.EXTRA[c.course]||[]).filter(q=>q.layer<=+c.layer).map(q=>['x:'+q.id,enemyDevName(q.name)]),['thief','盗っ人'],['glutton','食いしんぼう']];
}
function labEnter(){
  if(!DEV||Battle.active||Battle.B||gateGo)return;close();
  if(!labSession)labSession={cfg:{course:'forest',layer:1,target:'dummy',enemy:'rush',count:3,hp:50000,open:true,hard:false,auto:false,god:true,char:'',ionMode:'power',small:false,bomb:'meteor_legend',bombCount:'10',orbs:[labOrbDefaults()]},edit:0,seed:628315,epoch:0,prevFloor:MUS.floor};
  labMenu();
}
function labStop(){if(labSession)labSession.epoch++;Battle.stop();ADAPT.stop();if(window.RAREBGM)RAREBGM.stop();MUS.stop();MUS.heat(0);}
function labExit(){
  if(!labSession)return;close();labStop();document.body.classList.remove('lab-active');devLabel();MUS.floor=labSession.prevFloor;
  // タイトル再表示中も記録を止める。保留中の本編の物語・セーブは続きから再開。
  try{title();}finally{labSession=null;}
}
function labMenu(keepScroll=false){
  if(!DEV||!labSession)return;close();if(Battle.B)labStop();document.body.classList.remove('lab-active');devLabel();
  const c=labSession.cfg,d=c.orbs[labSession.edit],b=labOrb(d),enemy=labEnemyOpts(c);
  const baseAttrs=d.mode==='evo'||d.mode==='ult'?C.els(labOrb({...d,colors:[]})):d.mode==='secret'?C.els(labOrb({...d,colors:[]})):[d.base];
  const colorN=Math.max(0,C.MAXEL-C.fusionCount(labOrb({...d,colors:[]})));
  const field=(n,id,val,opts)=>`<label>${n}${labChoice(id,val,opts)}</label>`,yes=[['1','ON'],['0','OFF']],levels=Array.from({length:10},(_,i)=>[i+1,'Lv'+(i+1)]);
  page(`<div class="top"><h1>実験室 <small>DEV</small></h1><button class="round" id="labExit" aria-label="タイトルへ">${rimg('bt_back')}</button></div><p class="lab-notice">本編・図鑑・実績・セーブには一切反映されません。好きな構成を何度でも試せます。</p>
   <section class="lab-panel lab-bombs"><h2>爆弾の実験</h2><div class="lab-fields">${field('爆弾の種類','labBomb',c.bomb,[['','通常爆弾'],...Object.entries(D.BOMBS).map(([k,q])=>[k,q.name+(q.ch?'（キャラ専用）':'')])])}${field('所持数','labBombCount',c.bombCount||'10',[['1','1個'],['3','3個'],['10','10個'],['unlimited','無制限']])}<div class="lab-preview">${rimg(c.bomb?D.bombImg(c.bomb):'ic_bomb')}<div><b>${c.bomb?D.BOMBS[c.bomb].name:'通常爆弾'}</b><small>${c.bomb?D.BOMBS[c.bomb].desc:'周囲の敵に爆発ダメージ'}</small><small>戦闘開始後、右下の爆弾ボタンを押して設置できます。</small></div></div></div></section>
   <section class="lab-panel"><h2>玉の構成</h2><div class="lab-slots">${c.orbs.map((q,i)=>{const z=labOrb(q);return `<button class="lab-orb" id="labSlot${i}" aria-pressed="${i===labSession.edit}">${rimg(C.ballImg(z))}<b>${C.ballName(z)}</b><small>Lv${z.lv}</small></button>`;}).join('')}</div><div class="row grow"><button class="btn" id="labAdd">＋ 玉を追加</button><button class="btn" id="labRemove" ${c.orbs.length===1?'disabled':''}>選択中の玉を外す</button></div>
   <div class="lab-fields">${field('種類','labMode',d.mode,[['basic','基本・自由合成'],['evo','進化玉'],['secret','秘伝合成'],['ult','極み玉']])}
   ${d.mode==='basic'?field('形・基本属性','labBase',d.base,labEltOpts):d.mode==='secret'?field('秘伝','labJ',d.j,Object.entries(D.JACKPOTS).map(([k,q])=>[k,q.name])):field('進化','labEvo',d.e,d.mode==='ult'?labEvoOpts.filter(([i])=>labOtherEvo(i).length):labEvoOpts)}
   ${d.mode==='ult'?field('合わせる進化','labEvo2',d.e2,labOtherEvo(+d.e)):''}
   ${Array.from({length:colorN},(_,i)=>field('追加属性 '+(i+1),'labColor'+i,d.colors[i]||'',[['','なし'],...labEltOpts.filter(([k])=>!baseAttrs.includes(k)&&!d.colors.some((v,j)=>j!==i&&v===k)),...labEvoOpts.filter(([k])=>!D.EVOS[k].els.some(el=>baseAttrs.includes(el))&&!d.colors.some((v,j)=>j!==i&&v==='evo:'+k)).map(([k,n])=>['evo:'+k,'進化：'+n])])).join('')}
   ${field('レベル','labLv',d.lv,levels)}${C.formBase(b)?field('形段階','labFormRank',d.fr||1,[[1,'形Ⅰ'],[2,'形Ⅱ'],[3,'形Ⅲ']]):''}<div class="lab-preview">${rimg(C.ballImg(b))}<div><b>${C.ballName(b)}　Lv${b.lv}</b><small>${C.ballDesc(b)}</small><small>Lv7以上の範囲：${Math.round(C.rangeScale(b.lv)*100)}%</small></div></div></div></section>
   <section class="lab-panel"><h2>実験条件</h2><div class="lab-fields">
   ${field('コース','labCo',c.course,D.COURSES.map(q=>[q.id,q.name]))}${field('層','labLayer',c.layer,layerOpts(c.course))}
   ${field('相手','labTarget',c.target,c.layer===4?[['boss','ボス']]:[['dummy','耐久ダミー（攻撃なし）'],['normal','通常敵'],['elite','エリート'],['boss','ボス']])}
   ${c.target==='dummy'?field('ダミーのHP','labHp',c.hp,[[500,'500'],[5000,'5,000'],[50000,'50,000'],[1000000000,'10億（長時間用）']]):field('敵の種類','labEnemy',enemy.some(([k])=>String(k)===String(c.enemy))?c.enemy:enemy[0]?.[0],enemy)}
   ${['dummy','normal'].includes(c.target)?field('敵の数','labCount',c.count,Array.from({length:6},(_,i)=>[i+1,i+1+'体'])):''}
   ${c.target==='boss'&&c.course==='overworld'&&+c.layer===4&&!c.hard&&D.bossPool(c.course,4,false)[0]?.phase2?field('形態','labPhase',c.phase||1,[[1,'第一形態から'],[2,'第二形態から']]):''}
   ${field('地形','labWalls',c.open?'1':'0',[['1','障害物なし（外壁のみ）'],['0','通常の障害物・地形']])}${field('難易度','labHard',c.hard?'1':'0',[['0','通常'],['1','高難易度']])}
   ${field('キャラクター','labChar',c.char,D.CHARS.map(q=>[q.id,q.name]))}${field('イオンの姿','labIonMode',c.ionMode||'power',[['normal','幼少期のイオン'],['power','イオン']])}
   ${field('自動発射','labAuto',c.auto?'1':'0',yes)}${field('自機無敵','labGod',c.god?'1':'0',yes)}${field('月の小玉','labSmall',c.small?'1':'0',yes)}
   </div></section><button class="btn main" id="labStart">実験を開始</button>`,'page lab-page','labMenu');
  $('labExit').onclick=labExit;$('labStart').onclick=labStart;
  c.orbs.forEach((_,i)=>{$('labSlot'+i).onclick=()=>{labSession.edit=i;labMenu();};});
  $('labAdd').onclick=()=>{c.orbs.push(labOrbDefaults());labSession.edit=c.orbs.length-1;labMenu();};
  $('labRemove').onclick=()=>{if(c.orbs.length>1){c.orbs.splice(labSession.edit,1);labSession.edit=Math.min(labSession.edit,c.orbs.length-1);labMenu();}};
  const bind=(id,fn,redraw=true)=>{const e=$(id);if(e)e.onchange=ev=>{fn(ev.target.value);if(redraw)labMenu(true);};};
  // 変更で関連する選択欄を更新。重複属性と4属性超えはUI・実構築の両方で禁止。
  const reset=()=>{d.colors=['','',''];};
  bind('labMode',v=>{d.mode=v;reset();if(v==='ult'){if(!labOtherEvo(+d.e).length)d.e=labEvoOpts.find(([i])=>labOtherEvo(i).length)[0];d.e2=labOtherEvo(+d.e)[0][0];}});bind('labBase',v=>{d.base=v;reset();});bind('labJ',v=>{d.j=v;reset();});
  bind('labEvo',v=>{d.e=+v;reset();if(d.mode==='ult')d.e2=labOtherEvo(d.e)[0]?.[0];});bind('labEvo2',v=>{d.e2=+v;reset();});bind('labLv',v=>d.lv=+v);bind('labFormRank',v=>d.fr=+v);
  for(let i=0;i<colorN;i++)bind('labColor'+i,v=>d.colors[i]=v);
  bind('labCo',v=>{c.course=v;c.layer=Math.min(c.layer,C.finalLayer(c.course));if(c.layer===4)c.target='boss';c.enemy=labEnemyOpts(c)[0]?.[0];});bind('labLayer',v=>{c.layer=Math.min(+v,C.finalLayer(c.course));if(c.layer===4)c.target='boss';c.enemy=labEnemyOpts(c)[0]?.[0];});bind('labTarget',v=>{c.target=c.layer===4?'boss':v;c.enemy=labEnemyOpts(c)[0]?.[0];});
  for(const [id,k] of [['labEnemy','enemy'],['labChar','char'],['labIonMode','ionMode']])bind(id,v=>c[k]=v,false);
  bind('labBomb',v=>c.bomb=v);bind('labBombCount',v=>c.bombCount=v);
  for(const [id,k] of [['labHp','hp'],['labCount','count']])bind(id,v=>c[k]=+v,false);
  bind('labPhase',v=>c.phase=+v,false);bind('labHard',v=>{c.hard=v==='1';c.enemy=labEnemyOpts(c)[0]?.[0];});
  for(const [id,k] of [['labWalls','open'],['labAuto','auto'],['labGod','god'],['labSmall','small']])bind(id,v=>c[k]=v==='1',false);
}

function labStart(){
  if(!DEV||!labSession)return;close();labStop();const ss=labSession,c=ss.cfg,epoch=++ss.epoch;
  // 元のrunを参照も変更もしない。戦闘は通常のspec・derive・Battle.startを使う。
  const r=C.newRun(c.course,ss.seed,c.hard);r.layer=+c.layer;r.map=C.makeMap(r.seed,r.layer,r.course);r.char=c.char;if(r.char==='ion')r.ionMode=c.ionMode||'power';r.bomb=c.bomb||null;r.balls=c.orbs.map(labOrb);r.room=Math.max(0,r.balls.length-C.slots(r));r.perkSnapshot={};r.items=[];const p=C.derive(r,{});p.bombs=c.bombCount==='unlimited'?10:C.clamp(+c.bombCount||10,1,10);if(!c.small)p.small=0;r.hp=p.maxHp;
  const type=['elite','boss'].includes(c.target)?c.target:'battle',n={type,r:0,id:'lab'},options=labEnemyOpts(c),enemy=options.some(([k])=>String(k)===String(c.enemy))?c.enemy:options[0]?.[0];
  const tray=$('tray');tray.innerHTML=r.balls.map(b=>`<span class="slot">${rimg(C.ballImg(b))}${dots(b)}<em>${b.lv}${C.formRank(b)>1?["","","Ⅱ","Ⅲ"][C.formRank(b)]:""}</em></span>`).join('');tray.style.setProperty('--n',r.balls.length>8?6:Math.max(6,r.balls.length));tray.classList.toggle('many-orbs',r.balls.length>8);tray.classList.toggle('wide-tray',r.balls.length>6);tray.scrollLeft=0;page('<p class="say" style="margin:auto">実験室を準備中…</p><button class="btn" id="labCancel">設定に戻る</button>');$('labCancel').onclick=()=>{labStop();labMenu();};
  document.body.classList.add('lab-active');$('devBtn').textContent='LAB';MUS.heat(0);if(MUS.playBattle)MUS.playBattle(r.course,r.layer,type);else{MUS.floor=Math.min(3,r.layer);MUS.play(type==='boss'?'boss_'+r.course:type==='elite'&&r.course!=='overworld'?'elite':'battle_'+r.course);}
  Battle.start({run:r,node:n,P:p,seed:ss.seed,set:{...set,auto:c.auto},big:type==='battle'?-1:+enemy,lab:{target:c.target,enemy,count:c.count,hp:c.hp,open:c.open,phase:c.phase||1,unlimitedBombs:c.bombCount==='unlimited'},onSeen:()=>{},onEnd:result=>{if(labSession===ss&&ss.epoch===epoch)labResult(result);}}).then(()=>{if(labSession===ss&&ss.epoch===epoch&&Battle.B?.run===r)Battle.B.god=c.god;}).catch(e=>{if(labSession!==ss||ss.epoch!==epoch)return;labStop();labMenu();say('実験室の素材の読み込みに失敗しました');console.error(e);});
}
function labStats(r){return weaponResults({...r,fightStats:{taken:r.taken,bombs:r.bombs,dodges:r.dodges}});}
function labResult(result){if(!labSession)return;labStop();document.body.classList.remove('lab-active');devLabel();page(`<div class="top"><h1>実験結果</h1></div><p class="lab-notice">本編への記録・報酬はありません。</p><p class="say">${result.win?'撃破完了':'実験終了'}　最大 ${result.combo||0} HIT</p>${labStats(result)}<div class="row grow"><button class="btn main" id="labRetry">同じ条件で再試行</button><button class="btn" id="labConfigure">条件を変更</button></div><button class="btn" id="labLeave">実験室を終了</button>`);$('labRetry').onclick=labStart;$('labConfigure').onclick=labMenu;$('labLeave').onclick=labExit;}
function labPause(){
  if(!labSession||!Battle.active)return;Battle.paused=true;const b=Battle.B;
  const dmg=Object.values(b.weaponStats||{}).reduce((n,q)=>n+(q.damage||0),0);open(`${head('実験室・一時停止')}<p class="lab-notice">総ダメージ ${fmtStat(dmg)}　最大 ${b.cbMax||0} HIT<br>セーブ・実績には反映されません。</p><button class="btn main" id="labResume">再開</button><button class="btn" id="labRetry">同じ条件で再試行</button><button class="btn" id="labConfigure">条件を変更</button><button class="btn" id="labFinish">実験結果を見る</button><button class="btn" id="labLeave">実験室を終了</button>`);
  $('mClose').onclick=$('labResume').onclick=()=>{close();Battle.paused=false;};$('labRetry').onclick=labStart;$('labConfigure').onclick=()=>{close();labStop();labMenu();};$('labLeave').onclick=labExit;$('labFinish').onclick=()=>{close();labResult({win:false,combo:b.cbMax,time:b.t,weaponStats:b.weaponStats,taken:b.statTaken,bombs:b.statBombs,dodges:b.justN});};
}
function devRun(){ // 確認に使う冒険がなければ作る
  if (run && run.phase !== 'start' && !(run.phase === 'map' && C.choices(run)[0] === 'boss')) { if (run.phase !== 'map') { run.phase = 'map'; run.node = null; run.reward = null; run.st = {}; } return; }
  run = C.newRun(dev.co, (Math.random() * 2 ** 31) | 0, dev.hard); if(C.riftEligible){run.riftEligible=C.riftEligible(meta);run.riftMobEligible=C.riftMobEligible(meta);run.abyssEnabled=C.abyssUnlocked(meta);} if ((dev.ly || 1) > 1) { run.layer = Math.min(dev.ly,C.finalLayer(run)); run.map = C.makeMap(run.seed, run.layer,run.course,run.abyssEnabled===true,run.riftEligible); } run.balls = [C.mk('fire', 3), C.mk('ice', 2)]; run.gold = 300; run.ascension=run.hard?C.ascSelection(meta,true):[]; C.prepareAscRun(run); run.phase = 'map'; run.hp = P().maxHp; save();
}
function devMenu(){
  if(practiceSession)return Battle.active?practicePause():practiceSetup();
  if(labSession)return Battle.active?labPause():labMenu();
  const inB = Battle.active; if (inB) Battle.paused = true; const sel = (id, v, o) => `<select id="${id}">${o.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`, sw = (k, t) => `<button class="sw2" role="switch" data-d="${k}" aria-checked="${dev[k]}" aria-label="${t}"></button>`, bt = (a, t) => `<button class="btn" data-a="${a}">${t}</button>`, bco = run ? run.course : dev.co;
  open(`${head('開発者メニュー')}<div class="dv">${!inB?'<button class="btn main" id="devLab">実験室<small>セーブとは独立・玉や敵を自由に試す</small></button>':''}<h2>戦闘</h2><label>無敵${sw('god', '無敵')}</label><label>威力10倍（次の戦闘から）${sw('pow', '威力10倍')}</label>${inB ? `<div class="row grow">${bt('win', 'すぐ勝つ')}${bt('lose', 'すぐ負ける')}</div>` : ''}
    <h2>報酬</h2><label>レアリティ${sel('dRar', dev.rar, [[-1, 'おまかせ'], ...D.RAR.map((q, i) => [i, q.name]), ...((run?run.hard:dev.hard)?[[5,'ヘックス']]:[])])}</label>
    ${inB ? '' : `<div class="row grow">${bt('reward', '報酬画面を出す')}</div><h2>冒険</h2><label>コース${sel('dCo', dev.co, D.COURSES.map(c => [c.id, c.name]))}</label><label>高難易度${sw('hard', '高難易度')}</label><label>層${sel('dLy', dev.ly || 1, layerOpts(dev.co))}</label><div class="row grow">${bt('new', 'このコースで新しく始める')}</div><div class="row grow">${bt('omenStart','旅の契約を試す')}</div>
    <h2>マスへ飛ぶ${run ? `（いま: ${C.course(run.course).name}${run.hard ? '・高難易度' : ''}）` : ''}</h2><div class="row jump">${Object.entries(D.NODES).map(([k, t]) => bt('go:' + k, t)).join('')}</div><label>異端者${sel('dRa', dev.ra || '', [['', 'ふつう（確率どおり）'], ...Object.values(D.RARE).map(q => [q.id, `${q.layer}層 ${enemyDevName(q.name)}`])])}</label><label>エリート${sel('dEl', dev.el, [[-1, 'おまかせ'], ...D.elitePool(bco,((run&&run.layer)||dev.ly||1)).map((e,i)=>[i,e.name])])}</label><label>ボス${sel('dBo', dev.bo, [[-1, 'おまかせ'], ...D.bossPool(bco,(run&&run.layer)||dev.ly||1,!!(run?run.hard:dev.hard)).map((b,i)=>[i,b.rareBoss?'稀少：'+b.name:b.name])])}</label>
    <h2>もちもの</h2><div class="row grow">${bt('gold', 'お金+500')}${bt('heal', '全回復')}${bt('lv', '玉ぜんぶLv+1')}</div><label>玉${sel('dBall', '', [...D.ELS.map(b => ['b:' + b, D.BALLS[b].name + (D.BALLS[b].notama ? '' : '玉')]), ...D.EVOS.map((e, i) => ['e:' + i, e.name])])}${bt('ball', '追加')}</label><label>アーティファクト${sel('dArt', '', Object.entries(D.ARTS).map(([k, a]) => [k, a.name]))}${bt('art', '追加')}</label><label>カース${sel('dCu', '', Object.entries(D.CURSES).map(([k, a]) => [k, a.name]))}${bt('curse', '追加')}</label>${(run?run.hard:dev.hard)?`<label>ヘックス（高難易度限定）${sel('dHex','',Object.entries(D.HEXES).map(([k,q])=>[k,q.name]))}${bt('hex','追加')}</label>`:''}
    <h2>画面</h2><div class="row grow">${bt('clear', 'クリア')}${bt('over', 'ゲームオーバー')}${bt('toast', '実績の知らせ')}</div><label>図鑑を全開放${sw('dex', '図鑑を全開放')}</label><label>新しい森の音（試作・森の戦闘だけ）${sw('adapt', '新しい森の音（試作）')}</label><label>3層の長い形式の曲（オフで前の曲）${sw('form', '3層の長い形式の曲')}</label><label>録音BGM（オフで従来曲）${sw('recorded','録音BGM')}</label><h2>セーブ</h2><div class="row grow">${bt('reset', '選択中の開発者データを消す')}</div>`}</div>`, "devMenu");
  const end = () => { close(); if (inB) Battle.paused = false; }, again = t => { save(); if (t) say(t); if (scr.querySelector('.mapwrap')) map(); devMenu(); }; $('mClose').onclick = end;
  if(!inB&&$('devLab'))$('devLab').onclick=labEnter;
  on('.sw2[data-d]', e => { const k = e.dataset.d; dev[k] = !dev[k]; e.setAttribute('aria-checked', dev[k]); saveDev(); if (k === 'god' && Battle.B) Battle.B.god = dev.god; if (k === 'adapt') { ADAPT.on = !!dev.adapt; if (!ADAPT.on) ADAPT.stop(); if(inB)music(); } if(k==='recorded'){MUS.setRecorded?.(!DEV||dev.recorded!==false);if(inB)music();else if(run&&run.phase==='map'&&scr.querySelector('.mapwrap'))courseMapMusic();} if (k === 'form') MUS.form = dev.form !== false; if(k==='hard'&&!run){dev.bo=-1;saveDev();devMenu();} devLabel(); });
  for (const [id, k, f] of [['dRar', 'rar', Number], ['dCo', 'co', String], ['dEl', 'el', Number], ['dBo', 'bo', Number], ['dLy', 'ly', Number], ['dRa', 'ra', String],['dOmen','omen',String]]) if ($(id)) $(id).onchange = e => { dev[k] = f(e.target.value); if(k==='co'||k==='ly'){dev.ly=Math.min(dev.ly||1,C.finalLayer(dev.co));dev.el=-1;dev.bo=-1;} saveDev(); if(k==='co'||k==='ly')devMenu(); };
  on('#modal [data-a]', e => { const [a, v] = e.dataset.a.split(':'), pm = perm();
    if (a === 'win' || a === 'lose') { end(); return Battle.force(a === 'win'); }
    if(a==='omenStart'){if(!ensureSlotWritable())return;const prior=run;run=C.configureRun(C.newRun(dev.co,(Math.random()*2**31)|0,dev.hard),meta,set.perm,true);run.unlockedOmens=Object.keys(D.OMENS);run.devOmen=dev.omen||'';run.gold+=perm().gold0||0;C.prepareAscRun(run);run.hp=P().maxHp;run.setupDraft=true;if(!save()){run=prior;return;}close();return charPick();}
    if (a === 'new') { run = null; devRun(); close(); return map(); } if (a === 'reset') return confirmBox('開発者データ '+activeSlot+' だけを消します（ほかのデータとふつうのセーブは消えません）', '消す', () => { if(slotReadIssue){say('読み込めないデータの削除はできません');return;}if([K.run,K.meta,K.last].every(k=>write(k,null)))location.reload();else say('消去に失敗しました'); });
    if (a === 'toast') { close(); const i = Math.floor(Math.random() * D.ACH.length); return toast({a: D.ACH[i], tier: 1}); } devRun();
    if (a === 'go') { const all = run.map.flat(), n = all.find(q => q.type === v); if (!n) return say('この地図にはそのマスがありません'); run.path = []; let q = n; while ((q = all.find(p => p.next.includes(q.id)))) run.path.unshift(q.id); run.pos = run.path[run.path.length - 1] || null; close(); return enter(n.id); }
    if (a === 'reward') { run.node = C.choices(run)[0]; run.phase = 'reward'; run.reward = {gold: 30, h: 0, nodmg: true, materialPending:true, cards: C.cards(run, C.rng((Math.random() * 2 ** 31) | 0), C.ascRewardCount(run), {luck: P().luck, min: 0, curse: D.HARD.curse, force: dev.rar})}; save(); close(); return reward(true); }
    if (a === 'clear' || a === 'over') { const t = run; t.got = t.got && t.got.length ? t.got : [['kill', 1], ['fuse', 2], ['w_' + t.course, 1]].filter(g => D.ACH.some(x => x.k === g[0])); run = null; save(); close(); const i = D.COURSES.findIndex(c => c.id === t.course), b = D.BL[t.course][0][0].name; return a === 'clear' ? cleared(t, {name: b}, D.COURSES[i + 1], t.course === 'space') : over(t, {name: b}); }
    if (a === 'gold') run.gold += 500; if (a === 'heal') run.hp = P().maxHp; if (a === 'lv') run.balls.forEach(b => b.lv = Math.min(C.levelCap(run), b.lv + 1));
    if (a === 'ball') { const [t, k] = $('dBall').value.split(':'), b = t === 'b' ? C.mk(k, 2) : {b: D.EVOS[k].a, c: D.EVOS[k].b, x: [], e: +k, lv: 2}; if (run.balls.length >= C.slots(run)) run.balls.shift(); run.balls.push(b); return again(`${C.ballName(b)}を入れた`); }
    if (a === 'art') { C.apply(run, {k: 'art', a: $('dArt').value, r: 1}, pm); return again('追加した'); } if(a==='hex'&&run.hard&&$('dHex')){C.apply(run,{k:'hex',h:$('dHex').value,r:4},pm);return again('ヘックスを追加した');} if (a === 'curse') { C.apply(run, {k: 'curse', c: $('dCu').value, r: 4}, pm); return again('追加した'); } again('変えた'); });
}
const devLabel = () => { $('devBtn').textContent = dev.god ? 'DEV 無敵' : 'DEV'; };
if (DEV) { const b = document.createElement('button'); b.id = 'devBtn'; document.body.append(b); b.onclick = devMenu; devLabel(); document.title += '［開発者］'; }

// ---------- 実績・設定・あそびかた ----------
let achGroup='all', achStatus='all';
function ascension(back=achievements,early=false){
 C.normalizeMeta(meta);const isDev=typeof DEV!=='undefined'&&DEV,ids=C.ascSelection(meta,isDev),pts=C.ascPts(ids),goal=C.ascGoal(meta),best=meta.ascBest||0,records=Object.entries(meta.ascRecords||{}).filter(([k])=>C.course(k));
 page(`${early?setupHeader('アセンション'):`<div class="top"><h1>アセンション</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>`}<div class="meta-summary asc-point-summary"><small>今回の試練ポイント</small><b>${pts} pt ${goal!==null?'／ 目標 '+goal+' pt':'／ 全目標達成'}</b><span class="meter"><i style="width:${goal?Math.min(100,pts/goal*100):100}%"></i></span><p>最高記録：${best} pt<br>${goal?(pts>=goal?'この組み合わせでコースクリアすると次の段階へ。':'試練を重ねて目標に達すると次の試練を解放。'):'すべての段階を突破しました。'} 高難易度限定。冒険中は変更できない。</p><div class="asc-milestones">${D.ASC_TARGETS.map(n=>'<span class="'+(best>=n?'done':'')+'">'+n+'pt'+(best>=n?' ✓':'')+'</span>').join('')}</div>${records.length?fold(records.map(([k,n])=>'<div>'+C.course(k).name+' <b>'+n+'pt</b></div>').join(''),'コース別最高記録'):''}</div><div class="asc-options">${D.ASCENSION.map(a=>{const enabled=C.ascOpen(meta,a.id,isDev),on=ids.includes(a.id),zero=a.id==='count'&&ids.includes('eliteworld');return '<button class="asc-option '+(!enabled?'asc-locked':'')+'" data-asc="'+a.id+'" role="switch" aria-checked="'+on+'" '+(!enabled?'disabled':'')+'>'+img(a.img)+'<span><b>'+a.name+' <i class="asc-pt">+'+(zero?0:a.pts)+'pt</i></b><small>'+a.desc+'</small>'+(zero?'<small>精鋭の世界と同時選択中：通常戦では効果なし・0pt</small>':'')+(!enabled?'<small class="asc-lock-reason">🔒 '+a.unlock+'pt以上でコースクリアすると解放</small>':'')+'</span><em>'+(enabled?(on?'ON':'OFF'):'🔒')+'</em></button>';}).join('')}</div><button class="btn main" id="done">決定</button>`, 'page', 'ascension');
 $('done').onclick=back;$('bk').onclick=early?title:back;if(early)$('setupBack').onclick=back;on('[data-asc]:not(:disabled)',e=>{if(C.toggleAsc(meta,e.dataset.asc,isDev)){saveMeta();ascension(back,early);}});
}
function achievements(keepScroll=false){
 C.normalizeMeta(meta);const all=D.ACH.filter(a=>C.achievementVisible(meta,a)&&(achGroup==='all'||a.group===achGroup)&&(achStatus==='all'||(achStatus==='earned'?C.tier(meta,a)>0:achStatus==='equipped'?meta.perks.includes(a.k):!C.tier(meta,a)))), earned=D.ACH.filter(a=>C.tier(meta,a)>0).length;
 page(`<div class="top"><h1>実績と永続強化</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div><div class="meta-summary"><b>達成 ${earned}/${D.ACH.length}　装着 ${meta.perks.length}</b><p>旅の契約 ${C.unlockedOmens(meta).length}/${Object.keys(D.OMENS).length} 解放済み。出発時に最大${C.omenLimitFor(meta)}枚選択（覚醒イオンは全契約）。</p><button class="btn mini" id="omenDex">契約の一覧</button><p>達成した実績を装着できる。${set.perm?'':'（設定で永続強化が無効）'} 次の冒険から有効。冒険中は変更できない。</p><div class="meta-filters"><label>カテゴリ<select id="achGroup"><option value="all">すべて</option>${Object.entries(D.ACH_GROUPS).map(([k,n])=>`<option value="${k}" ${achGroup===k?'selected':''}>${n}</option>`).join('')}</select></label><label>状態<select id="achStatus">${[['all','すべて'],['earned','達成済み'],['equipped','装着中'],['locked','未達成']].map(([k,n])=>`<option value="${k}" ${achStatus===k?'selected':''}>${n}</option>`).join('')}</select></label></div></div>${Object.entries(D.ACH_GROUPS).map(([k,n])=>{const a=all.filter(a=>a.group===k);return a.length?`<h3 class="ih">${n}（${a.length}）</h3><div class="ach">${a.map(a=>{const t=C.tier(meta,a),n=meta.c[a.k]||0,nx=a.need[Math.min(t,a.need.length-1)],eq=meta.perks.includes(a.k);return `<div class="md ${t?'':'no'} ${eq?'equipped':''}">${img(a.img)}<b>${a.name}</b><span class="st">${'★'.repeat(t)}<i>${'★'.repeat(a.need.length-t)}</i></span><span>${a.cond}　${Math.min(Math.floor(n),nx)}/${nx}</span><span class="meter"><i style="width:${Math.min(100,n/nx*100)}%"></i></span><span class="bn">${a.t(a.per*Math.max(1,t))}</span>${C.rewardUnlocks(a.k).map(q=>`<span class="ach-unlock ${t>=q.tier?'earned':''}">${img(q.img)}<span><small>★${q.tier}：${q.kind} ${t>=q.tier?'解放済み':'解放'}</small><b>${q.name}</b></span></span>`).join('')}<button class="perk-toggle" data-perk="${a.k}" aria-pressed="${eq}" ${t?'':'disabled'}>${t?eq?'装着中 ✓':'装着する':'未達成 🔒'}</button></div>`;}).join('')}</div>`:'';}).join('')||'<p class="say">該当する実績はありません</p>'}`, 'page', "achievements");
 $('bk').onclick=title;$('omenDex').onclick=()=>dex(dexTabs().findIndex(t=>t[0]==='旅の契約'));$('achGroup').onchange=e=>{achGroup=e.target.value;achievements();};$('achStatus').onchange=e=>{achStatus=e.target.value;achievements();};on('[data-perk]',e=>{if(C.togglePerk(meta,e.dataset.perk)){saveMeta();achievements(true);}});
}
function settings(){
  const sw = (k, t, s) => `<div class="set"><div>${t}<small>${s}</small></div><button class="sw2" role="switch" data-k="${k}" aria-checked="${set[k]}" aria-label="${t}"></button></div>`;
  open(`${head('設定')}<div class="set"><div>発射<small>${set.auto ? '自動発射。タップで照準変更' : 'タップした方向へ手動発射'}</small></div><div class="seg"><button data-a="1" aria-pressed="${set.auto}">自動</button><button data-a="0" aria-pressed="${!set.auto}">手動</button></div></div>${sw('sound', '効果音', '操作音・戦闘音')}<div class="set"><div>効果音の音量<small>${Math.round((set.svol ?? .8) * 100)}</small></div><input type="range" id="sv" min="0" max="1" step=".05" value="${set.svol ?? .8}" aria-label="効果音の音量"></div>${sw('music', 'BGM', 'タイトル・探索・戦闘')}<div class="set"><div>BGM音量<small>${Math.round((set.mvol ?? .6) * 100)}</small></div><input type="range" id="mv" min="0" max="1" step=".05" value="${set.mvol ?? .6}" aria-label="BGM音量"></div>${Battle.active ? '' : `<div class="set"><div>BGM試聴<small>再生中：${MUS.cur ? MUS.names[MUS.cur] : 'なし'}</small></div><select id="ms" aria-label="試聴する曲"><option value="">えらぶ</option>${MUS.songs.filter(k => dexHeard('bgm_' + k)).map(k => `<option value="${k}">${MUS.names[k]}</option>`).join('')}</select></div>`}${sw('perm', '永続強化', '次の冒険から装着済み実績を適用')}${sw('shake', '画面の揺れ', '爆発・被弾時の揺れ')}${sw('soft', '演出を軽減', '閃光・粒子・振動・スロー演出を軽減')}${run && !Battle.active ? '<button class="btn" id="qt">冒険を終了</button>' : ''}`, "settings");
  const inB = Battle.active, onMap=run&&screenKey?.startsWith('map:'); $('mClose').onclick = () => { close(); if (inB) pause(); else { restoreTitleAudio(); if(onMap)courseMapMusic();else MUS.play('title'); } }; on('.seg button', e => { set.auto = e.dataset.a === '1'; write(K.set, set); settings(); });
  on('.sw2', e => { set[e.dataset.k] = !set[e.dataset.k]; write(K.set, set); FX.soft = !!set.soft; SFX.on = set.sound !== false; MUS.on = set.music !== false; if (!MUS.on) { MUS.stop(); if (window.RAREBGM) RAREBGM.stop(); ADAPT.stop(); } else if (inB) music(); else if(e.dataset.k==='music'){if(onMap)courseMapMusic();else MUS.play('title');} if (run && !inB) { run.hp = Math.min(run.hp, P().maxHp); save(); if (run.phase === 'map' && scr.querySelector('.mapwrap')) map(); } settings(); }); $('mv').oninput = e => { set.mvol = +e.target.value; MUS.vol(set.mvol); ADAPT.setVol(set.mvol); if (window.RAREBGM) RAREBGM.setVol(set.mvol); e.target.previousElementSibling.querySelector('small').textContent = Math.round(set.mvol * 100); }; $('mv').onchange = () => write(K.set, set); $('sv').oninput = e => { set.svol = +e.target.value; SFX.vol(set.svol); e.target.previousElementSibling.querySelector('small').textContent = Math.round(set.svol * 100); }; $('sv').onchange = () => { write(K.set, set); const o = SFX.on; SFX.on = true; SFX.play('confirm'); SFX.on = o; }; /* 離したときに試しに鳴らす */ if ($('ms')) $('ms').onchange = e => { if (e.target.value && dexHeard('bgm_'+e.target.value) && MUS.songs.includes(e.target.value)) { if(window.RAREBGM)RAREBGM.stop(); MUS.on = true; if(MUS.titles[e.target.value]?.length&&!dexFloorHeard(e.target.value,MUS.floor||1))MUS.floor=MUS.titles[e.target.value].findIndex((_,f)=>dexFloorHeard(e.target.value,f+1))+1||1; MUS.play(e.target.value); } settings(); }; if ($('qt')) $('qt').onclick = () => confirmBox('今の冒険を終了しますか？途中の進行状況は失われます。', 'あきらめる', () => { run = null; save(); title(); });
}
function tutorial(then){
  const T = [['tu_move', '移動・回避', 'ドラッグで移動。<br><b>画面をすばやく2回タップ</b>すると回避できる。移動中は別の指で2回タップするか、右下の回避ボタンを押す。<br>回避中は無敵。敵の攻撃を直前でかわすと、ジャスト回避で反撃できる。<br>HP30%以下で異なる攻撃を3回ジャスト回避すると逆転。HPを最大値の18%回復し、玉の威力が8秒間25%上昇する（1戦1回）。<br>PC：WASDで移動。Shift・R・ダブルクリックで回避。'], ['tu_fire', '射撃', 'タップした方向に玉を放つ。玉は壁と敵で反射し、手元へ戻る。<br>形や色の違う玉が見える敵弾には、当たると短い追加効果がある。回避やバリアで防ぎ、見た属性弾は図鑑のステージギミックから確認できる。<br>PC：マウスで照準・射撃'], ['tu_wall', '壁を壊す', '壊せる壁は通常の玉が3回、小玉が6回当たると壊れる。爆弾なら一撃。<br>金貨やアイテムが出ることもある。外壁など丈夫な壁は壊せない。'], ['tu_fuse', '合成', 'Lv2以上の玉を2つ合成すると、新たな玉に変化'], ['tu_map', '探索', '道を選び、ボスを目指す。中断した場合は現在のマスから再開'], ['tu_item', 'アイテム', '戦闘中は右下のアイテムをタップし、飲む・投げる・使うから選ぶ。投げる場合は照準の方向へ。選択中は戦闘が止まる。<br>マップの「もちもの」から、戦闘前にも一部のアイテムを使える。']]; if(riftKnown(meta)||DEV)T.push(['sc_room_rift','異界の裂け目','亀裂の予告を避けて勝利すると、異界のプリズムを入手・強化できる。'+(alteredEligible(meta).length||discoveredAltered(meta)||DEV?'<br>一度越えた地の強敵が、姿を変えて現れることもある。複数の地に現れる強敵は、元の姿を見たものだけ。':'')]); if(abyssKnown(meta)||DEV)T.push(['sc_room_abyss','異界の深淵','裂け目で勝利し、クリア済みの地に由来する特別なエリートが2種類以上解放されると、第2・3層にまれに現れる。同時に2体と戦う。<br>挑戦前は引き返すか通過できる。勝利で専用のアーティファクト、敗北すると旅は終わる。']); let i = 0;
  const show = () => { open(`${head('遊び方')}<img class="tut" src="${url(T[i][0])}" width="1536" height="1024" alt=""><p class="say"><b>${T[i][1]}</b><br><small>${T[i][2]}</small></p><div class="dots">${T.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><button class="btn main" id="nx">${i < T.length - 1 ? '次へ' : 'OK'}</button>`); const end = () => { close(); meta.tut = true; saveMeta(); if (then) then(); }; $('mClose').onclick = end; $('nx').onclick = () => { if (++i < T.length) show(); else end(); }; }; show();
}
function pause(){ if (!Battle.active) return; if(practiceSession)return practicePause(); if(labSession)return labPause(); const challengeBattle=challengeAccepted(run); Battle.paused = true; open(`${head('一時停止')}<button class="btn main" id="a">再開</button><button class="btn" id="b">設定</button><button class="btn" id="c">${challengeBattle?'再挑戦':'マップへ戻る'}<small>この戦闘の最初から再挑戦</small></button>`); $('mClose').onclick = $('a').onclick = () => { close(); Battle.paused = false; }; $('b').onclick = settings; $('c').onclick = () => { close(); Battle.stop(); run = read(K.run, run); if(challengeBattle)room();else map(); }; }
$('btnPause').onclick = pause; title();
return {pause, title, map, get run(){ return run; }, set run(v){ run = v; save(); }, get meta(){ return meta; }, get set(){ return set; }, get dev(){ return DEV; },get slot(){return activeSlot;},perm, dex, enter, resume, reward, bag};
})();
if (/[?&]debug/.test(location.search)) window.__g = {UI, Battle, C, D};
