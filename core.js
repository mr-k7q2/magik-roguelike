'use strict';
// ランの決まりごと（マップ作り・報酬・合成・能力の計算）。画面には触らない
(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.D;
const MAXLV = 6, HARD_MAXLV = 10, SLOTS = 6, MAXEL = 4, ROWS = 9, COLS = 5;
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(...p){ let h = 2166136261; for (const c of p.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const course = id => D.COURSES.find(c => c.id === id);
const finalLayer=run=>typeof run==='string'?D.courseFinalLayer(run):run?.legacyFinalLayer===3?3:D.courseFinalLayer(run?.course);

// ---- 枝分かれマップ: rows[0] が入口、rows[ROWS] がボス。node = {id,r,c,type,next[]}
function makeMap(seed, layer = 1, cid, abyssEnabled = false, riftIds = []){
  if(layer===4&&cid==='overworld')return finalPrepMap();
  const R = rng(layer > 1 ? hash(seed, 'map', layer) : hash(seed, 'map')), at = Array.from({length: ROWS}, () => Array(COLS).fill(null)), edges = Array.from({length: ROWS}, () => []);
  const get = (r, c) => at[r][c] || (at[r][c] = {id: r + '-' + c, r, c, type: 'battle', next: []});
  const starts = [];
  for (let p = 0; p < 5; p++){
    let c = Math.floor(R() * COLS); if (p === 1 && c === starts[0]) c = (c + 2) % COLS; starts.push(c);
    let n = get(0, c);
    for (let r = 0; r < ROWS - 1; r++){
      const cand = [c - 1, c, c + 1].filter(x => x >= 0 && x < COLS && !edges[r].some(([a, b]) => (a < c && b > x) || (a > c && b < x)));
      const x = pick(R, cand.length ? cand : [c]), m = get(r + 1, x);
      if (!n.next.includes(m.id)) { n.next.push(m.id); edges[r].push([c, x]); }
      n = m; c = x;
    }
  }
  const rows = at.map(a => a.filter(Boolean)), byId = {}; rows.flat().forEach(n => byId[n.id] = n);
  const parents = n => n.r ? rows[n.r - 1].filter(p => p.next.includes(n.id)) : [];
  const ok = (n, t) => {
    if ((t === 'elite' || t === 'rest') && n.r < 3) return false;
    if (t === 'shop' && n.r < 2) return false;
    if (t === 'rest' && n.r >= ROWS - 2) return false;
    if (t !== 'battle' && t !== 'event'){ if (parents(n).some(p => p.type === t)) return false; if (n.next.some(i => byId[i].fixed && byId[i].type === t)) return false; }
    if (t !== 'battle' && parents(n).some(p => p.next.some(i => i !== n.id && byId[i].done && byId[i].type === t))) return false;
    return true;
  };
  rows[0].forEach(n => { n.type = 'battle'; n.done = n.fixed = true; });
  rows[4].forEach(n => { n.type = 'chest'; n.done = n.fixed = true; });
  rows[ROWS - 1].forEach(n => { n.type = 'rest'; n.done = n.fixed = true; });
  const W = [['battle', 34], ['event', 25], ['elite', 12], ['rest', 10], ['shop', 11], ['chest', 8]]; // すぐ終わるマス（イベント・休憩・宝箱）を多めに
  for (const n of rows.flat()) if (!n.done){
    const c = W.filter(([t]) => ok(n, t)); let x = R() * c.reduce((s, w) => s + w[1], 0);
    for (const [t, w] of c) if ((x -= w) <= 0) { n.type = t; break; } n.done = true;
  }
  // どのマップにもショップ・エリート・イベントが必ずあるようにする
  for (const [t, min] of [['shop', 1], ['elite', 2], ['event', 2]]){
    const free = rows.flat().filter(n => !n.fixed && n.type === 'battle' && n.r > 1); free.push(...rows.flat().filter(n => !n.fixed && n.r > 1 && ['event', 'chest'].includes(n.type) && n.type !== t && rows.flat().filter(q => q.type === n.type).length > 1)); // 戦闘マスが足りなければ、余っているイベント・宝箱からも
    while (rows.flat().filter(n => n.type === t).length < min && free.length){ const n = free.splice(Math.floor(R() * free.length), 1)[0]; if (ok(n, t)) n.type = t; }
  }
  // 元の配分・確定マス・道を守ってから、余分な通常戦闘を特別な選択マスへ。
  const special = rng(hash(seed, 'special-rooms', layer)), kinds = ['workshop', 'rift', 'altar'];
  for (const t of kinds) {
    const free = rows.flat().filter(n => !n.fixed && n.r >= 2 && n.r <= ROWS - 2 && n.type === 'battle' && rows[n.r].length > 1 && !rows[n.r].some(q => kinds.includes(q.type)) && !parents(n).some(q => kinds.includes(q.type)) && !n.next.some(i => kinds.includes(byId[i].type)));
    if (free.length) pick(special, free).type = t;
  }
  // 独立乱数で最大1部屋。未解放・旧セーブ・外界では既存のマップを一切変えない。
  if (abyssEnabled === true && eligibleRiftIds(riftIds).length>=2 && (layer===2||layer===3) && cid && cid!=='overworld' && course(cid)){
    const ar=rng(hash(seed,'abyss-room-v1')), roll=ar(), selected=ar()<D.ABYSS_RULES.layer2?2:3;
    if(roll<D.ABYSS_RULES.chance && selected===layer){
      const legal=rows.flat().filter(n=>!n.fixed&&n.type==='battle'&&n.r>=3&&n.r<=ROWS-2&&rows[n.r].length>1
        && !rows[n.r].some(q=>q.type==='rift')&& !parents(n).some(q=>q.type==='rift')
        && !n.next.some(id=>byId[id].type==='rift')&&parents(n).every(p=>p.next.some(id=>id!==n.id)));
      if(legal.length){
        const n=pick(ar,legal),pair=pickAbyssPair(riftIds,layer,rng(hash(seed,cid,layer,n.id,'abyss-pair')));
        if(pair){
          const arenaSeed=hash(seed,cid,layer,n.id,'abyss-arena');
          n.type='abyss';n.abyss={pair,seed:arenaSeed,combatSeed:hash(arenaSeed,'abyss-combat')};
        }
      }
    }
  }
  rows[ROWS - 1].forEach(n => n.next = ['boss']);
  rows.push([{id: 'boss', r: ROWS, c: 2, type: 'boss', next: []}]);
  if (layer === 3) finalShop(rows); // 最終層はどの道でも、休憩→ショップ→ボス
  rows.flat().forEach(n => { delete n.done; delete n.fixed; });
  return rows;
}
// 既存の最終休憩マスを残し、そのすべてを1つのショップに接続する。
function finalShop(rows){
  const last = rows[rows.length - 1], boss = last[0], prev = rows[rows.length - 2];
  if (!boss || boss.id !== 'boss' || !prev || prev.some(n => n.type !== 'rest')) return false;
  if (rows.some(row => row.some(n => n.id === 'final-shop'))) return false;
  const shop = {id: 'final-shop', r: boss.r, c: 2, type: 'shop', next: ['boss']};
  prev.forEach(n => { n.next = ['final-shop']; });
  boss.r++;
  rows.splice(rows.length - 1, 0, [shop]);
  return true;
}
// 最終層は休憩→ショップ→魔法工房→ボス。以前の選択式マップからの移行では
// 既に訪問した部屋を先頭に残し、未訪問の準備だけを後ろに並べる。
const PREP_ROOMS=['prep-rest','prep-shop','prep-workshop'];
function finalPrepMap(prefix=[]){
  const ids=[...new Set([...prefix.filter(id=>PREP_ROOMS.includes(id)),...PREP_ROOMS]),'boss'];
  return ids.map((id,r)=>[{id,r,c:2,type:id==='boss'?'boss':id.slice(5),next:r<ids.length-1?[ids[r+1]]:[]}]);
}
function upgradeFinalPrep(run){
  if(run?.course!=='overworld'||run.layer!==4||run.map?.length!==2||run.map[0]?.length!==3)return false;
  // 戦闘に入った後（時戻しの記録を含む）は既存のルートを維持。
  if(run.node==='boss'||run.pos==='boss'||run.rewindCheckpoint||run.rewindPending||run.rewindRetry||run.rewindUsed)return false;
  run.map=finalPrepMap([...(run.path||[]),run.pos,run.node]);
  return true;
}
// 旧版の途中セーブは選んだ道や報酬を変えずにショップだけ追加。既に最終ボスへ入っていたらその戦いを維持。
function upgradeMap(run){
  let changed=ascMap(run);if(upgradeFinalPrep(run))changed=true;if(run?.course==='overworld'&&run.layer===3&&D.courseFinalLayer('overworld')===4&&!run.legacyFinalLayer&&(run.rewindCheckpoint||run.rewindPending||run.rewindUsed)){run.legacyFinalLayer=3;changed=true;}if(!run||run.layer!==3||!run.map||run.node==='boss'||run.pos==='boss')return changed;
  return finalShop(run.map)||changed;
}
const totalRooms = run => (ROWS + 1) * 3 + ((run.layer || 1) < 3 || run.layer===4 || run.map.length > ROWS + 1 ? 1 : 0) + (finalLayer(run)===4?(run.layer===4?run.map.length:4):0);
const node = (run, id) => run.map.flat().find(n => n.id === id);
function choices(run){ // いま選べるノード
  if (run.phase === 'node' || run.phase === 'reward') return [run.node];
  if (!run.pos) return run.map[0].map(n => n.id);
  return node(run, run.pos).next;
}

// ---- 実績と永続強化
// コースは順番に開く。いちばん先までクリアしたコースの、ひとつ次まで遊べる（クリア回数は meta に保存される）
const opened = meta => Math.min(D.COURSES.length, D.COURSES.reduce((n, c, i) => meta.c['w_' + c.id] ? Math.max(n,i+2) : n, meta.ruinsLegacySpace?D.COURSES.findIndex(c=>c.id==='space')+1:1));
const hardOpen = meta => !!meta.c.w_space; // 宇宙をクリアすると、全コースで高難易度を選べる
const tier = (m, a) => a.need.filter(n => (m.c[a.k] || 0) >= n).length;
// 旧13実績は旧セーブの装着済みとして移行。新しい実績は未装着。
function normalizeMeta(meta){
  meta.c ||= {};
  if(!meta.ruinsCourseVersion){meta.ruinsLegacySpace=!!meta.c.w_volcano;meta.ruinsCourseVersion=1;}
  if (!Array.isArray(meta.perks)) {meta.perks=D.LEGACY_ACH.filter(k=>tier(meta,D.ACH.find(a=>a.k===k))>0);}
  meta.perks=[...new Set(meta.perks)].filter(k=>D.ACH.some(a=>a.k===k&&tier(meta,a)>0));
  meta.ascension=ascIds(meta.ascension);
  // 旧版の個数実績からは、可能な組合せの最低点だけを確実な記録として移す。
  if(!meta.ascPointVersion){
    const weights=D.ASCENSION.filter(a=>D.ASC_LEGACY.includes(a.id)).map(a=>a.pts).sort((a,b)=>a-b);
    const n=[1,3,6].filter(n=>meta.c['asc_level_'+n]>0).pop()||0, certain=weights.slice(0,n).reduce((a,b)=>a+b,0);
    meta.ascBest=Math.max(Number(meta.ascBest)||0,certain);meta.ascPointVersion=1;
    for(const t of D.ASC_TARGETS)if(certain>=t)meta.c['asc_points_'+t]=Math.max(meta.c['asc_points_'+t]||0,1);
  }
  if(!meta.ascRecords||typeof meta.ascRecords!=='object'||Array.isArray(meta.ascRecords))meta.ascRecords={};
  meta.ascBest=Math.max(0,Number(meta.ascBest)||0,...Object.values(meta.ascRecords).map(Number).filter(Number.isFinite));
  // 一度だけ旧解放条件で解放済みのキャラを保持。以後、旧条件を達成しても新規解放しない。
  if(!meta.mirrorStoryVersion){meta.storyLegacy={...(meta.storyLegacy||{})};if(meta.c.clear3curse)meta.storyLegacy.curse=true;if(meta.c.w_mirror)meta.storyLegacy.luna=true;meta.mirrorStoryVersion=1;}
  if(!meta.storySeen || typeof meta.storySeen!=='object' || Array.isArray(meta.storySeen))meta.storySeen={};
  if(!meta.bossPast||typeof meta.bossPast!=='object'||Array.isArray(meta.bossPast))meta.bossPast={};
  return meta;
}
const ascIds = list => Array.isArray(list) ? D.ASCENSION.filter(a=>list.includes(a.id)).map(a=>a.id) : [];
function ascFactors(run){const keys=ascIds(run?.ascension);return Object.fromEntries(D.ASCENSION.filter(a=>a.factor).map(a=>[a.id,keys.includes(a.id)?a.factor:1]));}
const hasAsc=(run,k)=>ascIds(run?.ascension).includes(k);
const ascEffectiveIds=ids=>{const keys=ascIds(ids);return keys.filter(k=>!(k==='count'&&keys.includes('eliteworld')));};
const ascPts=ids=>{const keys=ascEffectiveIds(ids);return D.ASCENSION.filter(q=>keys.includes(q.id)).reduce((n,q)=>n+q.pts,0);};
const ascOpen=(meta,k,dev=false)=>{const q=D.ASCENSION.find(q=>q.id===k);return !!q&&(dev||!q.unlock||(meta.ascBest||0)>=q.unlock);};
const ascGoal=meta=>D.ASC_TARGETS.find(n=>n>(meta.ascBest||0))||null;
const ascSelection=(meta,dev=false)=>ascIds(meta.ascension).filter(k=>ascOpen(meta,k,dev));
const ionPower=run=>run?.char==='ion'&&run.ionMode==='power';
function recordAscClear(meta,run){
 if(ionPower(run)){run.ascResult={excluded:true};return run.ascResult;}
 normalizeMeta(meta);const pts=ascPts(run.ascension),prior=meta.ascBest||0,course=run.course;
 if(pts>0&&D.COURSES.some(q=>q.id===course))meta.ascRecords[course]=Math.max(meta.ascRecords[course]||0,pts);
 meta.ascBest=Math.max(prior,pts);
 run.ascResult={pts,prior,best:meta.ascBest,unlocked:D.ASCENSION.filter(q=>q.unlock>prior&&q.unlock<=meta.ascBest).map(q=>q.id),targets:D.ASC_TARGETS.filter(n=>n>prior&&n<=meta.ascBest)};
 return run.ascResult;
}
function ascMap(run){if(!run||!hasAsc(run,'eliteworld')||!Array.isArray(run.map))return false;let changed=false;for(const n of run.map.flat())if(n.type==='battle'&&!run.path?.includes(n.id)&&run.node!==n.id){n.type='elite';n.trialElite=true;changed=true;}return changed;}
function prepareAscRun(run){if(run.ascStartPrepared||run.phase!=='start')return false;run.ascStartPrepared=true;if(hasAsc(run,'poor'))run.gold=Math.max(0,run.gold-20);ascMap(run);return true;}
const ascRestAmount=(run,p)=>Math.round(p.maxHp*.4*(run.char==='curse'&&(run.curses||[]).includes('greed')?1.5:1)*(hasAsc(run,'restless')?.5:1));
const ascRewardCount=run=>(hasAsc(run,'narrow')?2:3)+(omenHas(run,'choice')?1:0);
const rewardElite=n=>n?.type==='elite'&&!n.trialElite;
function permanent(meta,on=true){ normalizeMeta(meta); const b={}; if(on) for(const a of D.ACH) if(meta.perks.includes(a.k)) b[a.bon]=(b[a.bon]||0)+a.per*tier(meta,a);return b;}
function togglePerk(meta,k){normalizeMeta(meta);const a=D.ACH.find(a=>a.k===k);if(!a||!tier(meta,a))return false;meta.perks=meta.perks.includes(k)?meta.perks.filter(x=>x!==k):[...meta.perks,k];return true;}
function toggleAsc(meta,k,dev=false){normalizeMeta(meta);if(!meta.ascension.includes(k)&&!ascOpen(meta,k,dev))return false;meta.ascension=ascIds(meta.ascension.includes(k)?meta.ascension.filter(x=>x!==k):[...meta.ascension,k]);return true;}
function unlockedBallIds(meta){return Object.entries(D.BALL_UNLOCKS||{}).filter(([id,k])=>D.ELS.includes(id)&&((meta.c||{})[k]||0)>=(D.ACH.find(a=>a.k===k)?.need[0]??Infinity)).map(([id])=>id);}
function availableBalls(run){return D.ELS.filter(k=>!Object.hasOwn(D.BALL_UNLOCKS||{},k)||(run?.unlockedBalls||[]).includes(k));}
// Achievement-gated artifact pool, snapshotted at departure. Existing
// artifacts and legacy adventures retain their exact former roll order.
function unlockedArtifactIds(meta){return Object.keys(D.ARTS).filter(k=>{const key=D.ARTS[k].unlock,a=D.ACH.find(q=>q.k===key);return key&&a&&((meta?.c||{})[key]||0)>=a.need[0];});}
const artifactUnlocked=(run,id)=>!D.ARTS[id]?.unlock||(run?.unlockedArtifacts||[]).includes(id);

// 解放した選択肢は冒険開始時に固定する。旧セーブは新規契約を勝手に適用しない。
function unlockedOmens(meta){return Object.keys(D.OMENS).filter(k=>{const q=D.OMENS[k],a=D.ACH.find(x=>x.k===q.key);return a&&((meta.c||{})[q.key]||0)>=a.need[q.tier-1];});}
function rewardUnlocks(k,from=0,to=Infinity){
 const out=Object.entries(D.BALL_UNLOCKS||{}).filter(([id,a])=>a===k&&from<1&&to>=1).map(([id])=>({kind:'玉',id,name:D.BALLS[id].name+(D.BALLS[id].notama?'':'玉'),img:'b_'+id,tier:1}));
 for(const [id,q] of Object.entries(D.OMENS))if(q.key===k&&from<q.tier&&to>=q.tier)out.push({kind:'旅の契約',id,name:q.name,img:q.img,tier:q.tier});
 for(const [id,q] of Object.entries(D.ARTS))if(q.unlock===k&&from<1&&to>=1)out.push({kind:'アーティファクト',id,name:q.name,img:q.img,tier:1});
 return out;
}
function omenRequirement(q){const a=D.ACH.find(a=>a.k===q.key);return a.cond+' '+a.need[q.tier-1]+'回（★'+q.tier+'）';}
const activeOmens=run=>[...new Set((Array.isArray(run?.omens)?run.omens:run?.omen?[run.omen]:[]).filter(k=>Object.hasOwn(D.OMENS,k)))];
const omenHas=(run,id)=>activeOmens(run).includes(id);
// Number of selections is a snapshot of this save slot's completed courses,
// not of the currently selected course or any achievements gained during play.
// A missing snapshot means a pre-multi-pact save and retains the old one pick.
const omenLimitFor=meta=>((meta?.c?.w_overworld||meta?.c?.h_overworld)>0)?3:((meta?.c?.w_mirror||meta?.c?.h_mirror)>0)?2:1;
const omenPool=run=>[...new Set((run?.unlockedOmens||[]).filter(k=>Object.hasOwn(D.OMENS,k)))];
const omenLimit=run=>Math.min(omenPool(run).length,Math.max(1,Math.min(3,Math.floor(Number(run?.omenLimit)||1))));
function omenChosen(run){
 if(Object.hasOwn(run,'omen'))return true;
 if(!Object.hasOwn(run,'omens'))return false;
 // Existing saved choices (including an explicit skip) remain final.
 if(run.omenVersion!==4||run.omenDone!==false)return true;
 return ionPower(run)||activeOmens(run).length>=omenLimit(run)||!!run.balls?.length;
}
function omenDeal(run){
 if(hasAsc(run,'silence')||omenChosen(run))return [];
 const chosen=activeOmens(run),xs=omenPool(run).filter(k=>!chosen.includes(k));
 if(ionPower(run))return xs;
 const R=rng(hash(run.seed,chosen.length?'omen'+chosen.length:'omen')),out=[];
 if(!chosen.length&&xs.includes(run.devOmen))out.push(xs.splice(xs.indexOf(run.devOmen),1)[0]);
 // Fresh offers first; use any unchosen previous offers only when the open
 // pool is too small to make three fresh ones. Deterministic across reload.
 const prior=new Set(run.omenPrevious||[]),fresh=xs.filter(k=>!prior.has(k)),repeat=xs.filter(k=>prior.has(k));
 for(const pool of [fresh,repeat])while(pool.length&&out.length<3)out.push(pool.splice(Math.floor(R()*pool.length),1)[0]);
 return out;
}
function chooseOmen(run,id,pm={}){
 const options=omenDeal(run),all=ionPower(run);
 if(run.phase!=='start'||!Object.hasOwn(run,'char')||run.balls?.length||omenChosen(run)||!options.length||(all?id!=='all':id!==null&&!options.includes(id)))return false;
 const chosen=activeOmens(run),added=all?options:id?[id]:[],contractHex=added.length?contractHexOffer(run):null,hp0=derive(run,pm).maxHp;
 run.omens=[...chosen,...added];run.omenVersion=4;
 run.omenDone=all||id===null||run.omens.length>=omenLimit(run);
 if(run.omenDone)delete run.omenPrevious;else run.omenPrevious=[...options];
 // Apply only the just-selected contracts: already granted one-time gifts
 // survive subsequent choices and reloads without being granted again.
 const has=k=>added.includes(k);
 if(has('trader'))run.gold+=70;
 if(has('supplies')){const a=artCard(run,rng(hash(run.seed,'supplies')),new Set(),1,1);if(a)run.arts.push(a.a);}
 if(has('herbal')&&(run.items||[]).length<itemMax(run)){run.items=[...(run.items||[]),{p:'heal'}];identify(run,{p:'heal'});}
 if(has('apothecary'))for(const p of ['haste','ice'])if((run.items||[]).length<itemMax(run)){(run.items||=[]).push({p});identify(run,{p});}
 if(contractHex){apply(run,{k:'hex',h:contractHex,r:4},pm);run.contractHex=contractHex;}
 const max=derive(run,pm).maxHp;run.hp=Math.min(max,Math.max(1,run.hp+max-hp0));return true;
}
// v0.32.3: earned pacts are blessings only. Refund former initial costs once on old saves,
// while preserving the original choice, items, purchased goods, and current progression.
function upgradeOmenRewards(run,pm={}){
 if(!run||!Object.hasOwn(run,'omen')||run.omenVersion>=2)return false;
 run.omenVersion=2;
 if(run.omen==='supplies'){const initial=30+(Number((run.perkSnapshot??pm).gold0)||0)-(hasAsc(run,'poor')?20:0);run.gold+=Math.min(15,Math.max(0,initial));}
 const cost=run.omen==='focus'?8:omenHas(run,'solitary')?5:0;
 if(cost){const max=derive(run,pm).maxHp,oldMax=Math.max(20,max-cost);run.hp=Math.min(max,run.hp+Math.max(0,max-oldMax));}
 return true;
}
const initialBallCount=run=>omenHas(run,'twin')?2:1;
function initialBallChoices(run){
 const ch=D.CHARS.find(c=>c.id===(run.char||'')),i=run.balls.length;
 const R=rng(hash(run.seed,i?'startSecond':'start')),prev=i?(run.initialOffers||[]):[];
 const pool=['moon','fire','ice','thunder','split','bomb','poison','star','rainbow','pierce','water','bubble',...Object.keys(D.BALL_UNLOCKS||{}).filter(k=>(run.unlockedBalls||[]).includes(k))].filter(k=>k!==ch?.ball&&!prev.includes(k)&&!run.balls.some(b=>b.b===k));
 const cs=!i&&ch?.ball&&availableBalls(run).includes(ch.ball)?[ch.ball]:[];while(cs.length<3&&pool.length)cs.push(pool.splice(Math.floor(R()*pool.length),1)[0]);
 if(omenHas(run,'shapeseed')){const f=D.RANK_FORMS.filter(k=>availableBalls(run).includes(k)&&!prev.includes(k)&&!cs.includes(k)&&!run.balls.some(b=>b.b===k));if(f.length)cs.push(f[Math.floor(R()*f.length)]);}
 return cs.map(b=>({k:'ball',b,n:ionPower(run)||omenHas(run,'focus')?3:1,r:0}));
}
function chooseInitialBall(run,id,pm={}){
 if(run.phase!=='start'||run.balls.length>=initialBallCount(run)||(omenDeal(run).length&&!omenChosen(run)))return false;
 const cs=initialBallChoices(run),q=cs.find(x=>x.b===id);if(!q||!availableBalls(run).includes(id))return false;
 if(!run.balls.length)run.initialOffers=cs.map(x=>x.b);
 const n=run.balls.length;apply(run,q,pm);if(run.balls.length===n)return false;if(run.balls.length>=initialBallCount(run)){run.phase='map';delete run.initialOffers;}return true;
}
const CHAR_LOCKS={curse:{key:'w_mirror',desc:'鏡の大迷宮の最終層をクリア'},luna:{key:'boss_mirror_1',desc:'鏡の大迷宮の第1層ボスを倒して救出'},hoshi:{key:'w_space',desc:'混沌宇宙をクリアして鏡の大迷宮を解放'},ion:{key:'w_overworld',desc:'オーバーワールドの最終層をクリア'}};
// Old/partially saved results can retain a final boss victory, hard clear,
// or the completed Hoshi reunion without the separate w_space counter.
// These are conclusive same-slot evidence of the intended unlock; never
// manufacture a clear counter, perk, course unlock, or unrelated record.
function hoshiClearEvidence(meta){
 const won=k=>{const n=Number(meta?.c?.[k]);return Number.isFinite(n)&&n>0;};
 const q=meta?.storyPending;
 return won('boss_space_3')||won('h_space')||meta?.storySeen?.hoshi===true||
   (q?.k==='hoshi'&&q.s?.course==='space'&&(q.s.layer||1)===3&&q.r?.win===true&&q.r?.boss===true);
}
function charUnlocked(meta,id){const q=CHAR_LOCKS[id];return !q||!!(meta.c?.[q.key]||meta.c?.['char_'+id]||meta.z?.['ch_'+id]||meta.storyLegacy?.[id]||(id==='hoshi'&&hoshiClearEvidence(meta)));}
// 未解放キャラクターの固有実績は秘密にする（解除後は元の実績IDで表示）。
const achievementVisible=(meta,a)=>{const m=/^char(?:hard|record)?_(.+)$/.exec(a.k);return !m||charUnlocked(meta,m[1]==='ion_young'?'ion':m[1]);};
/* 呼び出し時点は勝利の実績を加算する前。演出は解放の条件を付与せず、実戦結果が条件を満たす。 */
function storyKind(meta,run,event){
 if(!run || !['beforeBoss','victory'].includes(event)) return null;
 const n=node(run,run.node); if(n?.type!=='boss') return null;
 const l=run.layer||1;
 if(run.course==='mirror' && l===1 && !charUnlocked(meta,'luna')){
   const k=event==='beforeBoss'?'lunaPrison':'lunaRescue';return meta.storySeen?.[k]?null:k;
 }
 if(event==='victory' && l>=finalLayer(run)){
   if(run.course==='space'&&!charUnlocked(meta,'hoshi')&&!meta.storySeen?.hoshi)return 'hoshi';
   if(run.course==='mirror'&&!charUnlocked(meta,'curse'))return 'curse';
   if(run.course==='overworld'&&!charUnlocked(meta,'ion'))return 'ion';
 }
 return null;
}
function finishStory(meta,k){if(!['hoshi','lunaPrison','lunaRescue'].includes(k))return false;normalizeMeta(meta);if(meta.storySeen[k])return false;meta.storySeen[k]=true;return true;}
function configureRun(run,meta,on=true,dev=false){normalizeMeta(meta);run.rareGateMirrorCleared=!!meta.c?.w_mirror;run.perkSnapshot={...permanent(meta,on)};run.perkIds=on?[...meta.perks]:[];run.ascension=run.hard?ascSelection(meta,dev):[];run.unlockedBalls=unlockedBallIds(meta);run.unlockedOmens=unlockedOmens(meta);run.unlockedArtifacts=dev?Object.keys(D.ARTS).filter(k=>D.ARTS[k].unlock):unlockedArtifactIds(meta);run.omenLimit=omenLimitFor(meta);if(run.riftEligible===null)run.riftEligible=riftEligible(meta);if(run.riftMobEligible===null)run.riftMobEligible=riftMobEligible(meta);if(run.abyssEnabled===null)run.abyssEnabled=abyssUnlocked(meta);return run;}
function migrateRun(run,meta,on=true){if(!run||Object.hasOwn(run,'perkSnapshot'))return false;const asc=ascIds(run.ascension),unlocked=Array.isArray(run.unlockedBalls)?[...run.unlockedBalls]:[];configureRun(run,meta,on);run.ascension=asc;run.unlockedBalls=unlocked;delete run.unlockedOmens;delete run.unlockedArtifacts;delete run.omenLimit;return true;}
function count(meta,k,n=1){normalizeMeta(meta);const a=D.ACH.find(x=>x.k===k);if(!a){meta.c[k]=(meta.c[k]||0)+n;return null;}const before=tier(meta,a);meta.c[k]=(meta.c[k]||0)+n;const now=tier(meta,a);return now>before?{a,tier:now,before}:null;}
// A past form is an opt-in boss data field: {img, diary, name?}. A sighting is not a defeat.
function bossPast(key){
  if(typeof key!=='string')return null;
  const b=[...Object.values(D.BL).flat(2),...D.BOSS_RARE,...D.COURSES.flatMap(c=>D.specialFinalBosses(c.id))].find(b=>b.img===key);
  return typeof b?.past?.img==='string'&&b.past.img&&typeof b.past.diary==='string'&&b.past.diary?b.past:null;
}
function bossPastUnlocked(meta,key){return !!bossPast(key)&&meta?.bossPast?.[key]===true;}
function recordBossPast(meta,run,r){
  if(!meta||!run||!r?.win||!r.boss||r.lab||r.forcedWin||!bossPast(r.bossKey))return false;
  if(!Array.isArray(run.map)||node(run,run.node)?.type!=='boss'||!D.bossPool(run.course,run.layer||1,!!run.hard).some(b=>b.img===r.bossKey))return false;
  normalizeMeta(meta);
  if(bossPastUnlocked(meta,r.bossKey))return false;
  meta.bossPast[r.bossKey]=true;return true;
}
function achievementBattle(run,r){
  const list=[], add=(k,n=1)=>{if(n>0)list.push([k,n]);};
  add('dodge',r.dodges||0);add('limit',r.limit||0);add('killchain',r.chain||0);add('bombuse',r.bombs||0);add('barrier_guard',r.barriers||0);add('mikiri',r.mikiri||0);
  for(const n of [100,200,300,500,1000])if(r.combo>=n)add('combo'+n);
  for(const a of Object.values(r.weaponStats||{})){add('dot',a.dot||0);for(const k of D.ELS)if(k!=='barrier'&&(a.key===ballStat(mk(k,1)).key||a.baseForm===k))add('wd_'+k,a.damage||0);}
  if(r.rareFled)add('rare_flee');
  if(r.win){add('wins');if(r.boss&&r.rareBoss&&D.BOSS_RARE.some(q=>q.id===r.rareBoss))add('rare_boss_'+r.rareBoss);if(r.rareWin)add('rare_'+r.rareWin);if(r.boss){add('boss_'+run.course+'_'+(run.layer||1));if(r.nodmg)add('bossno');if(!r.bombs)add('no_bomb');}if(run.node&&node(run,run.node)?.type==='elite')add('elitewin');if(r.hp<=10&&r.hp>0)add('closecall');}
  return list;
}
function achievementClear(run){const list=[['allclear',1],['char_'+(run.char||'hero'),1]];if(run.hard)list.push(['charhard_'+(run.char||'hero'),1]);if((run.curses||[]).length>=3)list.push(['clear3curse',1]);const ids=ionPower(run)?[]:ascEffectiveIds(run.ascension);if(ids.length){list.push(['asc_'+run.course,1]);for(const k of ids)list.push(['asc_mod_'+k,1]);for(const n of [1,3,6])if(ids.filter(k=>D.ASC_LEGACY.includes(k)).length>=n)list.push(['asc_level_'+n,1]);for(const n of D.ASC_TARGETS)if(ascPts(ids)>=n)list.push(['asc_points_'+n,1]);if(run.course==='overworld'&&run.hard&&ascPts(ids)>=30)list.push(['asc_overworld_30hard',1]);}return list;}
// ---- 能力
const BADK = ['heart', 'chain', 'eye', 'crown', 'flame', 'star', 'blood', 'mirror', 'hunger', 'shackle', 'frenzy', 'ghost', 'thorn', 'swarm', 'wrath', 'hunted', 'lamp', 'sand', 'night', 'mask', 'greed', 'oath', 'echo'];
const hexes = run => run && run.hard ? [...new Set((Array.isArray(run.hexes)?run.hexes:[]).filter(k=>Object.hasOwn(D.HEXES,k)))] : [];
const hasHex = (run,k) => hexes(run).includes(k);
const hexPool = run => run && run.hard ? Object.keys(D.HEXES).filter(k=>!hasHex(run,k)) : [];
// Stable independent draws: a Hex is visible before taking it, never rerolled by opening UI or refreshing.
function hexOffer(run,salt){const pool=hexPool(run);return pool.length?pick(rng(hash(run.seed,salt)),pool):null;}
function contractHexOffer(run){return run?.phase==='start'&&!run.contractHex&&!activeOmens(run).length&&!omenChosen(run)?hexOffer(run,'contract-hex'):null;}
function eventHexOffer(run,event){return run?.phase==='node'&&node(run,run.node)?.type==='event'&&['shrine','ashaltar'].includes(event)&&!run.st?.hexEventDone?hexOffer(run,'event-hex:'+run.layer+':'+run.node):null;}
function acceptEventHex(run,event,h,pm={}){if(!h||eventHexOffer(run,event)!==h)return false;apply(run,{k:'hex',h,r:4},pm);(run.st||={}).hexEventDone=true;return true;}
// A layer boss's curse is mandatory, but the player chooses which burden. Persist the three distinct candidates
// with the reward. A legacy/malformed pack is deterministically completed using only eligible unowned Hexes.
function bossHexChoices(run){
 const w=run?.reward;if(!run?.hard||run.phase!=='reward'||!w?.boss||node(run,run.node)?.type!=='boss'||w.hexDone||(run.layer||1)>=finalLayer(run))return [];
 const pool=hexPool(run),out=[...new Set((Array.isArray(w.hexChoices)?w.hexChoices:[]).filter(h=>pool.includes(h)))].slice(0,3);
 const left=pool.filter(h=>!out.includes(h)),R=rng(hash(run.seed,'boss-hex:'+run.layer+':'+run.node));
 while(left.length&&out.length<3)out.push(left.splice(Math.floor(R()*left.length),1)[0]);return out;
}
function chooseBossHex(run,h,pm={}){if(!h||!bossHexChoices(run).includes(h))return false;apply(run,{k:'hex',h,r:4},pm);run.reward.hexDone=true;return true;}

function normalizeHexes(run){if(!run)return false;const a=hexes(run);if(JSON.stringify(run.hexes)===JSON.stringify(a))return false;run.hexes=a;return true;}
const curseHas=(run,k)=>!!run?.curses?.includes(k);
const curseBad=(run,k)=>run?.char!=='curse'&&curseHas(run,k);
const curseEliteGold=run=>curseHas(run,'wrath')?1.5:1;
function curseWinCost(run){if(!curseBad(run,'hunted')||(run.layer||1)<2)return 0;const gold=Math.max(0,run.gold||0),loss=Math.floor(gold*.2);run.gold=gold-loss;run.curseLostGold=(run.curseLostGold||0)+loss;return loss;}
const shopPrice = (n,run) => Math.round(n*(hasHex(run,'tithe')?(run.char==='curse'?.8:1.6):1)*(hasAsc(run,'scarcity')?1.25:1)*(curseBad(run,'greed')?1.3:1));
const hexRewardGold = (run,big) => big&&hasHex(run,'trial')?1.45:1;
function fusionHexCost(run,perm={}){if(!hasHex(run,'scar'))return 0;if(run.char==='curse')return -2;return Math.min(4,Math.max(0,derive(run,perm).maxHp-30));}
// Hero's blessing: separate run-only choice ledger. Provisional tuning; never
// stored in Meta, no artifact/pact duplication, no retrospective grants.
// Approved switch: boss artifacts replaced by layer blessings. Keeping the
// independent switch permits future balance changes without save migrations.
const HERO_BLESSING_REPLACE_BOSS_ART=true;
const HERO_BLESSINGS=Object.freeze({
 strength:Object.freeze({name:'力の祝福',desc:'玉の威力 +8%',img:'b_star',atk:.08}),
 life:Object.freeze({name:'生命の祝福',desc:'最大HP・現在HP +8',img:'ic_heart',hp:8}),
 guard:Object.freeze({name:'守護の祝福',desc:'受けるダメージ -5%',img:'b_barrier',guard:.05})
});
function heroBlessingPending(run){
 const q=run?.heroBlessing;
 return q?.v===1&&['intro','choose'].includes(q.stage)&&q.layer===run.layer&&q.layer>=2&&q.layer<=finalLayer(run)&&run.phase==='map'&&run.pos===null&&!run.path.length&&!Object.hasOwn(run.heroBlessings||{},q.layer)?q:null;
}
function heroBlessingChoices(run){
 if(!heroBlessingPending(run))return [];
 return Object.keys(HERO_BLESSINGS);
}
function heroBlessingOpen(run){
 const q=heroBlessingPending(run);if(!q||q.stage!=='intro')return false;
 q.stage='choose';return true;
}
function heroBlessingTaken(run){
 return Object.entries(run?.heroBlessings||{}).filter(([layer,id])=>/^[234]$/.test(layer)&&Number(layer)<=run.layer&&Object.hasOwn(HERO_BLESSINGS,id)).sort((a,b)=>Number(a[0])-Number(b[0]));
}
function takeHeroBlessing(run,id,pm={}){
 const q=heroBlessingPending(run);if(q?.stage!=='choose'||!Object.hasOwn(HERO_BLESSINGS,id))return false;
 const max=derive(run,pm).maxHp;
 run.heroBlessings={...(run.heroBlessings||{}),[q.layer]:id};
 delete run.heroBlessing;
 const after=derive(run,pm).maxHp;run.hp=Math.min(after,run.hp+Math.max(0,after-max));
 return true;
}
function derive(run, perm = {}){
  perm=run.perkSnapshot??perm;
  const s = run.stats, has = a => run.arts.includes(a), p = k => perm[k] || 0, inv = run.char === 'curse', nC = (run.curses || []).length + hexes(run).length, cu0 = k => (run.curses || []).includes(k) ? 1 : 0, cu = k => inv && BADK.includes(k) ? 0 : cu0(k), gv = k => inv ? cu0(k) : 0;
  /* 呪いの子（2026-12-27 春さんの案・数字は仮）: 悪い効果を持つカース（BADK）は cu() が0になり、かわりに gv() で反転した効果がつく。良い効果は cu0() でそのまま */
  const P0 = {
    maxHp: Math.max(20, 70 + s.hp + p('hp') + (has('heart') ? 25 : 0) + (has('iron') ? 20 : 0) - 40 * cu('heart') - 30 * cu('blood') - 12 * cu('mask') + 30 * gv('heart') + 20 * gv('blood') + (inv ? -15 + Math.min(20, run.oathUp || 0) : 0)), atk: 1 + .15 * prismRank(run) + s.atk + p('atk') + .3 * cu0('shackle') + .15 * cu0('lamp') + .2 * cu0('sand') + (has('purse') ? .05 * Math.floor((run.gold || 0) / 100) : 0) + .35 * cu0('heart') + .2 * cu0('crown') + .1 * cu0('flame') + (inv ? -.15 + .08 * Math.min(5, nC) : 0), spd: 3.5 * (1 + s.spd + p('spd') + (has('boots') ? .2 : 0) - (has('iron') ? .05 : 0) - .28 * cu('chain') + .18 * gv('chain')),
    bspd: 1 + s.bspd + p('bspd') + .25 * cu0('frenzy') + .1 * cu0('crown') + .1 * cu0('mirror'), critDamage: cu0('star')?D.CURSE_TUNING.star.critDamage:2, curseReload:cu0('frenzy')?D.CURSE_TUNING.frenzy.reload:1, crit: .05 + s.crit + p('crit') + .12 * cu0('night') + .05 * gv('night') + (has('orb') ? .1 : 0) + .12 * cu0('eye'), small: 2 + s.small + (has('moon2') ? 1 : 0) + 2 * cu0('chain'), bounce: Math.max(2, 7 + prismRank(run) + s.bounce + (has('spring') ? 2 : 0) + 3 * cu0('mirror') - 5 * cu('frenzy') + 3 * gv('frenzy')), def: Math.min(.6, s.def + .25 * gv('eye')) - .4 * cu('eye') - .15 * cu('night'), regen: s.regen + (has('potion') ? 6 : 0),
    bombs: 2 + s.bomb + (has('bombbag') ? 1 : 0) + gv('echo'), bpow: (1 + p('bpow') + (has('keg') ? .6 : 0)) * (cu0('echo') ? 1.4 : 1) * (run.bomb === 'seal' ? 1 + .25 * Math.min(5, nC) : 1), brad: (has('powder') ? 1.35 : 1) * (has('keg') ? 1.15 : 1), fuse: has('fuse'), shrap: has('shrap'), twin: has('twin'), bombT: run.bomb || null, gold: (has('coin') ? 1.5 : 1) * (cu0('greed') ? D.CURSE_TUNING.greed.gold : 1) * (gv('hunted') ? 1.2 : 1), luck: p('luck') + (has('book') ? .5 : 0) + (has('shard') ? .3 : 0) + (cu0('oath') ? D.CURSE_TUNING.oath.luck : 0), ebul: (has('glass') ? .8 : 1) * (cu('mirror') ? 1.6 : 1) * (cu('ghost') ? 1.5 : 1) * (gv('mirror') ? .8 : 1) * (gv('ghost') ? .87 : 1), shield: has('shield'),
    burn: cu0('flame'), heal: cu('flame') ? .25 : gv('flame') ? 1.5 : 1, ehp: cu('star') ? D.CURSE_TUNING.star.enemyHp : gv('star') ? .85 : 1, leech: cu0('blood')*D.CURSE_TUNING.blood.per + cu0('hunger')*D.CURSE_TUNING.hunger.per, bloodLeech:cu0('blood')*D.CURSE_TUNING.blood.per, hungerLeech:cu0('hunger')*D.CURSE_TUNING.hunger.per, bloodLeechCap:cu0('blood')*D.CURSE_TUNING.blood.cap, hungerLeechCap:cu0('hunger')*D.CURSE_TUNING.hunger.cap, leechCap:cu0('blood')*D.CURSE_TUNING.blood.cap+cu0('hunger')*D.CURSE_TUNING.hunger.cap, thorn: cu('crown') * 12 + cu('hunger') * D.CURSE_TUNING.hunger.cost - (gv('crown') * 6 + gv('hunger') * 4),
    /* 2026-12-26 のカース */ swarm: cu('swarm') ? 1.6 : gv('swarm') ? .8 : 1, swarmG: !!cu0('swarm'), wrath: !!cu('wrath'), hunted: !!cu('hunted'), huntedI: !!gv('hunted'), lamp: !!cu('lamp'), sandc: !!cu('sand'), night: !!cu('night'), mask: !!cu('mask'), maskGood:!!cu0('mask'), echo: !!cu('echo'), ghost: !!cu0('ghost'), thornC: !!cu0('thorn'),
    /* 呪いの子の反転 */ inv, wrathI: !!gv('wrath'), lampI: !!gv('lamp'), sandI: !!gv('sand'), maskI: !!gv('mask'), trait: run.char || '',
    /* 第2弾のアーティファクト（戦闘で使うもの） */ first: has('first'), backw: has('backw'), ribbon: has('ribbon') ? 1.5 : 0, clock: has('clock'), spike: has('spike') ? 25 : 0, fang: has('fang'), tseed: has('tseed'), drum: has('drum'), mshield: has('mshield'), gear: has('gear'), scythe: has('scythe'), bells: has('bells'),
  };
  if(hasHex(run,'hollow')){P0.atk+=.45;P0.hexHeal=inv?1.25:.35;P0.heal*=P0.hexHeal;}
  if(hasHex(run,'hourglass')){P0.bounce+=3;P0.hexReload=inv?2.5:7;}
  if(hasHex(run,'tithe'))P0.gold*=1.35;
  if(hasHex(run,'aftershot')){P0.crit+=.2;if(inv)P0.ebul*=.88;else P0.hexAftershot=true;}
  if(hasHex(run,'trial')){if(inv)P0.hexEliteHp=.9;else P0.hexTrial=true;}
  if(hasHex(run,'sacrifice')){P0.bpow*=1.6;P0.hexBomb=inv?-3:6;}
  if(hasHex(run,'stride')){P0.spd*=1.2;P0.hexRoll=inv?.65:2.5;}
  // 契約は1回の冒険だけ。実績の永続強化ON/OFFとは独立する。
  P0.pacts=activeOmens(run);
  if(omenHas(run,'reserve'))P0.small+=Math.min(3,Math.max(0,run.balls.length-2));
  if(omenHas(run,'blast')){P0.bombs++;P0.bpow*=1.25;}
  if(omenHas(run,'spectrum')){P0.atk*=1+.03*Math.min(8,new Set(run.balls.flatMap(els)).size);}
  if(omenHas(run,'solitary')&&run.balls.length<=2)P0.atk*=1.25;
  if(omenHas(run,'herbal')){P0.atk*=1+.08*Math.min(3,(run.items||[]).filter(isPot).length);}
  if(ionPower(run)){P0.spd*=1.5;P0.ionPower=true;}
  if(has('abyss_core'))P0.abyssCore=true;
  // Derive from the immutable per-layer ledger, not from repeated UI visits.
  for(const [,id] of heroBlessingTaken(run)){
    const b=HERO_BLESSINGS[id];
    if(b.atk)P0.atk*=1+b.atk;
    if(b.hp)P0.maxHp+=b.hp;
    if(b.guard)P0.def=1-(1-P0.def)*(1-b.guard);
  }
  return P0;
}
// ---- 玉
// 玉 = {b: 形, c: 2つめの属性, x: [3つめ・4つめ], e: 進化の番号, lv, shape: 進化を色にした時の土台（任意）}
const levelCap = run => run?.hard ? HARD_MAXLV : MAXLV;
const rangeScale = lv => 1 + .1 * clamp((Number(lv)||1)-MAXLV,0,HARD_MAXLV-MAXLV);
const rangeLabel = lv => lv>MAXLV ? '（範囲+'+Math.round((rangeScale(lv)-1)*100)+'%）' : '';
const slots = run => (run.char==='ion'?10:SLOTS) + Math.max(0, Math.floor(Number(run.room)||0)) + (run.arts.includes('pouch')?1:0) + (run.arts.includes('bag')?2:0); // 基本枠: イオン10、それ以外6。獲得した分だけ増える
// Evolved recipes occupy one slot per evolved power, not one per ingredient.
const evoIds=x=>x.e==null?[]:[x.e,...(x.e2!=null?[x.e2]:[]),...(x.eMore||[])];
const evoElements=x=>[...new Set(evoIds(x).flatMap(i=>D.EVOS[i].els))];
const fusionCount=x=>x.e==null?els(x).length:evoIds(x).length+(x.add||[]).length;
const evoFields=ids=>ids.length?{e:ids[0],...(ids.length>1?{e2:ids[1]}:{}),...(ids.length>2?{eMore:ids.slice(2)}:{})}:{e:null};
const els = x => {const l=x.e!=null?[...evoElements(x),...(x.add||[])]:[x.b,x.c,...(x.x||[])].filter(Boolean);return x.shape&&l.includes(x.shape)?[x.shape,...l.filter(k=>k!==x.shape)]:l;};
const customEvoShape = x => x.e!=null&&x.shape&&els(x)[0]===x.shape&&x.shape!==D.EVOS[x.e].els[0];
const retainShape = (z,shape) => {if(z.e!=null&&els(z).includes(shape)&&D.EVOS[z.e].els[0]!==shape){z.shape=shape;z.b=shape;}return z;};
const minOrbLevel = run => ionPower(run)?3:1;
const acquireOrbLevel=(run,lv)=>clamp(lv,minOrbLevel(run),levelCap(run));
function normalizeIonBalls(run){if(!ionPower(run)||!Array.isArray(run.balls))return false;let changed=false;for(const b of run.balls)if(b.lv<3){b.lv=3;changed=true;}return changed;}
const AUTO_GROWTH_CAP=5;
const growthNeed=lv=>lv>=AUTO_GROWTH_CAP?0:Math.round(300*1.25**Math.max(0,lv-1));
const growthXP=b=>Math.max(0,Number.isFinite(b?.growthXP)?b.growthXP:0);
// 工房の魔力注入はLvとは別の、玉個別の威力強化。合成時は強い方を継ぐ。
const TEMPER_CAP=70;
const temperBonus=b=>clamp(Math.floor(Number(b?.temper)||0),0,TEMPER_CAP);
const carryTemper=(z,...balls)=>{const n=Math.max(temperBonus(z),...balls.map(temperBonus));if(n)z.temper=n;return z;};
const growthLabel=b=>b.lv>=AUTO_GROWTH_CAP?'':('成長 '+Math.floor(growthXP(b))+' / '+growthNeed(b.lv));
function carryGrowth(z,x,y){
 carryTemper(z,x,y);
 if(z.lv>=AUTO_GROWTH_CAP)return z;
 const xp=Math.min(growthNeed(z.lv)-1,growthXP(x)+growthXP(y));if(xp>0)z.growthXP=xp;return z;
}
const newOrbRewardLevel=(run,c)=>acquireOrbLevel(run,c.gift?c.n:(run.phase==='start'&&omenHas(run,'focus')?3:1)+(run.arts.includes('pouch')?1:0));
const newOrbRewardXP=(run,c,lv)=>c.gift||run.phase==='start'||lv>=AUTO_GROWTH_CAP?0:Math.min(growthNeed(lv)-1,Math.max(0,(c.n||1)-1)*8);
const mk = (b, lv = 1, run) => ({b, c: null, x: [], e: null, lv: acquireOrbLevel(run,lv)});
const formBase = x => x && D.RANK_FORMS.includes(els(x)[0]) ? els(x)[0] : null;
const formRank = x => formBase(x) ? clamp(Math.floor(+x.fr || 1),1,3) : 0;
const formLabel = x => formRank(x) ? '形'+['','Ⅰ','Ⅱ','Ⅲ'][formRank(x)] : '';
const formRankDesc = x => formRank(x)>1 ? D.FORM_RANK_DESC[formBase(x)][formRank(x)-2] : '';
// View of the actual slots, distinct from the recursively inherited attributes.
function fusionParts(x){
 const raw=k=>({kind:'base',k,name:D.BALLS[k].name,img:'b_'+k,desc:k==='barrier'&&formBase(x)==='barrier'&&formRank(x)>1?formRankDesc(x):D.BALLS[k].detail||D.BALLS[k].desc,ingredients:[k]});
 const evo=i=>{const q=D.EVOS[i];return {kind:'evo',k:i,name:q.name,img:q.tmp?'b_'+q.els[0]:'evo_'+i,desc:q.desc,ingredients:q.els.slice()};};
 let a;
 if(x.e==null)a=els(x).map(raw);
 else{
  const extra=[...(x.add||[])],shape=els(x)[0],rawShape=customEvoShape(x)&&extra.includes(shape);
  a=[...(rawShape?[raw(shape)]:[]),...evoIds(x).map(evo),...extra.filter(k=>!rawShape||k!==shape).map(raw)];
 }
 return a.map((q,i)=>({...q,role:i?'color':'shape'}));
}
const formDexKey = x => formRank(x)>1 ? 'evoform_'+formBase(x)+'_'+formRank(x) : null;
const sameForm = (x,y) => !!formBase(x)&&formBase(x)===formBase(y);
const MULT = [1, 2.3, 3.6, 5]; // 属性の数ごとの強さ。玉を並べるより、重ねたほうが強い
const baseBallImg = x => customEvoShape(x)?'b_'+x.shape:x.e !== null && D.EVOS[x.e].tmp ? 'b_' + D.EVOS[x.e].els[0] : x.e !== null ? 'evo_' + x.e : x.c && D.OLD_ELS.includes(x.b) && D.OLD_ELS.includes(x.c) ? `f_${x.b}_${x.c}` : 'b_' + x.b; // 新しい玉の合成は、もとの玉の絵＋属性の点
const ballImg = x => {const k=formDexKey(x);return (x.e==null||customEvoShape(x))&&k&&D.FORM_RANK_ART.includes(k)?k:baseBallImg(x);};
const addDots = x => (x.add || []).map(k => D.BALLS[k].col);
const ballDots = x => customEvoShape(x)?[...shapeExtras(x).map(k=>D.BALLS[k].col),...evoIds(x).map(i=>D.EVOS[i].col)]:x.e2 != null ? [...evoIds(x).slice(1).map(i=>D.EVOS[i].col), ...addDots(x)] : x.e !== null && D.EVOS[x.e].tmp ? [...D.EVOS[x.e].els.slice(1).map(k => D.BALLS[k].col), ...addDots(x)] : x.e !== null ? addDots(x) : [...(x.c && baseBallImg(x) === 'b_' + x.b ? [x.c] : []), ...(x.x || [])].map(k => D.BALLS[k].col); // 3つめ・4つめの属性は、絵のまわりの点で見せる
/* 極み玉: 進化した玉どうしを合成した、いちばん上の玉。2つの進化の力を両方もつ */
const ultName = x => '極・' + evoIds(x).map((i,n,a)=>n===a.length-1?D.EVOS[i].name:D.EVOS[i].name.replace(/玉$/, '')).join('');
const ultKey = x => 'u_' + evoIds(x).sort((a,b)=>a-b).join('_');
const dexKey = x => x.e2 != null ? ultKey(x) : x.e !== null ? 'evo_' + x.e : baseBallImg(x); // 図鑑で開く名前
const addName = x => (x.add || []).length ? x.add.map(k => D.BALLS[k].name).join('と') + 'の' : '';
const shapeExtras = x => (x.add||[]).filter(k=>k!==x.shape);
const evoColorName = e => D.EVOS[e].name.replace(/(?:の)?玉$/,'');
const normalBallName = x => { if(customEvoShape(x)){const colors=[...shapeExtras(x).map(k=>D.BALLS[k].name),...evoIds(x).map(evoColorName)];const d=D.BALLS[x.shape];return colors.join('と')+'の'+d.name+(d.notama?'':'玉');} if (x.e2 != null) return addName(x) + ultName(x); if (x.e !== null) return addName(x) + D.EVOS[x.e].name; const l = els(x); const t = D.BALLS[x.b].notama ? '' : '玉'; /* レーザーは「玉」を付けない（春さんの決め） */ return l.length > 1 ? `${l.slice(1).map(k => D.BALLS[k].name).join('と')}の${D.BALLS[x.b].name}${t}` : D.BALLS[x.b].name + t; };
// 保存された印も実属性・形と照合し、工房などで必要属性を失った場合は無効化。
const jackpotMatch = x => { const l = els(x); if (x.e != null || l.length < 3 || l.length > MAXEL || new Set(l).size !== l.length) return null; return Object.keys(D.JACKPOTS).find(k => {const q = D.JACKPOTS[k]; return q.base === l[0] && q.colors.every(c => l.slice(1).includes(c));}) || null; };
const jackpotOf = x => x.j && x.j === jackpotMatch(x) ? D.JACKPOTS[x.j] : null;
const jackpotKey = x => jackpotOf(x) ? 'jackpot_' + x.j : null;
const namedBall = x => { const j = jackpotOf(x); if (!j) return normalBallName(x); const extra = els(x).filter(k => k !== j.base && !j.colors.includes(k)); return extra.map(k => D.BALLS[k].name + 'の').join('') + j.name; };
const ballName = x => namedBall(x)+(formRank(x)>1?'・'+formLabel(x):'');
const shapeForDesc=x=>{const base=els(x)[0];return D.BALLS[base]?.form||(base==='laser'?'beam':base==='blade'?'spin':'ball');};
const colDesc=(k,x)=>{
 if(k==='mirror'&&x){
  const f=shapeForDesc(x);
  if(f==='ball')return D.BALLS.mirror.desc;
  if(evoIds(x).some(i=>D.EVOS[i]?.k==='newE64'))return '攻撃本体の近くに触れた敵弾を消す（0.45秒に1回）';
  if(f==='sat')return '衛星の固有防御を使い切った後、触れた敵弾をさらに最大3発相殺（0.45秒に1回）';
  if(f==='bolt')return '落雷が実際に着弾した場所の敵弾を消す（発射ごとに最大3発）';
  if(f==='egg')return '飛んでいる卵に触れた敵弾を消す（発射ごとに最大3発、0.12秒に1回）';
  return '攻撃の有効範囲に触れた敵弾を消す（発射ごとに最大3発、0.12秒に1回）';
 }
 if(x){
  const f=shapeForDesc(x);
  if(k==='moon'&&f!=='ball'){
   if(f==='sat')return '近くの敵に合わせて衛星の軌道の向きを変える';
   if(f==='aura'||f==='bolt'||f==='quake'&&formRank(x)>1)return '命中時、追尾する小玉を1発放つ（発射ごとに1回、威力25%）';
   if(f==='beam'||f==='quake')return '発射時、近くの敵へ照準を最大約20度補正';
   return '進む途中で近くの敵へゆるく方向を変える';
  }
  if(k==='rang'&&f!=='ball'){
   if(f==='aura')return '光の輪が縮む時、触れた敵を再攻撃（威力32%、異なる最大8体）';
   if(f==='quake')return '衝撃波が内側へ戻り、再攻撃（威力32%、異なる最大8体、壁は越えない）';
   if(f==='sat')return '衛星が逆方向に回り、触れた敵を再攻撃（1.1秒間、威力32%、異なる最大8体）';
   if(f==='bolt')return '着弾点から最大3本、発射地点へ戻る追撃（威力32%、異なる最大8体）';
   if(f==='egg')return '寄生後、飛んできた道に戻る追撃（威力32%）';
   return '攻撃が終わると通った道を戻って追撃（威力32%、異なる最大8体）';
  }
  if(k==='laser'){
   if(f==='ball')return '玉の速度1.9倍・敵を貫通・威力85%';
   if(f==='egg')return '卵の飛行を高速化（最大16マス/秒）。寄生すると貫通小卵を1つ放つ';
   if(f==='aura')return 'オーラの連続攻撃間隔が約26%短縮。威力85%';
   if(f==='bolt')return '落雷までの時間を短縮、再発射が約15%速くなる。威力85%';
   if(f==='sat')return '衛星の公転速度1.6倍。相殺回数は増えない。威力85%';
   if(f==='beam')return '高速貫通光線の性質を保つ';
   return '攻撃の進む速さ1.9倍。射程はそのまま、威力85%';
  }
  if(k==='pierce'&&f!=='ball'){
   if(f==='egg')return '最初の敵に寄生し、進行方向へ小さな貫通卵を1つ放つ。威力15%上昇';
   if(f==='virus')return '胞子は敵2体まで命中する。威力15%上昇';
   if(f==='chain')return '近くの敵1体にも鎖をつなぐ。威力15%上昇';
   return '複数の敵に当たる本来の形の威力が15%上昇';
  }
 }
 const a=D.BALLS[k];return a.cdetail||a.cdesc||a.detail||a.desc;
}; // 色として足した場合は、形ごとの実際の効果を説明

const addDesc = x => (x.add || []).map(k => '／' + colDesc(k, x)).join('');
const shapeDesc=(k,x)=>{const q=D.BALLS[k],v=k==='barrier'&&x&&formRank(x)>1?'発射で物理攻撃を防ぐバリアを張る':q.detail||q.desc;return k==='aura'&&els(x).includes('mirror')?v.replace('（敵弾は防がない）',''):v;};
const adaptedEvoDesc=(i,x)=>{
 const d=D.EVOS[i];if(shapeForDesc(x)==='ball')return d.desc;
 if(d.k==='tour')return '実際に命中した地点から巡回弾を放つ。別の敵に最大6回命中し、魔法使いの元へ戻る（威力32%）';
 if(d.k==='eternal')return '実際に命中した地点から巡回弾を放つ。最大10秒間、12回まで敵を巡り、魔法使いの元へ戻る（威力32%）';
 if(d.k==='garden')return '反射地点に花が咲く。反射しない形は命中地点に咲く（発射ごとに最大3輪）';
 return d.desc;
};
const normalBallDesc = x => customEvoShape(x)?[shapeDesc(x.shape,x),...evoIds(x).map(i=>adaptedEvoDesc(i,x)),...shapeExtras(x).map(k=>colDesc(k,x))].join('／'):x.e2 != null ? evoIds(x).map(i=>adaptedEvoDesc(i,x)).join('／')+addDesc(x) : x.e !== null ? adaptedEvoDesc(x.e,x) + addDesc(x) : els(x).map((k, i) => i ? colDesc(k, x) : shapeDesc(k,x)).join('／');
const ballDesc = x => normalBallDesc(x) + (x.e!=null&&evoIds(x).some(i=>D.EVOS[i]?.els.includes('mirror'))&&!shapeExtras(x).includes('mirror')&&['beam','spin','wave','aura','bolt','tornado','sat','quake','chain','egg','virus'].includes(D.BALLS[els(x)[0]]?.form||(els(x)[0]==='laser'?'beam':els(x)[0]==='blade'?'spin':'ball'))?'／鏡：'+colDesc('mirror',x):'') + (jackpotOf(x) ? '／【大成功】' + jackpotOf(x).desc : '') + (formRankDesc(x)?'／【'+formLabel(x)+'】'+formRankDesc(x):'');
const ballCol = x => x.e !== null ? D.EVOS[x.e].col : D.BALLS[x.c || x.b].col;
// 相性は武器1つに含まれる実働属性ごとに1回だけ。進化素材の重複・色の追加では二重に数えない。
function characterAffinity(id,mode='power'){
  if(id==null)return null;
  const k=id==='ion'&&mode==='normal'?'ion_young':(id||'hero');
  return Object.hasOwn(D.CHAR_AFFINITIES,k)?D.CHAR_AFFINITIES[k]:null;
}
function weaponAffinity(x,id,mode='power'){
  const profile=characterAffinity(id,mode), rates=D.AFFINITY_RATES;
  if(!profile||!x)return {multiplier:1,entries:[]};
  const entries=[...new Set(els(x))].map(k=>{
    const tier=k===profile.superGood?'superGood':profile.good.includes(k)?'good':k===profile.superPoor?'superPoor':profile.poor.includes(k)?'poor':'neutral';
    return {k,tier,rate:tier==='neutral'?1:rates[tier]};
  });
  return {multiplier:entries.reduce((a,q)=>a*q.rate,1),entries};
}
function spec(x, P){ // 玉1つの、戦闘での性能
  if(P.ionPower)P={...P,atk:P.atk*2,bspd:P.bspd*1.5};
  // ここで武器専用の攻撃力に適用。炎・毒や、子弾など後続効果が継承する値にも反映する。
  // P本体は変えないので独立した爆弾・キャラ特性・月の小玉には掛からない。
  const affinity=weaponAffinity(x,P.trait,P.ionPower?'power':'normal').multiplier*(1+temperBonus(x)/100);
  if(affinity!==1)P={...P,atk:P.atk*affinity};
  const L = x.lv, l = els(x), o = {img: ballImg(x), col: ballCol(x), dots: ballDots(x), dmg: 10 * (1 + .34 * (L - 1)) * P.atk, spd: 7 * P.bspd, crit: P.crit, r: .2, bounce: P.bounce,
    burn: 0, ice: 0, freeze: 0, chain: 0, pierce: false, split: 0, boom: 0, poison: 0, grow: 0, home: 0, vamp: 0, accel: 0, bug: 0, seed: 0, grav: 0, wind: 0, evo: x.e, els: l, form: D.BALLS[l[0]] && D.BALLS[l[0]].form || (l[0] === 'laser' ? 'beam' : l[0] === 'blade' ? 'spin' : 'ball')}; /* 土台の属性で、撃つカタチが決まる */
  const add = (el, i) => {
    if (D.BALLS[el] && D.BALLS[el].fo) { if (!i) return; /* 新しい形: 1つ目なら形だけ、2つ目からは色の効き目（仮の数値） */
      if (el === 'wave') o.wind = Math.max(o.wind, .45 + .05 * L); if (el === 'aura') o.pool = true; /* 光の輪（月の進化と同じ輪。12/27 春さん「強いのは魅力」で元の強さ） */ if (el === 'bolt') o.boltColor = true; if (el === 'tornado') o.tornC = Math.max(o.tornC || 0, 1.0 + .1 * L); /* 当たると小さな竜巻が起きて引きよせる（battle.js） */
      if (el === 'sat') o.orbSat = true; if (el === 'quake') o.ice += .3 + .04 * L; if (el === 'chain') o.freeze += .06 + .02 * L; if (el === 'egg') o.orbEgg = true; if (el === 'virus') o.virusColor = true; return; }
    if (el === 'fire') o.burn += (3 + 1.6 * L) * P.atk; if (el === 'ice') { o.ice += .4 + .06 * L; o.freeze += .08 + .03 * L; } if (el === 'thunder') o.chain += 1 + Math.ceil(L / 2);
    if (el === 'pierce') { o.pierce = true; o.dmg *= 1.15; } if (el === 'split') o.split += .45 + .08 * L; if (el === 'bomb') o.boom = 1.15 + .08 * L;
    if (el === 'poison') o.poison += (1.5 + .7 * L) * P.atk; if (el === 'star') o.crit += .2 + .05 * L; if (el === 'rainbow') o.grow += .13 + .03 * L; if (el === 'moon') o.home += 1.6 + .35 * L;
    if (el === 'vamp') o.vamp += .14 + .03 * L; if (el === 'accel') o.accel += .08 + .02 * L; if (el === 'laser') { o.laser = true; o.pierce = true; o.spd *= 1.9; o.dmg *= .85; }
    if (el === 'bug') o.bug += .3 + .05 * L; if (el === 'rang') o.rang = true; if (el === 'blade') { o.pierce = true; o.blade = true; o.dmg *= 1.1; } if (el === 'grav') o.grav = 1.6 + .15 * L;
    if (el === 'water') o.orbWater = true;
    if (el === 'bubble') o.orbBubble = true;
    if (el === 'echo') o.echoStrike = true;
    if (el === 'clock') o.orbClock = true;
    if (el === 'deflect') o.orbDeflect = true;
    if (el === 'comet') o.orbComet = true;
    if (el === 'seal') o.orbSeal = true;
    if (el === 'resonance') o.orbResonance = true;
    if (el === 'wind') o.wind = .75 + .08 * L; if (el === 'mirror') o.mirror = true; if (el === 'barrier') o.barrier = true; if (el === 'seed') o.seed += .18 + .03 * L;
  };
  l.forEach((el, i) => add(el, i)); o.dmg *= MULT[Math.min(3,l.length-1)]*(1+.16*Math.max(0,l.length-4)); o.r = [.2, .23, .25, .27][Math.min(3,l.length-1)];
  const evoFx = e => {
    if (e === 0) o.pool = true; if (e === 1) { o.freeze += .15; o.split += .5; o.shard = true; } if (e === 2) { o.spd *= 1.4; o.chain += 2; } if (e === 3) { o.burn *= 2; o.poison *= 2; }
    if (e === 4) { o.grow *= 1.6; o.growCap=3.4; o.sure = 3; } if (e === 5) { o.boom *= 1.65; o.dmg *= 1.15; } if (e === 6) { o.home *= 2.2; o.freeze += .15; } if (e === 7) { o.poison *= 1.8; o.spread = true; }
    const k = D.EVOS[e].k; if (k) { o[k] = true; if (k === 'fang') o.vamp = 1; if (k === 'sword') o.r = .36; if (k === 'queen') { o.bug = Math.max(o.bug, .7); o.bugP = true; } if (k === 'meteor') o.accel *= 1.5; if (k === 'eternal') o.pierce = true; if(k==='neutronStar'){o.pierce=true;o.spd*=1.12;} } // 第2弾の進化
  };
  if (x.e != null){ o.dmg *= 1.35; o.r = .27; const ids=evoIds(x); ids.forEach(evoFx); if(ids.length>1){o.dmg*=1+.15*(ids.length-1);o.r=.3;o.ult=true;} }
  // 3つの専用進化は通常の汎用発動を置き換える。形を逆にしても効果を残す。
  if(o.eQuakeBlast)o.boom=0;
  if(o.eBloomHalo)o.seed=0;
  if(o.eSoulChain)o.vamp=0;
  if (P.trait==='ion') o.dmg*=1+.08*Math.min(3,Math.max(0,l.length-1));
  if (P.burn) o.burn += 2.5 * P.atk;
  if (jackpotOf(x)) o.jackpot = x.j;
  // 高難易度Lv7〜10の追加成長。半径・距離の倍率は1.1〜1.4。
  o.formRank=formRank(x)||1;o.rangeScale=rangeScale(L)*(P.ionPower?1.6:1);if(P.ionPower)o.ionTempo=1.5;o.r*=o.rangeScale;if(o.boom)o.boom*=o.rangeScale;if(o.grav)o.grav*=o.rangeScale;
  if(P.pacts?.includes('forms')&&formRank(x)>1)o.dmg*=1+.2*(formRank(x)-1);
  if(P.pacts?.includes('nurture')&&L<=2)o.dmg*=1.35;
  return o;
}
const evoOf = (a, b) => D.EVOS.findIndex(e => e.els.length === 2 && ((e.a === a && e.b === b) || (!e.ordered && e.a === b && e.b === a)));
const evoSet = l => {const same=e=>e.els.length===l.length&&e.els.length>2&&e.els.every(k=>l.includes(k));const branch=D.EVOS.findIndex(e=>e.baseOnly===l[0]&&same(e));return branch>=0?branch:D.EVOS.findIndex(e=>!e.baseOnly&&same(e));}; // 明示した形分岐だけ優先。それ以外は従来の順序不問レシピ。
const canMat = (run,x)=>!!x&&x.lv>=(run.arts.includes('scroll')?1:2)&&(fusionCount(x)<MAXEL||(formRank(x)>0&&formRank(x)<3));
const formMerge=(x,y)=>sameForm(x,y)&&(x.e==null||y.e==null||evoIds(x).join()===evoIds(y).join())&&Math.max(formRank(x),formRank(y))<3;
function fusedEls(x,y){
  const a=els(x),b=els(y),ids=[...new Set([...evoIds(x),...evoIds(y)])];
  if(formMerge(x,y)){
    const l=[...new Set([...a,...b])],inherent=new Set(ids.flatMap(i=>D.EVOS[i].els));
    return ids.length+l.filter(k=>!inherent.has(k)).length<=MAXEL?l:null;
  }
  return b.some(k=>a.includes(k))||fusionCount(x)+fusionCount(y)>MAXEL?null:a.concat(b);
}
const canFuse=(run,x,y)=>!!x&&!!y&&!((run.curses||[]).includes('shackle')&&run.char!=='curse')&&x!==y&&canMat(run,x)&&canMat(run,y)&&!!fusedEls(x,y)&&(formMerge(x,y)||!sameForm(x,y));
function whyNot(run,x,y){
 const need=run.arts.includes('scroll')?1:2,a=els(x),b=els(y),nm=z=>ballName(z);
 if((run.curses||[]).includes('shackle')&&run.char!=='curse')return 'カース「枷の玉」により合成不可';
 for(const z of [x,y])if(z.lv<need)return nm(z)+'：Lv'+need+'以上が必要';
 if(sameForm(x,y)){
   if(Math.max(formRank(x),formRank(y))>=3)return '形Ⅲは最終段階';
   if(x.e!=null&&y.e!=null&&evoIds(x).join()!==evoIds(y).join())return '異なる進化の力は同じ形に重ねられません';
   if(!fusedEls(x,y))return '合成枠は最大'+MAXEL+'つ（同じ属性は1つにまとめる）';
 }
 if(b.some(k=>a.includes(k)))return '同じ属性は重ねられない';
 for(const z of [x,y])if(fusionCount(z)>=MAXEL&&!formMerge(x,y))return nm(z)+'：色の枠に空きがない';
 if(fusionCount(x)+fusionCount(y)>MAXEL)return '合成枠は最大'+MAXEL+'つ';
 return 'この組み合わせは合成不可';
}
function fusedNormal(x,y){
 const l=fusedEls(x,y)||els(x),lv=Math.max(x.lv,y.lv),base={b:l[0],c:l[1]||null,x:l.slice(2),lv};
 const named=l.length>2?evoSet(l):evoOf(l[0],l[1]);
 if(named>=0){
   const z={...base,e:named};
   return (y.e!=null&&x.e==null||customEvoShape(x))&&D.EVOS[named].els[0]!==l[0]?retainShape(z,l[0]):z;
 }
 const ids=[...evoIds(x),...evoIds(y)];
 if(ids.length){
   const intrinsic=new Set(ids.flatMap(i=>D.EVOS[i].els)),ad=l.filter(k=>!intrinsic.has(k));
   return retainShape({...base,...evoFields(ids),add:ad},l[0]);
 }
 return {...base,e:null};
}
function fused(x,y){
 if(formMerge(x,y)&&fusedEls(x,y)){
   const l=fusedEls(x,y),lv=Math.max(x.lv,y.lv),evo=[x,y].find(q=>q.e!=null),idx=evo?evo.e:(l.length===2?evoOf(l[0],l[1]):evoSet(l));
   const z={b:l[0],c:l[1]||null,x:l.slice(2),e:idx>=0&&(evo||D.EVOS[idx].els[0]===l[0])?idx:null,lv,fr:Math.max(formRank(x),formRank(y))+1};
   if(z.e!=null){if(evo)Object.assign(z,evoFields(evoIds(evo)));z.add=l.filter(k=>!evoElements(z).includes(k));}
   return carryGrowth(retainShape(z,l[0]),x,y);
 }
 const z=fusedNormal(x,y),base=formBase(z),rank=Math.max(...[x,y].filter(q=>formBase(q)===base).map(formRank),1);
 if(base&&rank>1)z.fr=rank;return carryGrowth(z,x,y);
}
function fusionPreview(run,x,y){
 if(!canFuse(run,x,y))return null;
 const z=fused(x,y),cap=levelCap(run),jp=jackpotMatch(z);if(jp)z.j=jp;
 if(run.char==='curse'&&(run.curses||[]).includes('shackle'))z.lv=Math.min(cap,z.lv+1);
 if(run.fuseUp)z.lv=Math.min(cap,z.lv+1);
 const forge=omenHas(run,'forge')&&run.omenForgeLayer!==(run.layer||1)&&z.lv<cap;
 if(forge)z.lv++;
 if(hasHex(run,'scar'))z.lv=Math.min(cap,z.lv+1);
 return {orb:z,forge};
}
function fuse(run,i,j,perm={}){
 const x=run.balls[i],y=run.balls[j],preview=fusionPreview(run,x,y);if(!preview)return null;
 const {orb:z,forge}=preview,scarCost=fusionHexCost(run,perm);
 run.balls[i]=z;run.balls.splice(j,1);run.fuses=(run.fuses||0)+1;
 if(run.arts.includes('pot')){run.stats.hp+=3;run.hp+=3;}
 if(run.fuseUp)run.fuseUp--;
 if(forge)run.omenForgeLayer=run.layer||1;
 if(hasHex(run,'scar')){run.stats.hp-=scarCost;run.hp=Math.max(1,Math.min(derive(run,perm).maxHp,run.hp+Math.max(0,-scarCost)));}
 return z;
}

// ---- ラン
/* アイテム（もとは「消耗品」） */
const itemMax = run => D.ITEM_MAX + ((run.curses || []).includes('thorn') ? (run.char === 'curse' ? 2 : -2) : 0); // 茨の契約で1つまで（呪いの子は5つ）
const isPot = it => it.p === 'mix' || (D.ITEMS[it.p] && D.ITEMS[it.p].kind === 'potion');
const itemImg = (it, run) => D.ITEMS[it.p] && D.ITEMS[it.p].img || (isPot(it) ? (run ? 'ic_bottle_' + D.PCOLS.indexOf(potCol(run, it.p === 'mix' ? it.a : it.p)) : 'ic_bottle') : it.p === 'pot' ? 'ic_pot' : D.ITEMS[it.p] && D.ITEMS[it.p].dark ? 'fx_dark' : D.ITEMS[it.p] && D.ITEMS[it.p].kind === 'map' ? 'ic_scroll' : 'ic_gear'); // 薬は色つきの薬びん（冒険ごとに色が決まる）。ほかは絵が届くまで仮の絵
/* アイテムのくじ: 薬は出やすく、不穏な品は出にくい。壺は1つまで */
function itemPick(run, R){ const ks = Object.keys(D.ITEMS).filter(k => k !== 'mix' && !D.ITEMS[k].special && !(k === 'pot' && (run.items || []).some(q => q.p === 'pot'))), w = ks.map(k => D.ITEMS[k].kind === 'potion' ? 2.2 : D.ITEMS[k].dark ? .5 : k === 'pot' ? .8 : 1); let x = R() * w.reduce((a, b) => a + b, 0), i = 0; while ((x -= w[i]) > 0 && i < ks.length - 1) i++; return ks[i]; }
const potCol = (run, k) => { if (!run.pc) { const R = rng(hash(run.seed || 1, 'potion')), ks = Object.keys(D.POTIONS), c = D.PCOLS.map((_, i) => i); run.pc = {}; for (const q of ks) run.pc[q] = c.splice(Math.floor(R() * c.length), 1)[0]; } if (run.pc[k] === undefined) { const used = new Set(Object.values(run.pc)); run.pc[k] = D.PCOLS.findIndex((_, i) => !used.has(i)); } return D.PCOLS[run.pc[k]] || D.PCOLS[0]; }; // 前の版のセーブ（6色で決めた冒険）でも、増えた薬に残りの色をあてる
const known = (run, k) => (run.known || []).includes(k);
function itemName(run, it){ if (!isPot(it)) return (D.ITEMS[it.p] || {name: '？'}).name; if (it.p === 'mix') return 'まぜた薬（' + [it.a, it.b].map(k => known(run, k) ? D.POTIONS[k].name.replace('の薬', '') : potCol(run, k)[2]).join('＋') + '）'; return known(run, it.p) ? D.POTIONS[it.p].name : potCol(run, it.p)[0]; }
function itemDesc(run, it){ if (!isPot(it)) return (D.ITEMS[it.p] || {desc: ''}).desc; const ks = it.p === 'mix' ? [it.a, it.b] : [it.p]; return [...new Set(ks.map(k => known(run, k) ? `飲む： ${D.POTIONS[k].drink}／投げる： ${D.POTIONS[k].thr}` : '未鑑定'))].join('<br>'); }
const itemCol = (run, it) => !isPot(it) ? null : it.p === 'mix' ? potCol(run, it.a)[1] : potCol(run, it.p)[1];
function identify(run, it){ if (!isPot(it)) return []; const ks = it.p === 'mix' ? [it.a, it.b] : [it.p], n = ks.filter(k => !known(run, k)); run.known = [...new Set([...(run.known || []), ...ks])]; return n; }
// 戦闘前の薬: 鑑定済みだけ。回復・毒はその場で反映し、時限効果は次の戦闘1回分として保存する。
const PRE_BUFFS = ['power', 'haste', 'ice', 'thunder', 'fire', 'magnet', 'mist', 'giant'];
const pendingDrinks = run => [...new Set((Array.isArray(run.preDrinks) ? run.preDrinks : []).filter(k => PRE_BUFFS.includes(k)))];
const canPreDrink = (run, retry = false) => run.phase === 'map' || run.phase === 'reward' || (run.phase === 'node' && ['shop', 'rest', 'chest', 'workshop', 'altar', 'rift', 'abyss'].includes(node(run, run.node)?.type) && !(node(run, run.node)?.type === 'rift' && run.st?.riftAccepted) && !(node(run, run.node)?.type === 'abyss' && run.st?.abyssAccepted)) || (retry && run.phase === 'node' && ['battle','elite','boss'].includes(node(run, run.node)?.type));
function preDrinkPlan(run, it, pm = {}, retry = false){
  if (!it || !isPot(it)) return {ok: false, reason: '薬ではありません'};
  const ks = it.p === 'mix' ? [it.a, it.b] : [it.p];
  if (ks.some(k => !D.POTIONS[k] || !known(run, k))) return {ok: false, reason: '未鑑定。戦闘で使うか鑑定しよう'};
  if (!canPreDrink(run, retry)) return {ok: false, reason: 'マップや安全な部屋で飲めます'};
  const p = derive(run, pm), queued = pendingDrinks(run), added = [], effects = []; let hp = run.hp;
  for (const k of ks) {
    if (k === 'heal') { const old = hp; hp = Math.min(p.maxHp, hp + Math.round(p.maxHp * .3 * p.heal)); effects.push('HP +' + (hp - old)); }
    else if (k === 'poison') { const old = hp; hp = Math.max(1, hp - 12); effects.push('HP -' + (old - hp)); }
    else if (!queued.includes(k)) { queued.push(k); added.push(k); effects.push('次の戦闘：' + D.POTIONS[k].drink); }
  }
  if (hp === run.hp && !added.length && !ks.includes('poison')) return {ok: false, reason: ks.includes('heal') ? 'HP満タン' : '次の戦闘に準備済み'};
  if (hp === run.hp && !added.length && ks.includes('poison') && !ks.includes('heal')) return {ok: false, reason: 'これ以上HPは減りません'};
  return {ok: true, hp, queued, effects, keys: ks, poison: ks.includes('poison')};
}
function drinkBeforeBattle(run, k, pm = {}, retry = false){
  const it = (run.items || [])[k], q = preDrinkPlan(run, it, pm, retry); if (!q.ok) return q;
  run.hp = q.hp; run.preDrinks = q.queued; run.items.splice(k, 1); return q;
}
function takePreDrinks(run){ const q = pendingDrinks(run); delete run.preDrinks; return q; }
// Only player/self buffs that are useful when the encounter starts. Targeted
// attacks, placements, HP costs and conditional emergency items stay manual.
const PRE_ITEMS=['ward','twin','whistle','fuse','springs','scope','quick','catal','incense','soulb','smoke'];
const pendingItems=run=>[...new Set((Array.isArray(run?.preItems)?run.preItems:[]).filter(k=>PRE_ITEMS.includes(k)))];
function preItemPlan(run,it,retry=false){
 const k=it?.p;
 if(!PRE_ITEMS.includes(k))return {ok:false,reason:'戦闘中に使用'};
 if(!canPreDrink(run,retry))return {ok:false,reason:'マップや安全な部屋で準備できます'};
 const queued=pendingItems(run);
 if(queued.includes(k))return {ok:false,reason:'準備済み。追加は戦闘中に使う'};
 if(k==='twin'&&!run.balls.length)return {ok:false,reason:'複製する玉がありません'};
 return {ok:true,key:k,queued:[...queued,k],desc:D.ITEMS[k].desc};
}
function prepareItemBeforeBattle(run,i,retry=false){
 const q=preItemPlan(run,(run.items||[])[i],retry);if(!q.ok)return q;
 run.preItems=q.queued;run.items.splice(i,1);return q;
}
function takePreItems(run){const q=pendingItems(run);delete run.preItems;return q;}

function mix(run, i, j){ const a = run.items[i], b = run.items[j], pi = run.items.findIndex(x => x.p === 'pot'); if (i === j || !a || !b || !isPot(a) || !isPot(b) || a.p === 'mix' || b.p === 'mix' || pi < 0) return null; const z = {p: 'mix', a: a.p, b: b.p}; run.items = run.items.filter((x, k) => k !== i && k !== j && k !== pi); run.items.push(z); return z; }
// One time rewind per adventure. Checkpoints are plain save data, never a live Battle object.
const copyRun=r=>JSON.parse(JSON.stringify(r));
function rewindEligible(run){return !!(run&&!run.rewindUsed&&run.layer===finalLayer(run)&&Array.isArray(run.map)&&node(run,run.node)?.type==='boss');}
function rewindCheckpoint(run,seed,big){
  if(!rewindEligible(run)||run.rewindPending)return null;
  const before=copyRun(run);delete before.rewindCheckpoint;delete before.rewindPending;delete before.rewindRetry;
  return {before,seed,big,bossKey:null};
}
function rewindLoss(run,r){
  const cp=run?.rewindCheckpoint;
  return rewindEligible(run)&&cp&&r?.win===false&&r.boss&&!r.lab&&cp.bossKey&&r.bossKey===cp.bossKey&&cp.before?.node===run.node&&cp.before?.seed===run.seed;
}
function restoreRewind(run){
  if(!rewindLoss(run,run?.rewindPending))return null;
  const cp=run.rewindCheckpoint,r=copyRun(cp.before);r.rewindUsed=true;if(run.legacyFinalLayer===3)r.legacyFinalLayer=3;
  r.rewindRetry={seed:cp.seed,big:cp.big,bossKey:cp.bossKey,course:r.course,layer:r.layer,node:r.node};r.phase='rewindRetry';return r;
}
function newRun(cid, seed, hard = false){
  return {v: 1, characterRunRecord:{v:1,battles:0,kills:0,damage:0,weapons:{}}, hard, curses: [], hexes: [], course: cid, seed, abyssEnabled:null, riftEligible:null, riftMobEligible:null, map: makeMap(seed), pos: null, path: [], phase: 'start', layer: 1, past: 0, node: null, reward: null, st: {}, hp: 70, gold: 30, balls: [], stats: {atk:0,hp:0,spd:0,bspd:0,crit:0,small:0,bounce:0,def:0,regen:0,bomb:0}, arts: [], revived: false, kills: 0, fuses: 0, time: 0};
}
function rollRar(R, luck, min = 0, boost = 0, max = 3){
  const w = [64, 27 * (1 + luck), .46 * (1 + luck * 1.6 + boost), .153 * (1 + luck * 2 + boost)]; /* 2026-12-26 春さんの決め: ふつうの戦闘の3枚に、エピック以上が1枚でも入るのは約2%・レジェンドは約0.5%（数字は仮） */ for (let i = 0; i < min; i++) w[i] = 0; for (let i = max + 1; i < 4; i++) w[i] = 0; // 下限と上限
  let x = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 4; i++) if ((x -= w[i]) <= 0) return i; return 3;
}
// Intermediate boss card tiers are deliberately distinct from ordinary battle rarity.
const BOSS_LEGEND_RATE=.09;
function rollBossRar(R,min=2,max=3){const u=R();return min>=3?3:max<3?max:u<BOSS_LEGEND_RATE?3:2;}
function ballCard(run, R, r, used, fresh){ // fresh: まだ持っていない玉だけから選ぶ
  const own = x => run.balls.find(q => q.b === x && q.c === null && q.e === null), full = run.balls.length >= slots(run);
  if (fresh){ const c = full ? [] : availableBalls(run).filter(b => !used.has(b) && !own(b)); if (!c.length) return null; const b = pick(R, c); used.add(b); return {k: 'ball', b, n: Math.min(2, r) + 1, r: Math.min(2, r)}; }
  if (r === 3){ // レジェンド: 進化玉
    const c = D.EVOS.map((e, i) => i).filter(i => D.EVOS[i].els.length === 2 && D.EVOS[i].els.every(k=>availableBalls(run).includes(k)) && !run.balls.some(q => evoIds(q).includes(i)) && (!full || own(D.EVOS[i].a) || own(D.EVOS[i].b)) && !used.has('e' + i));
    if (!c.length) return null; const e = pick(R, c); used.add('e' + e); return {k: 'evo', e, r: 3};
  }
  const opts = availableBalls(run).filter(b => !used.has(b) && (own(b) ? own(b).lv < levelCap(run) : !full));
  const ups = run.balls.map((q, i) => i).filter(i => (run.balls[i].c || run.balls[i].e !== null) && run.balls[i].lv < levelCap(run) && !used.has('u' + i));
  const mats=full?[]:availableBalls(run).filter(k=>D.RANK_FORMS.includes(k)&&!used.has('m'+k)&&run.balls.some(b=>formBase(b)===k&&formRank(b)<3&&(own(k)||formRank(b)===2)));
  const w = opts.map(b => own(b) ? 2.6 : 1).concat(ups.map(() => 2.4),mats.map(()=>2.6)); if (!w.length) return null;
  let x = R() * w.reduce((a, b) => a + b, 0), i = 0; while ((x -= w[i]) > 0 && i < w.length - 1) i++;
  if (i < opts.length){ used.add(opts[i]); return {k: 'ball', b: opts[i], n: r + 1, r}; }
  if(i>=opts.length+ups.length){const b=mats[i-opts.length-ups.length];used.add('m'+b);return {k:'ball',b,n:Math.max(2,r+1),r,duplicate:true};}
  const u = ups[i - opts.length]; used.add('u' + u); return {k: 'up', i: u, img: ballImg(run.balls[u]), n: r + 1, r};
}
// Snapshot material selections at the genuine victory. Ordinary material
// remains one. Ascension's transformed trialElite still counts as an elite
// for copybox only (not for its usual rarity, gold or artifact bonus).
function materialRewardPlan(run,r,n=node(run,run.node)){
 if(!r?.win||!n||!['battle','elite','boss'].includes(n.type))return {materialPending:false};
 if(r.boss||n.type==='boss'){
   if((run.layer||1)>=finalLayer(run)||run.course==='overworld'&&run.layer===3&&finalLayer(run)===4)return {materialPending:false};
 }
 const base={materialPending:true};
 if(r.lab||r.forcedWin)return base;
 const collector=omenHas(run,'collector')&&!hasAsc(run,'silence'),box=run.arts.includes('copybox')&&(n.type==='elite'||n.type==='boss'||r.boss);
 if(!collector&&!box)return base;
 const key=(run.layer||1)+':'+run.node,ledger=run.materialBonusLedger||(run.materialBonusLedger={});
 if(Object.hasOwn(ledger,key)){const q=ledger[key];return q.length?{...base,materialTotal:1+q.length,materialTaken:0,materialBonuses:q.slice()}:base;}
 const bonuses=[];
 if(collector){run.collectorWins=(run.collectorWins||0)+1;if(run.collectorWins%3===0)bonuses.push('collector');}
 if(box)bonuses.push('copybox');
 ledger[key]=bonuses.slice();
 return bonuses.length?{...base,materialTotal:1+bonuses.length,materialTaken:0,materialBonuses:bonuses}:base;
}
function materialProgress(w){
 const total=w?.materialPending?clamp(Math.floor(Number(w.materialTotal)||1),1,3):0;
 const taken=w?.materialDone?total:clamp(Math.floor(Number(w?.materialTaken)||0),0,total);
 return {total,taken,remaining:total-taken};
}
// A separate material reward after each eligible battle. Preserve the ordinary
// rarity table and rare/elite/boss artifact reward. The new pack contains no
// stats, relics, items, or gold; it helps the player actually complete fusions.
function rewardMaterialCards(run,R,n=4){
 const available=availableBalls(run),cap=levelCap(run);
 const own=k=>run.balls.find(b=>b.b===k&&b.c==null&&b.e==null);
 const usable=available.filter(k=>!own(k)||own(k).lv<cap); // new cards remain visible at full inventory; fuse before taking one
 const affinity=new Map();
 for(const b of run.balls){
   const have=els(b);
   for(const e of D.EVOS){
     if(e.els.length<=have.length||!have.every(k=>e.els.includes(k))||!e.els.every(k=>available.includes(k)))continue;
     const missing=e.els.filter(k=>!have.includes(k)),weight=(1+have.length*.6)/(missing.length*missing.length);
     for(const k of missing)if(usable.includes(k)&&(!own(k)||own(k).lv<2))affinity.set(k,(affinity.get(k)||0)+weight);
   }
 }
 const out=[],used=new Set(),add=k=>{if(!k||used.has(k)||!usable.includes(k))return;used.add(k);const b=own(k);out.push({k:'ball',b:k,n:1,r:0,material:true});};
 const weighted=(keys)=>{const ws=keys.map(k=>affinity.get(k)||0),sum=ws.reduce((a,b)=>a+b,0);if(!sum)return null;let v=R()*sum;for(let i=0;i<keys.length;i++){v-=ws[i];if(v<=0)return keys[i];}return keys.at(-1);};
 // Two recipe-aware candidates, an independent fresh material and a level-up.
 for(let j=0;j<2&&out.length<n;j++)add(weighted(usable.filter(k=>!used.has(k)&&affinity.has(k))));
 const fresh=usable.filter(k=>!own(k)&&!used.has(k));if(out.length<n&&fresh.length)add(pick(R,fresh));
 const ups=run.balls.map((b,i)=>({b,i})).filter(({b})=>b.lv<cap&&(!used.has(b.b)||b.c!=null||b.e!=null));
 if(out.length<n&&ups.length){const ready=ups.filter(({b})=>b.lv<2),{b,i}=pick(R,ready.length?ready:ups);if(b.e==null&&b.c==null)add(b.b);else out.push({k:'up',i,img:ballImg(b),orbKey:ballStat(b).key,n:1,r:0,material:true});}
 while(out.length<n){const rest=usable.filter(k=>!used.has(k));if(!rest.length)break;add(pick(R,rest));}
 return out;
}
function materialRewardLegal(run,c){
 if(!c||!c.material)return false;
 if(c.k==='up'){const b=run.balls[c.i];return !!b&&b.lv<levelCap(run)&&(!c.orbKey||ballStat(b).key===c.orbKey);}
 return c.k==='ball'&&!shopBlockReason(run,c);
}
// Start-of-run masses: 18 rare *6, 20 epic *3, 7 legendary *1.
// Draw a tier FIRST, so having a growing collection of lower tiers cannot inflate legendary odds.
// If a tier is missing, redistribute its mass to the nearest remaining non-legend tier. Only if
// no eligible non-legend exists do we use the remaining legendary pool. Explicit fixed-tier
// requests (boss mark guarantee, legendary events, ordinary card's already rolled rarity) stay exact.
const ART_RARITY_MASS=[0,108,60,7];
function artCard(run,R,used,max=3,min=1){
 const c=Object.keys(D.ARTS).filter(a=>!D.ARTS[a].sp&&artifactUnlocked(run,a)&&!run.arts.includes(a)&&!used.has(a)&&D.ARTS[a].r<=max&&D.ARTS[a].r>=min);
 if(!c.length)return null;
 const pools=[[],[],[],[]];for(const a of c)pools[D.ARTS[a].r].push(a);
 const tiers=[1,2,3].filter(i=>pools[i].length),nonLegend=tiers.filter(i=>i<3);
 // Preserve the exact seeded fixed-tier path and consume one RNG value in every successful draw.
 if(tiers.length===1){const r=tiers[0],old=[0,6,3,1][r];let x=R()*old*c.length,i=0;while((x-=old)>0&&i<c.length-1)i++;const a=c[i];used.add(a);return {k:'art',a,r};}
 const mass=[0,0,0,0];
 for(const t of [1,2,3]){const target=tiers.includes(t)?t:nonLegend.length?nonLegend.reduce((a,b)=>Math.abs(a-t)<=Math.abs(b-t)?a:b):tiers[0];mass[target]+=ART_RARITY_MASS[t];}
 let x=R()*ART_RARITY_MASS.reduce((a,b)=>a+b,0),r=tiers.at(-1);for(const t of tiers){if(x<mass[t]){r=t;break;}x-=mass[t];}
 const pool=pools[r],a=pool[Math.min(pool.length-1,Math.floor(x/mass[r]*pool.length))];used.add(a);return {k:'art',a,r};
}
function statCard(run, R, r, used){ const c = Object.keys(D.STATS).filter(s => !used.has(s) && r >= (D.STATS[s].min || 0)); const s = pick(R, c); used.add(s); return {k: 'stat', s, r}; }
// Migrate an unclaimed legacy boss pack in place: preserve all already
// collected artifacts, replace only artifact cards with same-tier stats, and
// remove the now-obsolete second artifact selection or unclaimed auto-art.
function removeBossArtRewards(run){
 const w=run?.reward;if(!HERO_BLESSING_REPLACE_BOSS_ART||!w?.boss)return false;
 let changed=false;
 for(const k of ['art','arts'])if(Object.hasOwn(w,k)){delete w[k];changed=true;}
 if(Array.isArray(w.cards)&&w.cards.some(c=>c.k==='art')){
  const used=new Set(w.cards.filter(c=>c.k==='stat').map(c=>c.s)),R=rng(hash(run.seed,run.layer,'legacy-boss-no-art'));
  w.cards=w.cards.map(c=>c.k==='art'&&!w.cardDone?statCard(run,R,c.r,used):c);changed=true;
  if(w.cardDone){w.cards=w.cards.filter(c=>c.k!=='art');}
 }
 return changed;
}
function cards(run, R, n, opt = {}){
  const used = new Set(), out = [];
  for (let i = 0; i < n; i++){
    const r0 = opt.boss?rollBossRar(R,opt.min??2,opt.max??3):rollRar(R, opt.luck || 0, opt.min || 0, opt.boost || 0, opt.max === undefined ? 3 : opt.max), x = R(), fo = opt.force >= 0 && opt.force < 4, r = fo ? opt.force : r0; let c = null;
    if (i === 1 && !fo && run.balls.length < slots(run) && !out.some(q => q.k === 'ball' && !run.balls.some(b => b.b === q.b && b.c === null && b.e === null))) c = ballCard(run, R, r, used, true); // 枠があいている間は、新しい玉が必ず1枚出る
    if (c); else if (r === 3 && opt.only !== 'ball' && x < .18 && run.bomb !== 'meteor_legend' && !used.has('bomb')) { used.add('bomb'); c = {k: 'bomb', t: 'meteor_legend', r}; } /* メテオはレジェンドだけ。レア度の抽選確率は変えない */
    else if (opt.only === 'ball' || i === 0 || (i > 0 && x < .42)) c = ballCard(run, R, r, used); else if (x < .54 && !fo && r >= 1) {if(!opt.boss||!HERO_BLESSING_REPLACE_BOSS_ART)c=artCard(run,R,new Set([...used,...(opt.excludeArts||[])]),r,r);if(c)used.add(c.a);} /* アーティファクトも、引いたレア度のものにする（前はレア度と関係なくエピック以上が4割） */ else if (x < .64 && !fo && !used.has('item') && (run.items || []).length < itemMax(run)) { used.add('item'); c = {k: 'item', it: {p: itemPick(run, R)}, r}; } /* アイテム */ else if (r >= 2 && x > .84 && !fo && !used.has('bomb')) { const bs = Object.keys(D.BOMBS).filter(k => k !== run.bomb && !D.BOMBS[k].ch && D.BOMBS[k].r !== 3); if (bs.length) { used.add('bomb'); c = {k: 'bomb', t: pick(R, bs), r}; } } // 爆弾はエピック以上
    out.push(c || statCard(run, R, r, used));
  }
  if (opt.force === 4) { const c = Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k)); for (let i = 0; i < n && c.length; i++) out[i] = {k: 'curse', c: c.splice(Math.floor(R() * c.length), 1)[0], r: 4}; return out; } // 開発者モードの確認用
  if(opt.force===5&&run.hard){const h=hexPool(run);for(let i=0;i<n&&h.length;i++)out[i]={k:'hex',h:h.splice(Math.floor(R()*h.length),1)[0],r:4};return out;}
  // Only explicit battle reward calls pass opt.curse. Normal mode always excludes HEX even under debug forcing.
  if (opt.curse && !(opt.force >= 0) && run.hard && R() < opt.curse) {
    const c=Object.keys(D.CURSES).filter(k=>!(run.curses||[]).includes(k));
    if(c.length)out[n-1]={k:'curse',c:pick(R,c),r:4};
  }
  return out;
}
// Shop inventories are fixed while the player may buy or fuse orbs. Revalidate
// against the current inventory rather than charging for a formerly legal card.
function shopBlockReason(run,c){
 if(!c)return '品物が見つかりません';
 const own=k=>run.balls.find(b=>b.b===k&&b.c===null&&b.e===null),full=run.balls.length>=slots(run);
 if(c.k==='ball'){
  if(!availableBalls(run).includes(c.b))return '未解放の玉';
  const b=c.duplicate?null:own(c.b);
  if(b&&b.lv>=levelCap(run))return '玉のレベルが上限';
  if(!b&&full)return '玉の枠に空きがない';
 }
 if(c.k==='evo'){
  const e=D.EVOS[c.e];if(!e)return '玉が見つかりません';
  if(run.balls.some(b=>evoIds(b).includes(c.e)))return '取得済みの進化玉';
  if(!own(e.a)&&!own(e.b)&&full)return '玉の枠に空きがない';
 }
 if(c.k==='up'){
  const b=run.balls[c.i];if(!b||(c.img&&ballImg(b)!==c.img))return '強化対象の玉がありません';
  if(b.lv>=levelCap(run))return '玉のレベルが上限';
 }
 if(c.k==='item'&&(run.items||[]).length>=itemMax(run))return 'アイテム枠に空きがない';
 if(c.k==='art'&&run.arts.includes(c.a))return '取得済み';
 if(c.k==='bomb'&&run.bomb===c.t)return '装備中の爆弾';
 return '';
}
function evolutionReward(run,c){
 const e=D.EVOS[c.e],own=k=>run.balls.find(b=>b.b===k&&b.c===null&&b.e===null),target=own(e.a)||own(e.b);
 return {e,target,lv:target?target.lv:acquireOrbLevel(run,run.arts.includes('pouch')?2:1)};
}
function cardInfo(run, c){
  if(c.k==='hex'){const q=D.HEXES[c.h];if(!q)return {img:'fx_dark',name:'不明なヘックス',tag:'取得不可',desc:''};const inv=run.char==='curse';return {img:q.img,name:q.name,tag:'高難易度限定・ヘックス',good:q.good,bad:inv?q.inv:q.bad,inverted:inv,desc:q.good+'／'+(inv?q.inv:q.bad)};}

  if (c.k === 'curse'){ const q = D.CURSES[c.c],inv=run.char==='curse',bad=inv?D.CURSE_INV[c.c]:q.bad; return {img: q.img, name: q.name, tag: '呪いの力', good: q.good, bad, inverted:inv, desc: `${q.good}／${bad}`}; }
  if (c.k === 'ball'){ const o = c.duplicate?null:run.balls.find(q => q.b === c.b && q.c === null && q.e === null); return {img: 'b_' + c.b, name: D.BALLS[c.b].name + (D.BALLS[c.b].notama ? '' : '玉'), tag: c.duplicate&&!c.gift?`形進化の素材 Lv${newOrbRewardLevel(run,c)}${run.balls.length>=slots(run)?'（空きなし）':''}`:o ? `Lv${o.lv} → ${Math.min(levelCap(run), o.lv + c.n)}${rangeLabel(Math.min(levelCap(run),o.lv+c.n))}` : `新しい玉 Lv${newOrbRewardLevel(run,c)}${newOrbRewardXP(run,c,newOrbRewardLevel(run,c))?'（成長 +'+newOrbRewardXP(run,c,newOrbRewardLevel(run,c))+'）':''}`, desc: D.BALLS[c.b].desc, ...(D.BALLS[c.b].detail?{detail:D.BALLS[c.b].detail}:{})}; }
  if (c.k === 'up'){ const o = run.balls[c.i]; if(!o||(c.img&&ballImg(o)!==c.img))return {img:c.img||'b_moon',name:'玉の強化',tag:'強化対象の玉がありません',desc:'合成などで対象の玉がなくなった。'}; return {img: ballImg(o), name: ballName(o), tag: `Lv${o.lv} → ${Math.min(levelCap(run), o.lv + c.n)}${rangeLabel(Math.min(levelCap(run),o.lv+c.n))}`, desc: ballDesc(o)}; }
  if(c.k==='evo'){const {e,target,lv}=evolutionReward(run,c);return {img:e.tmp?'b_'+e.els[0]:'evo_'+c.e,name:e.name,tag:target?ballName(target)+' Lv'+target.lv+' → 進化 Lv'+lv:'新しい進化玉 Lv'+lv,desc:e.desc};}
  if (c.k === 'art'){ const a = D.ARTS[c.a]; return {img: a.img, name: a.name, tag: 'アーティファクト', desc: a.desc}; }
  if (c.k === 'item') return {img: itemImg(c.it, run), col: itemCol(run, c.it), name: itemName(run, c.it), tag: 'アイテム' + ((run.items || []).length >= itemMax(run) ? '（空きなし）' : ''), desc: itemDesc(run, c.it)};
  if (c.k === 'bomb'){ const b = D.BOMBS[c.t]; return {img: D.bombImg(c.t), name: b.name, tag: run.bomb ? `爆弾（${D.BOMBS[run.bomb].name}と入れ替え）` : '爆弾', desc: b.desc}; }
  const s = D.STATS[c.s]; return {img: s.img, name: s.name, tag: 'ステータス', desc: s.t(s.v[c.r])};
}
function apply(run, c, perm){
  if(c.k==='hex'&&(!run.hard||!Object.hasOwn(D.HEXES,c.h)||hasHex(run,c.h)))return run;

  const own = b => run.balls.find(q => q.b === b && q.c === null && q.e === null), before = derive(run, perm).maxHp;
  if (c.k === 'ball' && (!c.duplicate||D.RANK_FORMS.includes(c.b)||c.gift&&run.bagGift>0) && (!D.BALL_UNLOCKS[c.b] || (run.unlockedBalls || []).includes(c.b))){ const o = c.duplicate?null:own(c.b); if (o) o.lv = Math.min(levelCap(run), o.lv + c.n); else if (run.balls.length < slots(run)) { const lv=newOrbRewardLevel(run,c),b=mk(c.b,lv,run),xp=newOrbRewardXP(run,c,lv);if(xp)b.growthXP=xp;run.balls.push(b); if (run.arts.includes('journal')) run.jn = (run.jn || 0) + 1; } }
  if (c.k === 'bomb') run.bomb = c.t;
  if (c.k === 'item' && !D.ITEMS[c.it?.p]?.special && (run.items = run.items || []).length < itemMax(run)) run.items.push(c.it);
  if (c.k === 'up') run.balls[c.i].lv = Math.min(levelCap(run), run.balls[c.i].lv + c.n);
  if (c.k === 'evo'){ const {e:E,target:o,lv}=evolutionReward(run,c), z = {b: E.a, c: E.b, x: [], e: c.e, lv}; if(o&&growthXP(o)>0)z.growthXP=growthXP(o);if(o)carryTemper(z,o);if(o&&formBase(o)===formBase(z)&&formRank(o)>1)z.fr=formRank(o);if (o) run.balls[run.balls.indexOf(o)] = z; else if (run.balls.length < slots(run)) run.balls.push(z); }
  if (c.k === 'art' && !run.arts.includes(c.a)) {run.arts.push(c.a);if(c.a==='bag')initBagGift(run);}
  if (c.k === 'curse' && !(run.curses = run.curses || []).includes(c.c)) { run.curses.push(c.c); if (c.c === 'star') run.balls.forEach(b => b.lv = Math.min(levelCap(run), b.lv + 1)); }
  if(c.k==='hex'){normalizeHexes(run);run.hexes.push(c.h);}
  if (c.k === 'stat') run.stats[c.s] += D.STATS[c.s].v[c.r];
  normalizeIonBalls(run); const P = derive(run, perm); run.hp = Math.min(P.maxHp, run.hp + Math.max(0, P.maxHp - before)); if (run.jn) { run.hp = Math.min(P.maxHp, run.hp + 5 * run.jn); run.jn = 0; } /* 冒険者の手帳 */ return run;
}
// Legendary bag: two independent saved picks. Old bag owners also get the improved gift once.
function initBagGift(run){if(!run?.arts?.includes('bag')||run.bagGiftInit)return false;run.bagGiftInit=true;run.bagGift=2;return true;}
function bagGiftCards(run){
 if(!(run.bagGift>0))return [];
 const R=rng(hash(run.seed,'bag-gift',run.bagGift)),fresh=availableBalls(run).filter(k=>!run.balls.some(b=>b.b===k&&b.c===null&&b.e===null));
 const out=[];
 if(run.balls.length<slots(run)){const duplicate=!fresh.length,pool=duplicate?availableBalls(run).slice():fresh;for(let i=0;i<4&&pool.length;i++){const b=pool.splice(Math.floor(R()*pool.length),1)[0];out.push({k:'ball',b,n:3,r:2,gift:true,...(duplicate?{duplicate:true}:{})});}}
 if(!out.length){const up=run.balls.map((b,i)=>i).filter(i=>run.balls[i].lv<levelCap(run));for(let i=0;i<4&&up.length;i++){const j=up.splice(Math.floor(R()*up.length),1)[0];out.push({k:'up',i:j,img:ballImg(run.balls[j]),n:2,r:2,gift:true});}}
 return out;
}
function chooseBagGift(run,i,perm={}){
 const cs=bagGiftCards(run);if(!(run.bagGift>0)||(!cs.length&&i!==-1)||(cs.length&&(!Number.isInteger(i)||!cs[i])))return false;
 if(cs.length)apply(run,cs[i],perm);else run.gold+=100;
 run.bagGift--;return true;
}
// The hunter's mark upgrades the native elite artifact offer, never trial elites.
function eliteArtCards(run,R,used=new Set()){
 const out=[];
 for(let i=0;i<3;i++){const c=(i===0&&run.arts.includes('hmark')?artCard(run,R,used,3,3):null)||artCard(run,R,used);if(c)out.push(c);}
 return out;
}
const price = (c, run) => shopPrice([40, 100, 230, 480][Math.min(3, c.r)] * (c.k === 'art' ? 1.3 : 1) * (run && run.arts.includes('ticket') ? .75 : 1) * (omenHas(run,'chemist')&&c.k==='item'&&isPot(c.it)?.65:1),run); // 2026-12-26 レア度で大きく上がる（数字は仮）。割引券
const heal = (run, n, perm) => { const b = run.hp, P = derive(run, perm); run.hp = Math.min(P.maxHp, Math.round(run.hp + n * P.heal)); return run.hp - b; };
// The key is a separate, inexpensive permanent-for-the-run quest item. It
// does not compete with consumable slots or affect the normal boss RNG.
const RARE_GATE_PRICE=10;
function rareGatePool(run,meta){
 if(!run||!D.COURSES.some(c=>c.id===run.course&&!c.independent)||D.fixedFinalBoss(run.course,3,!!run.hard))return [];
 if(run.course==='mirror'&&!(run.rareGateMirrorCleared||meta?.c?.w_mirror))return [];
 return D.bossPool(run.course,3,!!run.hard).filter(b=>b.rareBoss&&D.BOSS_RARE.some(q=>q.id===b.id));
}
function rareGateShopEligible(run,meta){
 return !!run&&run.phase==='node'&&node(run,run.node)?.type==='shop'&&(run.layer||1)<=3&&rareGatePool(run,meta).length===4;
}
function buyRareGateKey(run,meta){
 if(!rareGateShopEligible(run,meta)||run.rareGateKey===true||run.rareGateFight||run.gold<RARE_GATE_PRICE)return false;
 run.gold-=RARE_GATE_PRICE;run.rareGateKey=true;return true;
}
function rareGateOptions(run,id=run?.node,meta){
 if(!run||run.rareGateKey!==true||run.rareGateFight||(run.layer||1)!==3||node(run,id)?.type!=='boss'||run.path?.includes(id))return [];
 return rareGatePool(run,meta);
}
function rareGateSelection(run,meta){
 const q=run?.rareGateFight;if(!q||q.course!==run.course||q.layer!==(run.layer||1)||q.node!==run.node||node(run,q.node)?.type!=='boss')return null;
 // A committed choice must remain valid after restart even if external progress differs.
 const pool=D.bossPool(run.course,q.layer,!!run.hard);return pool.some(b=>b.rareBoss&&b.img===q.bossKey)?q:null;
}
function chooseRareGate(run,bossId,meta){
 if(run?.phase!=='node'||rareGateSelection(run,meta))return false;
 const b=rareGateOptions(run,run.node,meta).find(q=>q.id===bossId);if(!b)return false;
 run.rareGateFight={course:run.course,layer:run.layer||1,node:run.node,bossKey:b.img,bossId:b.id};
 // Only the accepted battle consumes the key; this whole snapshot is saved atomically by UI.
 delete run.rareGateKey;return true;
}
function enter(run, id){ run.phase = 'node'; run.node = id; }
function nextLayer(run,blessingDetail){ if((run.layer||1)>=finalLayer(run))return false;run.past = (run.past || 0) + run.path.length; run.layer = (run.layer || 1) + 1; if(omenHas(run,'dawn'))run.gold+=30; run.room = (run.room || 0) + 1; run.map = makeMap(run.seed, run.layer,run.course,run.abyssEnabled===true,run.riftEligible); run.pos = null; run.path = []; run.node = null; run.phase = 'map'; run.reward = null; run.st = {}; ascMap(run);
  // UI passes this only after a real intermediate-layer victory; plain
  // nextLayer calls (map tests/debug setup) never retroactively give blessings.
  if(blessingDetail&&!Object.hasOwn(run.heroBlessings||{},run.layer)){
    run.heroBlessing={v:1,layer:run.layer,stage:'intro',heal:Math.max(0,Number(blessingDetail.heal)||0),...(blessingDetail.gold===undefined?{}:{gold:Number(blessingDetail.gold)||0,curseLoss:Number(blessingDetail.curseLoss)||0})};
  }
  return true; }
// Victory benefits are awarded once per map node, and persist when the reward screen is resumed.
function omenVictory(run,r,pm={}){
 if(!r?.win||!run.node||!activeOmens(run).length)return {gold:0,heal:0};
 const key=(run.layer||1)+':'+run.node, done=run.omenVictories||=[];
 if(done.includes(key))return {gold:0,heal:0};
 const t=node(run,run.node), has=id=>omenHas(run,id);
 // Only create a ledger when a victory benefit is relevant.
 if(!['untouched','salvage','trophy'].some(has))return {gold:0,heal:0};
 done.push(key);
 let gold=has('salvage')?Math.min(20,Math.max(0,Number(r.kills)||0)):0;
 if(has('trophy')&&t?.type==='elite'&&!t.trialElite&&run.omenTrophyLayer!==(run.layer||1)){run.omenTrophyLayer=run.layer||1;gold+=35;}
 const h=has('untouched')&&r.nodmg?heal(run,6,pm):0;
 return {gold,heal:h};
}
function leave(run){ const t=node(run,run.node)?.type;if(t==='rest'&&omenHas(run,'inn'))run.gold+=18;if(t==='event'&&omenHas(run,'pilgrim'))run.gold+=12; run.pos = run.node; run.path.push(run.node); run.node = null; run.phase = 'map'; run.reward = null; run.st = {}; }
// 特別な部屋。確定処理は1つの同期トランザクションで行い、UIから即座に保存する。
const inRoom = (run, type) => run.phase === 'node' && node(run, run.node)?.type === type && !run.path.includes(run.node);
function workshopSlots(ball) {
  if (!ball) return [];
  const l=els(ball);
  const replace=l.flatMap((k,i)=>i>0&&(ball.e==null||(ball.add||[]).includes(k))?[i]:[]);
  return fusionCount(ball)<MAXEL?[...replace,l.length]:replace;
}
// The workshop may use elements already documented in this save or possessed by
// the current party. Achievement-locked elements still need the run unlock.
function workshopKnown(run,meta,devReveal=false){
 const owned=new Set((run?.balls||[]).flatMap(els));
 return availableBalls(run).filter(k=>devReveal||owned.has(k)||!!meta?.z?.['b_'+k]||!!D.BALL_UNLOCKS[k]&&!!run?.unlockedBalls?.includes(k));
}
function workshopColors(ball, at, run,known=null) { return workshopSlots(ball).includes(at) ? availableBalls(run).filter(k => !els(ball).includes(k)&&(known===null||known.includes(k))) : []; }
function workshopPreview(ball, at, color, run,known=null) {
  if (!workshopColors(ball, at, run,known).includes(color)) return null;
  const l = els(ball); l[at] = color;
  if ((ball.e==null&&l.length>MAXEL) || new Set(l).size !== l.length) return null;
  const z = {...ball};
  if (ball.e != null) { z.add = l.filter(k=>!evoElements(ball).includes(k)); }
  else { z.c = l[1]; z.x = l.slice(2); }
  if (fusionCount(z)>MAXEL) return null;
  if (!jackpotOf(z)) delete z.j;
  return z;
}
function workshopApply(run, i, at, color,known=null) {
  if (!inRoom(run, 'workshop') || run.st?.temper) return null;
  const z = workshopPreview(run.balls[i], at, color, run,known); if (!z) return null;
  run.balls[i] = z; leave(run); return z;
}
// 確定するまでは威力を変更しない。失敗時は今回の仮強化のみ消失。
// 乱数はラン/層/部屋/段階で決まるため、リロードで引き直せない。
const TEMPER_TIERS=Object.freeze([10,25,45,70]);
const TEMPER_CHANCES=Object.freeze([100,75,55,35]);
function temperState(run){
 const st=run?.st?.temper;
 if(!run||!inRoom(run,'workshop')||!st||st.node!==run.node||!Number.isInteger(st.i)||!run.balls[st.i]||!Number.isInteger(st.stage)||st.stage<0||st.stage>=TEMPER_TIERS.length||temperBonus(run.balls[st.i])!==st.base)return null;
 const total=Math.min(TEMPER_CAP,st.base+TEMPER_TIERS[st.stage]);
 const next=Math.min(TEMPER_CAP,st.base+(TEMPER_TIERS[st.stage+1]||TEMPER_TIERS[st.stage]));
 return {...st,total,gain:total-st.base,next,nextChance:next>total?TEMPER_CHANCES[st.stage+1]:null};
}
function temperBegin(run,i){
 if(!run||!inRoom(run,'workshop')||run.st?.temper||!Number.isInteger(i)||!run.balls[i]||temperBonus(run.balls[i])>=TEMPER_CAP)return null;
 (run.st ||= {}).temper={node:run.node,i,base:temperBonus(run.balls[i]),stage:0};
 return temperState(run);
}
function temperPush(run){
 const st=temperState(run);if(!st||st.nextChance==null)return null;
 const roll=rng(hash(run.seed,run.course,run.layer||1,run.node,'tempering',st.stage+1))()*100;
 if(roll>=st.nextChance){leave(run);return {failed:true,gain:0,base:st.base};}
 run.st.temper.stage++;
 return {failed:false,...temperState(run)};
}
function temperBank(run){
 const st=temperState(run);if(!st)return null;
 const b={...run.balls[st.i],temper:st.total};run.balls[st.i]=b;leave(run);
 return {orb:b,gain:st.gain,total:st.total};
}
const prismRank = run => run.arts.includes('rift_prism') ? clamp(run.riftRank || 1, 1, 3) : 0;
const riftTrial = run => D.RIFT_TRIALS[Math.min(2, prismRank(run))];
function riftPower(P, run) { const q = run ? riftTrial(run) : D.RIFT_TRIALS[0]; return {...P, ebul: P.ebul * q.bullet, bounce: Math.max(2, P.bounce - q.bounce)}; }
// 承諾前は決定的な予告、承諾時は保存値を確定する。旧承諾済み（記録無し）は従来の戦闘を再開。
const validEncounterSeed = n => Number.isInteger(n)&&n>=0&&n<=0xffffffff;
// Source-course clears include normal and hard. Shared elites require a real discovery
// and a cleared course in which that original elite can actually occur.
function riftEligible(meta){
 const cleared=D.COURSES.filter(c=>Number(meta?.c?.['w_'+c.id]||0)>0||Number(meta?.c?.['h_'+c.id]||0)>0);
 const origins=new Set(cleared.flatMap(c=>Object.values(D.RIFT_ORIGIN_PAIRS[c.id]||[])));
 return D.RIFT_ELITES.filter(e=>origins.has(e.id)||(meta?.z?.[e.originImg]&&D.ELITE_LAYERS.flat().some(o=>o.id===e.originId)&&cleared.some(c=>[1,2,3].some(l=>D.elitePool(c.id,l).some(o=>o.id===e.originId))))).map(e=>e.id);
}
// Capture ordinary altered creatures only for courses cleared at run creation.
function riftMobEligible(meta){
 return D.RIFT_MOBS.filter(e=>Number(meta?.c?.['w_'+e.course]||0)>0||Number(meta?.c?.['h_'+e.course]||0)>0).map(e=>e.id);
}
function riftMobPool(run){
 if(!Array.isArray(run?.riftMobEligible)||!Array.isArray(run.riftEligible))return [];
 return D.RIFT_MOBS.filter(e=>run.riftMobEligible.includes(e.id)&&(D.RIFT_ORIGIN_PAIRS[e.course]||[]).some(id=>run.riftEligible.includes(id)));
}
function riftSwarmPlan(run,encounter,kind){
 const pool=riftMobPool(run),rules=D.RIFT_SWARM_RULES[kind];
 if(!pool.length||!rules||!encounter||!validEncounterSeed(encounter.seed))return [];
 const r=rng(hash(encounter.seed,'altered-mobs-v1')),count=rules.min+Math.floor(r()*(rules.max-rules.min+1));
 // Preference alternates close- and long-range; a shuffle bag gives every eligible origin its turn.
 const buckets=[pool.filter(q=>q.role==='rush'),pool.filter(q=>q.role==='shot')];let bags=[[],[]];
 const pickRole=i=>{if(!bags[i].length){bags[i]=buckets[i].slice();for(let j=bags[i].length-1;j>0;j--){const k=Math.floor(r()*(j+1));[bags[i][j],bags[i][k]]=[bags[i][k],bags[i][j]];}}return bags[i].pop();};
 return Array.from({length:count},(_,i)=>pickRole(i%2)||pickRole(1-i%2)).filter(Boolean);
}
function eligibleRiftIds(ids){return D.RIFT_ELITES.filter(e=>Array.isArray(ids)&&ids.includes(e.id)).map(e=>e.id);}
function weightedRiftPick(r,choices){
 let n=r()*choices.reduce((sum,q)=>sum+q.weight,0);
 for(const q of choices)if((n-=q.weight)<=0)return q.value;
 return choices.at(-1)?.value??null;
}
function pickRiftElite(ids,layer,r){
 const pool=D.riftElitePool(layer),preferred=new Set(pool.map(e=>e.id));
 return weightedRiftPick(r,eligibleRiftIds(ids).map(id=>({value:id,weight:preferred.has(id)?3:1})));
}
function pickAbyssPair(ids,layer,r){
 const pool=eligibleRiftIds(ids),preferred=new Set(D.riftElitePool(layer).map(e=>e.id)),fixed=[...(D.ABYSS_PAIRS[layer]||[]),...Object.values(D.RIFT_ORIGIN_PAIRS)].map(p=>new Set(p));
 const choices=[];
 for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
  const a=pool[i],b=pool[j],m=Number(preferred.has(a))+Number(preferred.has(b));
  const pair=[a,b],f=fixed.some(p=>p.has(a)&&p.has(b));
  choices.push({value:pair,weight:(m===2?3:m===1?1.5:1)*(f?3:1)});
 }
 return weightedRiftPick(r,choices);
}
function riftEncounter(run){
  if(!run||!inRoom(run,'rift')||prismRank(run)>=3||!course(run.course)||![1,2,3].includes(run.layer))return null;
  const eligible=eligibleRiftIds(run.riftEligible);
  if(run.st?.riftAccepted||Object.hasOwn(run.st||{},'riftEncounter')){
    const q=run.st?.riftEncounter;
    const ids=Array.isArray(run.riftEligible)?eligible:D.RIFT_ELITES.map(e=>e.id);
    if(!q||!ids.includes(q.id)||!validEncounterSeed(q.seed)||!validEncounterSeed(q.combatSeed))return null;
    return {id:q.id,seed:q.seed,combatSeed:q.combatSeed};
  }
  const id=pickRiftElite(eligible,run.layer,rng(hash(run.seed,run.course,run.layer,run.node,'rift-elite-v2')));
  if(!id)return null; // 未攻略・旧セーブの未承諾試練は従来どおり。
  const seed=hash(run.seed,run.course,run.layer,run.node,'rift-arena-v2');
  return {id,seed,combatSeed:hash(seed,'rift-combat-v2')};
}
function riftEnemy(run){const q=riftEncounter(run);return q?D.RIFT_ELITES.find(e=>e.id===q.id):null;}
function riftDescription(run){const q=riftTrial(run),n=v=>Math.round((v-1)*100),enemy=riftEnemy(run);return (enemy?'エリート1体：'+enemy.name+'。'+(riftMobPool(run).length?'ほかの敵も順に現れる。':''):'')+q.name+'：敵HP +'+n(q.hp)+'%・敵弾速度 +'+n(q.bullet)+'%・反射回数 -'+q.bounce+'（最低2回）'+(!enemy&&q.count>1?'・敵数 約+'+n(q.count)+'%':'')+'。'+q.interval+'秒ごとに最大'+q.marks+'つの危険な裂け目が予告後に開く。';}
function prismDescription(rank){rank=clamp(+rank||0,0,3);return '威力 +'+15*rank+'%・反射回数 +'+rank+'<br>'+D.PRISM_EFFECTS.slice(0,rank).map((e,i)=>'段階'+(i+1)+'・'+e.name+'：'+e.desc).join('<br>');}
function riftAccept(run) {
  if (!inRoom(run, 'rift') || run.st.riftAccepted || prismRank(run) >= 3) return false;
  const q=riftEncounter(run);
  if(!q&&(Object.hasOwn(run.st||{},'riftEncounter')||eligibleRiftIds(run.riftEligible).length))return false;
  if(q)(run.st||={}).riftEncounter=q;
  (run.st||={}).riftAccepted = true; return true;
}
function riftComplete(run) {
  if (!inRoom(run, 'rift') || !run.st.riftAccepted || prismRank(run) >= 3) return null;
  if(Object.hasOwn(run.st,'riftEncounter')&&!riftEncounter(run))return null;
  const rank = prismRank(run) + 1;
  if (rank === 1) run.arts.push('rift_prism');
  run.riftRank = rank; leave(run); return rank;
}
// 深淵は過去の試練勝利を、新規冒険開始時にだけ記録する。
function abyssUnlocked(meta){return Number(meta?.c?.rift_win||0)>0&&riftEligible(meta).length>=2;}
const abyssRoom = run => !!(run&&Array.isArray(run.map)&&inRoom(run,'abyss'));
function abyssEncounter(run){
  if(!abyssRoom(run)||run.abyssEnabled!==true||![2,3].includes(run.layer)||!course(run.course)||run.course==='overworld')return null;
  const n=node(run,run.node),q=n.abyss;
  if(!Array.isArray(q?.pair)||q.pair.length!==2||q.pair[0]===q.pair[1]||!validEncounterSeed(q.seed)||!validEncounterSeed(q.combatSeed))return null;
  // 旧保存マスはそのまま。新しいマスは開始時に確定した候補からしか選ばれない。
  const legal=Array.isArray(run.riftEligible)
    ?q.pair.every(id=>eligibleRiftIds(run.riftEligible).includes(id))
    :[...(D.ABYSS_PAIRS[run.layer]||[]),...(D.LEGACY_ABYSS_PAIRS[run.layer]||[])].some(pair=>pair.every((id,i)=>id===q.pair[i]));
  if(!legal)return null;
  return {pair:q.pair.slice(),seed:q.seed,combatSeed:q.combatSeed};
}
function abyssPair(run){
  const q=abyssEncounter(run);if(!q)return [];
  const pool=[...D.elitePool(run.course,run.layer),...D.RIFT_ELITES];
  return q.pair.map(id=>pool.find(e=>e.id===id));
}
function abyssDescription(run){
  const pair=abyssPair(run);
  if(pair.length!==2)return '異界の深淵の試練情報がありません。';
  return 'エリート2体同時：'+pair.map(e=>e.name).join('・')+'。'+(pair.every(e=>e.riftElite)&&riftMobPool(run).length?'ほかの敵も順に現れる。':'')+'予告の後に亀裂が開く。敗北すると冒険終了。';
}
function abyssAccepted(run){return abyssRoom(run)&&run.st?.abyssAccepted===true;}
function abyssAccept(run){
  if(!abyssEncounter(run)||abyssAccepted(run)||run.arts.includes('abyss_core'))return false;
  // 実際に分岐から到達できる部屋のみ。マップの変更・報酬・乱数消費はしない。
  if(!(run.pos?node(run,run.pos)?.next:run.map[0]?.map(n=>n.id))?.includes(run.node))return false;
  (run.st||={}).abyssAccepted=true;return true;
}
function abyssBack(run){
  if(!abyssRoom(run)||abyssAccepted(run))return false;
  run.phase='map';run.node=null;run.st={};return true;
}
function abyssSkip(run){
  if(!abyssRoom(run)||abyssAccepted(run))return false;
  leave(run);return true;
}
function abyssComplete(run,r){
  if(!abyssAccepted(run)||!abyssEncounter(run)||r?.win!==true||r.abyss!==true||r.abyssDefeated!==2||r.boss!==false||r.lab||r.forcedWin||run.arts.includes('abyss_core'))return null;
  run.arts.push('abyss_core');leave(run);return 'abyss_core';
}
function altarMaxCost(run, perm) {
  // カースの下限などで実際に最大HPが15減らない場合は利用不可。
  const max = derive(run, perm).maxHp, preview = {...run, stats: {...run.stats, hp: run.stats.hp - 15}};
  return max >= 45 && derive(preview, perm).maxHp === max - 15;
}
function altarApply(run, choice, i, perm) {
  if (!inRoom(run, 'altar')) return false;
  if (choice === 'life') {
    if (!altarMaxCost(run, perm)) return false;
    run.stats.hp -= 15; run.stats.atk += .5; run.hp = Math.min(run.hp, derive(run, perm).maxHp);
  } else if (choice === 'orb') {
    if (run.balls.length < 2 || !Number.isInteger(i) || !run.balls[i]) return false;
    run.balls.splice(i, 1); run.stats.bomb += 2; run.stats.small += 2;
  } else return false;
  leave(run); return true;
}
/* リザルト用: 武器の種類ごと。レベルが上がっても同じ武器にまとめ、合成して形・名前が変わった武器は別行に残す。
   ダメージは防御計算後、残りHPを上限とした実HP減少。死亡後・無効化されたヒット・過剰ダメージは数えない。 */
const statSource = (key, name, img) => ({key, name, img});
const ballStat = (b,i) => ({...(Number.isInteger(i)&&i>=0?{growthIndex:i}:{}),...statSource('ball:' + ballImg(b) + ':' + ballName(b), ballName(b), ballImg(b)),...(formRank(b)>1&&els(b).length===1?{baseForm:formBase(b)}:{})});
const bombStat = k => statSource('bomb:' + (k || 'base'), (D.BOMBS[k] || {}).name || '通常の爆弾', k && D.BOMBS[k] ? D.bombImg(k) : 'ic_bomb');
const otherStat = (key, name, img = 'ic_bomb') => statSource('other:' + key, name, img);
// Same-named orbs share the existing result-table row but not growth credit.
// The fight uses fixed inventory slots; the inventory cannot be edited in battle.
function addGrowthCredit(row,src,amount,field){
 if(!Number.isInteger(src?.growthIndex)||src.growthIndex<0||!Number.isFinite(amount)||amount<=0)return;
 const slots=row.growthBySlot||(row.growthBySlot={}),p=slots[src.growthIndex]||(slots[src.growthIndex]={damage:0,support:0});
 p[field]+=amount;
}
function recordSupport(log,src,amount){
 if(!Number.isFinite(amount)||amount<=0||!Number.isInteger(src?.growthIndex)||src.growthIndex<0)return;
 const row=recordDamage(log,src);if(row)addGrowthCredit(row,src,amount,'support');
}
function applyOrbGrowth(run,report){
 if(!report?.win||report.lab||report.forcedWin||!run?.balls)return [];
 const earned=run.balls.map(()=>0);
 for(const row of Object.values(report.weaponStats||{}))for(const [key,p] of Object.entries(row.growthBySlot||{})){
  const i=+key;if(!Number.isInteger(i)||i<0||i>=earned.length)continue;
  earned[i]+=Math.max(0,Number.isFinite(p.damage)?p.damage:0)+Math.max(0,Number.isFinite(p.support)?p.support:0);
 }
 const ups=[];
 run.balls.forEach((b,i)=>{
  if(b.lv>=AUTO_GROWTH_CAP){if(b.growthXP)delete b.growthXP;return;}
  // Everyone carried through a real victory grows, including defensive orbs.
  // Deep layers give more experience; contribution is a capped bonus, not raw damage.
  const base=[100,150,220,250][clamp((run.layer||1)-1,0,3)];
  const bonus=Math.min(10,Math.floor(earned[i]/10));
  const before=b.lv;let xp=growthXP(b)+base+bonus;
  while(b.lv<AUTO_GROWTH_CAP&&xp>=growthNeed(b.lv)){xp-=growthNeed(b.lv);b.lv++;}
  if(b.lv>=AUTO_GROWTH_CAP)delete b.growthXP;else b.growthXP=xp;
  if(b.lv>before)ups.push({i,name:ballName(b),img:ballImg(b),from:before,to:b.lv});
 });
 return ups;
}
function recordDamage(log, src, amount = 0, o = {}) {
  if (!log || !src || !src.key) return;
  const row = log[src.key] || (log[src.key] = {...src, damage: 0, hits: 0, kills: 0, max: 0, dot: 0, shots: 0});
  if (Number.isFinite(amount) && amount > 0) {
    row.damage += amount; row.max = Math.max(row.max, amount); addGrowthCredit(row,src,amount,'damage');
    if (o.dot) row.dot += amount; else row.hits++;
  }
  if (o.kill && amount > 0) row.kills++;
  if (o.shot) row.shots++;
  return row;
}
// Lifetime records live in the current slot's meta, independent of run results.
const positiveRecord = n => Number.isFinite(n)&&n>0?n:0;
const recordCharacterKey = run => run?.char==='ion'&&!ionPower(run)?'ion_young':(run?.char||'hero');
const recordObject = v => !!v&&typeof v==='object'&&!Array.isArray(v);
function characterRecord(meta,key){
 const bank=meta?.characterRecords, r=recordObject(bank)&&Object.hasOwn(bank,key)&&recordObject(bank[key])?bank[key]:{};
 const weapons=recordObject(r.weapons)?r.weapons:{};
 return {battles:positiveRecord(r.battles),wins:positiveRecord(r.wins),kills:positiveRecord(r.kills),taken:positiveRecord(r.taken),noDamage:positiveRecord(r.noDamage),maxCombo:positiveRecord(r.maxCombo),maxComboDamage:positiveRecord(r.maxComboDamage),maxComboDps:positiveRecord(r.maxComboDps),completedRuns:positiveRecord(r.completedRuns),maxRunKills:positiveRecord(r.maxRunKills),maxRunDamage:positiveRecord(r.maxRunDamage),weapons};
}
function recordCharacterBattle(meta,run,report){
 if(!run||!report||report.lab||report.forcedWin||report.forcedRecord||report.record?.v!==1){
   // Never bridge a measured streak across a discarded/unmeasured battle.
   if(run){delete run.characterRecordStreak;delete run.characterRunRecord;}
   return [];
 }
 const key=recordCharacterKey(run);
 if(key!=='ion_young'&&!D.CHARS.some(c=>(c.id||'hero')===key))return [];
 const q=report.record,r=characterRecord(meta,key);
 // Only runs begun with this version qualify. Legacy runs and any unmeasured
 // outcome cannot contribute a misleading partial-run maximum.
 let rr=run.characterRunRecord;
 if(rr&&(rr.v!==1||rr.finalized||rr.key&&rr.key!==key||!recordObject(rr.weapons))){delete run.characterRunRecord;rr=null;}
 if(rr){rr.key=key;rr.battles++;rr.kills+=Math.floor(positiveRecord(q.kills));}
 if(!recordObject(meta.characterRecords))meta.characterRecords={};
 r.battles++; if(report.win)r.wins++;
 r.kills+=Math.floor(positiveRecord(q.kills));
 r.taken+=positiveRecord(report.taken);
 r.noDamage=Math.max(r.noDamage,Math.floor(positiveRecord(q.streakPeak)));
 r.maxCombo=Math.max(r.maxCombo,Math.floor(positiveRecord(report.combo)));
 r.maxComboDamage=Math.max(r.maxComboDamage,positiveRecord(q.comboDamage));
 r.maxComboDps=Math.max(r.maxComboDps,positiveRecord(q.comboDps));
 let bestHit=0;
 for(const w of Object.values(report.weaponStats||{})){
   if(!recordObject(w)||typeof w.key!=='string'||!/^(ball|bomb|other):/.test(w.key)||typeof w.name!=='string'||!positiveRecord(w.damage))continue;
   const k=w.key,old=Object.hasOwn(r.weapons,k)&&recordObject(r.weapons[k])?r.weapons[k]:{};
   const max=Math.max(positiveRecord(old.max),positiveRecord(w.max));
   const battle=Math.max(positiveRecord(old.battle),positiveRecord(w.damage));
   r.weapons[k]={name:w.name,img:typeof w.img==='string'&&/^[a-z0-9_]+$/i.test(w.img)?w.img:'ic_bomb',max,battle,run:positiveRecord(old.run)};
   if(rr){rr.damage+=w.damage;rr.weapons[k]=positiveRecord(rr.weapons[k])+w.damage;}
   bestHit=Math.max(bestHit,positiveRecord(w.max));
 }
 meta.characterRecords[key]=r;
 // Counts are continuous within a single run. Rewound losses never reach this function.
 run.characterRecordStreak=report.win?Math.floor(positiveRecord(q.streak)):0;
 if(ionPower(run))return []; // Awakened Ion remains a separate, non-achievement record.
 const ach=[],add=(k,n)=>{if(n>0)ach.push([k,n]);},maximum=(k,n)=>add(k,Math.max(0,Math.floor(n)-positiveRecord(meta.c?.[k])));
 add('charrecord_'+key,Math.floor(positiveRecord(q.kills)));
 maximum('record_streak',positiveRecord(q.streakPeak));maximum('record_hit',bestHit);maximum('record_combo_dps',positiveRecord(q.comboDps));
 return ach;
}
// Call only at a genuinely resolved course victory or defeat, inside the
// same journal as the final battle and run removal. No partial runs counted.
function finalizeCharacterRun(meta,run){
 const rr=run?.characterRunRecord,key=recordCharacterKey(run);
 if(rr?.v!==1||rr.finalized||rr.key!==key||!positiveRecord(rr.battles)||!recordObject(rr.weapons))return false;
 const r=characterRecord(meta,key);
 r.completedRuns++;r.maxRunKills=Math.max(r.maxRunKills,positiveRecord(rr.kills));r.maxRunDamage=Math.max(r.maxRunDamage,positiveRecord(rr.damage));
 for(const [k,n] of Object.entries(rr.weapons)){if(Object.hasOwn(r.weapons,k)&&recordObject(r.weapons[k]))r.weapons[k].run=Math.max(positiveRecord(r.weapons[k].run),positiveRecord(n));}
 meta.characterRecords[key]=r;rr.finalized=true;return true;
}
function mergeFightStats(run, report) {
  if (!run.weaponStats) { run.weaponStats = {}; run.statsPartial = !!(run.kills || run.time); }
  for (const r of Object.values(report.weaponStats || {})) {
    const row = recordDamage(run.weaponStats, statSource(r.key, r.name, r.img));
    if (row) { for (const k of ['damage','hits','kills','dot','shots']) row[k] += Number.isFinite(r[k]) ? r[k] : 0; row.max = Math.max(row.max, r.max || 0); }
  }
  const f = run.fightStats || (run.fightStats = {battles: 0, taken: 0, bombs: 0, dodges: 0});
  f.battles++; for (const k of ['taken','bombs','dodges']) f[k] += Math.max(0, report[k] || 0);
  return applyOrbGrowth(run,report);
}
const API = {HERO_BLESSING_REPLACE_BOSS_ART,HERO_BLESSINGS,heroBlessingPending,heroBlessingChoices,heroBlessingOpen,heroBlessingTaken,takeHeroBlessing,removeBossArtRewards,RARE_GATE_PRICE,rareGatePool,rareGateShopEligible,buyRareGateKey,rareGateOptions,rareGateSelection,chooseRareGate,characterAffinity,weaponAffinity,BOSS_LEGEND_RATE,rollBossRar,contractHexOffer,eventHexOffer,acceptEventHex,bossHexChoices,chooseBossHex,fusionParts,AUTO_GROWTH_CAP,growthNeed,growthXP,growthLabel,recordSupport,applyOrbGrowth,rewardMaterialCards,materialRewardLegal,materialRewardPlan,materialProgress,unlockedArtifactIds,artifactUnlocked,fusionCount,evoIds,PRE_ITEMS,pendingItems,preItemPlan,prepareItemBeforeBattle,takePreItems,shopBlockReason,omenVictory,workshopKnown,activeOmens,omenHas,omenChosen,omenLimitFor,omenLimit,ionPower,normalizeIonBalls,minOrbLevel,acquireOrbLevel,formBase,formRank,formLabel,formRankDesc,formDexKey,sameForm,formMerge,curseHas,curseBad,curseWinCost,curseEliteGold,upgradeOmenRewards,achievementVisible,bossPast,bossPastUnlocked,recordBossPast,rewindEligible,rewindCheckpoint,rewindLoss,restoreRewind,levelCap,HARD_MAXLV,rangeScale,rangeLabel,initBagGift,bagGiftCards,chooseBagGift,eliteArtCards,ascEffectiveIds,ascPts,ascOpen,ascGoal,ascSelection,recordAscClear,hasAsc,ascMap,prepareAscRun,ascRestAmount,ascRewardCount,rewardElite,unlockedOmens,rewardUnlocks,omenRequirement,omenDeal,chooseOmen,initialBallCount,initialBallChoices,chooseInitialBall,storyKind,finishStory,normalizeMeta,togglePerk,toggleAsc,ascIds,ascFactors,configureRun,migrateRun,unlockedBallIds,availableBalls,CHAR_LOCKS,charUnlocked,achievementBattle,achievementClear,hexes,hasHex,hexPool,normalizeHexes,shopPrice,hexRewardGold,fusionHexCost,pendingDrinks, canPreDrink, preDrinkPlan, drinkBeforeBattle, takePreDrinks, jackpotMatch,jackpotOf,jackpotKey,normalBallName,normalBallDesc,inRoom, workshopSlots, workshopColors, workshopPreview, workshopApply, TEMPER_CAP,temperBonus,temperState,temperBegin,temperPush,temperBank, prismRank, riftTrial, riftEligible, riftMobEligible, riftMobPool, riftSwarmPlan, riftEncounter, riftEnemy, riftDescription, prismDescription, riftPower, riftAccept, riftComplete, abyssUnlocked, abyssEncounter, abyssPair, abyssDescription, abyssAccepted, abyssAccept, abyssBack, abyssSkip, abyssComplete, altarMaxCost, altarApply,statSource, ballStat, bombStat, otherStat, recordDamage, mergeFightStats, characterRecord, recordCharacterKey, recordCharacterBattle, finalizeCharacterRun, whyNot, colDesc, itemMax, isPot, itemImg, itemPick, dexKey, potCol, known, itemName, itemDesc, itemCol, identify, mix, ultName, ultKey, MAXLV, SLOTS, MAXEL, MULT, slots, els, ballDots, evoSet, fusedEls, ROWS, COLS, rng, hash, pick, clamp, course, finalLayer, makeMap, upgradeMap, totalRooms, node, choices, opened, hardOpen, tier, permanent, count, derive, mk, ballImg, ballName, ballDesc, ballCol, spec, evoOf, canMat, canFuse, fused, fusionPreview, fuse, newRun, rollRar, cards, artCard, cardInfo, apply, price, heal, enter, leave, nextLayer};
if (typeof module !== 'undefined') module.exports = API; else root.C = API;
})(typeof window !== 'undefined' ? window : globalThis);
