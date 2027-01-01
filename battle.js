'use strict';
// 戦闘（見下ろしアリーナ）。長さの単位はマス。判定は床の上の円、絵は少し浮かせて描く
(function () {
const DEFAULT_CO=11,DEFAULT_RO=17;
let CO=DEFAULT_CO,RO=DEFAULT_RO; // only Overworld ordinary traversable islands override the dimensions
const TAU = Math.PI * 2, LIFT = .34, FLOOR = 0, WALL = 1, BRK = 2, VOID=3;
// The upper four rows are outside the traversable arena of the final threat.
const WHITE_EDGE=5, WHITE_CORE={x:5.5,y:5.55,r:1.08};
const WHITE_GROW_MIN=7;
const TERRAIN_COURSES = new Set(['forest','cave','desert','glacier','volcano','ruins','space','mirror','overworld']); // 実景のような手作りの粘土の床と障害物（判定とは独立）
let drawing=false;
const battleRandom=()=>!drawing&&B?.combatRng?B.combatRng():Math.random();
const rnd = (a = 1, b) => b === undefined ? battleRandom() * a : a + battleRandom() * (b - a), clamp = C.clamp, hyp = Math.hypot;
const IMG = {}, cv = document.getElementById('cv'), g = cv.getContext('2d');
function load(names){ return Promise.all([...new Set(names)].map(n => IMG[n] || new Promise((ok, ng) => { let k = 0; const go = () => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(im); }; im.onerror = () => { if (++k > 3) ng(new Error('素材が読めない: ' + n)); else setTimeout(go, 500 * 2 ** k); }; im.src = D.assetUrl(n,k); }; go(); }))); }
// Wall fire drops can create b_fire shards regardless of selected orbs.
const FX = ['hero','hero_hurt','hero_down','hero_cheer','fx_smoke','fx_fire','fx_ice','fx_thunder','fx_heal','fx_poison','fx_star','fx_dark','ic_bomb','ic_coin','b_moon','ui_hit','pk_heal','pk_fire','b_fire','pk_metal','pk_time','pk_boom','pk_dbl','pk_spd','pk_star','pk_magnet','pk_big','pk_pierce','pk_roll','pk_gold','pk_curse','fx_tornado','fx_sat','fx_orbit_trail','fx_comet_trail','fx_clay_spark','fx_target_marker','fx_chain','fx_blade','fx_pebble','fx_aura_sheet','fx_wave_sheet','fx_tornado_sheet','fx_quake_sheet','fx_boom_sheet','fx_warn_sheet','fx_pool_sheet','fx_beam_sheet','fx_beam_end_sheet','fx_bolt_sheet','fx_ebeam_sheet','fx_hit_sheet','fx_ring_sheet','fx_wallwarn_sheet','fx_forbid_gate_sheet','fx_forbid_orb_sheet'];
// 専用の進化エフェクトは色合成・極み玉でも効果フラグに従って読み込む。
const EVO_SIGNATURES=['echoBeam','vortexCore','reversalShield','timeCocoon','prismaticTrail','radiationBeam','neutronStar','eQuakeBlast','eBloomHalo','eBladeRing','eVenomMist','eSoulChain'];
const signatureAssets=slots=>EVO_SIGNATURES.flatMap((k,i)=>slots.some(q=>q.s[k])&&D.ASSET_REVISIONS?.['fx_evo_'+(22+i)]?['fx_evo_'+(22+i)]:[]);
let B = null, W = 0, H = 0, DPR = 1, T = 32, OX = 0, OY = 0, floorCv = null, raf = 0, last = 0, set = {auto: true, shake: true};
const keys = {}, mouse = {x: 0, y: 0, on: false, down: false}; let mv = null, aimPt = null;
function clearInput(){for(const k in keys)keys[k]=false;mv=null;aimPt=null;mouse.down=false;mouse.on=false;lastTap=lastTap2=null;}

// ---------- 地形 ----------
function arena(R, kind){
  const CO=DEFAULT_CO,RO=DEFAULT_RO;
  for (let t = 0; t < 60; t++){
    const m = Array.from({length: RO}, (_, y) => Array.from({length: CO}, (_, x) => x === 0 || y === 0 || x === CO - 1 || y === RO - 1 ? WALL : FLOOR));
    const put = (x, y, v) => { if (x > 0 && y > 0 && x < CO - 1 && y < RO - 1) { m[y][x] = v; m[y][CO - 1 - x] = v; } };
    if (kind === 'boss') { const y = 5 + Math.floor(R() * 2); put(2, y, BRK); put(2, y + 6, BRK); if (R() < .5) put(4, y + 3, BRK); }
    else {
      const n = kind === 'elite' ? 3 : 4 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++){ const x = 1 + Math.floor(R() * 5), y = 3 + Math.floor(R() * 10), v = R() < .5 ? WALL : BRK, l = R(); put(x, y, v); if (l < .4) put(x + 1, y, v); else if (l < .65) put(x, y + 1, v); }
    }
    for (let y = 13; y < 16; y++) for (let x = 3; x < 8; x++) m[y][x] = FLOOR;
    // すべての床がつながっているか
    const seen = new Set(['5,14']), q = [[5, 14]]; let all = 0; m.forEach(r => r.forEach(v => { if (!v) all++; }));
    while (q.length){ const [x, y] = q.pop(); for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const k = (x + a) + ',' + (y + b); if (!m[y + b][x + a] && !seen.has(k)) { seen.add(k); q.push([x + a, y + b]); } } }
    if (seen.size === all) return m;
  }
  return Array.from({length: RO}, (_, y) => Array.from({length: CO}, (_, x) => x === 0 || y === 0 || x === CO - 1 || y === RO - 1 ? WALL : FLOOR));
}
// Each seed carves a connected island rather than merely changing the edges
// of the same rectangle. The non-playable abyss is permanent (VOID); ordinary
// WALL/BRK can still morph exactly as before. A protected two/three-tile spine
// keeps the passage navigable when several walls grow at once.
function overworldArena(R){
  const kind=Math.floor(R()*6),flip=R()<.5,reverse=R()<.5;
  const cfg=[
    // A winding elongated island, its horizontal twin, a broken S, hourglass,
    // linked chambers, and a fork (each family has a distinct dimension).
    {name:'long',w:9,h:26,pts:[[4,3],[4.6,10],[3.8,17],[4,22]],r:2.65},
    {name:'wide',w:26,h:9,pts:[[3,4],[10,4.8],[17,3.9],[22,4]],r:2.65},
    {name:'serpent',w:19,h:22,pts:[[4,3],[12,4],[14.5,8],[7,11],[4.5,15],[11,18]],r:2.15},
    {name:'hourglass',w:14,h:24,pts:[[6.5,4.5],[6.5,12],[6.5,19.5]],r:2.2,rooms:[[6.5,4.5,4.5,3.5],[6.5,19.5,4.5,3.5]]},
    {name:'chambers',w:24,h:16,pts:[[4,4],[11.5,7.5],[19,11]],r:2.1,rooms:[[4,4,3.2,3.1],[11.5,7.5,3.8,3.2],[19,11,3.4,3.2]]},
    {name:'fork',w:20,h:21,pts:[[10,17],[10,11],[5,5]],r:2.25,branch:[[10,11],[15,5]],rooms:[[5,5,3.5,3],[15,5,3.5,3],[10,17,3.8,3]]}
  ][kind];
  const [w,h]=[cfg.w,cfg.h],m=Array.from({length:h},()=>Array(w).fill(VOID)),spine=new Set(),base=new Set(),key=(x,y)=>y*w+x;
  const jit=()=>Math.floor(R()*3)-1;
  // Preserve connected centerlines even for asymmetric rotations/reflections.
  const point=([x,y])=>[clamp(x+jit()*.30,2,w-3),clamp(y+jit()*.30,2,h-3)];
  const main=cfg.pts.map(point),branches=cfg.branch?[main[1],point(cfg.branch[1])]:null;
  const disk=(cx,cy,rx,ry=rx,protect=false)=>{
    for(let y=Math.max(1,Math.floor(cy-ry));y<Math.min(h-1,Math.ceil(cy+ry));y++)for(let x=Math.max(1,Math.floor(cx-rx));x<Math.min(w-1,Math.ceil(cx+rx));x++){
      if(((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2>1)continue;
      m[y][x]=FLOOR;if(protect)spine.add(key(x,y));
    }
  };
  const line=pts=>{for(let i=1;i<pts.length;i++){
    const [ax,ay]=pts[i-1],[bx,by]=pts[i],n=Math.ceil(hyp(bx-ax,by-ay)*5);
    for(let j=0;j<=n;j++){const t=j/n,x=ax+(bx-ax)*t,y=ay+(by-ay)*t;
      disk(x,y,cfg.r,cfg.r);disk(x,y,1.40,1.40,true);
    }
  }};
  line(main);if(branches)line(branches);
  for(const [x,y,rx,ry] of cfg.rooms||[])disk(x,y,rx,ry);
  // The endpoints always have enough room for the player to roll.
  const spawn=reverse?main[0]:main.at(-1);disk(spawn[0],spawn[1],2.55,2.55);disk(spawn[0],spawn[1],1.65,1.65,true);
  const sx=Math.floor(spawn[0]),sy=Math.floor(spawn[1]);
  let start=[sx+.5,sy+.5];
  // Seeded optional interior barriers, only where the complete island remains
  // connected and not on the protected corridor. This is the same wall type.
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(m[y][x]===FLOOR)base.add(key(x,y));
  const connected=()=>{const seen=new Set([key(sx,sy)]),q=[[sx,sy]];
    for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=q[i][0]+dx,y=q[i][1]+dy,k=key(x,y);
      if(m[y]?.[x]===FLOOR&&!seen.has(k)){seen.add(k);q.push([x,y]);}
    }
    return seen.size===m.flat().filter(v=>v===FLOOR).length;
  };
  const candidates=[...base].filter(k=>!spine.has(k)&&hyp(k%w+.5-start[0],Math.floor(k/w)+.5-start[1])>2.8
    &&[[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy])=>m[Math.floor(k/w)+dy]?.[k%w+dx]!==VOID)).map(k=>[k,R()]).sort((a,b)=>a[1]-b[1]);
  let n=0;for(const [k] of candidates){if(n>=5)break;const x=k%w,y=Math.floor(k/w);m[y][x]=R()<.5?WALL:BRK;if(!connected())m[y][x]=FLOOR;else n++;}
  const mapKey=k=>{const x=k%w,y=Math.floor(k/w);return y*w+(flip?w-1-x:x);};
  if(flip){for(const row of m)row.reverse();start=[w-start[0],start[1]];}
  return {name:cfg.name,w,h,m,start,spine:new Set([...spine].map(mapKey)),size:base.size,voidN:w*h-base.size};
}
// Local surface assignment inspired by Maxim Gumin's WaveFunctionCollapse
// simple-tiled adjacency model (MIT; see THIRD_PARTY_NOTICES.md).
// Four latent clay tones use the two existing WALL/BRK artwork variants:
// A core (0), A edge (1), B edge (2), B core (3). A core may not
// touch B edge/core and vice versa: adjoining domains transition over
// at least one fringe cell. This is *only* an art index on the existing
// collision grid, not a terrain generator. No gameplay RNG is consumed.
function overworldSurfacePlan(grid,seed){
  const h=grid.length,w=grid[0].length,n=w*h,R=C.rng(C.hash(seed,'ow-surface-wfc-v1')),domains=new Uint8Array(n),states=new Uint8Array(n).fill(255),cells=[];
  const compatible=[3,7,14,12],weights=[5,2,2,5],entropies=new Float64Array(16),totals=new Float64Array(16),noise=new Float64Array(n);
  for(let d=1;d<16;d++){let sum=0,log=0;for(let k=0;k<4;k++)if(d&(1<<k)){sum+=weights[k];log+=weights[k]*Math.log(weights[k]);}totals[d]=sum;entropies[d]=Math.log(sum)-log/sum;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(grid[y][x]!==VOID){const i=y*w+x;domains[i]=15;noise[i]=R()*1e-6;cells.push(i);}
  const neighbors=i=>{const x=i%w,y=Math.floor(i/w),a=[];if(x>0&&domains[i-1])a.push(i-1);if(x<w-1&&domains[i+1])a.push(i+1);if(y>0&&domains[i-w])a.push(i-w);if(y<h-1&&domains[i+w])a.push(i+w);return a;};
  const distance=(a,b)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w));
  function propagate(queue){
    for(let j=0;j<queue.length;j++){const i=queue[j],d=domains[i];let allowed=0;for(let k=0;k<4;k++)if(d&(1<<k))allowed|=compatible[k];
      for(const q of neighbors(i)){const old=domains[q],next=old&allowed;if(!next)return false;if(next!==old){domains[q]=next;queue.push(q);}}
    }return true;
  }
  const anchors=[];
  // Keep distinct regions even on small or narrow islands: choose seeded
  // cores far enough apart that a legal local transition can fit.
  for(let j=0;j<Math.min(4,Math.max(2,Math.ceil(cells.length/80)));j++){
    const valid=cells.filter(i=>anchors.every(a=>distance(i,a)>=4));if(!valid.length)break;
    const i=valid[Math.floor(R()*valid.length)],k=(j+(seed&1))%2?3:0;
    anchors.push(i);domains[i]=1<<k;if(!propagate([i]))return null;
  }
  // Entropy-guided observation followed by local adjacency propagation.
  for(let step=0;step<=cells.length;step++){
    let chosen=-1,min=Infinity;
    for(const i of cells){const d=domains[i];if((d&(d-1))===0)continue;const entropy=entropies[d]+noise[i];if(entropy<min){min=entropy;chosen=i;}
    }
    if(chosen<0){for(const i of cells){const d=domains[i];states[i]=31-Math.clz32(d);}return {w,h,states,anchors};}
    const d=domains[chosen];let pick=R()*totals[d],k=0;
    for(;k<4;k++)if(d&(1<<k)){pick-=weights[k];if(pick<0)break;}
    if(k>=4)return null;domains[chosen]=1<<k;if(!propagate([chosen]))return null;
  }
  return null; // Fall back to legacy texture hash, never change terrain.
}
function owSpawnSpot(){
  const p=B.p,dist=flow(p.x,p.y),spots=floorSpots(.5).filter(([x,y])=>!B.en.some(e=>!e.dead&&hyp(e.x-x,e.y-y)<1)
      &&!B.warn.some(e=>hyp(e.x-x,e.y-y)<1)&&!B.grw.some(e=>hyp(e.x+.5-x,e.y+.5-y)<1));
  const near=spots.filter(([x,y])=>{const d=dist[Math.floor(y)*CO+Math.floor(x)];return d>=4&&d<=10;});
  if(near.length)return near[Math.floor(rnd(near.length))];
  return freeSpot(4.5,0);
}
const solid = (x, y) => { const a = Math.floor(x), b = Math.floor(y); return a < 0 || b < 0 || a >= CO || b >= RO || B.m[b][a] > 0; };
// 生まれる位置とワープ先は中心だけでなく足元の円全体を確認する。移動・弾の壁判定は変えない。
function bodyClear(x, y, r){
  if (!Number.isFinite(x) || !Number.isFinite(y) || x - r < 1 || y - r < 1 || x + r > CO - 1 || y + r > RO - 1 || solid(x, y)) return false;
  for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++){
    if (!B.m[j][i]) continue;
    const dx = x - clamp(x, i, i + 1), dy = y - clamp(y, j, j + 1);
    if (dx * dx + dy * dy < r * r - 1e-8) return false;
  }
  return true;
}
function floorSpots(r){
  const spots = [];
  for (let j = 1; j < RO - 1; j++) for (let i = 1; i < CO - 1; i++) if (bodyClear(i + .5, j + .5, r)) spots.push([i + .5, j + .5]);
  return spots;
}
function nearestFloor(x, y, r){
  if (bodyClear(x, y, r)) return [x, y];
  // 全ての床がつながるようにつくってあり、1マス幅に入る足元の円（半径.5以下）なら必ず候補がある。
  let best = null, bd = Infinity;
  for (const q of floorSpots(r)){ const d = hyp(q[0] - x, q[1] - y); if (!best || d < bd) { bd = d; best = q; } }
  if (!best) throw new Error('敵が出られる床がありません');
  return best;
}
function landEnemy(e, x, y){
  if(e.whiteCore){e.x=WHITE_CORE.x;e.y=WHITE_CORE.y;return;}
  [e.x, e.y] = nearestFloor(x, y, e.br);
  e.goal = null; e.gf = null; e.gT = 0; // ワープ前の経路を使わない
}
function repairEnemy(e){
  // 浮いて壁を越える敵・術師本体に付いた眼は本来の動きを保つ。
  if (e.fly || e.eyeOf || e.dead) return;
  if (!bodyClear(e.x, e.y, Math.max(.01, e.br - .025))) { landEnemy(e, e.x, e.y); B.wallEscape = (B.wallEscape || 0) + 1; }
}

function los(ax, ay, bx, by){ const n = Math.ceil(hyp(bx - ax, by - ay) / .2); for (let i = 1; i < n; i++) if (solid(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false; return true; }
function flow(tx, ty){ // (tx,ty) までの歩数
  const d = new Int16Array(CO * RO).fill(-1), s = Math.floor(ty) * CO + Math.floor(tx), q = [s]; d[s] = 0;
  for (let h = 0; h < q.length; h++){ const c = q[h], x = c % CO, y = (c / CO) | 0; for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const n = (y + b) * CO + x + a; if (d[n] < 0 && x + a >= 0 && y + b >= 0 && x + a < CO && y + b < RO && !B.m[y + b][x + a]) { d[n] = d[c] + 1; q.push(n); } } }
  return d;
}
function step(d, x, y){ // 歩数の小さいとなりへの向き
  const cx = Math.floor(x), cy = Math.floor(y), c = d[cy * CO + cx]; let b = null, bd = c < 0 ? 999 : c;
  for (const [a, e] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){ const v = d[(cy + e) * CO + cx + a]; if (v === undefined || v < 0 || v >= bd) continue; if (a && e && (B.m[cy][cx + a] || B.m[cy + e][cx])) continue; bd = v; b = [cx + a + .5, cy + e + .5]; }
  if (!b) return null; const l = hyp(b[0] - x, b[1] - y) || 1; return [(b[0] - x) / l, (b[1] - y) / l];
}
function move(o, dx, dy, r){ // 壁に沿ってすべる移動
  if(o.whiteCore)return;
  for (const [ax, ay] of [[dx, 0], [0, dy]]){ o.x += ax; o.y += ay;
    for (let y = Math.floor(o.y - r); y <= Math.floor(o.y + r); y++) for (let x = Math.floor(o.x - r); x <= Math.floor(o.x + r); x++) if (solid(x + .5, y + .5)){
      const nx = clamp(o.x, x, x + 1), ny = clamp(o.y, y, y + 1), ex = o.x - nx, ey = o.y - ny, d = hyp(ex, ey);
      if (d < r){ if (d > 1e-4) { o.x += ex / d * (r - d); o.y += ey / d * (r - d); } else if (ax) o.x -= ax; else o.y -= ay; }
    } }
  o.x = clamp(o.x, 1 + r, CO - 1 - r); o.y = clamp(o.y, 1 + r, RO - 1 - r);
}
function freeSpot(far = 5, top = 0, r = .5, reserved = []){
  // 空いている床だけを全探索。候補が足りなければ距離・上側・重なりの条件だけを緩める。
  // 以前の固定座標へのフォールバックは、生えた壁の中に敵を置いてしまった。
  const p = B.p, spots = floorSpots(r), empty = spots.filter(([x, y]) =>
    !B.en.some(e => !e.dead && hyp(e.x - x, e.y - y) < 1) &&
    !B.warn.some(w => !w.dead && hyp(w.x - x, w.y - y) < 1) &&
    !reserved.some(q => hyp(q[0] - x, q[1] - y) < 1) &&
    !(B.grw || []).some(w => Math.abs(w.x + .5 - x) <= .95 && Math.abs(w.y + .5 - y) <= .95));
  const nearTop = q => !top || q[1] < top, distant = q => hyp(q[0] - p.x, q[1] - p.y) > far, safe = q => hyp(q[0] - p.x, q[1] - p.y) > 1.4;
  for (const c of [empty.filter(q => nearTop(q) && distant(q)), empty.filter(distant), empty.filter(safe), spots.filter(distant), spots.filter(safe), spots]){
    if (c.length) return c[Math.floor(rnd(c.length))];
  }
  throw new Error('敵が出られる床がありません');
}

// ---------- はじめる ----------
const BURROW_W = (() => { const q = /[?&](dev|debug)\b/.test(location.search) && (location.search.match(/[?&]bw=([\d.]+)/) || [])[1]; return q ? +q : 1.0; })(); /* 開発用: ?debug&bw=1.2 で比べる。2026-12-28 実測で 0.7・1.0・1.1・1.2 を比べ、床と弾の重なりがいちばん少ない 1.0 に */
const LK = (() => { const q = /[?&](dev|debug)\b/.test(location.search) && (location.search.match(/[?&]long=(\d)/) || [])[1]; return q === '0' ? null : D.LONG; })(); /* 長期戦の調整。開発用に ?debug&long=0 で前の数字 */
const TUNE_K = (() => { const q = /[?&](dev|debug)\b/.test(location.search) && (location.search.match(/[?&]tune=(\w+)/) || [])[1]; return q === 'none' ? null : q || 'O5'; })(); // 難しさの案。ふつうは O5（v0.18.0 で採用）。開発用に ?debug&tune=X で切り替え、tune=none で前の値
function start(o){ // {run,node,P,seed,set,onEnd,onHud}
  const lab=/[?&]dev=1(&|$)/.test(location.search)&&o.lab?o.lab:null; // 開発版の実験室だけ
  if(o.node.type==='rift'){if(!lab&&C.riftEncounter&&!o.run.st?.riftAccepted)return Promise.reject(new Error('異界の裂け目の戦闘が承諾されていない'));const encounter=C.riftEncounter?.(o.run);if(Object.hasOwn(o.run.st||{},'riftEncounter')&&!encounter)return Promise.reject(new Error('異界の裂け目の戦闘記録が見つからない'));if(encounter)o={...o,seed:encounter.seed,combatSeed:encounter.combatSeed};}
  if(o.node.type==='abyss'){const encounter=C.abyssEncounter?.(o.run);if(!encounter||!C.abyssAccepted?.(o.run))return Promise.reject(new Error('異界の深淵の戦闘記録が見つからない'));o={...o,seed:encounter.seed,combatSeed:encounter.combatSeed};}
  const run = o.run, co = C.course(run.course), hard = run.hard ? D.HARD : null, kind = o.node.type === 'rift' ? 'battle' : o.node.type, R = C.rng(o.seed), depth=run.layer||1, row = depth===4&&co.id==='overworld'?C.ROWS:Math.min(C.ROWS, o.node.r); // 最終ショップを足してもボスの強さは元のまま
  if(depth===4&&(co.id!=='overworld'||D.courseFinalLayer(co.id)!==4||kind!=='boss'))return Promise.reject(new Error('第4層はボス戦のみ'));
  const abyss=kind==='abyss',pair=abyss&&C.abyssAccepted?.(run)&&C.abyssPair?.(run);
  if(abyss&&(lab||depth<2||depth>3||!Array.isArray(pair)||pair.length!==2||pair[0].id===pair[1].id||pair.some(q=>!q?.pats?.length||!q.id)))return Promise.reject(new Error('異界の深淵の戦闘記録が見つからない'));
  const rift = o.node.type === 'rift',riftElite=rift&&!lab&&run.st?.riftAccepted&&C.riftEnemy?.(run); if (rift) o = {...o, P: C.riftPower(o.P,run)};
  CO=DEFAULT_CO;RO=DEFAULT_RO; set = o.set; clearInput();
  B = {o, run, co, kind, row, P: o.P, m: arena(R, abyss||riftElite?'elite':kind), hpB: {}, t: 0, state: 'intro', st: 0, en: [], eb: [], balls: [], bombs: [], hz: [], fx: [], txt: [], coins: 0, shake: 0, hit: false, kills: 0, bombK: 0, cb: 0, cbT: 0, cbMax: 0, cbShow: 0, wave: 0, waves: [], bombs_left: o.P.bombs, aim: -Math.PI / 2, q: [], qT: 0, warn: [],
    grw: [], wT: 2.5, amb: [], p: {x: 5.5, y: 14.5, vx: 0, vy: 0, face: -1, inv: 1, hurt: 0, shield: o.P.shield, orbBarrier:!!o.P.ionPower, lean: 0, cast: 0}, hp: run.hp, hard, stop: 0, slowT: 0, later: [], glare: null, gl: {}};
  // Only actual finalized enemy deaths and actual HP damage count. Carry within this adventure.
  B.recordKills=0;B.recordStreak=Math.max(0,Math.floor(Number.isFinite(run.characterRecordStreak)?run.characterRecordStreak:0));B.recordStreakPeak=B.recordStreak;
  B.combatRng=Number.isInteger(o.combatSeed)?C.rng(o.combatSeed):null;
  B.ambientRng=C.rng(C.hash(o.seed,"ambient"));
  if(abyss){B.abyss=true;B.abyssPair=pair;B.abyssEnemies=[null,null];B.abyssDefeated=0;B.abyssTurn=0;B.abyssAttackAt=0;B.abyssStartAt=-99;B.abyssFissureAt=4.0;}
  B.lab=lab;B.labUnlimitedBombs=!!lab?.unlimitedBombs;
  if(lab?.open)B.m=Array.from({length:RO},(_,y)=>Array.from({length:CO},(_,x)=>x===0||y===0||x===CO-1||y===RO-1?WALL:FLOOR));
  B.asc = C.ascFactors(run); B.apex=!!(!abyss&&!riftElite&&hard&&co.id==='overworld'&&typeof C.ascPts==='function'&&C.ascPts(run.ascension)>=30); B.rift = rift; B.riftElite=riftElite||null; B.riftTrial = rift ? C.riftTrial(run) : null; B.prismRank=C.prismRank(run); B.weaponStats = {}; B.slots = run.balls.map((x, i) => ({s: {...C.spec(x, o.P), stat: C.ballStat(x,i)}, ready: true, cd: 0, i})); for (const q of B.slots) C.recordDamage(B.weaponStats, q.s.stat); if (o.P.bombs) C.recordDamage(B.weaponStats, C.bombStat(o.P.bombT)); B.small = Array.from({length: o.P.small}, () => ({s: {stat: C.otherStat('moon', '月の小玉', 'b_moon'), img: 'b_moon', col: '#ffe9c8', dmg: 4 * o.P.atk*(!!o.P.ionPower?2:1), spd: 7.6 * o.P.bspd*(!!o.P.ionPower?1.5:1), crit: o.P.crit, r: .13*(!!o.P.ionPower?1.6:1), bounce: Math.max(4, o.P.bounce - 2), burn: 0, ice: 0, freeze: 0, chain: 0, split: 0, boom: 0, poison: 0, grow: 0, home: 0, evo: null}, ready: true, cd: 0, i: -1, small: true}));
  const swarmKind=abyss&&pair.every(q=>q.riftElite)?'abyss':riftElite?'rift':null;
  if(swarmKind&&!lab){
    const plan=C.riftSwarmPlan?.(run,abyss?C.abyssEncounter(run):C.riftEncounter(run),swarmKind)||[];
    if(plan.length)B.riftSwarm={kind:swarmKind,plan,next:0,at:1.65,cap:D.RIFT_SWARM_RULES[swarmKind].cap,spawned:0,killed:0};
  }
  B.terrain = TERRAIN_COURSES.has(co.id);
  const li = Math.min(2,depth - 1), L = {...D.LAYERS[li], ...(li && D.DEEP[co.id] ? D.DEEP[co.id][li - 1] : {})}; B.L = L; B.li = li; B.depth=depth; B.terrainTint=L.wall?.replace(/,[.\d]+\)$/,li===2?',.19)':',.13)'); B.T = TUNE_K && D.TUNES && D.TUNES[TUNE_K] ? D.TUNES[TUNE_K].L[li] || null : null; /* 開発用の調整案（?debug&tune=） */ if (B.T) { const tk = D.TUNES[TUNE_K], ck = tk.co && tk.co[co.id] && !(tk.co[co.id].from2 && li < 1) ? tk.co[co.id] : {} /* from2: 2層から */, cs = 1 + .03 * ((co.combatLv || co.lv || 1) - 1); B.T = {...B.T}; for (const k of ['eHp', 'cdAll', 'cd']) if (ck[k]) B.T[k] = (B.T[k] || 1) * ck[k]; if (ck.cdAll) B.T.cdBig = (B.T.cdBig || 1) * ck.cdAll; /* エリートとボスも、コースの順に */ if (ck.bigHp) B.T.bigHp = (B.T.bigHp || 1) * ck.bigHp; if (ck.ebs) B.T.ebs = ck.ebs; for (const k of ['cnt', 'sk2', 'sk3', 'gim2']) if (ck[k]) B.T[k] = ck[k]; if (ck.waveF && B.T.wave) B.T.wave = {...B.T.wave, f: (B.T.wave.f || 1) * ck.waveF}; /* コースごと: エリートとボスのHP・すべての敵の弾の速さ・ボスの波の回数 */ if (li >= 1 && tk.co) for (const k of ['spd', 'rng', 'cd']) B.T[k] = (B.T[k] || 1) * cs; } /* コースごとの上乗せと、うしろのコースほど攻撃を広く速く */ const sc = co.hp * L.hp * (1 + .15 * row) * (hard ? hard.hp : 1) * o.P.ehp * (B.T && B.T.eHp || 1); B.dmg = co.dmg * L.dmg * (1 + .05 * row) * (hard ? hard.dmg : 1) * (B.T && B.T.eDmg || 1); if (o.P.thorn) B.hp = Math.min(o.P.maxHp, Math.max(1, B.hp - o.P.thorn)); /* 呪いの子は負の値で回復 */
  if(riftElite){B.waves=[[{big:riftElite,img:riftElite.img}]];}
  else if (kind === 'battle' && co.strictDepth){
    // 外界は各層の生態・法則が違う。全員を一度ずつ混ぜた袋から抽選し、上の層の個体は出さない。
    const legal=(D.EXTRA[co.id]||[]).filter(q=>q.layer===li+1).map(q=>'x:'+q.id);
    if(li===0)legal.unshift('shot','rush');
    const total=row===0?Math.max(2,Math.round(Math.max(5,hard?7:5,li===2?6:0)*(o.P.swarm||1))):Math.round((5.6+row*1.5+R()*1.8)*(hard?hard.count:1)*(o.P.swarm||1)*(B.T?.cnt||1)*(LK?LK.cnt[li]:1));
    const mult=li?1:.94, count=Math.max(4,Math.round(total*mult)), per=(row<2?6:7)+(hard?2:0);
    // 敵の総数も袋一巡の頻度も変えず、同系統ばかりの波を避ける。
    // 広い床攻撃、遠距離、支援、近接を混ぜ、倒す順番を考える余地を作る。
    const families=new Map((D.EXTRA[co.id]||[]).map(q=>['x:'+q.id,D.FAM[q.role]||'近接']));
    families.set('shot','狙い');families.set('rush','近接');
    let bag=[];
    function draw(used){
      if(!bag.length){bag=legal.slice();for(let i=bag.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}}
      if(li===0)return bag.pop(); // 最初の層は従来の抽選そのまま。
      let idx=bag.length-1,best=Infinity;
      for(let i=bag.length-1;i>=0;i--){const n=used.get(families.get(bag[i]))||0;if(n<best){best=n;idx=i;if(!n)break;}}
      const key=bag.splice(idx,1)[0],family=families.get(key);used.set(family,(used.get(family)||0)+1);return key;
    }
    for(let left=count;left>0;){const n=Math.min(per,left),used=new Map();B.waves.push(Array.from({length:n},()=>draw(used)));left-=n;}
  } else if (kind === 'battle'){
    const total = Math.round((5.6 + row * 1.5 + R() * 1.8) * (hard ? hard.count : 1) * (o.P.swarm || 1) * (B.T && B.T.cnt || 1) * (LK ? LK.cnt[li] : 1)) /* 開発用の案: コースごとの敵の数 */ /* 長期戦: 数を少し増やす */, per = (row < 2 ? 6 : 7) + (hard ? 2 : 0); let left = total; // 数は前の約1.6倍、1体ずつは弱く
    while (left > 0){ const n = Math.min(per, left), f = R() < .5 ? 1 : 0; B.waves.push(Array.from({length: n}, (_, i) => { const x = R(), ex = (D.EXTRA[co.id] || []).filter(q => q.layer <= li + 1).map(q => 'x:' + q.id), cur = (D.EXTRA[co.id] || []).filter(q => q.layer === li + 1).map(q => 'x:' + q.id); const pool = x < .3 && cur.length ? cur : ex, mix = li === 0 ? (row >= 2 ? .3 : 0) : (B.T && B.T.mix || .62); return ex.length && x < mix ? pool[Math.floor(R() * pool.length)] : (i + f) % 2 ? 'rush' : 'shot'; /* 1層目は3マス目から少しだけ */ /* その層の敵を多めに。いろいろな動きが混ざる */ })); /* 深い層ほど敵の種類が増える */ left -= n; }
    if (B.T && B.T.combo && li >= 1) { const exs = (D.EXTRA[co.id] || []).filter(q => q.layer <= li + 1 && D.FAM[q.role]), fam = k => { const q = typeof k === 'string' && k.startsWith('x:') && exs.find(q => 'x:' + q.id === k); return q ? D.FAM[q.role] : null; }; /* 開発用: 1つの波に、系統のちがう攻撃を混ぜる */
      for (const w of B.waves) { const have = new Set(w.map(fam).filter(Boolean)); for (let i = 0; i < w.length && have.size < B.T.combo; i++) if (w[i] === 'rush' || w[i] === 'shot') { const c = exs.filter(q => !have.has(D.FAM[q.role])); if (!c.length) break; const q = c[Math.floor(R() * c.length)]; w[i] = 'x:' + q.id; have.add(D.FAM[q.role]); } } }
    if (li >= 1 && row > 0) { if (!o.P.huntedI && R() < .4) B.waves[B.waves.length - 1].push('thief'); if (R() < .35) B.waves[0].push('glutton'); } /* 盗っ人と食いしんぼうは2層目から */
    if (row === 0) B.waves = [[...Array.from({length:Math.max(2,Math.ceil((hard?7:5)*(o.P.swarm||1)))},(_,i)=>i%2?'rush':'shot'), ...(D.EXTRA[co.id] || []).filter(q => q.layer === li + 1).map(q => 'x:' + q.id).sort(() => R() - .5).slice(0, li === 0 ? 0 : 2)]]; /* 最初の戦闘は、その層の新しい敵を2種だけ（1層目は出さない） */
  } else if (abyss){B.waves=[pair.map((q,i)=>({big:q,img:q.img||'el_'+q.id,abyssIndex:i}))];}
  else if (kind === 'elite') { const pool = D.elitePool(co.id,li+1), pk = pool[o.big >= 0 ? o.big % pool.length : Math.floor(R() * pool.length)]; B.waves = [[{big: pk, img: pk.img || null}]]; }
  else { const br = C.rng(C.hash(run.seed,run.node||'n','rare-final-boss',li)); const selected = D.pickBoss(co.id,depth,R(),br(),o.big,!!run.hard), bb=o.bossKey?D.bossPool(co.id,depth,!!run.hard).find(b=>b.img===o.bossKey):selected;if(!bb)return Promise.reject(new Error("再挑戦のボスが見つからない"));if(o.onBossSelected&&o.onBossSelected(bb.img)===false)return Promise.reject(new Error("再挑戦の記録を保存できない")); B.bossKey=bb.img;
    if(co.id==='overworld'&&depth===4&&run.hard&&bb.id==='ow_final_threat'&&bb.arenaImg){
      B.whiteArena=bb.arenaImg;
      // Only the marked boundary is solid, never the illustration's silhouette.
      // The complete two-row apron in front of the nucleus stays unobstructed.
      for(let y=1;y<WHITE_GROW_MIN;y++)for(let x=1;x<CO-1;x++)B.m[y][x]=y<WHITE_EDGE?WALL:FLOOR;
    }
    // この二段階戦は通常オーバーワールド第4層の登録済みボスにだけ許可。
    if(co.id==='overworld'&&depth===4&&!run.hard&&bb.phase2?.img&&bb.phase2.pats?.length){
      const q=bb.phase2;B.phase2Def={...bb,...q,id:bb.id,name:bb.name,phase2:undefined};if(Object.hasOwn(q,'gim')&&!Object.hasOwn(q,'gims'))B.phase2Def.gims=undefined;
      B.phaseIndex=lab?.phase===2?2:1;
    }
    B.waves=[[B.phaseIndex===2?{big:B.phase2Def,img:B.phase2Def.img,boss:true,phase2:true}:{big:bb,img:bb.img,boss:true}]]; if(bb.rareBoss){B.rareBoss=bb.id;B.rareBgm=bb.bgm;if(window.RAREBGM&&MUS.on)RAREBGM.prime(bb.bgm,{decodeNow:true});} } // 2・3層のボスは絵が届くまで、今のボスを強くしたもの
  if(!lab) { /* 低確率の強敵（全コース共通）。1回の冒険でそれぞれ1回まで。開発用: run.forceRare で必ず出す */ const rs = run.rareSeen || {}, rr = C.rng(C.hash(run.seed, run.node || 'n', 'rare', li)), want = run.forceRare;
    for (const q of Object.values(D.RARE)) { if (co.independent || rift || (o.node.trialElite && !want) || q.layer !== li + 1 || q.at !== kind) continue; if (want ? want !== q.id : (rs[q.id] || o.big >= 0 || (kind === 'battle' && row === 0) || rr() >= q.p)) continue;
      B.rare = q.id; run.rareSeen = {...rs, [q.id]: 1}; if (q.at === 'elite') B.waves = [[{big: q, img: q.img, rare: q.id}]]; else B.waves = [B.waves[0].filter(x => x !== 'thief' && x !== 'glutton'), [{big: q, img: q.img, rare: q.id}]]; break; } }
  if (kind === 'battle' && B.asc.count > 1) {
    const choices=B.waves.flat().filter(k=>typeof k==='string');
    if(choices.length){const n=Math.max(1,Math.ceil(choices.length*(B.asc.count-1))); for(let i=0;i<n;i++) {const wave=B.waves.find(w=>w.every(k=>typeof k==='string')&&w.length<9);if(wave)wave.push(choices[i%choices.length]);else B.waves.push([choices[i%choices.length]]);} }
  }
  if (rift && !riftElite && B.riftTrial.count > 1) { // 元の波を壊さず、最後に追加の波を1つ足す
    const pool=B.waves.flat().filter(k=>typeof k==='string'&&!['thief','glutton'].includes(k));
    const n=Math.ceil(pool.length*(B.riftTrial.count-1)-1e-8);
    for(let i=0;i<n;i+=7)B.waves.push(Array.from({length:Math.min(7,n-i)},(_,j)=>pool[(i+j)%pool.length]));
  }
  if(lab&&kind==='battle'){
    const enemy=lab.target==='dummy'?'labDummy':(['shot','rush','thief','glutton'].includes(lab.enemy)||(D.EXTRA[co.id]||[]).some(q=>'x:'+q.id===lab.enemy&&q.layer<=li+1)?lab.enemy:'rush');
    B.waves=[Array.from({length:clamp(Number(lab.count)||1,1,6)},()=>enemy)];
  }
  if(co.id==='overworld'&&o.node.type==='battle'&&!lab&&!rift&&!B.rare){
    const a=overworldArena(C.rng(C.hash(o.seed,run.seed,row,depth,'ow-island-v1')));
    B.owIsland=a;B.m=a.m;CO=a.w;RO=a.h;[B.p.x,B.p.y]=a.start;
  }
  // 最終コースの高難度だけ、育成したビルド・回避・防御の価値を少し増す。
  // 初戦と通常難度はそのまま。HPや敵数、予告時間には追加倍率を掛けない。
  if(hard&&li>0){if(co.id==='overworld')B.dmg*=li===2?1.12:1.08;else if(co.id==='mirror')B.dmg*=li===2?1.08:1.05;}
  // 全30pt・外界HARDは最終挑戦専用。実績・防御・回避は無効化せず、
  // 既存の攻撃の重さだけを段階的に上げる（通常の初戦は不変）。
  if(B.apex)B.dmg*=[1.10,1.42,2.50][li];
  if(kind==='battle'&&!rift&&!B.rare&&li>=1&&o.P.hunted)B.waves.push(['thief','thief']); /* 狩られる者: 全コースの通常戦、最初のマスも例外なし */
  B.dmg*=B.asc.damage;
  if (kind === 'elite'||abyss||riftElite) B.dmg *= .72; if (kind === 'boss') B.dmg *= .78 - .025 * ((co.combatLv||co.lv) - 1); /* ボスとエリートの攻撃は控えめに。うしろのコースほど少し弱める */ B.sc = sc * B.asc.hp * (B.riftTrial?.hp || 1); if (run.guard1) { B.guard1 = true; run.guard1 = false; } B.total = B.waves.flat().length; B.brk0 = B.m.flat().filter(v => v === BRK).length; B.amb = ambient(co.id);
  B.hk = D.heroImg(run.char,'',C.ionPower(run)?'power':'normal'); B.mv = D.MOVE[run.char || ''] || D.MOVE['']; const names = [...FX, ...(B.P.bombT==='hole'?['terrain_space_L3','fx_blackhole_lens','fx_blackhole_lens_generated']:[]), 'eb_' + co.id, ...(B.rare === 'maskbook' || B.rare === 'eyemage' ? ['body','cast','big','down'].map(x => D.RARE[B.rare].img + '_' + x).concat(B.rare === 'maskbook' ? ['el_rare_maskbook_book_sheet','fx_page_sheet','fx_letters_sheet'] : ['el_rare_eyemage_eye_sheet','fx_gaze_sheet','fx_eyebeam_sheet']) : []), B.hk, ...['_hurt','_down','_cheer'].map(pose=>D.heroImg(run.char,pose,C.ionPower(run)?'power':'normal')), ...Array.from({length: B.mv.run || 0}, (_, i) => B.hk + '_run' + i), ...(co.mirror ? B.terrain?['mirror_shard']:['mirror_floor2', 'mirror_palace', 'mirror_floorscape', 'mirror_shard'] : []), ...(B.terrain?[]:[co.id + '_floor', ...((D.DEEP_ART[co.id] || []).includes(li + 1) ? [`floor_${co.id}_L${li + 1}`] : []),co.id+'_wall',co.id+'_brk']), `en_${co.id}_shot`, `en_${co.id}_rush`, ...(D.EXTRA[co.id] || []).filter(q => q.layer <= li + 1).map(q => D.exImg(co.id, q)), ...B.slots.map(s => s.s.img), ...(B.slots.some(s => s.s.seed) ? ['b_seed'] : []), ...(B.slots.some(s => s.s.bug) ? ['b_bug'] : []), ...(kind !== 'battle' ? ['node_chest'] : []), 'node_chest', 'b_seed', ...(run.items || []).map(it => C.itemImg(it, run)), 'sp_thief', 'sp_glutton', 'sp_pinata', ...(B.rare ? [D.RARE[B.rare].img, ...Object.values(D.RARE[B.rare].poses || {}), 'fx_forbid_circle_sheet', 'fx_forbid_safe_sheet', 'fx_forbid_orb_sheet', 'fx_forbid_gate_sheet', 'fx_escape_gate_sheet'] : [])];
  // 鏡では？？？戦専用。オーバーワールドでは、通常戦もエリートもボスも常に世界が変形する。
  if (!lab?.open && co.id === 'mirror' && kind === 'boss' && li === 2 && B.waves[0][0]?.img === 'boss_mirror_0') {
    B.morph = {r: C.rng(C.hash(o.seed, 'mirror-morph')), wait: 2.8, phase: 'rest', cycle: 0, removed: 0, grown: 0, skipped: 0, erase: []};
    if(!lab){B.mirrorTrial={stage:0,build:mirrorBuild(),bomb:B.P.bombT?{i:-1,img:D.bombImg(B.P.bombT),col:'#e9b378',els:[B.P.bombT],form:'bomb',boom:true,ice:B.P.bombT==='ice',poison:B.P.bombT==='poison'}:null,morph:B.morph,history:[],casts:[],killed:0,next:0};B.morph=null;B.boss=null;B.total+=9;}
  } else if (!abyss&&!riftElite&&!lab?.open && co.id === 'overworld') {
    // 深い層ほど変化量と頻度が増す。予告の長さは維持し、難易度は安全性を変えない。
    B.morph = {r:C.rng(C.hash(o.seed,'overworld-morph',depth-1)),overworld:true,wait:[1.05,.75,.45][li],phase:'rest',cycle:0,removed:0,grown:0,skipped:0,erase:[],birth:{},cap:[20,22,24][li],eraseW:1.05,growW:1.25};
    B.morph.cap=Math.max(B.owIsland?Math.min(B.morph.cap,Math.floor(B.owIsland.size*.15)):B.morph.cap,innerWalls().length);
  }
  if(co.id==='overworld'&&!B.whiteArena&&!lab)B.owSurface=overworldSurfacePlan(B.m,C.hash(o.seed,run.seed,row,depth,'ow-surface'));
  if(kind!=='battle'&&!B.rareBoss&&!abyss)names.push('attendant_'+co.id);
  if(B.whiteArena)names.push(B.whiteArena);
  names.push(...(D.ENEMY_ATTR_POOL[co.id]||[]).map(k=>D.ENEMY_ATTR[k].img));
  if(co.id==='ruins')names.push('en_ruins_rupturedeye_snap');
  if(B.slots.some(q=>q.s.orbWater))names.push('b_water');if(B.slots.some(q=>q.s.orbBubble))names.push('b_bubble');
  if(co.id==='space')for(const c of chaosSources())for(const k of ['wall','wall2','brk','brk2'])names.push('terrain_'+c+'_'+k);
  if(B.terrain) names.push(`terrain_${co.id}_L${li+1}`, ...(co.id==='overworld'?['wall','wall2','brk','brk2','flow']:['wall','wall2','brk','brk2']).map(k=>`terrain_${co.id}_${k}`));
  if(B.rareBoss==='l3_towerknight')names.push('rare_tower_fracture','rare_iron_card_bash','rare_iron_card_whirl','rare_iron_card_block','rare_iron_card_offering','ar_shield','b_blade');
  if(B.rareBoss==='l3_storykeeper')names.push('rare_story_mask_prospector','rare_story_mask_angler','rare_story_mask_trapper','rare_story_moon','rare_story_gold','rare_story_hook','rare_story_trap');
  if(B.rareBoss==='l3_storykeeper') names.push('en_forest_boar','en_cave_bats','en_glacier_wolf','item_candle');
  if(B.rareBoss==='l3_nighthunter')names.push('rare_night_arcana',...['scythe','whip','cross','water','axe','wand'].map(k=>'rare_night_weapon_'+k).filter(k=>D.ASSET_REVISIONS[k]),...['hover','scythe_wind','scythe_swing','whip','cross','water','hurt','defeat'].map(k=>'rare_night_'+k),...Array.from({length:4},(_,i)=>'rare_night_inbetween_'+i));
  if(B.rareBoss==='l3_towerknight')names.push('omen_twin','omen_blast','omen_focus','omen_recall','omen_parry','omen_rhythm');
  if(B.rareBoss==='l3_exile')names.push('rare_exile_empty','rare_exile_kneel','rare_exile_rise','rare_exile_flame',...['ember','lift','half','stand'].map(k=>'rare_exile_inbetween_'+k),...['roll','cursed','lance','greatlift','greatslam','club','scythe','turret','pan','flint'].map(k=>'rare_exile_'+k).filter(k=>D.ASSET_REVISIONS[k]),...['crouch','sprint','guard','hurt','panchaku_wind','flint_wind'].map(k=>'rare_exile_motion_'+k),...Array.from({length:8},(_,i)=>'rare_exile_pan_frame_'+i),...['front','back'].flatMap(d=>Array.from({length:8},(_,i)=>'rare_exile_pan_'+d+'_'+i)),...['pan','sword','spear','flint','club','cursed','scythe','arrow'].map(k=>'rare_exile_fx_'+k),...['great','lance','scythe','flint','club','cursed'].flatMap(k=>['front','back'].map(d=>'rare_exile_'+k+'_'+d+'_strike')),...Array.from({length:4},(_,i)=>'rare_exile_roll_phase_'+i),'rare_exile_motion_guard_front_idle','rare_exile_motion_guard_back_idle','rare_tower_fracture');
  if(B.rareBoss==='l3_towerknight')names.push('rare_knight_fall','rare_knight_impact','rare_knight_rise',...Array.from({length:5},(_,i)=>'rare_knight_inbetween_'+i),...['charge','card','windup','slash','sweep','transform','hurt','collapse'].map(k=>'rare_tower_'+k));
  if(B.rareBoss==='l3_storykeeper')names.push('rare_story_walk','rare_story_draw','rare_story_play','rare_story_cards',...['stride_a','stride_b','reach','raise'].map(k=>'rare_story_inbetween_'+k),...STORY_BEASTS.flatMap(k=>['rare_beast_'+k,'rare_card_'+k]),...['step','aim','snap','cast','scale','moon','hurt','down'].map(k=>'rare_story_motion_'+k));
  if (B.slots.some(s => s.s.form==='virus'||s.s.virusColor)) names.push('b_virus');
  if (B.slots.some(s => s.s.form==='bolt'||s.s.newE18||s.s.newE43||s.s.newE79)&&D.ASSET_REVISIONS.fx_thunder_hammer) names.push('fx_thunder_hammer');
  if(B.slots.some(q=>q.s.eBloomHalo))names.push('bo_flower');
  if(B.slots.some(q=>q.s.newE58))names.push('b_mirror');if(B.slots.some(q=>q.s.newE61))names.push('b_bomb');
  if(B.slots.some(q=>q.s.newE64))names.push('b_virus');if(B.slots.some(q=>q.s.newE67||q.s.rang&&q.s.form!=='ball'))names.push('b_rang');if(B.slots.some(q=>q.s.newE68))names.push('b_tornado');if(B.slots.some(q=>q.s.newE71))names.push('b_blade');
  // 追加演出が通信エラーでも通常の戦闘素材だけで開始できる。
  const signatureNames=[...signatureAssets(B.slots),...G4_FLAGS.flatMap((k,i)=>B.slots.some(q=>q.s[k])&&D.ASSET_REVISIONS?.['evo_'+(34+i)]?['evo_'+(34+i)]:[])];if(signatureNames.length)load(signatureNames).catch(()=>{});
  if(B.slots.some(q=>q.s.form==='egg'||q.s.orbEgg))names.push('b_egg');
  if(B.slots.some(q=>q.s.timeCocoon))names.push('evo_25');
  if (B.P.ionPower||B.slots.some(s => s.s.barrier)) names.push('fx_barrier_active', 'fx_barrier_break');
  if(B.riftSwarm)names.push(...new Set(B.riftSwarm.plan.map(q=>q.img)));
  if(B.P.bombT)names.push(D.bombImg(B.P.bombT));
  if (B.P.bombT === 'meteor_legend') names.push('fx_meteor_fall','fx_meteor_impact');
  const big = typeof B.waves[0][0] === 'object' && B.waves[0][0].big; if(abyss){for(const q of B.waves[0])names.push(q.img);B.title='異界の深淵';} else if (big) { B.waves[0][0].img = B.waves[0][0].img || 'el_' + big.id; names.push(B.waves[0][0].img);if(B.phase2Def)names.push(B.phase2Def.img,B.bossKey); B.title = big.name; }
  const me = B,ns=battleNameScript(B.title),fontWait=ns.system&&document.fonts?.load?document.fonts.load('40px '+(ns.system==='outer'?'OutsideScript':ns.system==='mirror'?'MirrorNevra':'Nevra'),ns.glyph).catch(()=>{}):Promise.resolve(); return Promise.all([load(names),fontWait]).then(() => { if (B !== me) return; B.ready = true; if (B.title&&!B.rareBoss&&!B.rare) se(B.kind === 'boss' ? 'boss' : 'elite'); if (B.rare && D.RARE[B.rare].at === 'elite') { B.rareBgm = D.RARE[B.rare].bgm; if (window.RAREBGM && window.MUS && MUS.on) RAREBGM.prime(B.rareBgm,{decodeNow:true}); }
    if((B.rareBoss||B.rare&&D.RARE[B.rare].at==='elite')&&window.RAREBGM&&window.MUS&&MUS.on){MUS.stop?.();window.ADAPT?.stop?.();} document.body.classList.add('inbattle'); layout(); if(!B.mirrorTrial)spawnWave(); hud(); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); });
}
function spawnWave(){
  const w = B.waves[B.wave++]; if (!w) return;
  const abyssSpots=B.abyss?abyssSpawnSpots():null;
  let labI=0;for (const s of w){ let [x, y] = typeof s === 'object' ? nearestFloor(5.5, 4.5, .5) : B.owIsland?owSpawnSpot():freeSpot(5.5, 10);
    if(abyssSpots&&Number.isInteger(s?.abyssIndex))[x,y]=abyssSpots[s.abyssIndex];
    if(B.whiteArena&&s?.big?.id==='ow_final_threat'){x=WHITE_CORE.x;y=WHITE_CORE.y;}
    if(s==='labDummy'&&B.lab){const i=labI++;[x,y]=nearestFloor(2+(w.length===1?3.5:i*7/(w.length-1)),6.5+(i%2)*1.8,.33);}
    if (s && s.rare === 'wanderer') { /* 登場演出。ねらいの線の上には出さない（自動で撃っていても、うっかり当てない） */ let best = null; for (let i = 0; i < 40; i++) { const q = freeSpot(4.2, RO - 4), da = Math.abs(Math.atan2(Math.sin(Math.atan2(q[1] - B.p.y, q[0] - B.p.x) - B.aim), Math.cos(Math.atan2(q[1] - B.p.y, q[0] - B.p.x) - B.aim))); if (da > .9) { best = q; break; } } if (best) [x, y] = best; B.omen = B.t; B.title = s.big.name; B.eb = []; B.rareEntry=rareEntryPrepare(s,x,y);B.state='rareIntro';B.st=0;clearInput();se('dark'); B.txt.push({x: CO / 2, y: 3, t: 0, v: '…禁じられた詠唱が聞こえる', w: 1}); if(window.RAREBGM&&window.MUS?.on){RAREBGM.prime(s.big.bgm,{decodeNow:true});MUS.stop?.();window.ADAPT?.stop?.();} B.rareBgm = s.big.bgm; B.warn.push({x, y, t: 0, s}); continue; }
    if(s?.big?.rareBoss||s?.rare){B.rareEntry=rareEntryPrepare(s,x,y);}
    B.warn.push({x, y, t: 0, s}); }
}
function rareEntryPrepare(s,x,y){
  const id=s.rare||s.big.id,q={id,img:s.img,x,y};
  if(id==='l3_nighthunter'){
    const sprites=[`en_${B.co.id}_shot`,`en_${B.co.id}_rush`,...(D.EXTRA[B.co.id]||[]).filter(a=>a.layer<=B.li+1).map(a=>D.exImg(B.co.id,a)).slice(0,4)];
    const cells=floorSpots(.28),extra=cells.map(([a,b],i)=>[a+(i%2?.36:-.36),b+(i%3?.36:-.36)]).filter(([a,b])=>bodyClear(a,b,.22));
    q.crowd=[...cells,...extra.slice(0,Math.max(0,156-cells.length))].sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(([xx,yy],i)=>({x:xx,y:yy,img:sprites[i%sprites.length]}));
  }
  if(id==='l3_storykeeper')q.approach=nearestFloor(x,Math.max(1.5,y-3.4),.46);
  if(id==='l3_exile'){
    const pts=[[x,y]];
    for(const [gx,gy] of [[2.5,9.5],[8.5,10.5]]){
      const legal=floorSpots(.5).filter(a=>pts.every(b=>hyp(a[0]-b[0],a[1]-b[1])>2.6)&&hyp(a[0]-B.p.x,a[1]-B.p.y)>2);
      if(!legal.length)throw Error('器の位置がありません');
      pts.push(legal.sort((a,b)=>hyp(a[0]-gx,a[1]-gy)-hyp(b[0]-gx,b[1]-gy))[0]);
    }
    B.exileVessels={pts,index:0};
  }
  return q;
}
function rareEntrySounds(){
  const q=B.rareEntry;if(!q||set.sound===false)return;
  const progress=clamp(B.st/rareEntryAnimT(),0,1),prev=q.soundProgress||0;
  const events={
    l3_exile:[[.10,'vanish'],[.50,'appear'],[.90,'appear']],
    l3_towerknight:[[.12,'click'],[.19,'click'],[.26,'click'],[.33,'click'],[.61,'sp_go'],[.90,'appear']],
    l3_nighthunter:[[.26,'dark'],[.62,'bomb'],[.89,'appear']],
    l3_storykeeper:[[.11,'dark'],[.54,'appear'],[.76,'reveal'],[.91,'appear']],
    maskbook:[[.32,'reveal'],[.83,'appear']],eyemage:[[.17,'appear'],[.84,'elite']],wanderer:[[.57,'appear']]
  }[q.id]||[];
  const hits=events.filter(([t])=>t>prev&&t<=progress);if(hits.length){for(const [,key] of progress-prev>.15?hits.slice(-1):hits)se(key);}
  q.soundProgress=progress;
}
function rareEntryFinish(){
  const q=B.rareEntry;if(!q)return;
  const w=B.warn.find(w=>w.s?.img===q.img&&w.x===q.x&&w.y===q.y);
  B.rareEntry=null;
  if(w){B.warn=B.warn.filter(a=>a!==w);const e=addEnemy(w.s,w.x,w.y,w.mi);e.born=.2;if(q.id==='l3_exile')exileStage(e,0);if(q.id==='l3_storykeeper')storySummon(e,STORY_BEASTS);hud();}
}
// Additional ordinary enemies are a bounded, staggered encounter roster, not a farm.
function riftEliteAlive(){return B.en.some(e=>!e.dead&&e.big?.riftElite)||B.warn.some(w=>!w.dead&&w.s?.big?.riftElite);}
function riftSwarmStep(){
  const h=B.riftSwarm;if(!h||h.cancelled||B.t<h.at||h.next>=h.plan.length)return;
  if(!riftEliteAlive()){riftSwarmCancel();return;}
  const mobs=B.en.filter(e=>e.riftMob&&!e.dead).length+B.warn.filter(w=>!w.dead&&w.s?.riftMob).length;
  if(mobs>=h.cap){h.at=B.t+.35;return;}
  // Never drop a creature on the player or one already announced on the floor.
  const p=B.p,spots=floorSpots(.34).filter(([x,y])=>hyp(x-p.x,y-p.y)>3.25&&!B.en.some(e=>!e.dead&&hyp(x-e.x,y-e.y)<1.10)&&!B.warn.some(w=>!w.dead&&hyp(x-w.x,y-w.y)<1.10)&&!B.hz.some(z=>!z.mine&&!z.dead&&hyp(x-z.x,y-z.y)<z.r+.35));
  if(!spots.length){h.at=B.t+.4;return;}
  const q=h.plan[h.next++],[x,y]=spots[Math.floor(battleRandom()*spots.length)];
  B.warn.push({s:{riftMob:q},x,y,t:0,mi:true});B.total++;h.at=B.t+(h.next<h.cap?(B.hard?.55:.68):(B.hard?1.15:1.65));
}
function riftSwarmCancel(){
  const h=B.riftSwarm;if(!h||h.cancelled)return;
  h.cancelled=true;h.next=h.plan.length;
  const n=B.warn.filter(w=>w.s?.riftMob).length;
  B.warn=B.warn.filter(w=>!w.s?.riftMob);B.total=Math.max(0,B.total-n);
}
// Two genuinely separated floor centers, not duplicate nearestFloor fallbacks.
function abyssSpawnSpots(){
  const spots=floorSpots(.5).filter(([x,y])=>hyp(x-B.p.x,y-B.p.y)>5);
  const all=spots.length>=2?spots:floorSpots(.5),left=all.slice().sort((a,b)=>hyp(a[0]-3.5,a[1]-4.5)-hyp(b[0]-3.5,b[1]-4.5))[0];
  const right=all.filter(q=>hyp(q[0]-left[0],q[1]-left[1])>=3).sort((a,b)=>hyp(a[0]-7.5,a[1]-4.5)-hyp(b[0]-7.5,b[1]-4.5))[0]||all.slice().sort((a,b)=>hyp(b[0]-left[0],b[1]-left[1])-hyp(a[0]-left[0],a[1]-left[1]))[0];
  return [left,right];
}
/* 3層目のエリートは、ギミックをもう1つ持つ。組み合わせは毎回くじで、相性の悪いもの（分裂と再生など）は避ける */
const GIM_NG = {split: ['regen', 'phase'], regen: ['split'], phase: ['split', 'guard'], guard: ['phase']};
function gims2(b, boss){ if(b.gims)return [...b.gims]; const a = [b.gim]; if (boss || ((B.run && B.run.layer) || 1) < (B.T && B.T.gim2 ? 2 : 3)) return a; /* うしろのコースは2層から ギミック2つ */ if(b.gim2)return [b.gim,b.gim2]; const ks = Object.keys(D.GIM).filter(k => k !== b.gim && !(GIM_NG[b.gim] || []).includes(k)); a.push(ks[Math.floor(battleRandom() * ks.length)]); return a; }
// 通常戦の深い層は、敵の攻撃力を上げずに一撃で倒れにくくする。
// 異界・ボス・手下はそれぞれ専用の調整を持つため、この倍率を重ねない。
const DEPTH_MOB_HP=Object.freeze({
  forest:[1,1.65,2.2],cave:[1,1.65,2.2],desert:[1,1.8,2.4],glacier:[1,1.5,1.75],
  volcano:[1,1.75,2.3],ruins:[1,1.8,2.35],space:[1,1.3,1.5],mirror:[1,1.35,1.5],overworld:[1,1.35,1.65]
});
// Recovery: exact historical role coefficients were not retained; attenuate
// only the extra HP of already durable enemies and the small/splitting roles.
const DEPTH_ROLE_WEIGHT=Object.freeze({swarm:.65,tank:.65,shield:.75,split:.75,bomber:.70});
function depthEnemyBalance(e,s,minion){
  if(B.rift||B.riftElite||B.abyss||B.lab||minion||e.minion||e.riftMob||e.child||e.mini||e.pin||e.eyeOf||e.labDummy||e.thief||e.glut||s?.clone||s?.rare||s?.boss||e.big?.rareBoss)return;
  if(e.big){
    if(B.kind!=='elite'||e.boss)return;
    const hp=(['forest','cave'].includes(B.co.id)?[1.15,1.3,1.4]:[1,1.1,1.2])[B.li];
    e.hp*=hp;
    if(hp>1)e.cd*=.95; // only the first attack, not the cycle or tells
    return;
  }
  if(B.kind!=='battle'||B.depth<2||B.depth>3)return;
  const hp=DEPTH_MOB_HP[B.co.id]?.[B.li]||1;
  const role=e.role||(e.heavy||e.brute?'tank':null);
  e.hp*=1+(hp-1)*(DEPTH_ROLE_WEIGHT[role]??1);
}
function addEnemy(s, x, y, minion){
  const co = B.co, e = {id: ++uid, x, y, vx: 0, vy: 0, face: 1, t: rnd(1), born: 0, cd: rnd(.8, 2), goal: null, gT: 0, burn: 0, burnT: 0, poi: 0, poiD: 0, poiT: 0, slow: 0, slowK: 0, frz: 0, hit: 0, hc: new Map(), kx: 0, ky: 0, act: null, pi: 0, lean: 0, minion};
  if(s?.mirrorClone){
    const base=[180,125,95][s.stage]*B.sc;
    Object.assign(e,{mirrorClone:true,mirrorIndex:s.index,mirrorSlot:s.index,k:'shot',d:{pat:'single',cd:2.5,spd:1.4},img:B.hk,r:.40,br:.34,h:1.62,hp:base,spd:1.45,touch:3,minion:true,cd:1.25+s.index*.25});
  }else if(s?.riftMob){
    const q=s.riftMob,shot=q.role==='shot',hardAbyss=B.hard&&B.abyss,
      base=(shot?28:39)*B.sc*(B.depth===1?.78:1)*(hardAbyss?(B.depth===2?(shot?1.3:1.55):(shot?1.1:1.2)):1);
    Object.assign(e,{riftMob:q,k:shot?'shot':'rush',d:{pat:shot?'single':'chase',cd:3.3,spd:1.15},img:q.img,r:shot?.34:.40,br:.32,h:shot?1.28:1.48,hp:base,spd:shot?1.15:1.62,touch:shot?5:7,minion:true,cd:rnd(1.45,3.1)});
    B.riftSwarm.spawned++;
  }else if (typeof s === 'object'){
    const b = s.big, boss = !!s.boss; Object.assign(e, {big: b, boss, img: s.img, r: boss ? .72 : .52, br: .46, h: boss ? 2.75 : 2.15, hp: (boss ? 1400*(b.hp||1) : 780 * b.hp) * B.sc, /* 柱・くす玉・ブレイクで当たりが増えたぶん、HPを上げた（2026-12-26） */ spd: boss ? 1.15 : 1.4, cd: 1.6, touch: boss ? 13 : 11, gim: b.gim, gims: b.gim ? (b.riftElite?[b.gim]:gims2(b,boss)) : null, sp: b.sp, spN: 0});
    if(B.riftElite&&B.depth===1&&b.riftElite)e.hp*=.70; // first-layer rift only; later layers unchanged
    if(B.abyss&&Number.isInteger(s.abyssIndex)){e.abyssIndex=s.abyssIndex;e.hp*=B.hard?D.ABYSS_RULES.hpHard:D.ABYSS_RULES.hpNormal;if(B.riftSwarm&&B.hard)e.hp*=B.depth===2?2.25:1.10; /* Hard L2 only: median ~45s in the real-engine four-seed benchmark. */e.cd=1.6+s.abyssIndex*1.8;e.gims=e.gims?.filter(k=>!['split','regen'].includes(k))||null;e.gim=e.gims?.[0]||null;}
    if (B.P.wrath) { e.rage = true; e.spd *= 1.3; e.hp*=1.2; } if (B.P.wrathI) e.hp *= .88; /* 怒りの残り火 */ if (B.P.maskGood && !boss) e.gOff = 1e9; /* 白い仮面 */ if (b.course) e.h = 2.35; /* コースのエリートは、雑魚の絵を大きくして光らせる */ if (b.gim && !s.clone) later(1.4, () => { if (B && !e.dead && B.txt.length < 40) B.txt.push({x: e.x, y: e.y - e.h - .3, t: 0, v: e.gims.map(k => D.GIM[k].name).join('＋'), w: 1, col: D.GIM[e.gims[0]].col}); });
  } else {
    if (typeof s === 'string' && s.startsWith('x:')) { const q = D.EXTRA[co.id].find(v => v.id === s.slice(2)), r = q.role, L3 = q.layer === 3, base = {k: 'rush', d: {...co.rush, pat: 'chase'}, img: D.exImg(co.id, q), r: .44, br: .34, h: 1.75, hp: 22 * B.sc, spd: co.rush.spd, touch: 10, role: r, xq: q};
      Object.assign(e, base, r === 'shot' ? {k: 'shot', d: {...co.shot, pat: L3 ? 'burst' : co.shot.pat === 'single' ? 'fan' : co.shot.pat, cd: co.shot.cd * .95}, hp: (L3 ? 30 : 22) * B.sc, spd: 1.2} // 撃つ
        : r === 'rush' ? {d: {...co.rush, pat: L3 ? 'chase' : 'dash'}, hp: (L3 ? 30 : 24) * B.sc, spd: co.rush.spd * (L3 ? 1.3 : 1.05), touch: L3 ? 12 : 10} // 突っこむ
        : r === 'swarm' ? {r: .3, br: .25, h: 1.15, hp: (L3 ? 9 : 7) * B.sc, spd: co.rush.spd * 1.35, touch: 6} // 群れ
        : r === 'tank' ? {r: .56, br: .44, h: 2.15, hp: (L3 ? 70 : 55) * B.sc, spd: co.rush.spd * .62, touch: 13, heavy: true} // かたい大型
        : r === 'split' ? {hp: 24 * B.sc, h: 1.55, spd: co.rush.spd * .9} // 分裂
        : r === 'trap' ? {k: 'shot', d: {...co.shot, pat: 'trap', cd: 3.1}, hp: 32 * B.sc, spd: 1.05} // 罠
        : r === 'shield' ? {hp: 34 * B.sc, h: 1.85, r: .48, spd: co.rush.spd * .75, shieldF: true, touch: 11} // 盾持ち
        : r === 'fly' ? {hp: 20 * B.sc, spd: co.rush.spd * .8, fly: true, touch: 9}
        : D.ROLES[r] ? {nr: r, hp: [16, 24, 34][q.layer - 1] * B.sc * (['aura', 'summon'].includes(r) ? 1.3 : r === 'bomber' ? .7 : 1), spd: co.rush.spd * ({lancer: .8, feint: .85, bomber: 1.25, burrow: 1, orbit: 1, kite: 1.05}[r] || .75), touch: r === 'bomber' ? 0 : 9, cd: rnd(1.2, 2.4), oa: rnd(TAU), tint: q.tmp ? q.id : null} /* 新しい動き（ROLES） */ : {});
      if (minion === 'child') { e.h *= .7; e.r *= .75; e.br *= .75; e.hp *= .4; e.child = true; }
    }
    else if (s === 'labDummy' && B.lab) { Object.assign(e,{labDummy:true,k:'rush',d:{...co.rush,pat:'chase'},img:'sp_pinata',r:.42,br:.33,h:1.5,hp:clamp(Number(B.lab.hp)||5000,100,1e9),spd:0,touch:0}); }
    else if (s === 'pinata') { Object.assign(e, {k: 'rush', pin: true, d: {...co.rush, pat: 'chase'}, img: 'sp_pinata', r: .34, br: .28, h: 1.05, hp: 10 * B.sc, spd: 0, touch: 0, minion: true}); } // くす玉: 動かず攻撃しない。倒すと小玉になってボスへ
    else if (s === 'thief') { Object.assign(e, {k: 'rush', thief: true, d: {...co.rush, pat: 'chase'}, img: 'sp_thief', r: .38, br: .3, h: 1.45, hp: 18 * B.sc, spd: co.rush.spd * 1.5, touch: 0}); } // 盗っ人: さわるとお金を盗んで逃げる
    else if (s === 'glutton') { Object.assign(e, {k: 'rush', glut: true, d: {...co.rush, pat: 'chase'}, img: 'sp_glutton', r: .6, br: .46, h: 2.1, hp: 45 * B.sc, spd: co.rush.spd * .55, touch: 10}); } // 食いしんぼう: 玉を吸いこんで大きくなる
    else if (s === 'heavy') { Object.assign(e, {k: 'rush', heavy: true, d: {...co.rush, pat: co.rush.pat === 'boom' ? 'chase' : co.rush.pat}, img: `en_${co.id}_rush`, r: .5, br: .4, h: 2.0, hp: 50 * B.sc, spd: co.rush.spd * .78, touch: 12}); } // 大きな突撃役（2層から。仮）
    else if (s === 'dark') { Object.assign(e, {k: 'shot', dark: true, d: {...co.shot, pat: 'burst', cd: co.shot.cd * 1.1}, img: `en_${co.id}_shot`, r: .44, br: .34, h: 1.78, hp: 38 * B.sc, spd: 1.3, touch: 10}); } // 3層の撃つ役（仮）
    else if (s === 'fiend') { Object.assign(e, {k: 'rush', dark: true, d: {...co.rush, pat: 'warp'}, img: `en_${co.id}_rush`, r: .44, br: .34, h: 1.78, hp: 42 * B.sc, spd: co.rush.spd * 1.15, touch: 11}); } // 3層の突撃役（仮）
    else if (s === 'brute') { Object.assign(e, {k: 'shot', brute: true, d: {...co.shot, pat: 'fan', cd: co.shot.cd * 1.3}, img: `en_${co.id}_shot`, r: .52, br: .4, h: 2.05, hp: 55 * B.sc, spd: .85, touch: 11}); } // 大きな手下（3層から。絵が届くまでの仮）
    else if (s === 'mini') { Object.assign(e, {k: 'rush', mini: true, d: {...co.rush, pat: 'chase'}, img: `en_${co.id}_rush`, r: .32, br: .26, h: 1.12, hp: 8 * B.sc, spd: co.rush.spd * 1.3, touch: 6}); } // 子分: 小さく速く、すぐ倒れる
    else { const d = co[s], shot = s === 'shot'; Object.assign(e, {k: s, d, img: `en_${co.id}_${s}`, r: .42, br: .33, h: 1.6, hp: (shot ? 16 : 20) * B.sc * (minion ? .6 : 1), spd: shot ? 1.15 : d.spd, touch: 8}); }
  }
  if(co.strictDepth && minion && !e.big && !e.xq && !e.pin && !e.thief && !e.glut && B.li>0){
    // 孵化・召喚もその層の姿。攻撃は弱い普通の子分の挙動を維持する。
    const ps=D.EXTRA[co.id].filter(q=>q.layer===B.li+1), q=ps[Math.floor(rnd(ps.length))];
    e.img=D.exImg(co.id,q);
  }
  if (B.T && B.T.skill && !e.labDummy && !e.big && !e.thief && !e.glut && !e.pin && !minion) mobSkill(e); /* 雑魚のスキル（開発用の案） */
  if(e.big&&B.P.hexEliteHp)e.hp*=B.P.hexEliteHp; if (B.T && e.big && B.T.bigHp) e.hp *= B.T.bigHp; /* 2・3層のエリートとボスを強く（開発用の案） */
  if(B.P.swarm>1&&!e.big&&!e.pin&&!e.eyeOf)e.hp*=1.2; /* 群れの呪いは頭数だけでなく通常敵のHPも増加 */
  // fast: コースごとの敵の身のこなし（動き・ワープ）
  if (LK && !e.eyeOf && !e.labDummy) e.hp *= LK.hp[B.li]; /* 長期戦: HPを増やす */
  // Lv10解放後も終極だけは育成し切った構築を前提にした固定難度。レベル連動はしない。
  if(B.apex&&B.li===2&&e.big&&!e.rare&&!e.pin)e.hp*=e.boss?2.15:1.45;
  if(B.whiteArena&&e.big?.id==='ow_final_threat'){Object.assign(e,{whiteCore:true,x:WHITE_CORE.x,y:WHITE_CORE.y,r:WHITE_CORE.r,br:.46,h:1.3,spd:0,touch:0});}
  depthEnemyBalance(e,s,minion);
  if(e.boss&&e.big?.id==='l3_nighthunter')nightAwakeSetup(e);
  e.fast = co.fast || 1; e.spd *= e.fast; if (B.hard) e.spd *= B.hard.spd; e.max = e.hp;
  // 通常の波・エリート・ボス・分裂・直接召喚も、全てこの入口を通して円の入る床に置く。
  // 放浪者は rareInit() で半径.5に変わる。
  [e.x, e.y] = nearestFloor(e.x, e.y, s && s.rare === 'wanderer' ? .5 : e.br);
  if (e.role === 'swarm' && !minion) for (let i = 0; i < 2; i++){ const a = rnd(TAU), nx = e.x + Math.cos(a) * .8, ny = e.y + Math.sin(a) * .8; if (!solid(nx, ny)) { addEnemy(s, nx, ny, 'pack'); B.total++; } } // 群れは補正後の本体の位置から
  B.en.push(e); if (B.o.onSeen&&!e.mirrorClone) B.o.onSeen(e.riftMob?e.riftMob.img:e.thief ? 'ex_thief' : e.glut ? 'ex_glut' : e.big && e.big.course ? 'el_' + e.big.id : e.xq ? `en_${co.id}_${e.xq.id}` : s.phase2?B.bossKey:e.img); if(B.abyss&&Number.isInteger(e.abyssIndex)){B.abyssEnemies[e.abyssIndex]=e;if(!B.boss||B.boss.dead)B.boss=e;}else if(e.big)B.boss=e; if (s && s.rare) rareInit(e); e.spd *= B.asc.move; return e;
}
let uid = 0;

// ---------- 発射 ----------
const erasedSlot=s=>!!(B.erased?.slot===s&&B.erased.until>B.t);
const slotBlocked=s=>erasedSlot(s)&&B.slots.length>1;
function volley(){ if(!B||B.state!=='play'||paused||towerNoAttack())return;for (const s of [...B.slots, ...B.small]) if (s.ready && !slotBlocked(s)&& !B.q.includes(s)) B.q.push(s); }
/* ---------- 玉以外のカタチ（2026-12-26 春さんの決め。数字は仮。絵が届くまでは図形で描く） ---------- */
// 加速と虹の成長を独立させる。加速は速度（攻撃間隔）、虹は威力だけ。
const ACCEL_CAP=2, ACCEL_STEPS=8;
const accelFactor=(s,stage)=>Math.min(ACCEL_CAP,1+(s.accel||0)*Math.min(ACCEL_STEPS,Math.max(0,stage||0)));
const rainbowCap=s=>s.growCap||(s.evo===4?3.4:2.6);
// 反射する波・竜巻は実反射＋経過、非反射の図形は進行時間。光線は反射した区間で指定。
// Laser as a color accelerates the selected shape rather than changing it.
const laserMoving=f=>!!f.s.laser&&['spin','wave','tornado','quake','chain','virus'].includes(f.k);
const shapeLaserRate=f=>!f.s.laser||['beam','egg'].includes(f.k)?1:laserMoving(f)?1.9:f.k==='aura'?1.35:f.k==='sat'?1.6:f.k==='bolt'?1.45:1;
const formStage=f=>f.k==='bolt'?(f.n||0):Math.min(ACCEL_STEPS,Math.floor((f.t||0)*(laserMoving(f)?shapeLaserRate(f):1)/(f.k==='beam'?.15:.4))+(f.refl||0));
const formAccel=(f,stage=formStage(f))=>accelFactor(f.s,stage);
const formTempo=(f,stage=formStage(f))=>(f.s.ionTempo||1)*formAccel(f,stage)*shapeLaserRate(f);
// Moon color retains the selected shape. Guided moving forms turn gradually,
// stationary forms receive one small guided follow-up on a real positive hit.
function homeTarget(x,y,a,range,cone=Math.PI/2,skip=null){
 let target=null,d=5.5*range,delta=0;
 for(const e of B.en){if(e.dead||e.under||e.peace||e.gone>B.t||skip?.has(e))continue;const dx=e.x-x,dy=e.y-y,n=hyp(dx,dy),da=Math.atan2(Math.sin(Math.atan2(dy,dx)-a),Math.cos(Math.atan2(dy,dx)-a));
  if(n>.10&&n<d&&Math.abs(da)<=cone&&los(x,y,e.x,e.y)){target=e;d=n;delta=da;}}
 return target?{target,delta}:null;
}
function formHomeTurn(f,dt,x=f.x,y=f.y){
 if(!f.s.home||f.mini||f.rankExtra||!Number.isFinite(x)||!Number.isFinite(y))return;
 const a=Math.atan2(f.vy,f.vx),q=homeTarget(x,y,a,orbRange(f.s),Math.PI/2,f.got);if(!q)return;
 const n=a+clamp(q.delta,-Math.min(2.4,f.s.home)*dt,Math.min(2.4,f.s.home)*dt);
 f.vx=Math.cos(n);f.vy=Math.sin(n);f.a=n;
}
function formHomeAim(s,a){
 if(!s.home||!['beam','quake'].includes(s.form))return a;
 const q=homeTarget(B.p.x,B.p.y,a,orbRange(s),Math.PI/3);return q?a+clamp(q.delta,-.35,.35):a;
}
function formMoonFollow(f,e,damage){
 if(!f.s.home||!['bolt','aura'].includes(f.k)&&!(f.k==='quake'&&f.fullCircle)||f.mini||f.rankExtra||f.moonPaid||damage<=0||B.balls.length>=70||!evOk())return;
 f.moonPaid=true;const s=miniS(f.s),q=nearEn(e.x,e.y,5.5*orbRange(s),e)[0]||e,a=Math.atan2(q.y-e.y,q.x-e.x)||0;
 const x=e.x+Math.cos(a)*.15,y=e.y+Math.sin(a)*.15;
 if(solid(x,y))return;
 B.balls.push({s:{...s,form:'ball',dmg:f.s.dmg*.25,home:Math.max(3,s.home),r:.13*orbRange(s),rang:false,tour:false,eternal:false,laser:false},slot:null,x,y,vx:Math.cos(a)*7,vy:Math.sin(a)*7,bn:1,t:0,ret:false,k:1,n:0,tr:[],rot:0,small:true,dv:DV_MAX});
 B.formMoonFollowN=(B.formMoonFollowN||0)+1;
}
const formGrow=(f,stage=formStage(f))=>Math.min(rainbowCap(f.s),1+(f.s.grow||0)*Math.max(0,stage));
const meteorCritChance=b=>{const speed=b.accelMul||1;return speed>=ACCEL_CAP-1e-8?1:Math.max(0,(speed-1)*.35);};
// Generation 4 evolutions. The 53 named effects share bounded, attributed
// collision helpers. Special effects never reenter these hooks via their own
// damage; the underlying orb's normal attributes remain in the existing engine.
const G4_FLAGS=Array.from({length:87},(_,i)=>'newE'+String(i+1).padStart(2,'0')),g4FlagCache=new WeakMap();
function g4Flags(s){if(!s||typeof s!=='object')return [];let a=g4FlagCache.get(s);if(!a){a=G4_FLAGS.filter(k=>s[k]);g4FlagCache.set(s,a);}return a;}
const g4Live=e=>!!e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&e.hp>0;
const g4Key=s=>s?.stat?.key||s?.img||g4Flags(s).join('+');
function g4Sig(id,x,y){
  const key='evo_'+(id+33);if(!IMG[key]?.width||!Number.isFinite(x)||!Number.isFinite(y)||B.state!=='play')return;
  const q=B.g4Signs||(B.g4Signs=[]);if(q.length>=(set.soft?4:9)||q.some(z=>z.id===id&&B.t-z.t<.32))return;
  q.push({id,key,x,y,t:B.t,l:.38});
}
function g4Count(id,n=1){const q=B.g4N||(B.g4N={});q[id]=(q[id]||0)+n;}
function g4Bank(s){const banks=B.g4Banks||(B.g4Banks=new Map()),key=g4Key(s);if(!banks.has(key))banks.set(key,{});return banks.get(key);}
function g4Local(ev,s,o,info={}){
  const flags=g4Flags(s);if(!flags.length||B.state!=='play')return;
  o=o||{};const state=o.g4||(o.g4={}),c={s,o,slot:o,state,bank:g4Bank(s),x:o.x??B.p.x,y:o.y??B.p.y,a:o.a??Math.atan2(o.vy||0,o.vx||1),pts:o.pts,...info,flags};
  // Child forms inherit their regular attributes; generation-4 signatures do not
  // branch recursively from their own special effects. Small ordinary derivatives
  // may trigger one bounded contact signature via a shared per-source cooldown.
  const mini=o.small||o.mini||o.rankExtra||o.dv>0;
  if(mini&&['cast','reflect','expire','step','trail'].includes(ev))return;
  if(mini&&ev==='hit'){if(c.bank.g4MiniAt>B.t)return;c.bank.g4MiniAt=B.t+.65;}
  g4Science(ev,c);
  if(typeof g4Bio==='function')g4Bio(ev,c);
  if(typeof g4Defense==='function')g4Defense(ev,c);
  if(typeof g4Terrain==='function')g4Terrain(ev,c);
  g5TwoA(ev,c);
  if(typeof g5TwoB==='function')g5TwoB(ev,c);
  if(typeof g5FourA==='function')g5FourA(ev,c);
  if(typeof g5FourB==='function')g5FourB(ev,c);
}
function g4Emit(ev,s,o,info={}){
  if(!B||B.state!=='play')return;
  if(ev==='absorb'||ev==='block'){
    if(!info.q||info.q.g4AbsorbSeen)return;info.q.g4AbsorbSeen=true;
    combatSupport(s?.stat,ev==='block'?8+Math.min(12,Math.max(0,info.q.dmg||0)):4+Math.min(8,Math.max(0,info.q.dmg||0)));
    const source=s,seen=new Set();if(s){seen.add(g4Key(s));g4Local(ev,s,o,{...info,source,global:false});}
    for(const sl of B.slots||[]){const k=g4Key(sl.s);if(seen.has(k))continue;seen.add(k);g4Local(ev,sl.s,sl,{...info,source,global:true});}return;
  }
  if(ev==='precast'||ev==='damage'||ev==='kill'){
    const seen=new Set(),source=info.source||s;
    if(s&&ev==='precast'){seen.add(g4Key(s));g4Local(ev,s,o,{...info,source,global:false});}
    for(const sl of B.slots||[]){const k=g4Key(sl.s);if(seen.has(k))continue;seen.add(k);g4Local(ev,sl.s,ev==='precast'?o:sl,{...info,source,global:g4Key(source)!==k});}return;
  }
  g4Local(ev,s,o,info);
}
function g4Later(delay,fn){
  if(!B||B.state!=='play'||B.later.filter(q=>q.g4).length>=96)return false;
  const battle=B,epoch=B.g4Epoch||0;B.later.push({t:B.t+Math.max(.02,delay),g4:true,f:()=>{if(B===battle&&B.state==='play'&&(B.g4Epoch||0)===epoch)fn();}});return true;
}
function g4Damage(s,e,d){
  if(!g4Live(e)||!Number.isFinite(d)||d<=0||B.state!=='play')return 0;
  const hp=e.hp;hurt(e,d,{sub:true,noChain:true,g4Derived:true,src:s.stat});return Math.max(0,Math.min(hp,hp-e.hp));
}
function g4Visual(kind,s,x,y,r,l=.3,extra={}){
  if(!B.fx||B.fx.length>=220||B.fx.filter(q=>q.g4Visual).length>=(set.soft?36:72)||![x,y,r,l].every(Number.isFinite)||r<=0)return;
  const k=['ring','boom','pop','bolt','img'].includes(kind)?kind:'ring';B.fx.push({k,x,y,r:Math.min(7,r),s:Math.min(7,r*2),t:0,l:Math.min(1.2,l),col:s?.col||'#e8cfef',sd:0,...extra,g4Visual:true});
}
function g4Targets(x,y,r,max=6){return nearEn(x,y,r+1).filter(e=>g4Live(e)&&hyp(e.x-x,e.y-y)<=r+e.r&&los(x,y,e.x,e.y)).slice(0,max);}
function g4Area(s,x,y,r,d,max=6,fxName='fx_boom_sheet'){
  if(!B||B.state!=='play'||solid(x,y))return [];
  const q=g4Targets(x,y,r,max);for(const e of q)g4Damage(s,e,d);
  if(fxName==='fx_boom_sheet')g4Visual('boom',s,x,y,r,.35);
  else if(fxName==='fx_ring_sheet'||fxName==='fx_aura_sheet')g4Visual('ring',s,x,y,r,.35);
  else if(SH[fxName])g4Visual('ring',s,x,y,r,.35);else if(IMG[fxName])g4Visual('img',s,x,y,r,.35,{img:fxName});else g4Visual('pop',s,x,y,r,.3);
  return q;
}
function g4Clip(ax,ay,bx,by){
  const d=hyp(bx-ax,by-ay),a=Math.atan2(by-ay,bx-ax);if(d<.001||solid(ax,ay))return null;
  const stop=quakeWall(ax,ay,a,d),l=Math.min(d,stop);if(l<.01)return null;return [ax+Math.cos(a)*l,ay+Math.sin(a)*l];
}
function g4Line(s,ax,ay,bx,by,w,d,max=8,fxName='fx_beam_sheet'){
  if(!B||B.state!=='play')return [];const end=g4Clip(ax,ay,bx,by);if(!end)return [];[bx,by]=end;
  const q=B.en.filter(e=>{if(!g4Live(e)||segD(e.x,e.y,ax,ay,bx,by)>w+e.r)return false;const dx=bx-ax,dy=by-ay,u=clamp(((e.x-ax)*dx+(e.y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return los(ax+dx*u,ay+dy*u,e.x,e.y);}).slice(0,max);
  for(const e of q)g4Damage(s,e,d);
  const list=B.g4Lines||(B.g4Lines=[]);if(list.length<(set.soft?32:64))list.push({ax,ay,bx,by,w,col:s?.col||'#fff',fxName,t:B.t,l:.32});return q;
}
function g4Trail(s,o,ax,ay,bx,by){
  if(!g4Flags(s).length)return;const end=g4Clip(ax,ay,bx,by);if(!end)return;
  g4Emit('trail',s,o,{fromX:ax,fromY:ay,x:end[0],y:end[1],a:Math.atan2(end[1]-ay,end[0]-ax)});
}
function g4Update(dt){
  if(B.state!=='play')return;
  if(B.g4Signs)B.g4Signs=B.g4Signs.filter(q=>B.t-q.t<q.l);
  if(B.g4Lines)B.g4Lines=B.g4Lines.filter(q=>B.t-q.t<q.l);
  g4ScienceTick(dt);
  if(typeof g4BioTick==='function')g4BioTick(dt);
  if(typeof g4DefenseTick==='function')g4DefenseTick(dt);
  if(typeof g4TerrainTick==='function')g4TerrainTick(dt);
  g5TwoATick(dt);
  if(typeof g5TwoBTick==='function')g5TwoBTick(dt);
  if(typeof g5FourATick==='function')g5FourATick(dt);
  if(typeof g5FourBTick==='function')g5FourBTick(dt);
}
function g4Draw(){
  if(B.state!=='play')return;
  for(const q of B.g4Lines||[]){const a=clamp(1-(B.t-q.t)/q.l,0,1);shLine(q.fxName,Math.min(4,Math.floor((1-a)*5)),q.col,q.ax,q.ay-LIFT*.4,q.bx,q.by-LIFT*.4,q.w*2,a*.72);}
  for(const q of B.g4Signs||[]){const u=clamp((B.t-q.t)/q.l,0,1),im=IMG[q.key];if(!im?.width)continue;g.save();g.translate(X(q.x),Y(q.y-.60-u*.22));g.globalAlpha=Math.sin(u*Math.PI)*.72;fsp(im,.55+u*.22);g.restore();}
  g4ScienceDraw();
  if(typeof g4BioDraw==='function')g4BioDraw();
  if(typeof g4DefenseDraw==='function')g4DefenseDraw();
  if(typeof g4TerrainDraw==='function')g4TerrainDraw();
  g5TwoADraw();
  if(typeof g5TwoBDraw==='function')g5TwoBDraw();
  if(typeof g5FourADraw==='function')g5FourADraw();
  if(typeof g5FourBDraw==='function')g5FourBDraw();
}

// #1–24: science, space, and martial spell mechanics.
const g4Once=(st,k)=>!st[k]&&(st[k]=true);
function g4Cd(st,k,t){if(st[k]>B.t)return false;st[k]=B.t+t;return true;}
function g4Field(s,type,o){const l=B.g4ScienceFields||(B.g4ScienceFields=[]);if(l.length>=48||l.filter(q=>q.type===type).length>=16)return null;const q={type,s,born:B.t,x:0,y:0,l:1,d:s.dmg*.35,r:1,seen:new Set(),...o};l.push(q);return q;}
function g4Fan(s,x,y,a,n=3,spread=.28,d=.48,life=.68,w=.32,kind='cutter',state=null){
  for(let i=0;i<n;i++){const z=a+(i-(n-1)/2)*spread;g4Field(s,kind,{x,y,vx:Math.cos(z),vy:Math.sin(z),v:6.4,l:life,r:w*orbRange(s),d:s.dmg*d,state,index:i});}
}
function g4Cross(a,b,c,d){const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],den=x*v-y*u;if(Math.abs(den)<.001)return null;const px=c[0]-a[0],py=c[1]-a[1],t=(px*v-py*u)/den,k=(px*y-py*x)/den;return t>.04&&t<.96&&k>.04&&k<.96?[a[0]+x*t,a[1]+y*t]:null;}
function g4Replay(s,state,pts,delay=.35,mult=.36,key='slashReplay'){
  if(!pts||pts.length<2||!g4Once(state,key))return;
  const path=pts.slice(0,24).map(q=>q.slice()),seen=new Set();
  g4Later(delay,()=>{for(let i=1;i<path.length;i++){const [ax,ay]=path[i-1],[bx,by]=path[i],end=g4Clip(ax,ay,bx,by);if(!end)continue;g4Line(s,ax,ay,...end,.28*orbRange(s),0,0,'fx_beam_sheet');for(const e of B.en)if(!seen.has(e)&&seen.size<8&&g4Live(e)&&segD(e.x,e.y,ax,ay,...end)<e.r+.28*orbRange(s)&&los(ax,ay,e.x,e.y)){seen.add(e);g4Damage(s,e,s.dmg*mult);}}});
}
function g4Path(state,ax,ay,x,y){const p=state.path||(state.path=[[ax,ay]]),last=p.at(-1);if(hyp(x-last[0],y-last[1])<.33)return;if(p.length<23)p.push([x,y]);else p[22]=[x,y];}
function g4Resonance(s,o,x,y){
  const l=B.g4ResonancePoints||(B.g4ResonancePoints=[]);while(l.length&&B.t-l[0].t>4.2)l.shift();
  const same=l.find(q=>q.o!==o&&!q.used&&hyp(q.x-x,q.y-y)<.9*orbRange(s));if(same){same.used=true;g4Area(s,(same.x+x)/2,(same.y+y)/2,1.1*orbRange(s),s.dmg*.65,6);g4Count(5);g4Sig(5,(same.x+x)/2,(same.y+y)/2);}
  if(l.length>=32)l.shift();l.push({x,y,o,t:B.t});
}
function g4Science(ev,c){
  const {s,o,state,bank,x,y,a,e,d,crit,dt=0,q,source,flags}=c,R=orbRange(s),hit=ev==='hit',cast=ev==='cast',step=ev==='step',reflect=ev==='reflect',absorb=ev==='absorb'&&!c.global,expire=ev==='expire',trail=ev==='trail';
  // 01: wells gather actual enemies/shots, then spend captured energy.
  if(s.newE01&&hit&&g4Cd(state,'wellAt',1.1)){if(g4Field(s,'well',{x,y,r:1.8*R,l:1.35,d:s.dmg*.38,charges:0})){g4Count(1);g4Sig(1,x,y);}}
  // 02: bend from a real beam segment/impact toward a nearby enemy; two connected legs.
  if(s.newE02&&((cast&&o.k==='beam')||(hit&&o.k!=='beam'))&&!state.lens){
    const p=cast&&o.pts?.length>1?o.pts[1]:[x,y],t=g4Targets(p[0],p[1],4.4*R,4).find(z=>z!==e);if(t){state.lens=true;const vx=t.x-p[0],vy=t.y-p[1],l=hyp(vx,vy)||1,mx=p[0]+vx*.5-vy/l*.45,my=p[1]+vy*.5+vx/l*.45;const z=g4Clip(p[0],p[1],mx,my);if(z){g4Line(s,p[0],p[1],...z,.22*R,s.dmg*.22,4);const last=g4Clip(...z,t.x,t.y);if(last)g4Line(s,...z,...last,.26*R,s.dmg*.48,4);g4Count(2);g4Sig(2,...z);}}
  }
  // 03: only a genuinely absorbed hostile shot powers the electric wind.
  if(s.newE03&&absorb&&g4Cd(bank,'stormAt',.32)){for(const t of g4Targets(x,y,2.4*R,4)){if(!t.big)move(t,(t.x-x)*.35,(t.y-y)*.35,t.br);g4Line(s,x,y,t.x,t.y,.16*R,s.dmg*.42,2,'fx_bolt_sheet');}g4Count(3);g4Sig(3,x,y);}
  // 04: ordered freeze, heating, rupture. Status and final burst at actual moving host.
  if(s.newE04&&hit&&!(e.g4PhaseAt>B.t)){e.g4PhaseAt=B.t+2; e.frz=Math.max(e.frz||0,e.big?.28:.70);g4Visual('img',s,e.x,e.y-.4,.56*R,.4,{img:'fx_ice'});
    g4Later(.32,()=>{if(!g4Live(e))return;e.frz=0;e.burn=Math.max(e.burn||0,s.burn||s.dmg*.12);e.burnT=Math.max(e.burnT||0,1.3);statusSource(e,'burn',e.burn,s.stat);g4Damage(s,e,s.dmg*.32);g4Visual('img',s,e.x,e.y-.3,.6*R,.3,{img:'fx_fire'});});
    g4Later(.7,()=>{if(!g4Live(e))return;g4Area(s,e.x,e.y,1.05*R,s.dmg*.45,5);g4Count(4);g4Sig(4,e.x,e.y);});}
  // 05: independent overlapping quake/wave positions, not repeated ticks on same cast.
  if(s.newE05&&((step&&o.k==='quake'&&g4Cd(state,'waveSample',.20)&&o.rad>0)||(hit&&o.k!=='quake'&&g4Cd(state,'waveSample',.25))))g4Resonance(s,o,step?o.ox+Math.cos(o.a)*o.rad:x,step?o.oy+Math.sin(o.a)*o.rad:y);
  // 06: delayed interference only at genuine intersections of nonadjacent reflected paths.
  if(s.newE06&&cast&&o.pts?.length>3&&g4Once(state,'interference')){const p=o.pts,points=[];for(let i=1;i<p.length&&points.length<5;i++)for(let j=i+2;j<p.length&&points.length<5;j++){const z=g4Cross(p[i-1],p[i],p[j-1],p[j]);if(z&&!points.some(t=>hyp(t[0]-z[0],t[1]-z[1])<.6))points.push(z);}for(const z of points)g4Later(.35,()=>{g4Area(s,...z,.68*R,s.dmg*.86,5,'fx_ring_sheet');g4Count(6);g4Sig(6,...z);});}
  if(s.newE06&&trail&&o.k!=='beam'){const p=state.interPath||(state.interPath=[]),z=[c.fromX,c.fromY,x,y];if(p.length>=3&&g4Cd(state,'interAt',.2)){const old=p.slice(0,-2).find(t=>g4Cross(t.slice(0,2),t.slice(2),z.slice(0,2),z.slice(2)));if(old){const pt=g4Cross(old.slice(0,2),old.slice(2),z.slice(0,2),z.slice(2));g4Later(.35,()=>{g4Area(s,...pt,.65*R,s.dmg*.65,4);g4Count(6);g4Sig(6,...pt);});}}if(p.length<28)p.push(z);}
  if(s.newE06&&hit&&o.k!=='beam'&&!state.interPath?.length){const prior=bank.interHit;if(prior&&B.t-prior.t<1.2&&hyp(x-prior.x,y-prior.y)<.65*R){bank.interHit=null;g4Later(.35,()=>{g4Area(s,(x+prior.x)/2,(y+prior.y)/2,.65*R,s.dmg*.65,4,'fx_ring_sheet');g4Count(6);g4Sig(6,(x+prior.x)/2,(y+prior.y)/2);});}else bank.interHit={x,y,t:B.t};}
  // 07: electric flame follows the displaced target and explodes where it lands.
  if(s.newE07&&hit&&!(e.g4PlasmaAt>B.t)){e.g4PlasmaAt=B.t+1.1;const ax=e.x,ay=e.y;
    g4Later(.34,()=>{if(!g4Live(e))return;g4Line(s,ax,ay,e.x,e.y,.18*R,s.dmg*.24,3,'fx_bolt_sheet');g4Area(s,e.x,e.y,1.25*R,s.dmg*.48,5);g4Count(7);g4Sig(7,e.x,e.y);});}
  // 08: swing around a close real target then turn toward the next one, not an automatic warp.
  if(s.newE08&&step&&o.vx!==undefined&&!o.ret&&g4Cd(state,'swingAt',.2)&&(o.slot||['spin','chain','tornado','wave'].includes(o.k))){
    const seen=state.swingSeen||(state.swingSeen=new Set()),t=g4Targets(x,y,1.35*R,4).find(z=>!seen.has(z));if(t&&seen.size<4){seen.add(t);const next=nearEn(t.x,t.y,5.5*R,t).find(g4Live);if(next){const dir=Math.atan2(next.y-y,next.x-x),vel=hyp(o.vx,o.vy)||1,unit=typeof o.k==='string';const turn=dir+Math.sin(dir-a)*.32,v=unit?vel:Math.min(s.spd*2,vel*1.18);o.vx=Math.cos(turn)*v;o.vy=Math.sin(turn)*v;if(unit)o.v=Math.min((o.v||4)*1.18,11);g4Visual('ring',s,t.x,t.y,.55*R,.24);g4Count(8);g4Sig(8,t.x,t.y);}}}
  if(s.newE08&&hit&&!o.slot&&!['spin','chain','tornado','wave'].includes(o.k)&&g4Cd(state,'swingHit',.7)){const next=nearEn(x,y,3.4*R,e).find(g4Live);if(next){g4Line(s,x,y,next.x,next.y,.22*R,s.dmg*.36,2);g4Count(8);g4Sig(8,x,y);}}
  // 09: genuine wall-normal reflection sends two slim ice streams.
  if(s.newE09&&reflect&&c.phase==='wall'&&(state.flowBranches||0)<2){state.flowBranches=(state.flowBranches||0)+1;g4Fan(s,x,y,c.reflectA??a,2,.62,.32,.82,.23,'icewave');g4Count(9);g4Sig(9,x,y);}
  if(s.newE09&&hit&&!state.flowBranches&&!o.slot&&o.k!=='wave'){const ax=x+Math.cos(a)*1.5*R,ay=y+Math.sin(a)*1.5*R,z=g4Clip(x,y,ax,ay);if(z&&hyp(z[0]-ax,z[1]-ay)>.05){state.flowBranches=1;g4Fan(s,...z,a+Math.PI,2,.62,.32,.82,.23,'icewave');g4Count(9);g4Sig(9,...z);}}
  // 10: actual captured shots are banked for one radial release, max 5 per cast.
  if(s.newE10&&ev==='absorb'){state.photon=Math.min(5,(state.photon||0)+1);if(!state.photonDue){state.photonDue=true;g4Later(.64,()=>{const n=state.photon||0;state.photon=0;state.photonDue=false;for(let i=0;i<Math.min(8,3+n);i++){const z=i*TAU/Math.min(8,3+n);g4Line(s,x,y,x+Math.cos(z)*2.8*R,y+Math.sin(z)*2.8*R,.18*R,s.dmg*(.2+.07*n),4);}g4Visual('ring',s,x,y,1.1*R,.35);g4Count(10);g4Sig(10,x,y);});}}
  // 11: trace once a wall actually reflected; replay that traveled path, not the player's aim.
  if(s.newE11&&reflect&&c.phase==='wall'&&!state.quantum){state.quantum=true;state.quantumPath=[[x,y]];g4Later(.4,()=>g4Replay(s,state,state.quantumPath,0,.38,'quantumReplay'));}
  if(s.newE11&&trail&&state.quantumPath&&state.quantumPath.length<14){const p=state.quantumPath,last=p.at(-1);if(hyp(x-last[0],y-last[1])>.25)p.push([x,y]);if(p.length===2){g4Count(11);g4Sig(11,x,y);}}
  if(s.newE11&&cast&&o.pts?.length>2&&!state.quantum){state.quantum=true;g4Replay(s,state,o.pts.slice(1),.4,.38,'quantumReplay');g4Count(11);g4Sig(11,...o.pts[1]);}
  if(s.newE11&&hit&&!o.slot&&o.k!=='beam'&&!state.quantum){const nx=x+Math.cos(a)*2*R,ny=y+Math.sin(a)*2*R,z=g4Clip(x,y,nx,ny);if(z&&hyp(z[0]-nx,z[1]-ny)>.1){state.quantum=true;g4Replay(s,state,[z,[x,y]],.4,.38,'quantumReplay');g4Count(11);g4Sig(11,...z);}}
  // 12: two converging waves; target marked by both takes a tidal cut.
  if(s.newE12&&((cast&&o.k==='wave')||(hit&&o.k!=='wave'))&&g4Once(state,'tide')){for(const side of [-1,1]){const z=a+side*.32;g4Field(s,'tide',{x:x-Math.sin(a)*side*.8*R,y:y+Math.cos(a)*side*.8*R,vx:Math.cos(z),vy:Math.sin(z),v:5.5,l:.95,r:.4*R,d:s.dmg*.30,state,side});}g4Count(12);g4Sig(12,x,y);}
  // 13: attraction then repulsion, reverse actual shots still inside the field.
  if(s.newE13&&(hit||absorb)&&g4Cd(state,'polarAt',1.5)){if(g4Field(s,'polarity',{x,y,l:.80,r:1.65*R,d:s.dmg*.32})){g4Count(13);g4Sig(13,x,y);}}
  // 14: genuinely cold outside and hot inside the moving tornado.
  if(s.newE14&&step&&o.k==='tornado'&&g4Cd(state,'thermalAt',.22)){for(const t of g4Targets(x,y,2.1*R,9)){const dist=hyp(t.x-x,t.y-y);if(dist<.95*R){g4Damage(s,t,s.dmg*.13);t.burn=Math.max(t.burn||0,s.burn);t.burnT=Math.max(t.burnT||0,1);statusSource(t,'burn',t.burn,s.stat);}else{t.slow=Math.max(t.slow||0,.5);t.slowK=Math.min(t.slowK||1,t.big?.78:.55);}}g4Visual('img',s,x,y,.62*R,.22,{img:'fx_fire'});g4Visual('ring',{col:'#b8e7ff'},x,y,2.1*R,.24);g4Count(14);g4Sig(14,x,y);}
  if(s.newE14&&hit&&o.k!=='tornado'&&g4Cd(state,'thermalHit',.7)){g4Field(s,'thermal',{x,y,l:1.05,r:2.1*R,d:s.dmg*.14});g4Count(14);g4Sig(14,x,y);}
  // 15: aura's wind blades, outward physical cutters with no recursive color hits.
  if(s.newE15&&step&&o.k==='aura'&&g4Cd(state,'kamaAt',.78)&&(state.kamaN||0)<4){state.kamaN=(state.kamaN||0)+1;const cx=o.mini?x:B.p.x,cy=o.mini?y:B.p.y;for(const t of g4Targets(cx,cy,o.r||2.1*R,6))if(!t.big)move(t,(cx-t.x)*.14,(cy-t.y)*.14,t.br);g4Fan(s,cx,cy,a+state.kamaN*.7,3,TAU/3,.36,.78,.34,'cutter');g4Visual('img',s,cx,cy,1.25*R,.3,{img:'fx_tornado'});g4Count(15);g4Sig(15,cx,cy);}
  if(s.newE15&&hit&&o.k!=='aura'&&g4Cd(state,'kamaHit',.8)){g4Fan(s,x,y,a,2,.5,.28,.55,.28);g4Count(15);g4Sig(15,x,y);}
  // 16: five real sword hits build a golden long cleave; stored charge shown on each hit.
  if(s.newE16&&hit&&g4Cd(bank,'swordAt',.14)){bank.swordN=Math.min(5,(bank.swordN||0)+1);g4Visual('img',s,x,y-.3,.30+.07*bank.swordN,.22,{img:'fx_blade'});if(bank.swordN>=5){bank.swordN=0;g4Line(s,x,y,x+Math.cos(a)*7*R,y+Math.sin(a)*7*R,.65*R,s.dmg*1.6,10,'fx_beam_sheet');g4Count(16);g4Sig(16,x,y);}}
  // 17: replay exactly the traveled blade path after it ends, once per cast.
  if(s.newE17&&trail)g4Path(state,c.fromX,c.fromY,x,y);
  if(s.newE17&&cast&&o.pts?.length)state.path=o.pts.map(q=>q.slice());
  if(s.newE17&&expire&&state.path?.length>1){g4Replay(s,state,state.path,.35,.55);g4Count(17);g4Sig(17,...state.path.at(-1));}
  if(s.newE17&&hit&&!state.path?.length&&o.k!=='spin'&&g4Once(state,'slashContact')){g4Later(.35,()=>{g4Line(s,x-Math.cos(a)*.55*R,y-Math.sin(a)*.55*R,x+Math.cos(a)*.55*R,y+Math.sin(a)*.55*R,.35*R,s.dmg*.5,5);g4Count(17);g4Sig(17,x,y);});}
  // 18: connect real foes and drop overhead hammers simultaneously, one short aftershock.
  if(s.newE18&&hit&&g4Once(state,'thunderChain')){const ts=[...(!e.dead?[e]:[]),...nearEn(x,y,3.7*R,e).filter(g4Live)].slice(0,4);let from=[x,y];for(const t of ts){g4Line(s,...from,t.x,t.y,.10*R,0,0,'fx_bolt_sheet');from=[t.x,t.y];}g4Later(.18,()=>{for(const t of ts)if(g4Live(t)){g4Damage(s,t,s.dmg*.6);g4Visual('img',s,t.x,t.y-.9,1.1*R,.3,{img:IMG.fx_thunder_hammer?'fx_thunder_hammer':'fx_thunder'});g4Later(.24,()=>{if(g4Live(t))g4Damage(s,t,s.dmg*.18);});}g4Count(18);g4Sig(18,ts[0]?.x??x,ts[0]?.y??y);});}
  // 19: 3 independently traveling wind blades fan out from actual cast.
  if(s.newE19&&cast&&g4Once(state,'fan')){g4Fan(s,x,y,a,3,.42,.46,.92,.34,'cutter');g4Count(19);g4Sig(19,x,y);}
  // 20: actual orbit's angular speed changes smoothly; one pulse at each full turn.
  if(s.newE20&&step&&o.k==='sat'){o.o+=dt*(.25+.55*(.5+.5*Math.sin(o.t*2.4)));const n=Math.floor(o.o/TAU);if(n>(state.turn||0)){state.turn=n;for(const node of satellitePoints(o).nodes.filter(n=>!n.sub).slice(0,6))g4Area(s,node.x,node.y,.5*R,s.dmg*.26,2,'fx_ring_sheet');g4Count(20);g4Sig(20,B.p.x,B.p.y);}}
  if(s.newE20&&hit&&o.k!=='sat'&&g4Cd(state,'clockDance',.85)){g4Area(s,x,y,.68*R,s.dmg*.32,3,'fx_ring_sheet');g4Count(20);g4Sig(20,x,y);}
  // 21: reflect/guard charges, then spend only on real hit.
  if(s.newE21&&(reflect||ev==='block')){bank.starCharge=Math.min(4,(bank.starCharge||0)+1);g4Visual('img',s,x,y-.2,.28+.12*bank.starCharge,.24,{img:'fx_star'});}
  if(s.newE21&&hit&&bank.starCharge>=4){bank.starCharge=0;g4Area(s,x,y,1.75*R,s.dmg*1.35,7);g4Count(21);g4Sig(21,x,y);}
  // 22: actual speed threshold; width and impulse derived from traveled speed.
  if(s.newE22&&hit&&!state.sonic&&Math.max(o.accelMul||0,c.raw?.accelMul||0,hyp(o.vx||0,o.vy||0)/(s.spd||7),o.s?formAccel(o):0)>=1.55){state.sonic=true;const k=Math.min(2,Math.max(o.accelMul||0,o.s?formAccel(o):0,1.6));g4Line(s,x,y,x+Math.cos(a)*2.9*R,y+Math.sin(a)*2.9*R,.32*k*R,s.dmg*.85,6);g4Count(22);g4Sig(22,x,y);}
  // 23: lingering actual laser path; different from simple contact burn.
  if(s.newE23&&cast&&o.pts?.length>1&&g4Once(state,'lightTail')){g4Field(s,'path',{segments:o.pts.slice(1).map((z,i)=>[...o.pts[i],...z]),l:1.45,r:.23*R,d:s.dmg*.22,delay:.36});g4Count(23);g4Sig(23,...o.pts[0]);}
  if(s.newE23&&trail&&o.k!=='beam'&&g4Cd(state,'lightTrailAt',.12)){g4Field(s,'path',{segments:[[c.fromX,c.fromY,x,y]],l:.95,r:.18*R,d:s.dmg*.18,delay:.2});g4Count(23);g4Sig(23,x,y);}
  if(s.newE23&&hit&&!o.slot&&!['beam','wave','spin','chain','tornado'].includes(o.k)&&g4Cd(state,'lightTrailAt',.4)){const ax=x-Math.cos(a)*.7*R,ay=y-Math.sin(a)*.7*R,z=g4Clip(ax,ay,x+Math.cos(a)*.7*R,y+Math.sin(a)*.7*R);if(z){g4Field(s,'path',{segments:[[ax,ay,...z]],l:.95,r:.18*R,d:s.dmg*.18,delay:.2});g4Count(23);g4Sig(23,x,y);}}
  // 24: diverge from each of the first 3 actual reflection points, temporary net.
  if(s.newE24&&cast&&o.pts?.length>2&&g4Once(state,'mirrorNet')){const seg=[];for(let i=1;i<Math.min(4,o.pts.length-1);i++){const [ax,ay]=o.pts[i],b=o.pts[i+1],dir=Math.atan2(b[1]-ay,b[0]-ax);for(const side of [-.38,.38]){const z=dir+side,end=g4Clip(ax,ay,ax+Math.cos(z)*3.3*R,ay+Math.sin(z)*3.3*R);if(end)seg.push([ax,ay,...end]);}}if(seg.length){g4Field(s,'path',{segments:seg,l:.88,r:.16*R,d:s.dmg*.23,delay:0});g4Count(24);g4Sig(24,seg[0][0],seg[0][1]);}}
  if(s.newE24&&reflect&&c.phase==='wall'&&(state.netN||0)<3){state.netN=(state.netN||0)+1;const seg=[];for(const side of [-.38,.38]){const z=a+side,end=g4Clip(x,y,x+Math.cos(z)*3*R,y+Math.sin(z)*3*R);if(end)seg.push([x,y,...end]);}if(seg.length){g4Field(s,'path',{segments:seg,l:.85,r:.16*R,d:s.dmg*.23,delay:0});g4Count(24);g4Sig(24,x,y);}}
  if(s.newE24&&hit&&!o.slot&&o.k!=='beam'&&!state.netN){const nx=x+Math.cos(a)*2*R,ny=y+Math.sin(a)*2*R,z=g4Clip(x,y,nx,ny);if(z&&hyp(z[0]-nx,z[1]-ny)>.05){state.netN=1;const seg=[];for(const side of [-.38,.38]){const dir=a+Math.PI+side,end=g4Clip(...z,z[0]+Math.cos(dir)*3*R,z[1]+Math.sin(dir)*3*R);if(end)seg.push([...z,...end]);}if(seg.length){g4Field(s,'path',{segments:seg,l:.85,r:.16*R,d:s.dmg*.23});g4Count(24);g4Sig(24,...z);}}}
}
function g4ScienceTick(dt){
  const list=B.g4ScienceFields;if(!list?.length)return;const keep=[],initial=list.length;
  for(const q of list.slice()){const age=B.t-q.born,{s,x,y,r}=q;if(age>=q.l){
      if(q.type==='well'){g4Area(s,x,y,r,s.dmg*(.3+.18*q.charges),6);g4Count(1);g4Sig(1,x,y);}
      continue;
    }
    if(q.type==='well'||q.type==='polarity'){
      const repel=q.type==='polarity'&&age>.42;for(const e of g4Targets(x,y,r,8)){const d=hyp(e.x-x,e.y-y)||1;if(!e.big&&d>.16)move(e,(x-e.x)/d*dt*(repel?-3.8:2),(y-e.y)/d*dt*(repel?-3.8:2),e.br);e.slow=Math.max(e.slow||0,.22);e.slowK=Math.min(e.slowK||1,e.big?.82:.65);}
      for(const b of B.eb)if(!b.dead&&!b.orb&&hyp(b.x-x,b.y-y)<r){const d=hyp(b.x-x,b.y-y)||1;if(repel){if(!q.seen.has(b)){q.seen.add(b);b.vx=-b.vx;b.vy=-b.vy;}}else{b.clockUntil=Math.max(b.clockUntil||0,B.t+.25);const k=dt*2.4/d;b.x+=(x-b.x)*k;b.y+=(y-b.y)*k;if(q.type==='well'&&d<.42&&q.charges<5){b.dead=true;q.charges++;g4Emit('absorb',s,q,{q:b,x:b.x,y:b.y});}}}
      if(repel&&!q.released){q.released=true;g4Area(s,x,y,r,q.d,6,'fx_ring_sheet');}
    }else if(q.type==='thermal'){if(!(q.next>B.t)){q.next=B.t+.24;for(const e of g4Targets(x,y,r,8)){if(hyp(e.x-x,e.y-y)<r*.45){g4Damage(s,e,q.d);e.burn=Math.max(e.burn||0,s.burn||q.d*.3);e.burnT=Math.max(e.burnT||0,.8);statusSource(e,'burn',e.burn,s.stat);}else {e.slow=Math.max(e.slow||0,.45);e.slowK=Math.min(e.slowK||1,e.big?.78:.55);}}}}else if(q.type==='path'){
      if(age>=(q.delay||0)&&!(q.next>B.t)){q.next=B.t+.30;const targets=new Set();for(const [ax,ay,bx,by] of q.segments)for(const e of B.en)if(g4Live(e)&&targets.size<8&&!targets.has(e)&&segD(e.x,e.y,ax,ay,bx,by)<r+e.r&&los(ax,ay,e.x,e.y)){targets.add(e);g4Damage(s,e,q.d);}}
    }else{
      const nx=x+q.vx*q.v*dt,ny=y+q.vy*q.v*dt,end=g4Clip(x,y,nx,ny);if(!end||hyp(end[0]-nx,end[1]-ny)>.02)continue;
      q.x=nx;q.y=ny;for(const e of B.en)if(g4Live(e)&&q.seen.size<8&&!q.seen.has(e)&&segD(e.x,e.y,x,y,nx,ny)<r+e.r&&los(x,y,e.x,e.y)){q.seen.add(e);g4Damage(s,e,q.d);
        if(q.type==='icewave'){e.slow=Math.max(e.slow||0,.7);e.slowK=Math.min(e.slowK||1,e.big?.78:.55);}
        if(q.type==='tide'){const m=q.state.tideMarks||(q.state.tideMarks=new Map()),old=m.get(e);if(old&&old!==q.side){g4Damage(s,e,s.dmg*.75);m.set(e,0);}else if(old===undefined)m.set(e,q.side);if(!e.big)move(e,-q.vy*q.side*.26,q.vx*q.side*.26,e.br);}
      }
    }keep.push(q);
  }B.g4ScienceFields=keep.concat(list.slice(initial));
}
function g4ScienceDraw(){
  for(const q of B.g4ScienceFields||[]){const age=B.t-q.born,a=clamp(Math.min(1,(q.l-age)*3),0,1);
    if(q.type==='well'||q.type==='polarity'){artCircle('fx_aura_sheet',Math.floor(age*8)%8,q.type==='polarity'&&age>.42?'#f3afae':q.s.col,q.x,q.y,q.r,.46*a,.89);}
    else if(q.type==='thermal'){artCircle('fx_aura_sheet',Math.floor(age*8)%8,'#b8e7ff',q.x,q.y,q.r,.46*a,.89);artCircle('fx_aura_sheet',Math.floor(age*8)%8,'#f3afae',q.x,q.y,q.r*.45,.55*a,.89);}
    else if(q.type==='path'){if(age>=(q.delay||0))for(const [ax,ay,bx,by] of q.segments)shLine('fx_beam_sheet',Math.floor(age*5)%6,q.s.col,ax,ay-LIFT*.4,bx,by-LIFT*.4,2*q.r,.52*a);}
    else {const angle=Math.atan2(q.vy,q.vx);if(q.type==='cutter'&&IMG.fx_blade){g.save();g.globalAlpha=.85*a;g.translate(X(q.x),Y(q.y-LIFT*.4));g.rotate(angle);fsp(IMG.fx_blade,q.r*2.6);g.restore();}else artCircle('fx_hit_sheet',Math.floor(age*8)%5,q.s.col,q.x,q.y-LIFT*.4,q.r,.68*a,.86);}
  }
}

const g4SigB=(...a)=>{if(typeof g4Sig==='function')g4Sig(...a);};
/* Generation-four bio/plant/summon evolutions. Each unique object uses an
   explicit lifetime and source cap; generated damage never dispatches g4 again. */
const G4_BIO_LIMITS={
  spore:[4,8],frost:[4,8],sporeShot:[3,6],frostShot:[3,6],ember:[2,4],egg:[3,6],bug:[6,10],fort:[2,4],bombflower:[4,8],catalyst:[4,8]
};
const g4BioAlive=e=>!!e&&!e.dead&&e.hp>0&&!e.under&&!e.peace&&!(e.gone>B.t);
const g4BioInfected=e=>!!(e?.virus&&e.virus.until>B.t);
const g4BioKey=s=>s.stat?.key||('bio:'+s.img);
function g4BioNear(x,y,r,skip=null,predicate=null){
  return B.en.filter(e=>e!==skip&&g4BioAlive(e)&&hyp(e.x-x,e.y-y)<r+e.r&&los(x,y,e.x,e.y)&&(!predicate||predicate(e)))
    .sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y)||a.id-b.id);
}
function g4BioCooldown(bank,id,dt){
  const key='bioNext'+id;if((bank[key]||0)>B.t)return false;bank[key]=B.t+dt;return true;
}
function g4BioAdd(kind,s,x,y,life,extra={}){
  const list=B.g4BioObjects ||= [],key=g4BioKey(s),[per,max]=G4_BIO_LIMITS[kind];
  const active=list.filter(q=>!q.dead&&q.until>B.t);
  if(active.length>=24||active.filter(q=>q.kind===kind).length>=max||active.filter(q=>q.kind===kind&&q.key===key).length>=per)return null;
  if(!Number.isFinite(x)||!Number.isFinite(y)||solid(x,y))return null;
  const q={kind,s,key,x,y,born:B.t,until:B.t+life,next:B.t+.34,dead:false,...extra};list.push(q);return q;
}
function g4BioArc(s,x,y,xx,yy,d=.18){
  g4Visual('bolt',s,x,y,0.28,d,{x2:xx,y2:yy});
}
function g4BioStatus(s,e,scale=1){
  if(!g4BioAlive(e))return;
  if(s.burn){const d=s.burn*.45*scale;statusSource(e,'burn',d,s.stat);e.burn=Math.max(e.burn||0,d);e.burnT=Math.max(e.burnT||0,1.5);}
  if(s.poison){const d=s.poison*.33*scale;statusSource(e,'poiD',d,s.stat);e.poiD=Math.max(e.poiD||0,d);e.poi=Math.min(5,(e.poi||0)+1);e.poiT=Math.max(e.poiT||0,2.5);}
  if(s.ice){const old=e.slow>0?(e.slowK||1):1;e.slow=Math.max(e.slow||0,.65);e.slowK=Math.min(old,e.big?.83:.65);}
  if(s.virusColor||s.form==='virus')virusMark(e,s,true);
}
function g4BioTransfer(s,host,x,y,n=1){
  const candidates=g4BioNear(x,y,4.3*orbRange(s),null,g4BioInfected)
    .filter(e=>e!==host&&!(B.g4BioObjects||[]).some(q=>q.kind==='egg'&&!q.dead&&q.host===e&&q.key===g4BioKey(s)));
  let count=0;
  for(const e of candidates.slice(0,n)){
    const q=g4BioAdd('egg',s,x,y,3.2,{host:e,fromX:x,fromY:y,travel:.25,next:B.t+.55});
    if(!q)continue;g4BioArc(s,x,y,e.x,e.y,.23);count++;
  }
  return count;
}
function g4BioBugs(s,x,y,n=2,id=29,host=null){
  let count=0;for(let i=0;i<n;i++){
    const a=-Math.PI/2+(i-(n-1)/2)*.65,xx=x+Math.cos(a)*.20,yy=y+Math.sin(a)*.20;
    const q=g4BioAdd('bug',s,solid(xx,yy)?x:xx,solid(xx,yy)?y:yy,3.2,{id,sourceHost:host,vx:Math.cos(a),vy:Math.sin(a),next:B.t+.30,power:id===53?.34:.30});
    if(q)count++;
  }return count;
}
function g4BioPlant(kind,s,x,y,id,life,extra={}){
  const q=g4BioAdd(kind,s,x,y,life,{id,...extra});
  if(q){g4Visual('ring',s,x,y,kind==='fort'?q.r:.70*orbRange(s),.35);se('appear');}
  return q;
}
// The catalytic plant responds only to positive, real lightning damage on an
// already-poisoned enemy. One plant per reaction, with a source-wide cooldown.
function g4BioCatalyst(e){
  // Lethal lightning still conducts through other nearby poisoned hosts.
  if(!e||e.dead||e.under||e.peace||e.gone>B.t||!(e.poi>0&&e.poiT>0))return;
  const p=(B.g4BioObjects||[]).filter(q=>q.kind==='catalyst'&&!q.dead&&q.until>B.t&&hyp(q.x-e.x,q.y-e.y)<3.8*orbRange(q.s)+e.r&&los(q.x,q.y,e.x,e.y))
    .sort((a,b)=>hyp(a.x-e.x,a.y-e.y)-hyp(b.x-e.x,b.y-e.y))[0];
  if(!p)return;
  const gates=B.g4BioCatalystAt ||= Object.create(null);
  if((gates[p.key]||0)>B.t)return;gates[p.key]=B.t+.70;
  const s=p.s,range=orbRange(s),others=g4BioNear(e.x,e.y,3.1*range,e,z=>z.poi>0&&z.poiT>0).slice(0,2);
  g4BioArc(s,p.x,p.y,e.x,e.y,.22);g4Damage(s,e,s.dmg*.48);
  for(const z of others){g4BioArc(s,e.x,e.y,z.x,z.y,.21);g4Damage(s,z,s.dmg*.32);}
  g4Count(32);g4SigB(32,e.x,e.y);se('chain');
}
function g4Bio(ev,c){
  const {s,o,e}=c;if(!s)return;const state=c.state||{},bank=c.bank||{};
  const x=Number.isFinite(c.x)?c.x:e?.x,y=Number.isFinite(c.y)?c.y:e?.y,range=orbRange(s);
  const primary=!!o&&!o.rankExtra&&!o.small&&!o.mini&&!o.dv;
  if(ev==='kill'&&e){
    // Source may be the original infection rather than the lethal weapon. The
    // battle dispatcher resolves it before the host/infection is removed.
    if((s.newE53||s.newE25)&&g4BioInfected(e)&&g4BioCooldown(bank,s.newE53?53:25,.45)){
      const id=s.newE53?53:25,p=g4BioPlant('spore',s,e.x,e.y,id,id===53?6:5,{r:3.8*range,power:id===53?.37:.26});
      if(p){
        g4Count(id);g4SigB(id,e.x,e.y);
        if(id===53){
          // The next living infected host receives a temporary egg; if none
          // survives, the nearest fresh host is inoculated by the spore flower.
          let n=g4BioTransfer(s,e,e.x,e.y,1);
          if(!n){const fresh=g4BioNear(e.x,e.y,3.8*range,e)[0];if(fresh){virusMark(fresh,s,true);n=g4BioTransfer(s,e,e.x,e.y,1);}}
          g4BioBugs(s,e.x,e.y,2,53);
        }
      }
    }
    if(s.newE28&&g4BioCooldown(bank,28,.48)){
      const host=(B.eggs||[]).some(q=>!q.dead&&q.host===e&&q.key===g4BioKey(s)&&q.state==='attached');
      // Only real parent/color eggs qualify; temporary evolution transfers never
      // feed back into another transfer. No infected neighbour means no effect.
      if(host&&g4BioTransfer(s,e,e.x,e.y,2)){g4Count(28);g4SigB(28,e.x,e.y);}
      else bank.bioNext28=0;
    }
  }
  if(ev==='hit'&&g4BioAlive(e)&&primary){
    if(s.newE26&&g4BioCooldown(bank,26,.85)){
      if(g4BioPlant('frost',s,e.x,e.y,26,5.4,{r:4.0*range,power:.34})){g4Count(26);g4SigB(26,e.x,e.y);}
    }
    if(s.newE27){state.bioLastX=e.x;state.bioLastY=e.y;}
    if(s.newE30&&g4BioCooldown(bank,30,1.05)){
      if(g4BioPlant('fort',s,e.x,e.y,30,5.8,{r:1.05*range,blocks:3,blockAt:0})){g4Count(30);g4SigB(30,e.x,e.y);}
    }
    if(s.newE32&&g4BioCooldown(bank,3201,.95)){
      g4BioPlant('catalyst',s,e.x,e.y,32,5.5,{r:1.1*range});
    }
  }
  if(ev==='hit'&&s.newE32&&g4BioAlive(e))g4BioCatalyst(e);
  if(ev==='damage'&&e&&s.newE32){
    // The actual direct source spec is supplied for real strikes. Passive DOT
    // provides only a stat descriptor, so it cannot masquerade as lightning.
    const src=c.source,spec=src?.stat?src:(B.slots||[]).find(z=>z.s.stat?.key===src?.key)?.s;
    if(!c.raw?.dot&&spec&&(spec.chain>0||spec.boltColor||spec.form==='bolt'))g4BioCatalyst(e);
  }
  if(ev==='expire'&&s.newE27&&primary&&!state.bioBloomed){
    state.bioBloomed=true;
    const xx=o.k==='tornado'?x:(state.bioLastX??x),yy=o.k==='tornado'?y:(state.bioLastY??y);
    if(g4BioCooldown(bank,27,.50)&&g4BioPlant('ember',s,xx,yy,27,3.2,{r:1.45*range,power:.38})){g4Count(27);g4SigB(27,xx,yy);}
  }
  if(ev==='attach'&&s.newE29&&g4BioAlive(e)&&o&&(!o.mini||o.kind==='color')&&!o.rankExtra){
    // Each parent attachment gets only one delayed hatch; a moved/expired egg
    // invalidates its own scheduled hatch, including off-host movement.
    if(state.bioHatchHost===e||!g4BioCooldown(bank,29,.80))return;
    state.bioHatchHost=e;
    const egg=o,host=e;
    g4Later(1.02,()=>{
      if(egg.dead||egg.host!==host||egg.state!=='attached'||!g4BioAlive(host))return;
      const n=g4BioNear(host.x,host.y,4*range,host).length>0?3:2;
      g4Visual('boom',s,host.x,host.y,.72*range,.30);
      if(g4BioBugs(s,host.x,host.y,n,29,host)){g4Count(29);g4SigB(29,host.x,host.y);se('pop');}
    });
  }
  if(ev==='trail'&&s.newE31&&primary&&o&&!solid(x,y)){
    // Literal return path for the boomerang, final moving segment for the
    // alternate selected shape when the evolution is used as a color.
    const returning=o.ret===true||!!(o.k&&Number.isFinite(o.l)&&o.t>=o.l*.58);
    if(returning&&(state.bioReturnN||0)<3&&(!(state.bioFlowerAt>B.t))&&
      (!Number.isFinite(state.bioFlowerX)||hyp(x-state.bioFlowerX,y-state.bioFlowerY)>.9*range)){
      if(g4BioPlant('bombflower',s,x,y,31,.68,{r:1.28*range,power:.66,next:B.t+.52})){
        state.bioFlowerAt=B.t+.15;state.bioFlowerX=x;state.bioFlowerY=y;
        state.bioReturnN=(state.bioReturnN||0)+1;{g4Count(31);g4SigB(31,x,y);}
      }
    }
  }
  if(ev==='expire'&&s.newE31&&primary&&o.k&&!state.bioReturnN&&!state.bioFallback){
    // Stationary alternate forms have no trail segment. Keep the color's
    // once-only flower at the actual expired form, not at a fake return path.
    state.bioFallback=true;
    if(g4BioPlant('bombflower',s,x,y,31,.68,{r:1.28*range,power:.66,next:B.t+.52})){g4Count(31);g4SigB(31,x,y);}
  }
}
function g4BioTick(dt){
  if(!B.g4BioObjects?.length||B.state!=='play')return;
  for(const q of B.g4BioObjects.slice()){
    if(q.dead||B.t>=q.until){q.dead=true;continue;}
    const s=q.s,range=orbRange(s);
    if(q.kind==='egg'){
      const e=q.host;if(!g4BioAlive(e)){q.dead=true;continue;}
      const u=clamp((B.t-q.born)/q.travel,0,1);
      q.x=q.fromX+(e.x-q.fromX)*u;q.y=q.fromY+(e.y-q.fromY)*u;
      if(u<1||!los(q.x,q.y,e.x,e.y))continue;
      if(B.t>=q.next){q.next=B.t+.47;g4Damage(s,e,s.dmg*.16);g4BioStatus(s,e,.58);g4Visual('ring',s,e.x,e.y,.42*range,.18);}
      continue;
    }
    if(q.kind==='sporeShot'||q.kind==='frostShot'){
      const e=q.target;if(!g4BioAlive(e)||!los(q.x,q.y,e.x,e.y)){q.dead=true;continue;}
      const dx=e.x-q.x,dy=e.y-q.y,d=hyp(dx,dy);
      if(d<e.r+.20*range){
        if(q.kind==='sporeShot')virusMark(e,s,true);
        g4Damage(s,e,s.dmg*q.power);g4BioStatus(s,e,.70);
        if(g4BioAlive(e)&&q.kind==='frostShot'){
          const old=e.slow>0?(e.slowK||1):1;
          e.slow=Math.max(e.slow||0,1.25);e.slowK=Math.min(old,e.big?.78:.48);
          g4Visual('img',s,e.x,e.y,.38*range,.25,{img:'fx_ice'});
        }else g4Visual('pop',s,e.x,e.y,.34*range,.22);
        q.dead=true;continue;
      }
      q.a=Math.atan2(dy,dx);const speed=(q.kind==='sporeShot'?7.2:10)*range,step=Math.min(d,speed*dt),nx=q.x+dx/d*step,ny=q.y+dy/d*step;
      if(solid(nx,ny)||!los(q.x,q.y,nx,ny)){q.dead=true;continue;}
      q.x=nx;q.y=ny;continue;
    }
    if(q.kind==='bug'){
      // Hatchlings fan out visibly before homing, rather than immediately
      // dying against the very host from which they hatched.
      if(B.t-q.born<.25){move(q,q.vx*5.5*dt*range,q.vy*5.5*dt*range,.12*range);continue;}
      const e=q.target;
      if(!g4BioAlive(e)||B.t>=q.next){q.target=g4BioNear(q.x,q.y,5.5*range,q.sourceHost)[0]||g4BioNear(q.x,q.y,5.5*range)[0];q.next=B.t+.22;}
      const t=q.target;if(!t||!g4BioAlive(t))continue;
      const dx=t.x-q.x,dy=t.y-q.y,d=hyp(dx,dy)||1;
      if(d<t.r+.25*range&&los(q.x,q.y,t.x,t.y)){
        g4Damage(s,t,s.dmg*q.power);g4BioStatus(s,t,.55);
        if(g4BioAlive(t)&&s.wind&&!t.big)move(t,dx/d*.34,dy/d*.34,t.br);
        g4Visual('boom',s,t.x,t.y,.38*range,.20);q.dead=true;continue;
      }
      q.vx=q.vx*.75+dx/d*.25;q.vy=q.vy*.75+dy/d*.25;const v=hyp(q.vx,q.vy)||1,step=Math.min(d,5.5*dt*range);
      move(q,q.vx/v*step,q.vy/v*step,.12*range);continue;
    }
    if(solid(q.x,q.y)){q.dead=true;continue;} // growing walls retire plants rather than allowing through-wall attacks.
    if(q.kind==='fort'){
      // Swept path before enemy bullet update. Forbidden orbs remain special.
      for(const b of B.eb||[]){
        if(q.blocks<=0||q.blockAt>B.t)break;
        if(b.dead||b.orb||b.special)continue;
        if(segD(q.x,q.y,b.x,b.y,b.x+(b.vx||0)*dt,b.y+(b.vy||0)*dt)<q.r+(b.r||.12)){
          b.dead=true;q.blocks--;q.blockAt=B.t+.17;combatSupport(s.stat,8+Math.min(12,Math.max(0,b.dmg||0)));g4Visual('boom',s,b.x,b.y,.43*range,.20);g4Count(30);g4SigB(30,b.x,b.y);se('shield');break;
        }
      }
      for(const e of g4BioNear(q.x,q.y,q.r+1.15*range).filter(e=>!e.big).slice(0,5)){
        const dx=q.x-e.x,dy=q.y-e.y,d=hyp(dx,dy);if(d>.35)move(e,dx/d*dt*1.15,dy/d*dt*1.15,e.br);
      }
      continue;
    }
    if(q.kind==='catalyst')continue;
    if(B.t<q.next)continue;
    if(q.kind==='bombflower'){
      q.dead=true;g4Area(s,q.x,q.y,q.r,s.dmg*q.power,5,'fx_boom_sheet');se('pop');continue;
    }
    if(q.kind==='ember'){
      q.next=B.t+.48;g4Area(s,q.x,q.y,q.r,s.dmg*q.power,5,'fx_boom_sheet');
      for(const e of g4BioNear(q.x,q.y,q.r).slice(0,5))g4BioStatus(s,e,.75);
      continue;
    }
    if(q.kind==='spore'||q.kind==='frost'){
      const targets=g4BioNear(q.x,q.y,q.r);
      // Prefer uninfected enemies for the next colony. Existing infected hosts
      // remain viable DPS targets when only one enemy is present.
      let target=q.kind==='spore'?targets.find(e=>!g4BioInfected(e))||targets[0]:targets[0];
      q.next=B.t+(target?(q.kind==='spore'?.65:.58):.25);
      if(!target)continue;
      const type=q.kind==='spore'?'sporeShot':'frostShot';
      g4BioAdd(type,s,q.x,q.y,1.2,{target,power:q.power,a:Math.atan2(target.y-q.y,target.x-q.x)});
    }
  }
  B.g4BioObjects=B.g4BioObjects.filter(q=>!q.dead&&q.until>B.t);
}
function g4BioReset(){B.g4BioObjects=[];B.g4BioCatalystAt=Object.create(null);}
function g4BioDraw(){
  if(!B.g4BioObjects?.length)return;
  for(const q of B.g4BioObjects){
    const s=q.s,range=orbRange(s),a=clamp((B.t-q.born)/.18,0,1),fade=clamp((q.until-B.t)/.30,0,1),kind=q.kind;
    const key=kind==='egg'?'b_egg':kind==='bug'?'b_bug':kind==='frost'||kind==='frostShot'?'b_ice':kind==='sporeShot'?'b_virus':kind==='ember'?'fx_fire':kind==='spore'?'b_seed':kind==='fort'?'b_seed':kind==='bombflower'?'b_seed':'b_seed';
    let im=IMG[key]||IMG[kind==='frost'||kind==='frostShot'?'fx_ice':kind==='sporeShot'?'fx_poison':kind==='egg'?'fx_star':kind==='bug'?'fx_star':'b_seed'];
    if(!im||!im.width)continue;
    // The sprite is existing hand-made clay art, sized separately from physical
    // effect radius; impact area itself uses g4Visual's textured warning/impact.
    if((kind==='spore'||kind==='catalyst'||kind==='bombflower'||kind==='fort')&&IMG[key]&&/^#[0-9a-f]{6}$/i.test(s.col||''))im=tint(key,s.col+'66');
    const size=(kind==='sporeShot'?.27:kind==='frostShot'?.32:kind==='egg'?.44:kind==='bug'?.52:kind==='fort'?1.12:kind==='frost'?.78:kind==='ember'?.91:.82)*range;
    const w=T*size*(.55+.45*a),h=w*im.height/im.width,x=X(q.x),y=Y(q.y-(kind==='bug'||kind==='frostShot'||kind==='sporeShot'?.55:kind==='egg'?.45:0));
    g.save();g.globalAlpha*=fade;g.translate(x,y);if(kind==='bug')g.rotate(Math.atan2(q.vy,q.vx)+Math.PI/2);
    if(kind==='frostShot'){g.rotate((q.a||0)+Math.PI/2);g.scale(.55,1.45);}
    g.drawImage(im,-w/2,['bug','egg','frostShot','sporeShot'].includes(kind)?-h/2:-h,w,h);
    if(kind==='fort'&&q.blocks>0&&IMG.fx_barrier_active){const d=T*2*q.r;g.globalAlpha*=.38+.13*q.blocks;g.drawImage(IMG.fx_barrier_active,-d/2,-d/2,d,d);}
    g.restore();
  }
}


const g4SigD=(...a)=>{if(typeof g4Sig==='function')g4Sig(...a);};
// Generation 4 defense/support. Every follow-up is bounded and attributed to its recipe.
// Persistent queues are local to this battle; no recursive hurt-driven reactions.
function g4DefenseLive(e){return e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&e.hp>0;}
function g4DefenseData(){return B.g4DefenseData||(B.g4DefenseData={links:[],wells:[],echoes:[],marks:[]});}
function g4DefenseZap(s,e,d){if(!g4DefenseLive(e))return;g4Visual('bolt',s,e.x,e.y,0.85,.32,{x2:e.x,y2:e.y-2.5});g4Damage(s,e,d);}
function g4Defense(ev,c){
 const {s,o,state:z,bank:b,x,y,a,e,d,dt,q}=c;
 if(!s||!z||!b)return;
 const power=Math.max(0,s.dmg||0),cap=(v,n)=>Math.min(n,(v||0)+1),eligible=g4DefenseLive;
 // 33: each true orb block stores one band; the next aura has up to 4 bands for 1.5s.
 if(s.newE33){
  if(ev==='block'&&q)b.aurora=cap(b.aurora,4);
  if(ev==='cast'&&b.aurora){z.aurora=b.aurora;b.aurora=0;z.auroraEnd=B.t+1.5;z.auroraNext=B.t; }
  if(ev==='step'&&z.aurora&&B.t<z.auroraEnd&&B.t>=z.auroraNext){
   g4SigD(33,x,y);z.auroraNext=B.t+.38;const r=(o.k==='aura'?o.r||2:1.65)+.15*z.aurora;
   g4Visual('ring',s,x,y,r,.35,{col:'#9bf8d9'});
   g4Area(s,x,y,r,power*.12*z.aurora,5,'fx_aura_sheet');
  }
 }
 // 34: actual consumed orb barrier sends one short, wall-clipped freezing shock wave
 // toward the stopped projectile (incoming direction reversed if exactly centered).
 if(s.newE34&&ev==='block'&&q&&!c.global&&!(b.diamondNext>B.t)){
  b.diamondNext=B.t+.28;
  const p={x:B.p.x,y:B.p.y},dir=Math.hypot(q.x-p.x,q.y-p.y)>.08?Math.atan2(q.y-p.y,q.x-p.x):Math.atan2(-(q.vy||0),-(q.vx||1));
  const range=3.7,hit=new Set();
  for(let i=0;i<3;i++)g4Later(i*.12,()=>{
   const reach=(i+1)*range/3,far=Math.min(reach,quakeWall(p.x,p.y,dir,reach));if(far<.1)return;
   const xx=p.x+Math.cos(dir)*far,yy=p.y+Math.sin(dir)*far;
   g4SigD(34,xx,yy);g4Visual('ring',s,xx,yy,.7,.24,{col:'#c8f4ff'});
   for(const target of B.en){if(hit.size>=6)break;if(!eligible(target)||hit.has(target))continue;
    const dx=target.x-p.x,dy=target.y-p.y,u=dx*Math.cos(dir)+dy*Math.sin(dir),v=Math.abs(-dx*Math.sin(dir)+dy*Math.cos(dir));
    if(u<0||u>far+.18||v>.7+(target.r||0)*.4||!los(p.x,p.y,target.x,target.y))continue;
    hit.add(target);g4Damage(s,target,power*.55);target.frz=Math.max(target.frz||0,target.big?.22:.65);
   }
  });
 }
 // 35: reflect only at a true wall; return travel has up to 3 accumulated rainbow bands.
 if(s.newE35){
  if(ev==='reflect'&&c.phase==='wall'){z.rondo=cap(z.rondo,3);g4Visual('ring',s,x,y,.5,.25,{col:'#eac2f7'});}
  if(ev==='trail'&&o.ret&&z.rondo&&!(z.rondoAt>B.t)&&Math.hypot(x-c.fromX,y-c.fromY)>.03){
   g4SigD(35,x,y);z.rondoAt=B.t+.10;z.rondoN=(z.rondoN||0)+1;if(z.rondoN<=12)
    g4Line(s,c.fromX,c.fromY,x,y,.16+.08*z.rondo,power*.14*z.rondo,3,'fx_beam_sheet');
  }
 }
 // 36: wall reflection spawns a moving ghost wave, not a radial explosion.
 if(s.newE36&&ev==='reflect'&&c.phase==='wall'&&(z.moonWave||0)<2&&Number.isFinite(c.reflectA??a)){
  const list=g4DefenseData().echoes;if(list.length<12){z.moonWave=(z.moonWave||0)+1;list.push({s,x,y,a:c.reflectA??a,t:0,got:new Set()});g4SigD(36,x,y);g4Visual('ring',s,x,y,.6,.32,{col:'#c7eaff'});}
 }
 // 37: bank actual canceled or absorbed projectiles and spend three on next valid strike.
 if(s.newE37){
  if(ev==='absorb'&&q)b.magnet=cap(b.magnet,6);
  if(ev==='cast'&&b.magnet>=3){z.magnet=true;}
  if(ev==='hit'&&z.magnet&&eligible(e)&&b.magnet>=3){z.magnet=false;b.magnet-=3;g4Later(.25,()=>{g4SigD(37,e.x,e.y);g4DefenseZap(s,e,power*.82);});}
 }
 // 38 / 40: real chain order, including ranked branches only when the dispatcher
 // reports actual damage. No geometric guess of an enemy that wasn't hit.
 if((s.newE38||s.newE40)&&ev==='hit'&&e&&d>0){
  const seen=z.chainSeen||(z.chainSeen=new Set());
  if(!seen.has(e)&&seen.size<5){
   const prev=z.chainPrev;seen.add(e);z.chainPrev=e;
   if(prev&&prev!==e&&Math.hypot(prev.x-e.x,prev.y-e.y)<5&&los(prev.x,prev.y,e.x,e.y)){
    if(s.newE38&&eligible(prev)&&eligible(e)){
     const list=g4DefenseData().links;
     if(list.length<24&&!list.some(q=>q.s.stat.key===s.stat.key&&((q.u===prev&&q.v===e)||(q.v===prev&&q.u===e))))
      list.push({s,u:prev,v:e,end:B.t+3.2,next:B.t, budget:power*2});
     g4Visual('bolt',s,prev.x,prev.y,.4,.35,{x2:e.x,y2:e.y,col:'#b9df70'});
    }
    if(s.newE40){g4Line(s,prev.x,prev.y,e.x,e.y,.26,power*.34,5,'fx_beam_sheet');g4SigD(40,e.x,e.y);}
   }
  }
 }
 if(s.newE38&&ev==='damage'&&d>0&&e){
  const link=g4DefenseData().links.find(q=>q.s.stat.key===s.stat.key&&q.end>B.t&&q.next<=B.t&&q.budget>0&&(q.u===e||q.v===e)&&eligible(q.u===e?q.v:q.u));
  if(link){const t=link.u===e?link.v:link.u;
   if(Math.hypot(t.x-e.x,t.y-e.y)<=5&&los(e.x,e.y,t.x,t.y)){
    const dd=Math.min(link.budget,d*.26,power*.65);if(dd>0){link.next=B.t+.12;link.budget-=dd;g4Visual('bolt',s,e.x,e.y,.4,.2,{x2:t.x,y2:t.y,col:'#b9df70'});g4Damage(s,t,dd);g4SigD(38,t.x,t.y);}
   }
  }
 }
 // 39: one completed full turn with a real hit, then one other slot gains time.
 if(s.newE39&&o.k==='sat'){
  if(ev==='hit'&&d>0)z.orbitHit=true;
  if(ev==='step'){
   const rev=Math.floor(Math.max(0,o.o||0)/(Math.PI*2));
   if(z.orbitRev===undefined)z.orbitRev=0;
   if(rev>z.orbitRev){z.orbitRev=rev;if(z.orbitHit&&!z.orbitPaid){
    const dest=B.slots.filter(v=>v.s.stat.key!==s.stat.key&&!v.ready&&v.reT>0).sort((u,v)=>v.reT-u.reT)[0];
    if(dest){const before=dest.reT;dest.reT=Math.max(.08,dest.reT-.65);combatSupport(s.stat,8*Math.max(0,before-dest.reT)/.65);z.orbitPaid=true;g4SigD(39,B.p.x,B.p.y);g4Visual('ring',s,B.p.x,B.p.y,1.3,.35,{col:'#ffe487'});}
   }z.orbitHit=false;}
  }
 }
 // 41: one synchronized batch per source, 6 unique targets, poison increases delayed damage.
 if(s.newE41&&ev==='hit'&&d>0&&eligible(e)){
  if(!b.thunderMarks)b.thunderMarks=[];
  if(!b.thunderMarks.includes(e)&&b.thunderMarks.length<6){
   b.thunderMarks.push(e);g4Visual('ring',s,e.x,e.y,.36,.65,{col:'#eaff89'});
   if(!b.thunderPending){b.thunderPending=true;g4Later(.72,()=>{
    const targets=b.thunderMarks;b.thunderMarks=[];b.thunderPending=false;
    for(const t of targets)if(eligible(t)){g4DefenseZap(s,t,power*(t.poiT>0?.76:.52));g4SigD(41,t.x,t.y);}
   });}
  }
 }
 // 42: next different real launch gets one modest damage multiplier, no reload spam.
 if(s.newE42&&ev==='absorb'&&q)b.prism=cap(b.prism,3);
 if(s.newE42&&ev==='precast'&&b.prism>0&&c.slot&&c.slot.s.stat.key!==s.stat.key&&!c.slot.small&&!c.slot.g4Boost){
  c.slot.g4Boost=1+.14*b.prism;combatSupport(s.stat,4*b.prism);b.prism=0;g4SigD(42,B.p.x,B.p.y);g4Visual('ring',s,B.p.x,B.p.y,.9,.33,{col:'#f4c8ff'});
 }
 // 52: first actual hit anchors a singularity for 1.8 seconds. Only captured
 // hostile shots power the light release. Max 8 bullets, max 2 active per battle.
 if(s.newE52&&ev==='hit'&&d>0&&e&&!z.horizon){
  z.horizon=true;const list=g4DefenseData().wells;
  if(list.length<2)list.push({s,o,x:e.x,y:e.y,end:B.t+1.8,charge:0,r:2.4,next:B.t});
 }
}
function g4DefenseTick(dt){
 const pool=B.g4DefenseData;if(!pool)return;
 pool.links=pool.links.filter(q=>q.end>B.t&&q.budget>0&&g4DefenseLive(q.u)&&g4DefenseLive(q.v));
 // Moon echoes advance and can damage each enemy once. Center line stops at a wall.
 for(const f of pool.echoes){if(f.dead)continue;f.t+=dt;const speed=6.2,dx=Math.cos(f.a)*speed*dt,dy=Math.sin(f.a)*speed*dt,nx=f.x+dx,ny=f.y+dy;
  if(f.t>.75||solid(nx,ny)||!los(f.x,f.y,nx,ny)){f.dead=true;continue;}f.x=nx;f.y=ny;
  if(!(f.drawAt>B.t)){f.drawAt=B.t+.06;g4Visual('ring',f.s,nx,ny,.58,.15,{col:'#c4eaff'});}
  for(const e of B.en){if(f.got.size>=5)break;if(!g4DefenseLive(e)||f.got.has(e)||!los(nx,ny,e.x,e.y))continue;
   const ex=e.x-nx,ey=e.y-ny,u=ex*Math.cos(f.a)+ey*Math.sin(f.a),v=Math.abs(-ex*Math.sin(f.a)+ey*Math.cos(f.a));
   if(Math.abs(u)<=.35+(e.r||0)&&v<=.9+f.t*.5){f.got.add(e);g4Damage(f.s,e,f.s.dmg*.38);}
  }
 }
 pool.echoes=pool.echoes.filter(f=>!f.dead);
 for(const w of pool.wells){
  if(w.dead)continue;
  if(w.charge>=8||B.t>=w.end){
   w.dead=true;if(w.charge){g4SigD(52,w.x,w.y);g4Visual('ring',w.s,w.x,w.y,2.7,.45,{col:'#fff2ba'});g4Area(w.s,w.x,w.y,2.7,w.s.dmg*(.35+.18*w.charge),7,'fx_boom_sheet');}continue;
  }
  if(B.t>=w.next){w.next=B.t+.15;g4Visual('ring',w.s,w.x,w.y,w.r,.2,{col:'#aa91ee'});}
  for(const q of B.eb){if(q.dead||w.charge>=8)continue;const dx=w.x-q.x,dy=w.y-q.y,r=Math.hypot(dx,dy);
   if(r>w.r||!los(w.x,w.y,q.x,q.y))continue;
   if(r<.62){q.dead=true;w.charge++;g4Visual('ring',w.s,q.x,q.y,.35,.2,{col:'#ffecc0'});g4Emit('absorb',w.s,w.o,{q,x:q.x,y:q.y});}
   else {const n=Math.min(r-.6,dt*3.2);q.x+=dx/r*n;q.y+=dy/r*n;}
  }
 }
 pool.wells=pool.wells.filter(w=>!w.dead);
}
function g4DefenseReset(){B.g4DefenseData=null;}
function g4DefenseDraw(){
 const pool=B.g4DefenseData;if(!pool)return;
 g.save();
 for(const w of pool.wells){
  const r=w.r*T;g.fillStyle='rgba(31,18,61,.32)';g.beginPath();g.ellipse(X(w.x),Y(w.y),r,r*.78,0,0,Math.PI*2);g.fill();
  g.strokeStyle='#c9b4f3';g.lineWidth=2;g.stroke();
  g.beginPath();g.ellipse(X(w.x),Y(w.y),r*(.28+w.charge*.035),r*(.22+w.charge*.027),0,0,Math.PI*2);g.fillStyle='rgba(19,10,34,.85)';g.fill();g.strokeStyle='#f6d993';g.stroke();
 }
 for(const link of pool.links){
  if(!g4DefenseLive(link.u)||!g4DefenseLive(link.v)||!los(link.u.x,link.u.y,link.v.x,link.v.y))continue;
  g.beginPath();g.moveTo(X(link.u.x),Y(link.u.y-.25));g.lineTo(X(link.v.x),Y(link.v.y-.25));g.strokeStyle='rgba(156,222,102,.65)';g.lineWidth=2;g.stroke();
 }
 g.restore();
}


const g4SigT=(...a)=>{if(typeof g4Sig==='function')g4Sig(...a);};
// Generation 4 terrain/aim group (#43–51). All geometry in floor units;
// supplemental damage uses the common non-recursive attributed g4Damage path.
function g4TerrainLive(e){return !!e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&e.hp>0;}
function g4TerrainClip(ax,ay,bx,by){
  if(![ax,ay,bx,by].every(Number.isFinite)||solid(ax,ay))return null;
  const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);
  if(len<.025)return null;
  const a=Math.atan2(dy,dx),r=Math.min(len,quakeWall(ax,ay,a,len));
  if(r<.025)return null;
  return {ax,ay,bx:ax+Math.cos(a)*r,by:ay+Math.sin(a)*r,a,len:r};
}
function g4TerrainNear(x,y,r,max=6){
  if(solid(x,y))return [];
  return B.en.filter(e=>g4TerrainLive(e)&&Math.hypot(e.x-x,e.y-y)<r+(e.r||0)&&los(x,y,e.x,e.y))
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)).slice(0,max);
}
function g4TerrainLineHits(seg,w,max=8){
  if(!seg)return [];
  const {ax,ay,bx,by}=seg,dx=bx-ax,dy=by-ay,ll=dx*dx+dy*dy;
  return B.en.filter(e=>{
    if(!g4TerrainLive(e))return false;
    const t=Math.max(0,Math.min(1,((e.x-ax)*dx+(e.y-ay)*dy)/ll)),x=ax+t*dx,y=ay+t*dy;
    return Math.hypot(e.x-x,e.y-y)<=w+(e.r||0)&&!solid(x,y)&&los(x,y,e.x,e.y);
  }).sort((a,b)=>Math.hypot(a.x-ax,a.y-ay)-Math.hypot(b.x-ax,b.y-ay)).slice(0,max);
}
// Trace only the actual, clipped path. Adjacent microsegments are bounded
// by a per-cast distance accumulator; reflections flush/reset the chunk.
function g4TerrainTrace(c,key,minLen,maxChunks,fn){
  const {state}=c;
  const v=g4TerrainClip(c.fromX,c.fromY,c.x,c.y);
  if(!v)return;
  const t=state[key]||(state[key]={n:0,seg:null});
  if(t.n>=maxChunks)return;
  const q=t.seg;
  if(q&&Math.hypot(q.bx-v.ax,q.by-v.ay)<.10&&Math.cos(q.a-v.a)>.965){
    q.bx=v.bx;q.by=v.by;q.len=Math.hypot(q.bx-q.ax,q.by-q.ay);
  }else{
    if(q&&q.len>.10&&t.n<maxChunks){t.n++;fn(q);}
    t.seg=v;
  }
  if(t.seg.len>=minLen&&t.n<maxChunks){t.n++;fn(t.seg);t.seg=null;}
}
function g4TerrainFlush(c,key,maxChunks,fn){
  const t=c.state[key];
  if(t?.seg&&t.n<maxChunks&&t.seg.len>.10){t.n++;fn(t.seg);t.seg=null;}
}
function g4TerrainQuakePoints(c,id){
  const {s,o,state}=c;
  if(state[id])return;
  state[id]=true;
  const x=o.ox??c.x,y=o.oy??c.y,a=o.a??c.a,range=Math.min(1.6,s.rangeScale||1);
  if(![x,y,a].every(Number.isFinite))return;
  const reach=Math.min(o.maxR||10,7.5*range),max=Math.min(6,Math.floor(reach/1.35)),wall=quakeWall(x,y,a,reach);
  for(let i=1;i<=max;i++){
    const d=i*1.35;if(d+.15>=wall)break;
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
    // The actual parent reaches each location before the new terrain effect.
    g4Later(d/(o.v||6.5),()=>{
      if(solid(px,py)||quakeWall(x,y,a,d)!==Infinity)return;
      if(id===43){
        g4Visual('img',s,px,py-.2,.64,.30,{img:'fx_thunder_hammer'}); // vertical clay hammer pillar
        g4Visual('bolt',s,px,py,.55,.24,{x2:px,y2:py-2.2,col:s.col});
        g4Area(s,px,py,.72*range,s.dmg*.82,4,'fx_quake_sheet');g4Count(43);g4SigT(43,px,py);
      } else {
        // Ice is laid on this path; only this same patch can shatter.
        g4Visual('img',s,px,py,.60*range,.56,{img:'fx_ice'});
        for(const e of g4TerrainNear(px,py,.60*range,4)){e.slow=Math.max(e.slow||0,.60);e.slowK=e.big?.85:.55;}
        g4Later(.52,()=>{
          if(solid(px,py)||quakeWall(x,y,a,d)!==Infinity)return;
          g4Area(s,px,py,.82*range,s.dmg*.75,4,'fx_quake_sheet');
          g4Visual('img',s,px,py,.60*range,.3,{img:'fx_ice'});g4Count(49);g4SigT(49,px,py);
        });
      }
    });
  }
}
function g4TerrainNeedles(c){
  const s=c.s,state=c.state;
  return q=>g4Later(.33,()=>{
    const line=g4TerrainClip(q.ax,q.ay,q.bx,q.by);
    if(!line)return;
    // A target riding a long line cannot take a hit from every microsegment.
    const cooldown=state.g4NeedleCD||(state.g4NeedleCD=new Map());
    g4Line(s,line.ax,line.ay,line.bx,line.by,.11,0,0,'fx_beam_sheet');
    for(const e of g4TerrainLineHits(line,.11,5)){
      if(cooldown.get(e)>B.t)continue;
      cooldown.set(e,B.t+.30);g4Damage(s,e,s.dmg*.44);
    }
    g4Count(46);g4SigT(46,line.bx,line.by);
  });
}
function g4TerrainWaveEcho(c){
  const s=c.s,state=c.state,range=Math.min(1.7,s.rangeScale||1);
  // f.w is the native half-width. Echo follows the real centerline and has
  // its own narrower swept band with line-of-sight from nearest point.
  const w=Math.max(.35,Math.min(1.45*range,(c.o.w||.7*range)*.72));
  return q=>g4Later(.43,()=>{
    const line=g4TerrainClip(q.ax,q.ay,q.bx,q.by);
    if(!line)return;
    g4Line(s,line.ax,line.ay,line.bx,line.by,w,0,0,'fx_wave_sheet');
    const hit=state.g4FluidHit,done=state.g4FluidDone||(state.g4FluidDone=new Set());
    for(const e of g4TerrainLineHits(line,w,8)){
      if(!hit?.has(e)||done.has(e)||done.size>=8)continue;
      done.add(e);g4Damage(s,e,s.dmg*1.15);
      g4Visual('ring',s,e.x,e.y,.66,.25);g4Count(50);g4SigT(50,e.x,e.y);
    }
  });
}
function g4TerrainHeat(c){
  const {state,s,o}=c,seg=g4TerrainClip(c.fromX,c.fromY,c.x,c.y);
  if(!seg)return;
  const pts=state.g4CorridorOut||(state.g4CorridorOut=[]),made=state.g4CorridorMade||(state.g4CorridorMade=new Set());
  const n=Math.max(1,Math.ceil(seg.len/.27));
  for(let i=0;i<=Math.min(n,12);i++){
    const u=i/n,x=seg.ax+(seg.bx-seg.ax)*u,y=seg.ay+(seg.by-seg.ay)*u;
    if(!o.ret){
      if(pts.length<72&&(!pts.length||Math.hypot(x-pts.at(-1).x,y-pts.at(-1).y)>=.24))pts.push({x,y});
      continue;
    }
    if(made.size>=6)break;
    const old=pts.find(p=>Math.hypot(p.x-x,p.y-y)<.34&&los(p.x,p.y,x,y));
    if(!old||solid(old.x,old.y))continue;
    const key=Math.floor(old.x/.75)+','+Math.floor(old.y/.75);
    if(made.has(key))continue;
    const list=B.g4TerrainHeat||(B.g4TerrainHeat=[]);
    if(list.length>=32)break;
    made.add(key);
    list.push({x:old.x,y:old.y,r:.60*Math.min(1.6,s.rangeScale||1),until:B.t+1.5,next:B.t,s});
    g4Count(47);g4SigT(47,old.x,old.y);
  }
}
function g4TerrainTick(dt){
  const list=B.g4TerrainHeat;if(!list)return;
  const hitCD=B.g4TerrainHeatHit||(B.g4TerrainHeatHit=new Map());
  for(const q of list){
    if(q.until<=B.t||q.next>B.t||solid(q.x,q.y))continue;
    q.next=B.t+.38;
    // Visual area is exactly the damaging radius; overlapping patches share
    // a target cooldown across the field even when many orbs are present.
    g4Visual('ring',q.s,q.x,q.y,q.r,.34,{col:'#ff813d'});
    g4Visual('img',q.s,q.x,q.y-.15,q.r*.80,.30,{img:'fx_fire'});
    for(const e of g4TerrainNear(q.x,q.y,q.r,4)){
      if(hitCD.get(e)>B.t)continue;
      hitCD.set(e,B.t+.38);g4Damage(q.s,e,q.s.dmg*.28);
    }
  }
  B.g4TerrainHeat=list.filter(q=>q.until>B.t&&!solid(q.x,q.y));
  for(const [e,t] of hitCD)if(t<=B.t||!g4TerrainLive(e))hitCD.delete(e);
}
function g4TerrainReset(){B.g4TerrainHeat=[];B.g4TerrainHeatHit=new Map();}
function g4TerrainDraw(){} // Existing common FX render each bounded footprint.
function g4Terrain(ev,c){
  const {s,o,state,bank,e,crit}=c,range=Math.min(1.65,s.rangeScale||1);
  if(s.newE43&&ev==='cast'&&o.k==='quake')g4TerrainQuakePoints(c,43);
  if(s.newE44&&ev==='reflect'&&c.phase==='wall'&&!state.g4PressureDone){
    const x=c.x,y=c.y;
    if(![x,y].every(Number.isFinite)||solid(x,y))return;
    state.g4PressureDone=true;
    g4Visual('ring',s,x,y,1.65*range,.48,{col:'#f5c4a5'});
    g4Later(.46,()=>{if(solid(x,y))return;g4Area(s,x,y,1.65*range,s.dmg*1.35,6,'fx_boom_sheet');g4Count(44);g4SigT(44,x,y);});
  }
  if(s.newE45&&ev==='cast'&&o.k==='beam'&&!state.g4SailDone){
    state.g4SailDone=true;
    const p=(c.pts||o.pts||[]),seg=p.length>1?g4TerrainClip(...p[0],...p[1]):null;
    if(seg){
      // Three accelerating crests of one straight, wall-limited light sail.
      // Each crest sweeps a larger part of the real first beam leg.
      const r=Math.min(seg.len,8.5*range),a=seg.a,hits=new Map();
      for(let i=1;i<=3;i++)g4Later([0,.18,.30][i-1],()=>{
        const f=r*[.40,.73,1][i-1],ray=g4TerrainClip(seg.ax,seg.ay,seg.ax+Math.cos(a)*f,seg.ay+Math.sin(a)*f);
        if(!ray)return;
        g4Line(s,ray.ax,ray.ay,ray.bx,ray.by,.34*range,0,0,'fx_beam_sheet');
        for(const e of g4TerrainLineHits(ray,.34*range,7)){
          const n=hits.get(e)||0;if(n>=2)continue;
          hits.set(e,n+1);g4Damage(s,e,s.dmg*(.30+.10*i));
          if(g4TerrainLive(e))move(e,Math.cos(a)*(.24+.12*i)*(e.big?.3:1),Math.sin(a)*(.24+.12*i)*(e.big?.3:1),e.br||.25);
        }
        g4Count(45);g4SigT(45,ray.bx,ray.by);
      });
    }
  }
  if(s.newE46&&(ev==='trail'||ev==='expire'||ev==='reflect')){
    const fn=g4TerrainNeedles(c);
    if(ev==='trail')g4TerrainTrace(c,'g4NeedleTrace',.85,16,fn);
    else g4TerrainFlush(c,'g4NeedleTrace',16,fn);
  }
  if(s.newE47&&ev==='trail')g4TerrainHeat(c);
  if(s.newE48&&ev==='hit'&&crit&&g4TerrainLive(e)){
    const marks=bank.g4EclipseMarks||(bank.g4EclipseMarks=new Map());
    for(const [q,t] of marks)if(t<=B.t||!g4TerrainLive(q))marks.delete(q);
    if(!marks.has(e)&&marks.size<8){
      marks.set(e,B.t+2.0);
      g4Visual('img',s,e.x,e.y-.45,.44,.72,{img:'fx_star'});
      // One delayed source mark, up to three visible adjacent recipients.
      // No re-mark / poison-spread recursion; each target has two ticks.
      g4Later(.72,()=>{
        if(!g4TerrainLive(e))return;
        g4Count(48);g4SigT(48,e.x,e.y);g4Visual('ring',s,e.x,e.y,.8,.35,{col:'#8d58ba'});
        const foes=[e,...g4TerrainNear(e.x,e.y,1.30*range,4).filter(q=>q!==e)].slice(0,4);
        for(const q of foes){
          g4Visual('img',s,q.x,q.y-.25,.45,.45,{img:'fx_poison'});
          g4Damage(s,q,s.dmg*(q===e?.66:.25));
          g4Later(.50,()=>{if(g4TerrainLive(q)){g4Damage(s,q,s.dmg*(q===e?.42:.20));g4Visual('img',s,q.x,q.y-.25,.35,.3,{img:'fx_poison'});}});
        }
      });
    }
  }
  if(s.newE49&&ev==='cast'&&o.k==='quake')g4TerrainQuakePoints(c,49);
  if(s.newE50){
    if(ev==='hit'&&g4TerrainLive(e)){const q=state.g4FluidHit||(state.g4FluidHit=new Set());if(q.size<8)q.add(e);}
    if(ev==='trail'||ev==='expire'||ev==='reflect'){
      const fn=g4TerrainWaveEcho(c);
      if(ev==='trail')g4TerrainTrace(c,'g4FluidTrace',.65,18,fn);
      else g4TerrainFlush(c,'g4FluidTrace',18,fn);
    }
  }
  if(s.newE51){
    if(ev==='hit'&&c.d>0&&!(bank.g4DawnNext>B.t)){
      bank.g4DawnNext=B.t+.20;bank.g4DawnCharge=Math.min(5,(bank.g4DawnCharge||0)+1);
      g4Visual('ring',s,B.p.x,B.p.y,.50+.12*bank.g4DawnCharge,.23,{col:'#fff3b0'});
      if(bank.g4DawnCharge===5)g4Visual('img',s,B.p.x,B.p.y-.8,.75,.50,{img:'fx_blade'});
    }
    if(ev==='cast'&&bank.g4DawnCharge>=5&&!state.g4DawnReleased){
      state.g4DawnReleased=true;bank.g4DawnCharge=0;
      const a=c.a??o.a,x=c.x,y=c.y;if(![x,y,a].every(Number.isFinite))return;
      const hits=new Map();g4Count(51);g4SigT(51,x,y);
      g4Visual('img',s,x,y-.7,1.3,.42,{img:'fx_blade'});
      for(const d of [-.38,0,.38]){
        const ray=g4TerrainClip(x,y,x+Math.cos(a+d)*11*range,y+Math.sin(a+d)*11*range);if(!ray)continue;
        g4Line(s,ray.ax,ray.ay,ray.bx,ray.by,.44*range,0,0,'fx_beam_sheet');
        for(const e of g4TerrainLineHits(ray,.44*range,7)){
          const n=hits.get(e)||0;if(n>=2||(!n&&hits.size>=12))continue;
          hits.set(e,n+1);g4Damage(s,e,s.dmg*(n?1.05:2.25));
        }
      }
    }
  }
}


// Generation 5 #54–62. Bounded moving effects reuse the exact common swept
// collision helpers; a generated attack never calls strike or produces colors.
function g5TwoAObjects(){return B.g5TwoAObjects||(B.g5TwoAObjects=[]);}
function g5TwoAAdd(type,s,x,y,a,l,r,d,extra={}){
 const list=g5TwoAObjects();if(list.length>=36||list.filter(z=>z.type===type).length>=14||solid(x,y))return null;
 const q={type,s,x,y,a,l,r,d,born:B.t,seen:new Set(),...extra};list.push(q);return q;
}
function g5TwoASeal(s,e,t){
 if(!g4Live(e)||e.g5PrisonNext>B.t)return false;
 const dur=e.big?Math.min(.38,t):t;e.g5PrisonNext=B.t+(e.big?3.5:2.3);
 e.orbSealUntil=Math.max(e.orbSealUntil||0,B.t+dur);e.mute=Math.max(e.mute||0,e.orbSealUntil);e.cd=Math.max(e.cd||0,dur+.05);for(const sl of e.slots||[])if(!sl.act)sl.cd=Math.max(sl.cd||0,dur+.05);
 combatSupport(s.stat,dur*2);return true;
}
function g5TwoAReturn(s,z,pts){
 if(!pts||pts.length<2||z.g5Return)return;z.g5Return=true;
 const path=pts.slice(0,24).map(p=>p.slice()).reverse(),seen=new Set();
 for(let i=1;i<path.length;i++)g4Later(.26+(i-1)*.035,()=>{
  const [ax,ay]=path[i-1],[bx,by]=path[i],end=g4Clip(ax,ay,bx,by);if(!end)return;
  g4Line(s,ax,ay,...end,.33*orbRange(s),0,0,'fx_wave_sheet');
  for(const e of B.en)if(g4Live(e)&&seen.size<7&&!seen.has(e)&&segD(e.x,e.y,ax,ay,...end)<e.r+.33*orbRange(s)&&los(ax,ay,e.x,e.y)){seen.add(e);g4Damage(s,e,s.dmg*.58);}
  if(i===1){g4Count(57);g4Sig(57,ax,ay);}
 });
}
function g5WindHit(s,n,e,p){
 const b=g4Bank(s),cd=b.g5WindHits||(b.g5WindHits=new Map());for(const [q,t] of cd)if(t<=B.t||!g4Live(q))cd.delete(q);
 if(!g4Live(e)||cd.has(e)||cd.size>=8)return;
 cd.set(e,B.t+.5);const dx=n.x-p.x,dy=n.y-p.y,L=hyp(dx,dy)||1;
 if(!e.big)move(e,-dy/L*.48,dx/L*.48,e.br);g4Damage(s,e,s.dmg*.28);
 g4Visual('ring',s,n.x,n.y,.65*orbRange(s),.22,{col:'#a4e6ce'});g4Sig(55,n.x,n.y);g4Count(55);
}
function g5TwoA(ev,c){
 const {s,o,state:z,bank:b,e,q,x,y,a}=c,R=orbRange(s),primary=!o.mini&&!o.small&&!o.rankExtra&&!o.dv;
 if(s.newE54&&ev==='status'&&primary&&c.d>0&&g4Live(e)&&(c.wasFrz||e.frz>0)&&(e.burnT>0&&e.burn>0)&&g4Cd(b,'steamAt',.35)){
  b.steam=Math.min(3,(b.steam||0)+1);g4Visual('ring',s,e.x,e.y,.42+.12*b.steam,.28,{col:'#c8d8df'});
  if(b.steam>=3){b.steam=0;const dir=Number.isFinite(a)?a:0,xx=e.x,yy=e.y;g4Line(s,xx,yy,xx+Math.cos(dir)*4.5*R,yy+Math.sin(dir)*4.5*R,.48*R,s.dmg*.9,7,'fx_wave_sheet');g4Sig(54,xx,yy);g4Count(54);}
 }
 if(s.newE55&&primary&&e&&((ev==='hit'&&o.k==='sat')||ev==='sathit')){const n=ev==='sathit'?(o.node||e):(satellitePoints(o).nodes.filter(n=>!n.sub).sort((u,v)=>hyp(e.x-u.x,e.y-u.y)-hyp(e.x-v.x,e.y-v.y))[0]||e);g5WindHit(s,n,e,o.carrier||B.p);}
 // #56 charge only genuine canceled hostile bullets belonging to this source.
 if(s.newE56&&ev==='absorb'&&!c.global&&q&&!q.orb&&primary){
  b.rod=Math.min(3,(b.rod||0)+1);g4Visual('img',s,x,y,.28+.06*b.rod,.25,{img:'fx_thunder'});
  if(b.rod===3&&g4Cd(b,'rodAt',.65)){b.rod=0;const foes=g4Targets(x,y,3.0*R,5);for(const t of foes){g4Visual('bolt',s,x,y,.3,.25,{x2:t.x,y2:t.y});g4Damage(s,t,s.dmg*.58);}g4Visual('ring',s,x,y,1.1*R,.28);g4Count(56);g4Sig(56,x,y);}
 }
 // #57 travel path is captured before each real swept step; contact draws
 // neighbours into the blade path and the backward trace is real damage.
 if(s.newE57&&primary&&ev==='trail'&&!o.ret){const p=z.path||(z.path=[[c.fromX,c.fromY]]),last=p.at(-1);if(hyp(x-last[0],y-last[1])>=.28){p.push([x,y]);if(p.length>24)p.shift();}}
 if(s.newE57&&primary&&ev==='hit'&&g4Cd(z,'gravCutAt',.25)){
  const dx=Math.cos(a),dy=Math.sin(a);
  for(const t of g4Targets(x,y,1.7*R,6)){if(t.big)continue;const u=clamp((t.x-x)*dx+(t.y-y)*dy,-1.1*R,1.1*R),xx=x+dx*u,yy=y+dy*u;move(t,(xx-t.x)*.52,(yy-t.y)*.52,t.br);}
  g4Visual('ring',s,x,y,.95*R,.25,{col:'#c6ade5'});
  if(!o.slot&&!['spin','wave','chain','tornado'].includes(o.k)&&!z.path?.length){const ax=x-dx*.8*R,ay=y-dy*.8*R,end=g4Clip(ax,ay,x+dx*.8*R,y+dy*.8*R);if(end)g5TwoAReturn(s,z,[[ax,ay],end]);}
 }
 if(s.newE57&&primary&&(ev==='expire'||ev==='trail'&&o.ret)&&z.path?.length>1)g5TwoAReturn(s,z,z.path);
 // #58 exactly one ordinary projectile from a consumed shield; reflection
 // travels backwards along its incoming vector rather than instantly targeting.
 if(s.newE58&&ev==='block'&&!c.global&&q&&!q.orb&&g4Cd(b,'castleAt',.25)){
  const vel=hyp(q.vx||0,q.vy||0);if(vel<.05)return;const dir=Math.atan2(-(q.vy||0),-(q.vx||0)),speed=clamp(vel,4,10);
  if(g5TwoAAdd('mirror',s,x,y,dir,1.1,.19*R,Math.min(s.dmg*.9,Math.max(1,q.dmg||s.dmg*.45)*2),{speed})){g4Count(58);g4Sig(58,x,y);}
 }
 if(s.newE59&&ev==='hit'&&primary&&g4Cd(z,'prisonAt',1.2)&&g4Live(e)){
  if(g5TwoAAdd('prison',s,x,y,0,1.65,1.5*R,0)){g4Count(59);g4Sig(59,x,y);}
 }
 // #60 successful physical acceleration on a genuine bounce, including
 // reflected native forms. One recharge per cast with a small source cap.
 if(s.newE60&&primary&&(ev==='speed'||ev==='reflect'&&typeof o.k==='string'&&!c.terminal||ev==='step'&&typeof o.k==='string'&&!['beam','wave','tornado'].includes(o.k))){
  const speed=c.speed??formAccel(o);if(speed>1.04&&speed>(z.g5LastSpeed||1)+.025){
   z.g5LastSpeed=speed;const n=z.g5ResonanceN||0,dest=B.slots.filter(sl=>sl.s.stat?.key!==s.stat?.key&&!sl.ready&&sl.reT>.06).sort((u,v)=>v.reT-u.reT)[0];
   if(dest&&n<3&&g4Cd(b,'engineAt',.35)){z.g5ResonanceN=n+1;const old=dest.reT;dest.reT=Math.max(.04,dest.reT-Math.min(.65,.18+(speed-1)*.48));combatSupport(s.stat,2*(old-dest.reT));g4Visual('bolt',s,x,y,.3,.25,{x2:B.p.x,y2:B.p.y});g4Count(60);g4Sig(60,x,y);}
  }
 }
 if(s.newE60&&primary&&ev==='cast'&&o.k==='beam'&&o.pts?.length>2){
  for(let i=1;i<Math.min(4,o.pts.length-1);i++)g4Later(.08*i,()=>g5TwoA('speed',{...c,x:o.pts[i][0],y:o.pts[i][1],speed:accelFactor(s,i)}));
 }
 // #61 the true native explosion triggers three independently visible
 // projectiles. Impact/expiry makes a small wall-safe blast once per fragment.
 if(s.newE61&&ev==='bomb'&&primary&&g4Cd(z,'splitBombAt',.65)){
  const n=z.g5BombN||0;if(n>=2)return;z.g5BombN=n+1;
  let made=0;for(let i=0;i<3;i++){const dir=a+(i-1)*.85;if(g5TwoAAdd('bomb',s,x,y,dir,.45+i*.15,.23*R,s.dmg*.48,{speed:4.2,blast:.72*R,arm:.16+i*.08}))made++;}
  if(made){g4Count(61);g4Sig(61,x,y);}
 }
 // #62 extra HP only if vampirism really restored HP on a full poison stack.
 if(s.newE62&&ev==='vamp'&&c.gain>0&&e.poi>=5&&e.poiT>0&&g4Cd(b,'poisonBloodAt',.36)){
  const n=Math.max(0,Math.min(2,B.P.maxHp-B.hp));if(n>0){B.hp+=n;combatSupport(s.stat,2*n);g4Visual('bolt',s,x,y,.3,.32,{x2:B.p.x,y2:B.p.y,col:'#d69ba9'});fx('fx_heal',B.p.x,B.p.y-.6,.68,.35);hud();g4Sig(62,x,y);g4Count(62);}
 }
}
function g5TwoATick(dt){
 // #55 actual main and color satellite nodes drive the tangential blades.
 // Each enemy can only be carried once per .5s per equipped source.
 for(const n of B.satNodes||[]){const s=n.owner?.s;if(!s?.newE55||n.sub||n.owner.mini||!satNodeActive(n))continue;
  for(const e of g4Targets(n.x,n.y,.65*orbRange(s),3))g5WindHit(s,n,e,n.owner.carrier||B.p);
 }
 const list=B.g5TwoAObjects||[];
 for(const q of list.slice()){
  if(q.dead)continue;const {s,x,y,r,d}=q,age=B.t-q.born;
  if(q.type==='prison'){
   if(age>=q.l){q.dead=true;continue;}
   for(const e of g4Targets(x,y,r,6))if(!q.seen.has(e)&&q.seen.size<6&&g5TwoASeal(s,e,.9))q.seen.add(e);
   for(const b of B.eb)if(!b.dead&&!b.orb&&hyp(b.x-x,b.y-y)<r&&los(x,y,b.x,b.y))b.clockUntil=Math.max(b.clockUntil||0,B.t+.12);
   continue;
  }
  const xx=x+Math.cos(q.a)*q.speed*dt,yy=y+Math.sin(q.a)*q.speed*dt,end=g4Clip(x,y,xx,yy),wall=!end||hyp(end[0]-xx,end[1]-yy)>.015;
  if(end){q.x=end[0];q.y=end[1];}
  const e=B.en.find(e=>g4Live(e)&&segD(e.x,e.y,x,y,q.x,q.y)<e.r+r&&los(x,y,e.x,e.y));
  if(q.type==='mirror'&&e){g4Damage(s,e,d);g4Visual('pop',s,q.x,q.y,.4,.19);q.dead=true;}
  if(q.type==='bomb'&&(wall||age>=q.l||e&&age>=q.arm)){g4Area(s,q.x,q.y,q.blast,d,4);q.dead=true;}
  if(wall||age>=q.l)q.dead=true;
 }
 B.g5TwoAObjects=list.filter(q=>!q.dead);
}
function g5TwoADraw(){
 for(const q of B.g5TwoAObjects||[]){
  const u=clamp((B.t-q.born)/q.l,0,1);
  if(q.type==='prison'){artCircle('fx_ring_sheet',Math.floor(u*7),q.s.col,q.x,q.y,q.r,.5*(1-u*.55),.9);continue;}
  const im=IMG[q.type==='bomb'?'b_bomb':'b_mirror'];if(im?.width){g.save();g.translate(X(q.x),Y(q.y-LIFT*.4));g.rotate(q.a+(q.type==='bomb'?u*6:0));fsp(im,q.r*2.2);g.restore();}
  else artCircle('fx_hit_sheet',Math.min(4,Math.floor(u*5)),q.s.col,q.x,q.y,q.r,.8,.9);
 }
}
function g5TwoAReset(){B.g5TwoAObjects=[];}

// G5 #63–71. All objects are battle-local, bounded and damage cannot retrigger recipes.
const G5B_CAP={moon:[2,6],spore:[3,8],garden:[3,8],fault:[3,8],echo:[2,6],vortex:[2,6],blade:[2,6]};
function g5BAdd(kind,s,x,y,life,extra={}){
 const list=B.g5BObjects||(B.g5BObjects=[]),key=g4Key(s),[per,max]=G5B_CAP[kind];
 if(![x,y].every(Number.isFinite)||solid(x,y)||list.length>=28||list.filter(q=>q.kind===kind).length>=max||list.filter(q=>q.kind===kind&&q.key===key).length>=per)return null;
 const q={kind,s,key,x,y,born:B.t,until:B.t+life,next:B.t+.14,...extra};list.push(q);return q;
}
function g5BGate(b,k,dt){if(b[k]>B.t)return false;b[k]=B.t+dt;return true;}
function g5BEmit(id,q){if(q){g4Count(id);g4Sig(id,q.x,q.y);return true;}return false;}
function g5BSlow(e,d,k){if(!g4Live(e))return;const old=e.slow>0?e.slowK||1:1;e.slow=Math.max(e.slow||0,d);e.slowK=Math.min(old,e.big?Math.max(.78,k):k);}
function g5BTarget(x,y,r){return g4Targets(x,y,r,8).sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y))[0];}
function g5BMove(q,x,y,speed,dt){const dx=x-q.x,dy=y-q.y,l=hyp(dx,dy)||1,k=Math.min(l,speed*dt)/l;const end=g4Clip(q.x,q.y,q.x+dx*k,q.y+dy*k);if(!end)return false;[q.x,q.y]=end;return true;}
function g5BFault(s,x,y,bx,by){
 const end=g4Clip(x,y,bx,by);if(!end)return null;
 return g5BAdd('fault',s,x,y,2.6,{bx:end[0],by:end[1],w:.32*orbRange(s),next:B.t+.12});
}
function g5BVortices(s,x,y,a){
 const R=orbRange(s);let q=null;
 for(const side of [-1,1]){
  const v=a+side*.42,xx=x+Math.cos(v)*.12,yy=y+Math.sin(v)*.12;
  const n=g5BAdd('vortex',s,solid(xx,yy)?x:xx,solid(xx,yy)?y:yy,1.65,{a:v,side,R,next:B.t+.25});
  if(n)q=n;
 }
 return q;
}
function g5TwoB(ev,c){
 const {s,o,state:z,bank:b,e,x,y,a}=c;if(!s||!z||!b)return;
 const R=orbRange(s),hit=ev==='hit'&&g4Live(e),primary=!o.small&&!o.mini&&!o.rankExtra&&!o.dv;
 // 64: only its own actual canceled hostile bullet, not passive damage or ally absorption.
 if(s.newE64&&ev==='absorb'&&!c.global&&c.q?.dead&&!c.q.orb&&g5BGate(b,'two64',.45)){
  const target=g5BTarget(x,y,5.2*R);if(target){
   let q=null;for(let i=0;i<2;i++){const ang=Math.atan2(target.y-y,target.x-x)+(i?-.42:.42);q=g5BAdd('spore',s,x,y,2.1,{a:ang,side:i?1:-1,target,next:B.t+.14})||q;}
   g5BEmit(64,q);
  }
 }
 // 66: freeze the actual impact direction, never a line across solid terrain.
 if(s.newE66&&hit&&primary&&g5BGate(b,'two66',.60)){
  const ox=o.k==='quake'?o.ox:e.x-Math.cos(a)*.45*R,oy=o.k==='quake'?o.oy:e.y-Math.sin(a)*.45*R;
  g5BEmit(66,g5BFault(s,ox,oy,e.x+Math.cos(a)*1.05*R,e.y+Math.sin(a)*1.05*R));
 }
 // An empty quake still freezes its actual swept central fracture.
 if(s.newE66&&ev==='step'&&o.k==='quake'&&primary&&!z.two66Cast&&o.rad>.65*R){
  z.two66Cast=true;
  const rr=Math.min(o.maxR,3.4*R),ang=o.a; if(g5BGate(b,'two66',.6))g5BEmit(66,g5BFault(s,o.ox,o.oy,o.ox+Math.cos(ang)*rr,o.oy+Math.sin(ang)*rr));
 }
 // 67: sample physical late/return trail, replay precisely in both directions.
 if(s.newE67&&ev==='trail'&&primary){
  const returning=o.ret===true||!!(o.k&&Number.isFinite(o.l)&&o.t>=o.l*.52);
  if(returning&&!z.two67Ended){
   const p=z.two67Path||(z.two67Path=[[c.fromX,c.fromY]]);
   if(hyp(x-p[p.length-1][0],y-p[p.length-1][1])>=.22*R&&p.length<32)p.push([x,y]);
   if(p.length>=7&&!z.two67Done){z.two67Done=true;if(g5BGate(b,'two67',.65))g5BEmit(67,g5BAdd('echo',s,...p[0],3.2,{path:p,idx:1,dir:1,hit:new Map(),source:o,record:z,next:B.t+.19}));}
  }
 }
 if(s.newE67&&ev==='expire'&&primary){z.two67Ended=true;if(!z.two67Done&&z.two67Path?.length>=2){z.two67Done=true;const p=z.two67Path;if(g5BGate(b,'two67',.65))g5BEmit(67,g5BAdd('echo',s,...p[0],2.5,{path:p.slice(),idx:1,dir:1,hit:new Map(),next:B.t+.19}));}}
 // Stationary selected shapes have no return segment: echo actual impact ray.
 if(s.newE67&&hit&&primary&&o.k&&!['tornado','wave','spin','chain','virus'].includes(o.k)&&!z.two67Done&&g5BGate(b,'two67',.9)){
  const ax=o.x??B.p.x,ay=o.y??B.p.y,end=g4Clip(ax,ay,e.x,e.y);
  if(end){z.two67Done=true;g5BEmit(67,g5BAdd('echo',s,ax,ay,1.8,{path:[[ax,ay],end],idx:1,dir:1,hit:new Map(),next:B.t+.22}));}
 }
 // 68: true paired branches from the moving parent; color use splits at impact.
 if(s.newE68&&primary&&!z.two68&&((ev==='step'&&o.k==='tornado'&&o.t>.34)||hit&&o.k!=='tornado')){
  z.two68=true;if(g5BGate(b,'two68',.85))g5BEmit(68,g5BVortices(s,hit?e.x:x,hit?e.y:y,a));
 }
 // 71: strike's wind applies after the hit hook. Measure displacement next tick;
 // an enemy blocked against a wall does not count as being pushed.
 if(s.newE71&&hit&&primary&&g5BGate(b,'two71',.53)){
  const ox=e.x,oy=e.y;
  g4Later(.035,()=>{if(!g4Live(e))return;const dx=e.x-ox,dy=e.y-oy,d=hyp(dx,dy);if(d<.12||dx*Math.cos(a)+dy*Math.sin(a)<.10)return;
   g5BEmit(71,g5BAdd('blade',s,ox,oy,.72,{target:e,a:Math.atan2(dy,dx),travel:0,hit:new Set(),next:B.t+.08}));
  });
 }
}
function g5TwoBTick(dt){
 if(B.state!=='play')return;
 B.g5BObjects=(B.g5BObjects||[]).filter(q=>!q.dead&&q.until>B.t);
 // Mirror color on a selected moving form otherwise has no native mirror
 // collision handler. Cancel only actual nearby ordinary bullets at the
 // live spore/form body, once per .45s, then use the exact same absorb event.
 for(const f of B.fm||[]){
  const s=f.s;if(!s?.newE64||!s.mirror||f.mini||f.rankExtra||f.t>=f.l)continue;
  const b=g4Bank(s);if(b.two64Form>B.t)continue;
  const x=f.k==='wave'?f.fx:f.x,y=f.k==='wave'?f.fy:f.y;
  if(!Number.isFinite(x)||!Number.isFinite(y)||solid(x,y))continue;
  const q=B.eb.find(q=>!q.dead&&!q.orb&&hyp(q.x-x,q.y-y)<.45*orbRange(s)+q.r&&los(x,y,q.x,q.y));
  if(q){b.two64Form=B.t+.45;q.dead=true;B.mirK=(B.mirK||0)+1;g4Emit('absorb',s,f,{q,x:q.x,y:q.y});g4Visual('pop',s,q.x,q.y,.35,.2);}
 }
 // 63: pick an actual active orbiting satellite, then a crescent leaves its
 // orbit on a curved course. Existing orbital body and contact stay unchanged.
 for(const n of B.satNodes||[]){
  const s=n.owner?.s;if(!s?.newE63||n.sub||n.owner?.mini||n.owner?.rankExtra)continue;
  const R=orbRange(s),b=g4Bank(s),t=g5BTarget(n.x,n.y,3.6*R);
  if(t&&g5BGate(b,'two63',.85)){
   const a=Math.atan2(t.y-n.y,t.x-n.x);g5BEmit(63,g5BAdd('moon',s,n.x,n.y,1.6,{target:t,a:a+1.0,next:B.t+.08}));
  }
 }
 // Egg movement is sampled *after* native updates, including color eggs.
 for(const egg of B.eggs||[]){
  const s=egg.s,e=egg.host;if(!(s?.newE65||s?.newE70)||egg.dead||egg.state!=='attached'||!g4Live(e)||egg.rankExtra||(egg.mini&&egg.kind!=='color'))continue;
  const b=g4Bank(s),R=orbRange(s),z=egg.g5B||(egg.g5B={});
  if(z.host!==e){z.host=e;z.x=e.x;z.y=e.y;z.n=0;z.seals=0;z.sealAt=B.t;}
  if(s.newE65&&z.n<3&&hyp(e.x-z.x,e.y-z.y)>.67*R&&g5BGate(b,'two65',.52)){
   if(g5BEmit(65,g5BAdd('garden',s,z.x,z.y,3.05,{target:e,next:B.t+.40}))) {z.n++;z.x=e.x;z.y=e.y;}
  }
  // Short, finite interruption windows. Bosses get reduced duration; active
  // boss attack objects are not canceled nor permanent stun-lock possible.
  if(s.newE70&&z.seals<2&&!(z.sealAt>B.t)&&!(e.g5BSealAt>B.t)){
   const dur=e.big?.34:.88;e.g5BSealAt=B.t+(e.big?4.8:2.5);z.seals++;z.sealAt=B.t+2.7;
   e.orbSealUntil=Math.max(e.orbSealUntil||0,B.t+dur);e.mute=Math.max(e.mute||0,B.t+dur);e.cd=Math.max(e.cd||0,dur+.08);
   for(const sl of e.slots||[])if(!sl.act)sl.cd=Math.max(sl.cd||0,dur+.08);
   g4Visual('ring',s,e.x,e.y,.62*R,dur,{col:s.col});g4Count(70);g4Sig(70,e.x,e.y);
  }
 }
 // 69: manipulate only actual native flowers belonging to this orb. Pull
 // ordinary enemies toward flower, then concentrate a timed bonus shot.
 for(const t of B.tur||[]){
  const s=(B.slots||[]).find(sl=>sl.s.newE69&&sl.s.stat?.key===t.src?.key)?.s;if(!s||t.t>=t.l)continue;
  const R=orbRange(s);if(!t.g5B){t.g5B={next:B.t+.6,seen:false};g4Count(69);g4Sig(69,t.x,t.y);}
  for(const e of g4Targets(t.x,t.y,2.1*R,7))if(!e.big){const dx=t.x-e.x,dy=t.y-e.y,d=hyp(dx,dy);if(d>.36)move(e,dx/d*1.22*dt,dy/d*1.22*dt,e.br);}
  if(B.t>=t.g5B.next){t.g5B.next=B.t+.82;const e=g5BTarget(t.x,t.y,2.35*R);if(e){g4Damage(s,e,s.dmg*.34);g4Visual('bolt',s,t.x,t.y,.3,.22,{x2:e.x,y2:e.y});}}
 }
 for(const q of B.g5BObjects.slice()){
  const {s,kind}=q,R=orbRange(s);
  if(q.dead)continue;
  if(kind==='moon'||kind==='spore'||kind==='blade'){
   let e=q.target;if(!g4Live(e)||!los(q.x,q.y,e.x,e.y))e=q.target=g5BTarget(q.x,q.y,3.5*R);
   if(!e){q.dead=true;continue;}
   if(B.t<q.next)continue;
   const dx=e.x-q.x,dy=e.y-q.y,d=hyp(dx,dy),goal=Math.atan2(dy,dx),turn=kind==='moon'?6:kind==='spore'?8:11;
   q.a+=clamp(Math.atan2(Math.sin(goal-q.a),Math.cos(goal-q.a)),-turn*dt,turn*dt);
   const speed=kind==='moon'?6.7:kind==='spore'?5.8:10,ax=q.x,ay=q.y;
   if(!g5BMove(q,ax+Math.cos(q.a),ay+Math.sin(q.a),speed,dt)){q.dead=true;continue;}
   if(kind==='blade'){
    const w=.78*R;for(const z of g4Targets(q.x,q.y,w,5))if(!q.hit.has(z)){q.hit.add(z);g4Damage(s,z,s.dmg*.58);}if(d<.22+e.r)q.dead=true;
   }else if(segD(e.x,e.y,ax,ay,q.x,q.y)<e.r+.20*R&&los(q.x,q.y,e.x,e.y)){
    if(kind==='spore')virusMark(e,s,true);
    g4Damage(s,e,s.dmg*(kind==='moon'?.49:.27));g4Visual('pop',s,q.x,q.y,.36*R,.22);q.dead=true;
   }
  }else if(kind==='garden'){
   if(B.t>=q.next){q.next=B.t+.68;const e=g5BTarget(q.x,q.y,2.8*R);if(e){g4Damage(s,e,s.dmg*.24);g4Visual('bolt',s,q.x,q.y,.22,.18,{x2:e.x,y2:e.y});}}
  }else if(kind==='fault'){
   if(B.t>=q.next){q.next=B.t+.45;const hits=g4Line(s,q.x,q.y,q.bx,q.by,q.w,s.dmg*.13,7,'fx_beam_sheet');for(const e of hits)g5BSlow(e,.72,.56);}
  }else if(kind==='echo'){
   if(B.t<q.next)continue;
   let p=q.path[q.idx];if(!p&&q.dir===1&&q.idx===q.path.length){const active=q.source&&(B.balls?.includes(q.source)||B.fm?.includes(q.source));if(active&&!q.record?.two67Ended&&q.path.length<32)continue;q.dir=-1;q.idx=q.path.length-2;p=q.path[q.idx];}if(!p){q.dead=true;continue;}
   const ax=q.x,ay=q.y;if(!g5BMove(q,p[0],p[1],7.8,dt)){q.dead=true;continue;}
   for(const e of g4Targets(q.x,q.y,.35*R,6))if(!(q.hit.get(e)>B.t)){q.hit.set(e,B.t+.38);g4Damage(s,e,s.dmg*.38);}
   if(hyp(q.x-p[0],q.y-p[1])<.04){q.idx+=q.dir;if(q.idx<0)q.dead=true;}
  }else if(kind==='vortex'){
   const nx=q.x+Math.cos(q.a)*3.0*dt,ny=q.y+Math.sin(q.a)*3.0*dt;
   if(solid(nx,ny)||!los(q.x,q.y,nx,ny)){q.dead=true;continue;}q.x=nx;q.y=ny;
   q.a-=q.side*.45*dt;
   for(const e of g4Targets(q.x,q.y,1.05*R,6)){const dx=q.x-e.x,dy=q.y-e.y,d=hyp(dx,dy);if(!e.big&&d>.2)move(e,dx/d*1.3*dt,dy/d*1.3*dt,e.br);}
   if(B.t>=q.next){q.next=B.t+.33;g4Area(s,q.x,q.y,.68*R,s.dmg*.18,5,'fx_ring_sheet');}
  }
 }
 B.g5BObjects=B.g5BObjects.filter(q=>!q.dead&&q.until>B.t);
}
function g5TwoBReset(){B.g5BObjects=[];}
function g5TwoBDraw(){
 for(const q of B.g5BObjects||[]){
  const R=orbRange(q.s),fade=clamp((q.until-B.t)/.23,0,1);
  if(q.kind==='fault'){shLine('fx_beam_sheet',2,'#b7d9f1',q.x,q.y-LIFT*.25,q.bx,q.by-LIFT*.25,q.w*2,fade*.48);continue;}
  const key={moon:'b_moon',spore:'b_virus',garden:'b_seed',echo:'b_rang',vortex:'b_tornado',blade:'b_blade'}[q.kind],im=IMG[key]||IMG[{spore:'fx_poison',echo:'fx_star',vortex:'fx_tornado',blade:'fx_blade'}[q.kind]];if(!im?.width)continue;
  const size=({moon:.46,spore:.27,garden:.76,echo:.57,vortex:.95,blade:1.15}[q.kind]||.5)*R;
  g.save();g.globalAlpha=fade*.85;g.translate(X(q.x),Y(q.y-(q.kind==='garden'?0:.34)));if(q.kind!=='garden')g.rotate((q.a||0)+Math.PI/2);fsp(im,size);g.restore();
 }
}

// Generation 5, high-tier recipes #72–76, #82–84. All child effects use
// g4Damage/Line/Area (no hit/kill redispatch); actual hostile bullets only.
function g5FourAData(){return B.g5FourAData||(B.g5FourAData={wells:[],paths:[],domes:[],weather:[]});}
function g5FourAReset(){if(B)B.g5FourAData=null;}
function g5FourAEnemy(e){return e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&e.hp>0;}
function g5FourADanger(q){return q&&!q.dead&&!q.orb&&!q.boss&&!q.unblockable;}
const G5_FOUR_A_IDS=[72,73,74,75,76,82,83,84];
function g5FourASeal(e){
 if(!g5FourAEnemy(e)||e.g5LabSeal>B.t)return;
 const dur=e.big?.35:.85;e.g5LabSeal=B.t+(e.big?4:2.4);e.mute=Math.max(e.mute||0,B.t+dur);e.cd=Math.max(e.cd||0,dur+.05);
 for(const q of e.slots||[])if(!q.act)q.cd=Math.max(q.cd||0,dur+.05);
}
function g5FourAHitSegment(s,ax,ay,bx,by,w,d,seen,max,seal=false){
 if(seen.size>=max)return;
 const end=g4Clip(ax,ay,bx,by);if(!end)return;[bx,by]=end;
 for(const e of B.en){
  if(seen.size>=max)break;if(!g5FourAEnemy(e)||seen.has(e)||segD(e.x,e.y,ax,ay,bx,by)>w+e.r)continue;
  const dx=bx-ax,dy=by-ay,u=clamp(((e.x-ax)*dx+(e.y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
  if(!los(ax+u*dx,ay+u*dy,e.x,e.y))continue;seen.add(e);
  if(g4Damage(s,e,d)>0&&seal)g5FourASeal(e);
 }
}
function g5FourA(ev,c){
 const {s,state,bank}=c;if(!s||!state||!bank)return;
 for(const id of G5_FOUR_A_IDS)if(s['newE'+id]){
  const z=(state.g5FourA||(state.g5FourA={}))[id]||((state.g5FourA)[id]={});
  const b=(bank.g5FourA||(bank.g5FourA={}))[id]||((bank.g5FourA)[id]={});
  g5FourAOne(id,ev,c,z,b);
 }
}
function g5FourAOne(id,ev,c,z,b){
 const {s,o,e,x,y,a,d,q}=c,power=Math.max(0,s.dmg||0),P=g5FourAData();
 // Time reversal and labyrinth: first contact anchors a well, which records
 // sampled real hostile-shot trajectories. No empty-well dummy counterfire.
 if((id===72||id===84)&&ev==='hit'&&d>0&&!z.reverseWell){
  z.reverseWell=true;
  if(P.wells.length<3)P.wells.push({id,s,o,x,y,r:2.6,until:B.t+1.85,tracks:new Map(),captured:[],next:B.t});
 }
 // Heat builds only on actual critical damage, per-cast cooldown prevents
 // a multi-target beam from instantly filling the furnace on every tick.
 if((id===73||id===83)&&ev==='hit'&&d>0&&c.crit&&!(b.flareNext>B.t)){
  b.flareNext=B.t+.16;b.flareHeat=Math.min(3,(b.flareHeat||0)+1);
  g4Visual('ring',s,x,y,.4+b.flareHeat*.16,.28,{col:'#ffca76'});
  if(b.flareHeat>=3&&!(b.flareRelease>B.t)){
   b.flareHeat=0;b.flareRelease=B.t+1.2;const dir=Number.isFinite(a)?a:0;
   if(id===83){
    // A real curved ray: polygonal arc with clipped segments; sweeps
    // toward a nearby live target, bends incrementally rather than teleport.
    const target=B.en.filter(t=>g5FourAEnemy(t)&&t!==e&&los(x,y,t.x,t.y)).sort((u,v)=>hyp(u.x-x,u.y-y)-hyp(v.x-x,v.y-y))[0];
    const bend=target?Math.sign(Math.sin(Math.atan2(target.y-y,target.x-x)-dir))||1:1;
    const pts=[[x,y]];let ax=x,ay=y;
    for(let i=0;i<9;i++){const ang=dir+bend*i*.23,nx=ax+Math.cos(ang)*.64,ny=ay+Math.sin(ang)*.64,end=g4Clip(ax,ay,nx,ny);if(!end)break;pts.push(end);[ax,ay]=end;if(hyp(ax-nx,ay-ny)>.02)break;}
    const seen=new Set(),warm=new Set();
    pts.slice(1).forEach((pt,i)=>g4Later(i*.065,()=>{
     const [ax,ay]=pts[i];g5FourAHitSegment(s,ax,ay,pt[0],pt[1],.38,power*.9,seen,9);
     g4Visual('ring',s,pt[0],pt[1],.63,.27,{col:'#ff8755'});
     g4Line(s,ax,ay,pt[0],pt[1],.36,0,0,'fx_beam_sheet');
     if(i%2===0)for(const target of g4Targets(pt[0],pt[1],.85,5))if(!warm.has(target)&&warm.size<7){warm.add(target);g4Damage(s,target,power*.25);}
    }));
   }else for(const off of [-.52,-.26,0,.26,.52])g4Later(Math.abs(off)*.28,()=>g4Line(s,x,y,x+Math.cos(dir+off)*5.5,y+Math.sin(dir+off)*5.5,.23,power*.48,5,'fx_beam_sheet'));
   g4Count(id);g4Sig(id,x,y);
  }
 }
 // Aurora canopy: genuine orbital defense nodes cancel visible hostile shots;
 // every actual block adds charge, with a capped area counterattack.
 if(id===74){
  if(ev==='cast'&&P.domes.length<4){
   const dome={s,o,until:B.t+3.1,angle:0,blocks:0,next:B.t,nodes:[]};P.domes.push(dome);g4Sig(id,B.p.x,B.p.y);
  }
  if((ev==='block'||ev==='absorb')&&q&&q.dead){
   b.canopy= Math.min(3,(b.canopy||0)+1);
   if(b.canopy>=2&&!(b.canopyNext>B.t)){b.canopy-=2;b.canopyNext=B.t+.5;g4Area(s,B.p.x,B.p.y,2.8,power*.64,7,'fx_aura_sheet');g4Sig(id,B.p.x,B.p.y);g4Count(id);}
  }
 }
 // Three weather phases, independent of equipped shape. Tornado follows
 // original moving form, while a reverse-color projectile follows its body.
 if(id===75&&ev==='cast'&&P.weather.length<4){
  P.weather.push({s,o,x,y,a,born:B.t,until:B.t+2.7,phase:-1,next:B.t,seen:new Set()});
 }
 // Lunar scythe: actual contact yields a single pull and crossing slash, with
 // geometry clipped to floor. Explicit cap per cast/source.
 if(id===76&&ev==='hit'&&d>0&&(z.scytheN||0)<2&&!(b.scytheNext>B.t)){
  z.scytheN=(z.scytheN||0)+1;b.scytheNext=B.t+.42;
  const dir=(Number.isFinite(a)?a:0)+Math.PI/2;
  for(const t of g4Targets(x,y,2.1,6)){if(t.big)continue;const dist=hyp(x-t.x,y-t.y);if(dist>.2)move(t,(x-t.x)/dist*.48,(y-t.y)/dist*.48,t.br);}
  g4Visual('ring',s,x,y,1.8,.36,{col:'#c7b3eb'});
  g4Later(.32,()=>{const dx=Math.cos(dir)*2.45,dy=Math.sin(dir)*2.45;
   // Split from center, so a blocked left arm cannot erase the right arm.
   const seen=new Set();
   for(const side of [-1,1]){const ex=x+dx*side,ey=y+dy*side;g5FourAHitSegment(s,x,y,ex,ey,.36,power*.88,seen,7);g4Line(s,x,y,ex,ey,.36,0,0,'fx_beam_sheet');}
   g4Sig(id,x,y);g4Count(id);
  });
 }
 // Golden thunder hammer: six distinct positive hits (one per target per cast, at most four
 // charge units per cast). One discharge, all currently live enemies.
 if(id===82&&ev==='hit'&&d>0&&e){
  const seen=z.skyTargets||(z.skyTargets=new Set());
  if(!seen.has(e)&&seen.size<4){seen.add(e);b.skyCharge=Math.min(6,(b.skyCharge||0)+1);g4Visual('ring',s,x,y,.42,.25,{col:'#ffe298'});}
  if(b.skyCharge>=6&&!(b.skyRelease>B.t)){
   b.skyCharge=0;b.skyRelease=B.t+2;
   const list=B.en.filter(g5FourAEnemy).slice(0,64); // exceeds normal room population; bounded pathological spawns
   g4Later(.35,()=>{
    const k=Math.max(.48,1.35/Math.pow(Math.max(1,list.length),.18)),cross=new Set();
    for(const t of list){if(!g5FourAEnemy(t))continue;g4Damage(s,t,power*k);g4Visual('bolt',s,t.x,t.y-2.2,1.15,.38,{x2:t.x,y2:t.y,col:'#ffdf6e'});}
    const live=list.filter(g5FourAEnemy);for(let i=1;i<Math.min(8,live.length);i++){
     const u=live[i-1],v=live[i];if(hyp(u.x-v.x,u.y-v.y)>6||!los(u.x,u.y,v.x,v.y))continue;
     g5FourAHitSegment(s,u.x,u.y,v.x,v.y,.24,power*.4,cross,10);g4Line(s,u.x,u.y,v.x,v.y,.24,0,0,'fx_beam_sheet');
    }
    g4Count(id);g4Sig(id,B.p.x,B.p.y);
   });
  }
 }
}
function g5FourATick(dt){
 const P=B.g5FourAData;if(!P)return;
 for(const w of P.wells){
  if(w.dead)continue;
  if(B.t>=w.until||w.captured.length>=5){
   w.dead=true;
   for(const record of w.captured){if(P.paths.length>=15)break;
    const pts=record.slice().reverse();if(pts.length<2)continue;if(w.id===84)pts.push(...record.slice(1));
    P.paths.push({id:w.id,s:w.s,pts,idx:1,x:pts[0][0],y:pts[0][1],draw:[],got:new Set(),until:B.t+1.6});
   }
   if(w.captured.length){g4Sig(w.id,w.x,w.y);g4Count(w.id);}continue;
  }
  for(const q of B.eb){
   if(w.captured.length>=5||!g5FourADanger(q)||!los(w.x,w.y,q.x,q.y))continue;
   const dx=w.x-q.x,dy=w.y-q.y,r=hyp(dx,dy);if(r>w.r)continue;
   let tr=w.tracks.get(q);if(!tr){if(w.tracks.size>=24)continue;tr=[[q.x,q.y]];w.tracks.set(q,tr);}
   const latest=tr[tr.length-1];if(hyp(q.x-latest[0],q.y-latest[1])>.09&&tr.length<30)tr.push([q.x,q.y]);
   if(r<.48){q.dead=true;tr.push([q.x,q.y]);w.captured.push(tr);g4Emit('absorb',w.s,w.o,{q,x:q.x,y:q.y});continue;}
   q.clockUntil=Math.max(q.clockUntil||0,B.t+.2);
   const n=Math.min(r-.42,dt*4.8);q.x+=dx/r*n;q.y+=dy/r*n;
  }
 }
 P.wells=P.wells.filter(w=>!w.dead);
 for(const f of P.paths){
  if(f.idx>=f.pts.length||B.t>=f.until){f.dead=true;continue;}
  let budget=dt*12;
  while(budget>0&&f.idx<f.pts.length){
   const [tx,ty]=f.pts[f.idx],dx=tx-f.x,dy=ty-f.y,r=hyp(dx,dy);
   if(r<.001){f.idx++;continue;}
   const n=Math.min(r,budget),nx=f.x+dx/r*n,ny=f.y+dy/r*n;
   if(!los(f.x,f.y,nx,ny)||solid(nx,ny)){f.dead=true;break;}
   g5FourAHitSegment(f.s,f.x,f.y,nx,ny,.24,f.s.dmg*(f.id===84?.65:.78),f.got,5,f.id===84);
   f.draw.push([f.x,f.y,nx,ny]);if(f.draw.length>12)f.draw.shift();
   f.x=nx;f.y=ny;budget-=n;if(n>=r-.001)f.idx++;
  }
 }
 P.paths=P.paths.filter(f=>!f.dead);
 for(const dome of P.domes){
  if(B.t>=dome.until||dome.blocks>=5){dome.dead=true;continue;}
  dome.angle+=dt*2.4;dome.nodes=[];
  for(let i=0;i<4;i++){
   const a=dome.angle+i*Math.PI/2,x=B.p.x+Math.cos(a)*1.65,y=B.p.y+Math.sin(a)*1.65;dome.nodes.push([x,y]);
   if(solid(x,y)||!los(B.p.x,B.p.y,x,y)||dome.next>B.t)continue;
   const q=B.eb.find(q=>g5FourADanger(q)&&los(x,y,q.x,q.y)&&hyp(x-q.x,y-q.y)<.32+(q.r||0));
   if(q){q.dead=true;dome.blocks++;dome.next=B.t+.24;g4Visual('pop',dome.s,q.x,q.y,.42,.2);g4Emit('absorb',dome.s,dome.o,{q,x:q.x,y:q.y});}
  }
 }
 P.domes=P.domes.filter(q=>!q.dead);
 for(const w of P.weather){
  const age=B.t-w.born;if(B.t>=w.until){w.dead=true;continue;}
  if(w.o&&!w.o.dead&&Number.isFinite(w.o.x)&&Number.isFinite(w.o.y)&&!solid(w.o.x,w.o.y)){w.x=w.o.x;w.y=w.o.y;}
  const phase=Math.min(2,Math.floor(age/.9));
  if(phase!==w.phase){w.phase=phase;w.seen.clear();w.next=B.t;g4Sig(75,w.x,w.y);g4Count(75);}
  if(B.t<w.next)continue;w.next=B.t+.28;
  const targets=g4Targets(w.x,w.y,phase===0?2.35:phase===1?2.05:2.8,7);
  const col=['#b9e7ff','#ffae72','#f9dc73'][phase];g4Visual('ring',w.s,w.x,w.y,2.2,.28,{col});
  for(const t of targets){if(w.seen.has(t)||w.seen.size>=7)continue;w.seen.add(t);
   if(g4Damage(w.s,t,w.s.dmg*[.32,.5,.75][phase])<=0)continue;
   if(phase===0){t.slow=Math.max(t.slow||0,.72);t.slowK=Math.min(t.slowK||1,t.big?.8:.5);}
   if(phase===1){const burn=w.s.dmg*.23;statusSource(t,'burn',burn,w.s.stat);t.burn=Math.max(t.burn||0,burn);t.burnT=Math.max(t.burnT||0,1.4);}
   if(phase===2)g4Visual('bolt',w.s,t.x,t.y-1.8,.85,.33,{x2:t.x,y2:t.y,col});
  }
 }
 P.weather=P.weather.filter(w=>!w.dead);
}
function g5FourADraw(){
 const P=B.g5FourAData;if(!P)return;
 for(const w of P.wells){artCircle('fx_aura_sheet',Math.floor(B.t*9)%8,w.s.col,w.x,w.y,w.r,.65,.9);artCircle('fx_ring_sheet',Math.floor(B.t*7)%8,'#ffe4a3',w.x,w.y,.44,.85,.85);}
 for(const f of P.paths)for(let i=0;i<f.draw.length;i++){const [ax,ay,bx,by]=f.draw[i];shLine('fx_beam_sheet',i%5,f.s.col,ax,ay,bx,by,.29,(i+1)/f.draw.length*.8);}
 for(const w of P.domes){for(const [x,y] of w.nodes)if(!solid(x,y)&&los(B.p.x,B.p.y,x,y)){artCircle('fx_ring_sheet',Math.floor(B.t*8)%8,'#bce9f3',x,y,.33,.85,1);}}
 for(const w of P.weather){const col=['#b9e7ff','#ffae72','#f9dc73'][w.phase]||'#d5bde2';artCircle('fx_aura_sheet',Math.floor(B.t*10)%8,col,w.x,w.y,2.15,.5,.9);}
}

// Generation 5: terrain, mirrors, thunder and growing/synchronized builds.
// Each supplemental strike is bounded and uses the non-recursive g4Damage path.
function g5BRange(s){return Math.min(1.8,s.rangeScale||1);}
function g5BKey(s){return s.stat?.key||s.img;}
function g5BData(){return B.g5FourB||(B.g5FourB={garden:[],gardenCD:new Map(),ensembles:[]});}
function g5BVisible(x,y,r,max=6,other=null){
  if(solid(x,y))return [];
  return B.en.filter(e=>e!==other&&g4Live(e)&&hyp(e.x-x,e.y-y)<=r+(e.r||0)&&los(x,y,e.x,e.y))
    .sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y)).slice(0,max);
}
function g5BLineTargets(ax,ay,bx,by,w,max=6){
  const end=g4Clip(ax,ay,bx,by);if(!end)return [];
  const [x,y]=end,dx=x-ax,dy=y-ay,ll=dx*dx+dy*dy;
  return B.en.filter(e=>{
    if(!g4Live(e))return false;
    const u=clamp(((e.x-ax)*dx+(e.y-ay)*dy)/ll,0,1),px=ax+dx*u,py=ay+dy*u;
    return hyp(e.x-px,e.y-py)<=w+(e.r||0)&&los(px,py,e.x,e.y);
  }).sort((a,b)=>hyp(a.x-ax,a.y-ay)-hyp(b.x-ax,b.y-ay)).slice(0,max);
}
function g5BCount(id,x,y){g4Count(id);g4Sig(id,x,y);}
function g5BDelay(delay,fn){return g4Later(delay,fn);}
function g5BRootBlast(c){
  const {s,o,state}=c;if(state.g5Jaw)return;state.g5Jaw=true;
  const R=g5BRange(s),a=c.a??o.a,x=c.x,y=c.y;if(![a,x,y].every(Number.isFinite)||solid(x,y))return;
  const dists=o.k==='quake'?[1.6,3.3,5.2,6.9]:[0,1.6,3.3],reach=o.maxR||8;
  for(const z of dists){
    const d=z*R;if(d>reach||z>0&&quakeWall(x,y,a,d)!==Infinity)break;
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,wait=(o.k==='quake'?d/(o.v||6.5):d/8)+.12;
    if(solid(px,py))break;
    g5BDelay(wait,()=>{
      if(solid(px,py)||d>0&&quakeWall(x,y,a,d)!==Infinity)return;
      // Visible roots tie enemies to this real crack point; walls prevent pull.
      const r=1.4*R,ts=g5BVisible(px,py,r,5);
      g4Visual('ring',s,px,py,r,.48,{col:'#a3b66b'});
      g4Visual('img',s,px,py-.18,.54,.48,{img:'b_seed'});
      for(const e of ts){
        const l=hyp(e.x-px,e.y-py);if(l>.20){const v=Math.min(l-.15,.8)*(e.big?.25:1);
          g4Line({...s,col:'#9eaf6b'},px,py,e.x,e.y,.10,0,0,'fx_bolt_sheet');move(e,(px-e.x)/l*v,(py-e.y)/l*v,e.br||.25);}
      }
      g5BDelay(.32,()=>{
        if(solid(px,py)||d>0&&quakeWall(x,y,a,d)!==Infinity)return;
        g4Area(s,px,py,1.06*R,s.dmg*.93,5,'fx_boom_sheet');g5BCount(77,px,py);
      });
    });
  }
}
// Each successful mirrored strike can genuinely bind one nearby, visible foe.
// Only a link that dealt damage gets a delayed two-end echo.
function g5BString(c,first){
  const {s,state,bank}=c;if(!g4Live(first)||state.g5StringDone||bank.g5StringAt>B.t)return;
  const q=g5BVisible(first.x,first.y,3.4*g5BRange(s),1,first)[0];if(!q)return;
  const a=[first.x,first.y],b=[q.x,q.y];
  if(g4Damage(s,q,s.dmg*.40)<=0)return;
  state.g5StringDone=true;bank.g5StringAt=B.t+.75;
  g4Line(s,...a,...b,.12,0,0,'fx_bolt_sheet');
  g5BDelay(.40,()=>{
    // The bound pair must still be alive and visible; a severed string has no echo.
    if(!g4Live(first)||!g4Live(q)||hyp(first.x-q.x,first.y-q.y)>4.0*g5BRange(s)||!los(first.x,first.y,q.x,q.y))return;
    g4Line(s,first.x,first.y,q.x,q.y,.18,0,0,'fx_beam_sheet');
    g4Damage(s,first,s.dmg*.65);g4Damage(s,q,s.dmg*.65);g5BCount(78,q.x,q.y);
  });
}
function g5BReplay(c,ax,ay,bx,by){
  const {s,state}=c;if((state.g5MirrorSegments||0)>=10)return;
  const end=g4Clip(ax,ay,bx,by);if(!end||hyp(end[0]-ax,end[1]-ay)<.12)return;
  state.g5MirrorSegments=(state.g5MirrorSegments||0)+1;
  const w=.14*g5BRange(s);
  g5BDelay(.34,()=>{
    g4Line(s,ax,ay,...end,w,0,0,'fx_beam_sheet');
    const hit=state.g5MirrorHit||(state.g5MirrorHit=new Set());
    for(const e of g5BLineTargets(ax,ay,...end,w,5)){
      if(hit.has(e)||hit.size>=6)continue;
      if(g4Damage(s,e,s.dmg*.52)>0){hit.add(e);g5BString(c,e);}
    }
  });
}
function g5BMirrorTrail(c,flush=false){
  const {state}=c;
  if(!state.g5Reflected)return;
  let q=state.g5MirrorTrace;
  if(flush){if(q)g5BReplay(c,q.ax,q.ay,q.bx,q.by);state.g5MirrorTrace=null;return;}
  const end=g4Clip(c.fromX,c.fromY,c.x,c.y);if(!end)return;
  const a=Math.atan2(end[1]-c.fromY,end[0]-c.fromX);
  if(q&&hyp(q.bx-c.fromX,q.by-c.fromY)<.07&&Math.cos(a-q.a)>.965){
    q.bx=end[0];q.by=end[1];
  }else{
    if(q)g5BReplay(c,q.ax,q.ay,q.bx,q.by);
    state.g5MirrorTrace=q={ax:c.fromX,ay:c.fromY,bx:end[0],by:end[1],a};
  }
  if(hyp(q.bx-q.ax,q.by-q.ay)>=.8){g5BReplay(c,q.ax,q.ay,q.bx,q.by);state.g5MirrorTrace=null;}
}
// Collect the actual lightning impacts of this cast. A differently shaped
// orb can create a small true linked lightning branch on its first real hit.
function g5BThunder(c){
  const {s,o,state,e,bank}=c;if(!(c.d>0)||!g4Live(e))return;
  const marks=state.g5HammerMarks||(state.g5HammerMarks=new Set());if(marks.size<8)marks.add(e);
  if(o.k!=='bolt'&&!state.g5HammerBranch&&! (bank.g5HammerBranchAt>B.t)){
    state.g5HammerBranch=true;bank.g5HammerBranchAt=B.t+.65;
    for(const q of g5BVisible(e.x,e.y,3.2*g5BRange(s),3,e)){
      g4Line(s,e.x,e.y,q.x,q.y,.10,0,0,'fx_bolt_sheet');
      if(g4Damage(s,q,s.dmg*.32)>0){
        marks.add(q);g4Visual('img',s,q.x,q.y-.75,.60,.32,{img:IMG.fx_thunder_hammer?'fx_thunder_hammer':'fx_thunder'});
      }
    }
  }
  if(state.g5HammerPending||state.g5HammerFired)return;
  state.g5HammerPending=true;
  if(!g5BDelay(.27,()=>{
    state.g5HammerPending=false;state.g5HammerFired=true;
    const ts=[...marks].filter(g4Live),R=3.5*g5BRange(s);
    for(const t of ts){
      // Actual positive impacts must overlap through a visible lightning link.
      const other=ts.find(q=>q!==t&&hyp(q.x-t.x,q.y-t.y)<=R&&los(q.x,q.y,t.x,t.y));
      if(!other)continue;
      g4Line(s,t.x,t.y,other.x,other.y,.14,0,0,'fx_bolt_sheet');
      g4Visual('img',s,t.x,t.y-.82,.85,.34,{img:IMG.fx_thunder_hammer?'fx_thunder_hammer':'fx_thunder'});
      g4Damage(s,t,s.dmg*.80);g5BCount(79,t.x,t.y);
    }
  }))state.g5HammerPending=false;
}
const g5BCross=(ax,ay,bx,by,cx,cy,dx,dy)=>{
  const u=[bx-ax,by-ay],v=[dx-cx,dy-cy],den=u[0]*v[1]-u[1]*v[0];
  if(Math.abs(den)<.0001)return null;
  const qx=cx-ax,qy=cy-ay,t=(qx*v[1]-qy*v[0])/den,z=(qx*u[1]-qy*u[0])/den;
  if(t<-.015||t>1.015||z<.03||z>.97)return null;
  return [ax+t*u[0],ay+t*u[1]];
};
function g5BCometTrail(c,ax,ay,bx,by){
  const {s,state,o}=c,end=g4Clip(ax,ay,bx,by);
  if(!end||hyp(end[0]-ax,end[1]-ay)<.015)return;
  [bx,by]=end;const list=state.g5StarPath||(state.g5StarPath=[]),cross=state.g5StarCross||(state.g5StarCross=new Set());
  if(cross.size<4)for(let i=0;i<list.length-1;i++){
    const q=list[i],p=g5BCross(ax,ay,bx,by,q.ax,q.ay,q.bx,q.by);
    if(!p||solid(...p))continue;
    const [x,y]=p,k=Math.round(x/.7)+','+Math.round(y/.7);if(cross.has(k))continue;
    cross.add(k);
    g4Visual('img',s,x,y,.45,.30,{img:'fx_star'});
    g5BDelay(.16,()=>{
      if(solid(x,y))return;
      const refl=Math.min(5,state.g5StarReflections||0),crit=Math.min(3,state.g5StarCrits||0);
      const speed=Math.min(2.2,Math.max(1,o.accelMul||1,state.g5StarSpeed||1));
      const power=.50+.12*refl+.12*crit+.22*(speed-1);
      g4Area(s,x,y,.83*g5BRange(s),s.dmg*power,5,'fx_star');g5BCount(80,x,y);
    });
    break; // one genuine crossing per incoming segment
  }
  const a=Math.atan2(by-ay,bx-ax),last=list.at(-1);
  if(last&&hyp(last.bx-ax,last.by-ay)<.06&&Math.cos(last.a-a)>.985&&hyp(last.bx-last.ax,last.by-last.ay)<1.5){last.bx=bx;last.by=by;}
  else{if(list.length>=40)list.shift();list.push({ax,ay,bx,by,a});}
}
function g5BPlant(c,id){
  const {s,e,state,bank}=c,key='g5Garden'+id;if(!g4Live(e)||state[key]||bank[key]>B.t)return;
  const data=g5BData(),trees=id===85,R=g5BRange(s),garden=data.garden;
  if(garden.length>=12||garden.filter(q=>q.id===85).length>=5&&trees)return;
  let x=e.x,y=e.y;if(solid(x,y))return;
  const nodes=[];
  if(trees)for(let i=0;i<3;i++){
    const a=(c.a||0)+i*Math.PI*2/3,p=[x+Math.cos(a)*.8*R,y+Math.sin(a)*.8*R];
    if(!solid(...p)&&los(x,y,...p))nodes.push({x:p[0],y:p[1],season:i});
  }
  if(!nodes.length)nodes.push({x,y,season:0});
  if(trees&&nodes.length<3){for(let i=0;i<3;i++)if(!nodes.some(n=>n.season===i))nodes.push({x,y,season:i});}
  state[key]=true;bank[key]=B.t+(trees?1.50:1.05);
  garden.push({id,s,x,y,nodes,until:B.t+(trees?3.9:3.15),next:B.t+.16,n:0,phase:0,blocks:trees?3:0,blockAt:B.t});
  g5BCount(id,x,y);
}
function g5BGardenHit(q,e,power,season){
  if(!g4Live(e))return 0;
  const data=g5BData(),key=g5BKey(q.s)+':'+season;
  let map=data.gardenCD.get(key);if(!map)data.gardenCD.set(key,map=new Map());
  if(map.get(e)>B.t)return 0;
  map.set(e,B.t+.55);return g4Damage(q.s,e,power);
}
function g5BSeason(q,node,season){
  const {s}=q,R=g5BRange(s),x=node.x,y=node.y;
  if(solid(x,y))return;
  const col=['#afe6ff','#ff8a5c','#b7e9ae'][season],art={...s,col},r=season===0?4.2*R:3.5*R;
  g4Visual('img',art,x,y-.2,.45,.42,{img:['fx_ice','fx_fire','b_seed'][season]});
  const e=g5BVisible(x,y,r,1)[0];if(!e)return;
  if(season===1){
    const px=e.x,py=e.y;g4Visual('boom',art,px,py,.72*R,.32);
    g4Line(art,x,y,px,py,.08,0,0,'fx_beam_sheet');
    for(const t of g5BVisible(px,py,.72*R,4))g5BGardenHit(q,t,s.dmg*(q.id===85?.50:.41),season);
  }else{
    const px=e.x,py=e.y,a=Math.atan2(py-y,px-x),w=season===0?.10:.20;
    g4Line(art,x,y,px,py,w*R,0,0,'fx_beam_sheet');
    if(g5BGardenHit(q,e,s.dmg*(season===0?.46:.37),season)>0){
      if(season===0){e.slow=Math.max(e.slow||0,1.1);e.slowK=e.big?.8:.55;}
      else if(g4Live(e)){const f=e.big?.25:.70;move(e,Math.cos(a)*f,Math.sin(a)*f,e.br||.25);}
    }
  }
}
function g5BRootGuard(q){
  if(q.id!==85||q.blocks<=0||q.blockAt>B.t||solid(q.x,q.y))return;
  const R=1.12*g5BRange(q.s),b=B.eb.find(b=>!b.dead&&!b.orb&&hyp(b.x-q.x,b.y-q.y)<=R+(b.r||0)&&los(q.x,q.y,b.x,b.y));
  if(!b)return;
  b.dead=true;q.blocks--;q.blockAt=B.t+.45;
  g4Visual('ring',q.s,q.x,q.y,R,.28,{col:'#d5f4b3'});
  g4Visual('pop',q.s,b.x,b.y,.30,.22);
  g4Emit('absorb',q.s,q,{q:b,x:b.x,y:b.y}); // actual cancelled hostile projectile, may feed legitimate other sources
}
function g5BRecharge(c,x,y){
  const {s,state,bank}=c;if(state.g5EnginePaid||bank.g5EngineAt>B.t)return false;
  const dest=B.slots.filter(q=>!q.ready&&q.reT>.12&&!slotBlocked(q))
    .sort((a,b)=>(g5BKey(a.s)===g5BKey(s)?1:0)-(g5BKey(b.s)===g5BKey(s)?1:0)||b.reT-a.reT)[0];
  if(!dest)return false;
  state.g5EnginePaid=true;bank.g5EngineAt=B.t+1.30;
  dest.reT=Math.max(.08,dest.reT-.82);
  g4Visual('bolt',s,x,y,.22,.36,{x2:B.p.x,y2:B.p.y,col:'#f2cffb'});g5BCount(86,x,y);return true;
}
function g5BEngine(c,ev){
  const {s,state,o,e}=c;
  if(ev==='reflect'&&!state.g5EnginePaid){state.g5EngineReflect=(state.g5EngineReflect||0)+1;state.g5EngineAfter=0;}
  if(ev==='trail'){
    const end=g4Clip(c.fromX,c.fromY,c.x,c.y);if(!end)return;
    const l=hyp(end[0]-c.fromX,end[1]-c.fromY);state.g5EngineDist=(state.g5EngineDist||0)+l;
    if(state.g5EngineReflect)state.g5EngineAfter=(state.g5EngineAfter||0)+l;
  }
  if(ev==='cast'&&o.pts?.length>2){
    // Reflected beam path is the actual engine path, not a hypothetical loop.
    let n=0,l=0;for(let i=1;i<o.pts.length;i++){const a=o.pts[i-1],b=o.pts[i],end=g4Clip(...a,...b);if(end&&hyp(end[0]-b[0],end[1]-b[1])<.05){n++;l+=hyp(b[0]-a[0],b[1]-a[1]);}}
    if(n>=2&&l>3)state.g5EngineBeam=true;
  }
  if(ev==='hit'&&c.d>0){
    state.g5EngineHit=true;
    if(state.g5EngineBeam&&!state.g5EngineEcho){
      state.g5EngineEcho=true;g5BDelay(.35,()=>{const p=o.pts.slice(0,5);for(let i=p.length-1;i>0;i--)g4Line(s,...p[i],...p[i-1],.12,0,0,'fx_beam_sheet');g5BRecharge(c,c.x,c.y);});
    }
    // Fixed forms with no reflected locomotion can close an actual timed
    // mirror echo through a clear line. Positive echo damage is mandatory.
    else if(['bolt','aura','spin','chain','virus'].includes(o.k)&&!state.g5EngineEcho&&g4Live(e)){
      const x=B.p.x,y=B.p.y,px=e.x,py=e.y;if(hyp(px-x,py-y)<.55||hyp(px-x,py-y)>7.5*g5BRange(s)||!los(x,y,px,py))return;
      state.g5EngineEcho=true;g4Line(s,x,y,px,py,.12,0,0,'fx_beam_sheet');
      g5BDelay(.38,()=>{
        if(!g4Live(e)||!los(x,y,e.x,e.y)||hyp(e.x-px,e.y-py)>.48)return;
        if(g4Damage(s,e,s.dmg*.28)>0){g4Line(s,e.x,e.y,x,y,.12,0,0,'fx_beam_sheet');g5BRecharge(c,e.x,e.y);}
      });
    }
  }
  if(ev==='expire'&&state.g5EngineHit&&state.g5EngineReflect&&state.g5EngineDist>=3&&state.g5EngineAfter>=1.1)g5BRecharge(c,c.x,c.y);
  if((ev==='step'&&o.k==='sat'||ev==='satstep')&&state.g5EngineHit){
    const rev=Math.floor(Math.max(0,c.angle??o.o??0)/(Math.PI*2));if(rev>(state.g5EngineRev||0)){state.g5EngineRev=rev;g5BRecharge(c,c.x,c.y);}
  }
}
function g5BQueueEnsemble(c){
  const {s,state,bank}=c,data=g5BData();
  if(state.g5EnsemblePaid||bank.g5EnsembleAt>B.t||data.ensembles.length>=6||data.ensembles.some(q=>q.bank===bank))return;
  state.g5EnsemblePaid=true;bank.g5EnsembleAt=B.t+2.4;
  data.ensembles.push({s,bank,until:B.t+1.25});
  g4Visual('ring',s,B.p.x,B.p.y,1.15,.42,{col:'#f9dda1'});
}
function g5BEnsembleTick(data){
  for(const q of data.ensembles){
    if(q.until<=B.t||q.done||q.queued)continue;
    // No conjured readiness: only already-loaded, unlocked distinct slots.
    const slots=B.slots.filter(v=>v.ready&&!(v.cd>0)&&!slotBlocked(v));
    const list=[];for(const v of slots.sort((a,b)=>(g5BKey(a.s)===g5BKey(q.s)?1:0)-(g5BKey(b.s)===g5BKey(q.s)?1:0))){if(!list.some(z=>g5BKey(z.s)===g5BKey(v.s)))list.push(v);}
    if(list.length<2)continue;
    q.queued=true;const chosen=list.slice(0,3);
    if(!g5BDelay(.03,()=>{
      q.done=true;if(B.g5EnsembleFiring)return;
      const ready=chosen.filter(v=>v.ready&&!(v.cd>0)&&!slotBlocked(v));if(ready.length<2)return;
      B.g5EnsembleFiring=true;let fired=0;
      try{B.q=B.q.filter(v=>!ready.includes(v));for(const v of ready){launch(v);if(!v.ready)fired++;}}
      finally{B.g5EnsembleFiring=false;}
      if(fired>=2){g5BCount(87,B.p.x,B.p.y);g4Visual('ring',q.s,B.p.x,B.p.y,1.8,.38,{col:'#ffe9a0'});}
    }))q.queued=false;
  }
  data.ensembles=data.ensembles.filter(q=>!q.done&&q.until>B.t);
}
function g5FourBTick(dt){
  const data=B.g5FourB;if(!data)return;
  for(const q of data.garden){
    if(q.until<=B.t)continue;
    if(q.next<=B.t&&q.n<4){
      q.next=B.t+(q.id===85?.85:.67);q.n++;
      for(const n of q.nodes)g5BSeason(q,n,q.id===85?n.season:q.phase%3);q.phase++;
    }
    g5BRootGuard(q);
  }
  data.garden=data.garden.filter(q=>q.until>B.t);
  for(const [k,m] of data.gardenCD){for(const [e,t] of m)if(t<=B.t||!g4Live(e))m.delete(e);if(!m.size)data.gardenCD.delete(k);}
  g5BEnsembleTick(data);
}
function g5FourBDraw(){
  if(!B.g5FourB?.garden.length)return;
  // Permanent patch geometry uses ordinary clay sprites. Enemy tell/bullets
  // render above it via the existing g4 draw order.
  for(const q of B.g5FourB.garden){
    const R=g5BRange(q.s);for(const n of q.nodes){
      if(solid(n.x,n.y))continue;
      const season=q.id===85?n.season:q.phase%3,col=['#afe6ff','#ff8a5c','#b7e9ae'][season];
      artCircle('fx_aura_sheet',3,col,n.x,n.y,.34*R,.36,.9,1);
      if(IMG.b_seed){g.save();g.translate(X(n.x),Y(n.y-.10));g.globalAlpha=.80;fsp(IMG.b_seed,.52*R);g.restore();}
    }
    if(q.id===85&&q.blocks>0&&!solid(q.x,q.y))artCircle('fx_ring_sheet',3,'#d5f4b3',q.x,q.y,1.12*R,.32,.9);
  }
}
function g5FourBReset(){B.g5FourB=null;B.g5EnsembleFiring=false;}
function g5FourB(ev,c){
  const {s,o,state,e,bank}=c;
  if(s.newE77&&((ev==='cast'&&o.k==='quake')||(ev==='hit'&&o.k!=='quake'&&c.d>0)))g5BRootBlast(c);
  if(s.newE78){
    if(ev==='reflect'&&c.phase==='wall'){g5BMirrorTrail(c,true);state.g5Reflected=true;}
    if(ev==='trail')g5BMirrorTrail(c);
    if(ev==='expire')g5BMirrorTrail(c,true);
    if(ev==='cast'&&o.pts?.length>2){state.g5Reflected=true;for(let i=2;i<o.pts.length;i++)g5BReplay(c,...o.pts[i-1],...o.pts[i]);}
    if(ev==='hit'&&c.d>0&&g4Live(e))g5BString(c,e);
  }
  if(s.newE79&&ev==='hit')g5BThunder(c);
  if(s.newE80){
    if(ev==='reflect'){state.g5StarReflections=(state.g5StarReflections||0)+1;const speed=hyp(o.vx||0,o.vy||0)/(s.spd||7);state.g5StarSpeed=Math.max(state.g5StarSpeed||1,o.accelMul||1,speed);}
    if(ev==='hit'&&c.crit&&c.d>0)state.g5StarCrits=Math.min(3,(state.g5StarCrits||0)+1);
    if(ev==='trail')g5BCometTrail(c,c.fromX,c.fromY,c.x,c.y);
    if(ev==='cast'&&o.pts?.length>1){state.g5StarReflections=Math.max(0,o.pts.length-2);for(let i=1;i<Math.min(18,o.pts.length);i++)g5BCometTrail(c,...o.pts[i-1],...o.pts[i]);}
  }
  if(s.newE81&&ev==='hit'&&c.d>0)g5BPlant(c,81);
  if(s.newE85&&ev==='hit'&&c.d>0)g5BPlant(c,85);
  if(s.newE86)g5BEngine(c,ev);
  if(s.newE87&&!B.g5EnsembleFiring){
    if((ev==='hit'&&o.k==='sat'||ev==='sathit')&&c.d>0)state.g5OrbitHit=true;
    if(ev==='step'&&o.k==='sat'||ev==='satstep'){
      const rev=Math.floor(Math.max(0,c.angle??o.o??0)/(Math.PI*2));
      if(rev>(state.g5OrbitRev||0)){state.g5OrbitRev=rev;if(state.g5OrbitHit)g5BQueueEnsemble(c);state.g5OrbitHit=false;}
    }
  }
}

// 追加5進化：発射単位の予算。形Ⅲの追加波、分裂、小玉、連鎖撃破から再起動しない。
// ネイティブ形の効果は発射時、色として引き継いだ場合は本体の実命中で同じ力を発動。
// 各固有技の発動点を示す絵。既存の当たり範囲表示を置換せず、短時間・少数だけ重ねる。
function signatureFx(id,x,y,size,l=.3,rot=0){
  const img='fx_evo_'+id;if(B?.state!=='play'||!IMG[img]?.width||!B.fx||B.fx.length>=240)return;
  const live=B.fx.filter(q=>q.k==='evoSignature');if(live.length>=(set.soft?8:18)||live.filter(q=>q.img===img).length>=(set.soft?2:4))return;
  if(![x,y,size,l,rot].every(Number.isFinite)||size<=0||l<=0)return;
  B.fx.push({k:'evoSignature',img,x,y,s:Math.min(3.45,size),t:0,l:Math.min(.48,l),rot});
  if(B.signatureLog)B.signatureLog.add(id);
}
const fiveCast=s=>s&&(s.eQuakeBlast||s.eBloomHalo||s.eBladeRing||s.eVenomMist||s.eSoulChain)?{}:null;
const fiveTarget=e=>e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&e.hp>0;
const fiveReach=(x,y,e,r)=>fiveTarget(e)&&hyp(e.x-x,e.y-y)<r+e.r*.4&&quakeWall(x,y,Math.atan2(e.y-y,e.x-x),hyp(e.x-x,e.y-y))===Infinity;
const fiveCount=(k,n=1)=>{const c=B.fiveN||(B.fiveN={});c[k]=(c[k]||0)+n;};
function fiveQuakeStart(s,c,x,y,a,mult=1){
  if(c.quake)return;c.quake=true;const list=B.fiveBooms ||= [],range=orbRange(s);
  // 3つの爆発は地割れの進行先に置く。出発地点から見通せない床には置かない。
  for(const d0 of [1.65,3.60,5.55]){
    if(list.length>=36)break;
    const d=d0*range,qx=x+Math.cos(a)*d,qy=y+Math.sin(a)*d;
    if(!bodyClear(qx,qy,.13)||quakeWall(x,y,a,d)!==Infinity)break;
    list.push({x:qx,y:qy,ox:x,oy:y,a,d,r:1.1*range,due:B.t+d/6.5+.25,dmg:s.dmg*.56*mult,c:s.col,src:s.stat});
    fiveCount('quakePlaced');
  }
}
function fiveBloomStart(s,c,a,mult=1){
  if(c.bloom)return;c.bloom=true;const list=B.fiveFlowers ||= [],range=orbRange(s);
  for(let i=0;i<3&&list.length<18;i++){
    const theta=a+i*TAU/3,rad=1.35*range,x=B.p.x+Math.cos(theta)*rad,y=B.p.y+Math.sin(theta)*rad;
    list.push({theta,rad,x,y,range,born:B.t,l:3.55,cd:.2+i*.16,shots:4,dmg:s.dmg*.27*mult,c:s.col,src:s.stat});
    fiveCount('flowerPlaced');if(!solid(x,y))signatureFx(30,x,y-.15,.95*range,.36);
  }
}
function fiveBladeHit(s,c,e,d){
  // 本体刃の接触だけ。複数の軌道や枠が同じ敵に重なっても追撃間隔を共有する。
  if(!fiveTarget(e)||e.fiveBladeNext>B.t||(c.bladeHits||0)>=12)return;
  e.fiveBladeNext=B.t+.52;c.bladeHits=(c.bladeHits||0)+1;
  hurt(e,d*.24,{sub:true,src:s.stat,noChain:true});
  fx('fx_blade',e.x,e.y-.35,.52*orbRange(s),.24);signatureFx(31,e.x,e.y-.35,.88*orbRange(s),.25);fiveCount('bladeCut');
}
function fiveBladeStart(s,c,x,y,mult=1){
  if(c.blade)return;c.blade=true;const list=B.fiveBlades ||= [];
  if(list.length>=10)return;
  const range=orbRange(s);list.push({x,y,rad:.85*range,r:.27*range,l:2.15,born:B.t,dmg:s.dmg*.23*mult,c:s.col,src:s.stat,cast:c,nodes:[]});
  fiveCount('bladeRing');
}
function fiveMistStart(s,c,x,y,a,mult=1){
  if(c.mist)return;c.mist=true;const list=B.fiveMists ||= [];if(list.length>=12)return;
  const range=orbRange(s);
  list.push({x,y,vx:Math.cos(a),vy:Math.sin(a),v:1.85,r:1.35*range,age:0,l:3.3,cd:0,left:12,dmg:Math.max(s.poison*.7,s.dmg*.07)*mult,c:s.col,src:s.stat});
  fiveCount('mistPlaced');signatureFx(32,x,y,2.3*range,.42,a);
}
function fiveSoul(s,c,e,amount,alreadyHit=true){
  const set=c.soul||(c.soul=new Set());if(set.has(e)||set.size>=3||e.pin||e.eyeOf||e.peace||e.under)return;
  // HPが満タンでも、実命中した敵の予算を消費する。回復を蓄積せず、空振り・再命中・分裂では回復しない。
  if(!alreadyHit||!(amount>0))return;
  set.add(e);fiveCount('soulTargets');
  if(fiveTarget(e))hurt(e,amount*.20,{sub:true,src:s.stat,noChain:true});
  if(B.hp>0&&B.hp<B.P.maxHp){
    const h=Math.min(1,B.P.maxHp-B.hp);B.hp+=h;fiveCount('soulHeal',h);
    fx('fx_heal',B.p.x,B.p.y-.55,.5,.25);hud();
  }
  if(B.fx.length<240)B.fx.push({k:'bolt',x:e.x,y:e.y-.3,x2:B.p.x,y2:B.p.y-.5,t:0,l:.20,sd:17,col:s.col});
  {const dx=B.p.x-e.x,dy=B.p.y-e.y;signatureFx(33,e.x+dx*.45,e.y+dy*.45-.4,Math.min(2.4,Math.max(.48,hyp(dx,dy))),.25,Math.atan2(dy,dx));}
}
function fiveHit(b,e,d){
  if(B.state!=='play'||!b.five)return;
  const s=b.s,c=b.five,a=Math.atan2(b.vy||0,b.vx||1),x=b.x,y=b.y,mult=Math.min(2.5,b.k||1);
  if(s.eQuakeBlast)fiveQuakeStart(s,c,x,y,a,mult);
  if(s.eBloomHalo)fiveBloomStart(s,c,a,mult);
  if(s.eBladeRing){
    if(b.fiveForm==='sat')fiveBladeHit(s,c,e,d);
    else fiveBladeStart(s,c,x,y,mult);
  }
  if(s.eVenomMist)fiveMistStart(s,c,x,y,a,mult);
  if(s.eSoulChain){
    fiveSoul(s,c,e,d);
    if(b.fiveForm!=='chain'&&!c.soulJump){ // 色の場合も本物の鎖で2体まで飛び、実際に削れた敵だけを吸う。
      c.soulJump=true;let from=e;const used=new Set([e]);
      for(let i=0;i<2;i++){
        const q=nearEn(from.x,from.y,3*orbRange(s)).find(q=>!used.has(q)&&!q.pin&&!q.eyeOf&&fiveReach(from.x,from.y,q,3*orbRange(s)));
        if(!q)break;
        used.add(q);const hp=q.hp;
        hurt(q,s.dmg*.40*mult,{sub:true,src:s.stat,noChain:true});
        if(q.hp<hp)fiveSoul(s,c,q,s.dmg*.40*mult,true);
        if(B.fx.length<240)B.fx.push({k:'bolt',x:from.x,y:from.y,x2:q.x,y2:q.y,t:0,l:.25,sd:11,col:s.col});
        from=q;
      }
    }
  }
}
function fiveStep(dt){
  if(B.state!=='play')return;
  if(B.fiveBooms?.length){
    const pending=[];
    for(const q of B.fiveBooms){
      if(B.t<q.due){pending.push(q);continue;}
      if(!bodyClear(q.x,q.y,.10)||quakeWall(q.ox,q.oy,q.a,q.d)!==Infinity)continue;
      fiveCount('quakeBlast');
      signatureFx(29,q.x,q.y,2*q.r,.38);
      if(B.fx.length<240)B.fx.push({k:'boom',x:q.x,y:q.y,t:0,l:.35,r:q.r,col:q.c});
      for(const e of nearEn(q.x,q.y,q.r+.5).slice(0,12))if(fiveReach(q.x,q.y,e,q.r))hurt(e,q.dmg,{sub:true,src:q.src,noChain:true});
      se('bomb');
    }
    B.fiveBooms=pending;
  }
  if(B.fiveFlowers?.length){
    B.fiveFlowers=B.fiveFlowers.filter(q=>{
      if(B.t-q.born>=q.l)return false;
      // 花は魔法使いの周りに留まり、壁に入る場所では発射しない。
      q.x=B.p.x+Math.cos(q.theta)*q.rad;q.y=B.p.y+Math.sin(q.theta)*q.rad;
      if(q.shots<=0||solid(q.x,q.y))return true;
      q.cd-=dt;if(q.cd>0)return true;
      const e=nearEn(q.x,q.y,4.1*q.range).find(e=>fiveReach(q.x,q.y,e,4*q.range));
      if(!e){q.cd=.25;return true;}
      q.shots--;q.cd=.85;fiveCount('flowerShots');signatureFx(30,q.x,q.y-.3,.78*q.range,.24);
      if(B.fx.length<240)B.fx.push({k:'bolt',x:q.x,y:q.y-.3,x2:e.x,y2:e.y-.2,t:0,l:.25,sd:13,col:q.c});
      hurt(e,q.dmg,{sub:true,src:q.src,noChain:true});return true;
    });
  }
  if(B.fiveBlades?.length){
    B.fiveBlades=B.fiveBlades.filter(q=>{
      if(B.t-q.born>=q.l)return false;
      const a=(B.t-q.born)*5;q.nodes=[];
      for(const d of [0,Math.PI]){
        const x=q.x+Math.cos(a+d)*q.rad,y=q.y+Math.sin(a+d)*q.rad;if(solid(x,y))continue;
        q.nodes.push({x,y,r:q.r});
        for(const e of nearEn(x,y,q.r+.5))if(!(e.fiveBladeNext>B.t)&&fiveTarget(e)&&hyp(e.x-x,e.y-y)<q.r+e.r&&quakeWall(x,y,Math.atan2(e.y-y,e.x-x),hyp(e.x-x,e.y-y))===Infinity){
          if((q.cast.bladeHits||0)>=12)break;
          e.fiveBladeNext=B.t+.52;q.cast.bladeHits=(q.cast.bladeHits||0)+1;
          hurt(e,q.dmg,{sub:true,src:q.src,noChain:true});signatureFx(31,e.x,e.y-.35,3*q.r,.24,a+d);fiveCount('bladeCut');
        }
      }return true;
    });
  }
  if(B.fiveMists?.length){
    B.fiveMists=B.fiveMists.filter(q=>{
      q.age+=dt;if(q.age>=q.l)return false;
      const dx=q.vx*q.v*dt,dy=q.vy*q.v*dt;
      if(q.v>0){if(quakeWall(q.x,q.y,Math.atan2(dy,dx),hyp(dx,dy))===Infinity&&!solid(q.x+dx,q.y+dy)){q.x+=dx;q.y+=dy;}else q.v=0;}
      q.cd-=dt;if(q.cd>0||q.left<=0)return true;q.cd=.60;
      let pulse=0;
      for(const e of nearEn(q.x,q.y,q.r+.5)){
        if(pulse>=4||q.left<=0)break;
        if(e.fiveMistNext>B.t||!fiveReach(q.x,q.y,e,q.r))continue;
        e.fiveMistNext=B.t+.60;pulse++;q.left--;fiveCount('mistPoison');
        e.poi=Math.min(5,(e.poi||0)+1);statusSource(e,'poiD',q.dmg,q.src);e.poiD=Math.max(e.poiD||0,q.dmg);e.poiT=Math.max(e.poiT||0,3.5);
        fx('fx_poison',e.x,e.y-.35,.62,.3);
      }if(pulse>0)signatureFx(32,q.x,q.y,1.65*q.r,.35,Math.atan2(q.vy,q.vx));return true;
    });
  }
}
function fiveDraw(){
  if(B.state!=='play')return;
  for(const q of B.fiveBooms||[]){
    if(B.t<q.due-.32)continue;
    shDraw('fx_target_marker',0,q.c,X(q.x),Y(q.y),q.r*T*1.7,.5,.5,0,.68);
  }
  for(const q of B.fiveFlowers||[]){
    if(solid(q.x,q.y)||!(IMG.bo_flower||IMG.b_seed))continue;const w=T*.66*q.range*Math.min(1,(B.t-q.born)*5);
    if(w<=0)continue;
    g.save();g.globalAlpha=Math.min(.95,(q.born+q.l-B.t)*2);g.translate(X(q.x),Y(q.y-.15));g.rotate(Math.sin(B.t*4+q.theta)*.12);
    const im=IMG.bo_flower||IMG.b_seed; // 植物の花弁を描く。通常の種とは別の姿。
    g.drawImage(im,-w/2,-w*.7,w,w*im.height/im.width);g.restore();
  }
  for(const q of B.fiveBlades||[])for(const n of q.nodes){
    if(!IMG.fx_blade)continue;g.save();g.translate(X(n.x),Y(n.y-LIFT*.6));g.rotate(B.t*24);fsp(IMG.fx_blade,n.r*2.4);g.restore();
  }
  for(const q of B.fiveMists||[]){
    const a=Math.min(1,q.age*4,(q.l-q.age)*2);
    artCircle('fx_pool_sheet',Math.floor(q.age*10)%6,q.c,q.x,q.y,q.r,.40*a,.86);
    if(IMG.fx_poison){const im=IMG.fx_poison,w=q.r*T*1.25;g.save();g.globalAlpha=.38*a;g.drawImage(im,X(q.x)-w/2,Y(q.y)-w*.68,w,w*im.height/im.width);g.restore();}
  }
}
// A boomerang-colored form keeps its original outbound damage. A bounded,
// visible echo then returns along the attack's own path, never spawning another echo.
const SHAPE_RETURN_CAP=16,SHAPE_RETURN_POWER=.32;
const primaryShape=f=>!f.mini&&!f.rankExtra;
const shapeWantsReturn=f=>primaryShape(f)&&f.s.rang&&f.k!=='ball';
function shapeReturnRecord(f,x=f.x,y=f.y){
 if(!shapeWantsReturn(f)||f.s.tour||f.s.eternal||!Number.isFinite(x)||!Number.isFinite(y)||solid(x,y))return;
 const pts=f.returnPath||(f.returnPath=[]),q=pts.at(-1);
 if(!q||hyp(x-q[0],y-q[1])>=.3){if(pts.length<64)pts.push([x,y]);}
}
function shapeGardenAt(f,x,y){
 if(!f.s.garden||!primaryShape(f)||f.gardenN>=3||f.gardenNext>B.t||solid(x,y)||(B.tur||[]).length>=8)return false;
 f.gardenN=(f.gardenN||0)+1;f.gardenNext=B.t+.25;
 (B.tur||(B.tur=[])).push({x,y,t:0,l:5,cd:.5,dmg:f.s.dmg*.3,range:orbRange(f.s),src:f.s.stat});
 B.formGardenN=(B.formGardenN||0)+1;return true;
}
function shapeGardenEnd(f){
 if(!f.gardenN&&f.gardenFallback)shapeGardenAt(f,...f.gardenFallback);
}
function shapeReturnAdd(f,q){
 if((B.shapeReturns||[]).length>=SHAPE_RETURN_CAP)return;
 (B.shapeReturns||(B.shapeReturns=[])).push({s:f.s,form:f.k,range:orbRange(f.s),damage:f.s.dmg*SHAPE_RETURN_POWER*(f.mult||1),seen:new Set(),hits:0,visAt:0,...q});
 B.shapeReturnN=(B.shapeReturnN||0)+1;
}
function shapeOnHit(f,e,actual){
 if(actual<=0||!primaryShape(f))return;
 if(f.s.garden){f.gardenFallback=[e.x,e.y];if(!['wave','tornado'].includes(f.k)&&!f.gardenN)shapeGardenAt(f,e.x,e.y);}
 if(shapeWantsReturn(f)&&(f.s.tour||f.s.eternal)&&!f.returnPaid){
  f.returnPaid=true;shapeReturnAdd(f,{mode:'tour',x:e.x,y:e.y,seen:new Set([e]),until:B.t+(f.s.eternal?10:4),eternal:!!f.s.eternal,maxHits:f.s.eternal?12:6});
 }
}
function shapeReturnFinish(f){
 shapeGardenEnd(f);
 if(!shapeWantsReturn(f)||f.returnPaid)return;f.returnPaid=true;
 if(f.s.tour||f.s.eternal)return; // a real hit starts the separate touring path
 if(f.k==='aura'){shapeReturnAdd(f,{mode:'aura',rad:f.r,x:f.x,y:f.y});return;}
 if(f.k==='quake'){shapeReturnAdd(f,{mode:'quake',rad:f.rad,ox:f.ox,oy:f.oy,a:f.a,half:f.half,rays:f.rays.slice(),width:f.th});return;}
 if(f.k==='sat'){shapeReturnAdd(f,{mode:'sat',o:f.o||0,orbit:{...f},steps:0});return;}
 if(f.k==='bolt'){
  const seen=new Set(),budget={remaining:8};for(const p of (f.boltImpacts||[]).slice(0,3)){const end=g4Clip(p.x,p.y,B.p.x,B.p.y);if(end)shapeReturnAdd(f,{mode:'path',pts:[[p.x,p.y],end],x:p.x,y:p.y,index:1,seen,budget});}
  return;
 }
 let pts=f.k==='beam'?f.pts?.slice().reverse():f.returnPath?.slice().reverse();
 if(!pts?.length)return;
 if(f.k!=='beam'&&Number.isFinite(f.x)&&Number.isFinite(f.y)&&!solid(f.x,f.y)&&f.k!=='wave'&&hyp(f.x-pts[0][0],f.y-pts[0][1])>.05)pts.unshift([f.x,f.y]);
 if(pts.length<2)return;shapeReturnAdd(f,{mode:'path',pts,x:pts[0][0],y:pts[0][1],index:1});
}
function shapeReturnVisual(q,x,y){
 if(q.visAt>B.t||solid(x,y))return;q.visAt=B.t+.075;
 if(IMG.b_rang)g4Visual('img',q.s,x,y-.25,.48,.18,{img:'b_rang'});
 else fx('fx_blade',x,y-.25,.52,.18);
}
function shapeReturnHurt(q,e){
 if(q.budget&&q.budget.remaining<=0||q.hits>=8&&q.mode!=='tour'||q.seen.has(e)||!g4Live(e))return false;
 q.seen.add(e);const hp=e.hp;hurt(e,q.damage,{sub:true,src:q.s.stat,returnHit:true});
 if(e.hp<hp){q.hits++;if(e.dead&&e.chainQueued)B.shapeReturnChainKills=(B.shapeReturnChainKills||0)+1;if(q.budget)q.budget.remaining--;B.shapeReturnHits=(B.shapeReturnHits||0)+1;return true;}return false;
}
function shapeReturnSweep(q,ax,ay,bx,by,w=.36*q.range){
 for(const e of B.en){if(q.seen.has(e)||!g4Live(e)||segD(e.x,e.y,ax,ay,bx,by)>=e.r+w)continue;
  const d=(bx-ax)**2+(by-ay)**2,u=d?clamp(((e.x-ax)*(bx-ax)+(e.y-ay)*(by-ay))/d,0,1):0;
  if(los(ax+(bx-ax)*u,ay+(by-ay)*u,e.x,e.y))shapeReturnHurt(q,e);}
}
function shapeReturnStep(dt){
 if(!B.shapeReturns?.length||B.state!=='play')return;
 for(const q of B.shapeReturns){
  if(B.state!=='play')break;if(q.dead)continue;
  if(q.mode==='path'){
   let left=10*dt;
   while(left>1e-4&&q.index<q.pts.length){
    const [tx,ty]=q.pts[q.index],dx=tx-q.x,dy=ty-q.y,d=hyp(dx,dy);if(d<.001){q.index++;continue;}
    const take=Math.min(left,d),nx=q.x+dx/d*take,ny=q.y+dy/d*take;
    const end=g4Clip(q.x,q.y,nx,ny);if(!end||hyp(end[0]-nx,end[1]-ny)>.035){q.dead=true;break;}
    shapeReturnSweep(q,q.x,q.y,nx,ny);q.x=nx;q.y=ny;left-=take;if(take>=d-.001)q.index++;
   }
   shapeReturnVisual(q,q.x,q.y);if(q.index>=q.pts.length)q.dead=true;
  }else if(q.mode==='aura'){
   const before=q.rad;q.rad=Math.max(0,q.rad-5.6*dt);q.x=B.p.x;q.y=B.p.y;
   for(const e of B.en){const d=hyp(e.x-q.x,e.y-q.y);if(d<=before+e.r+.25&&d>=q.rad-e.r-.25&&los(q.x,q.y,e.x,e.y))shapeReturnHurt(q,e);}
   // Actual contracting radius, shown with existing clay effect rather than a new geometric warning.
   if(q.visAt<=B.t){q.visAt=B.t+.10;for(let i=0;i<4;i++){const a=i*TAU/4+B.t;fx('fx_clay_spark',q.x+Math.cos(a)*q.rad,q.y+Math.sin(a)*q.rad,.34,.14);}}
   if(q.rad<=0)q.dead=true;
  }else if(q.mode==='quake'){
   const before=q.rad;q.rad=Math.max(0,q.rad-7.5*dt);const n=q.rays.length,da=2*q.half/(n-1);
   for(const e of B.en){const dx=e.x-q.ox,dy=e.y-q.oy,d=hyp(dx,dy),a=Math.atan2(dy,dx),off=Math.atan2(Math.sin(a-q.a),Math.cos(a-q.a));if(Math.abs(off)>q.half||d>before+q.width+e.r||d<q.rad-q.width-e.r)continue;
    const u=clamp((off+q.half)/da,0,n-1),wall=Math.min(q.rays[Math.floor(u)],q.rays[Math.ceil(u)]);
    if(d<=wall&&quakeWall(q.ox,q.oy,a,d)===Infinity)shapeReturnHurt(q,e);}
   if(q.visAt<=B.t){q.visAt=B.t+.09;for(let i=0;i<5;i++){const ang=q.a-q.half+i*q.half/2,idx=Math.round(i*(n-1)/4);if(q.rad<=q.rays[idx])fx('fx_clay_spark',q.ox+Math.cos(ang)*q.rad,q.oy+Math.sin(ang)*q.rad,.34,.14);}}if(q.rad<=0)q.dead=true;
  }else if(q.mode==='sat'){
   q.steps+=dt;q.o-=3.2*dt;q.orbit.o=q.o;for(const n of satellitePoints(q.orbit).nodes){if(n.sub||!satNodeActive(n))continue;shapeReturnVisual(q,n.x,n.y);for(const e of B.en)if(satCanReach(n,e))shapeReturnHurt(q,e);}
   if(q.steps>=1.1)q.dead=true;
  }else if(q.mode==='tour'){
   if(B.t>=q.until||q.hits>=q.maxHits){q.returning=true;}
   let t=q.target;
   if(!q.returning&&(!t||!g4Live(t)||q.seen.has(t))){
    const candidates=B.en.filter(e=>g4Live(e)&&los(q.x,q.y,e.x,e.y)).sort((a,b)=>hyp(a.x-q.x,a.y-q.y)-hyp(b.x-q.x,b.y-q.y));
    t=candidates.find(e=>!q.seen.has(e));if(!t&&q.eternal&&candidates.length){q.seen.clear();t=candidates[0];}
    q.target=t;if(!t)q.returning=true;
   }
   const tx=q.returning?B.p.x:t?.x,ty=q.returning?B.p.y:t?.y;if(!Number.isFinite(tx))continue;
   const dx=tx-q.x,dy=ty-q.y,d=hyp(dx,dy);
   if(d<.3){if(q.returning){q.dead=true;continue;}if((q.nextHit||0)>B.t)continue;q.nextHit=B.t+.28;shapeReturnHurt(q,t);q.target=null;continue;}
   const take=Math.min(d,9*dt),nx=q.x+dx/d*take,ny=q.y+dy/d*take;
   if(solid(nx,ny)||quakeWall(q.x,q.y,Math.atan2(dy,dx),take)!==Infinity){if(q.returning){q.dead=true;}else{q.seen.add(t);q.target=null;}continue;}
   q.x=nx;q.y=ny;shapeReturnVisual(q,q.x,q.y);
  }
 }
 B.shapeReturns=B.shapeReturns.filter(q=>!q.dead);
}
const fHit = (f, e, k, dir, stage=formStage(f), allowDerived=true) => { if (e.dead || e.under || e.gone > B.t) return; const v = hyp(f.vx || 0, f.vy || 0) || 1, b = {s: f.s, slot: null, x: e.x, y: e.y, vx: dir ? dir[0] : (f.vx || (e.x - B.p.x)) / v, vy: dir ? dir[1] : (f.vy || (e.y - B.p.y)) / v, k: k*(f.mult||1)*formGrow(f,stage), accelMul:formAccel(f,stage), growStage:stage, n: f.n = (f.n || 0) + 1, t: 0, tr: [], hit: new Set(), form: 1, dv: !allowDerived||f.rankExtra ? DV_MAX : f.dv || 0, small: f.mini || f.rankExtra,five:f.five,fiveForm:f.k,g4Owner:f};const before=e.hp;strike(b,e);formMoonFollow(f,e,before-e.hp);shapeOnHit(f,e,before-e.hp);if(f.s.orbComet && f.k==='aura') cometSegment(f,e.x,e.y,e.x,e.y); jackpotForm(f, e); };
const nearF = (x, y, r, skip) => { let t = null, d = r; for (const e of B.en) if (!e.dead && !e.under && !(skip && skip.has(e))) { const q = hyp(e.x - x, e.y - y); if (q < d) { d = q; t = e; } } return t; };
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1); return hyp(px - ax - dx * t, py - ay - dy * t); };
const orbRange=s=>s?.rangeScale||1;
// 形進化は親の発射だけ。追加形は控えめな威力で全属性を継ぐが、再増殖と秘伝の再起動をしない。
function formFire(sl, a, mult=1, allowRank=true){
  const s=allowRank?sl.s:{...sl.s,formRank:1},rank=s.formRank||1,k=s.form,five=allowRank?fiveCast(s):null;a=formHomeAim(s,a);
  if(k==='egg')return eggFire(sl,a,mult,five);
  if(rank<2||k==='sat'||k==='chain')return formMake(s,a,null,mult,false,null,five);
  // 衝撃波Ⅱは全周を1回。Ⅲだけ同じ発射地点から全周の第2波を送る。
  if(k==='quake'){
    const origin={x:B.p.x,y:B.p.y},b=B;formMake(s,a,null,mult,false,null,five);
    if(rank===3)later(.32,()=>{if(B!==b||B.state!=='play'||(B.fm||[]).filter(f=>f.rankExtra).length>=36)return;
      const extra={...s,dmg:s.dmg*.45,burn:(s.burn||0)*.45,poison:(s.poison||0)*.45,jackpot:null};
      formMake(extra,a,null,mult,true,origin);
    });return;
  }

  const fan=['beam','tornado','spin','virus'].includes(k),angles=fan?(rank===2?[-.13,.13]:[0,-.22,.22]):Array(rank).fill(0);
  const main=angles[0];formMake(s,a+main,null,mult,false,null,five);
  for(let i=1;i<angles.length;i++){
    const factor=rank===2?.45:.36,extra={...s,dmg:s.dmg*factor,burn:(s.burn||0)*factor,poison:(s.poison||0)*factor,formRank:1,jackpot:null};
    const create=()=>{if((B.fm||[]).filter(f=>f.rankExtra).length>=36)return;const f=formMake(extra,a+angles[i],null,mult,true);if(f&&k==='aura')f.r*=i===1?.68:.43;};
    if(fan||k==='aura')create();else{const b=B;later(.18*i,()=>{if(B===b&&B.state==='play')create();});}
  }
}
/* 派生（破片・分かれた玉）: 親の形のミニチュアを、当たった所から出す。威力・広さ・長さは小さく（仮の数値）。dv = 何代目か（暴走しないよう3代まで） */
const DV_MAX = 3, MINI = .45;
function miniForm(S, x, y, a, dv){ if ((B.fm || []).filter(f => f.mini).length >= 24 || !evOk()) return; return formMake({...S, dmg: S.dmg * .38}, a, {x, y, sc: MINI, dv}); }
let evN = 0, evT = -1; const evOk = () => { if (evT !== B.t) { evT = B.t; evN = 0; } return evN++ < 48; }; /* 1コマに生まれる派生は48こまで（重さとフリーズの安全のため。強さの上限ではない） */
// 特別合成：親の発射だけ、各発射につき1回。派生は形と全色を引き継ぐが大成功を再起動しない。
function jackpotForm(f, e){
  const s = f.s, key = s.jackpot,range=orbRange(s);
  if (!key || f.mini || f.rankExtra || f.jp || key === 'sanctuary' || (['blizzard','venom'].includes(key) && f.n < 3)) return;
  f.jp = true; B.jpN = B.jpN || {}; B.jpN[key] = (B.jpN[key] || 0) + 1;
  const a = Math.atan2(f.vy, f.vx), x = e.x, y = e.y;
  if (key === 'blizzard') miniForm(s, x, y, a + Math.PI * .5, 1);
  else if (key === 'prism') for (const q of [-1, 1]) miniForm(s, x, y, a + q * Math.PI * .5, 1);
  else if (key === 'rootquake') {
    for (const q of nearEn(x, y, 2.8*range, e).filter(q => !q.big).slice(0, 4)) move(q, (x-q.x)*.65, (y-q.y)*.65, q.br);
    if ((B.tur = B.tur || []).length < 8) B.tur.push({x, y, t:0, l:5, cd:.2, dmg:s.dmg*.35, range:orbRange(s), src:s.stat});
  } else if (key === 'wildfire') {
    const shots = B.eb.filter(q => !q.dead && hyp(q.x-x,q.y-y) < 2.8*range).sort((a,b) => hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y)).slice(0,8);
    for (const q of shots) { q.dead = true; B.fx.push({k:'pop',x:q.x,y:q.y,t:0,l:.16,r:.3,col:s.col}); }
  } else if (key === 'venom') {
    for (const q of nearEn(x,y,2.8*range,e).slice(0,4)) {q.poi = Math.min(5,(q.poi||0)+3); statusSource(q,'poiD',s.poison*.9,s.stat); q.poiD = Math.max(q.poiD||0,s.poison*.9); q.poiT = 5; spark(q.x,q.y-.4,6,s.col,5);}
  }
  B.fx.push({k:'ring',x,y,t:0,l:.4,col:s.col,r:(key==='wildfire'||key==='rootquake'||key==='venom'?2.8:1.2)*range});
  if (B.txt.length < 40) B.txt.push({x,y:y-.9,t:0,v:D.JACKPOTS[key].name,w:1,col:'#ffe27a'});
  se('confirm');
}
// 残響光線は計算済みの座標を複製する。再照準・再反射計算なし、残響自身から残響を作らない。
function beamEcho(f){
  if(!f.s.echoBeam||f.echoReplay||f.rankExtra||f.mini)return;
  if(B.later.filter(q=>q.echoBeam).length+B.fm.filter(q=>q.echoReplay).length>=16)return;
  const battle=B,pts=f.pts.map(q=>q.slice());
  B.later.push({t:B.t+.35,echoBeam:true,f:()=>{
    if(B!==battle||B.state!=='play')return;
    const q={...f,s:{...f.s,echoStrike:false,orbComet:false,jackpot:null},pts,hc:new Map(),got:new Set(),t:0,l:.34,mult:(f.mult||1)*.48,mini:true,rankExtra:true,dv:DV_MAX,echoReplay:true,n:0};
    B.fm.push(q);B.echoBeamN=(B.echoBeamN||0)+1;se('shoot');
    for(let i=1;i<=Math.min(2,pts.length-1);i++){const [ax,ay]=pts[i-1],[bx,by]=pts[i],d=hyp(bx-ax,by-ay);if(d>.15)signatureFx(22,(ax+bx)/2,(ay+by)/2-LIFT,Math.min(2.4,d),.30,Math.atan2(by-ay,bx-ax));}
  }});
}
// 渦の核：同じ敵の継続ヒットは何度も蓄積しない。
function vortexMark(f,e){
  if(!f.s.vortexCore||e.dead||e.under||e.peace||e.gone>B.t)return;
  const seen=f.vortexSeen||(f.vortexSeen=new Set());if(seen.size<8)seen.add(e);
}
function vortexCollapse(f){
  if(!f.s.vortexCore||f.vortexDone||B.state!=='play')return;f.vortexDone=true;
  const n=f.vortexSeen?.size||0,range=orbRange(f.s),r=(.9+.15*n)*range*(f.mini?.72:1);
  const d=f.s.dmg*(.70+.22*n)*(f.mult||1)*formGrow(f);
  B.fx.push({k:'boom',x:f.x,y:f.y,t:0,l:.42,r,col:f.s.col});signatureFx(23,f.x,f.y,2*r,.40);
  for(const e of B.en.slice())if(!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&hyp(e.x-f.x,e.y-f.y)<r+e.r&&los(f.x,f.y,e.x,e.y))hurt(e,d,{sub:true,noChain:true,src:f.s.stat});
  B.vortexBurstN=(B.vortexBurstN||0)+1;B.vortexLast={n,r,d};se('pop');
}
const boltEligible=e=>!!e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&e.hp>0;
function boltStep(f){
  if(f.boltStruck||f.t<f.boltDrop)return;
  f.boltStruck=true;
  const targets=f.boltTargets.filter(boltEligible);
  if(!targets.length)return;
  const color=f.s.col;se('chain');
  B.boltWaves=(B.boltWaves||0)+1;B.boltHits=(B.boltHits||0)+targets.length;
  const positions=targets.map(e=>({e,x:e.x,y:e.y,h:e.h||1.5})); // 一斉発動時の落下点。押し出しの順に表示がずれない。
  f.boltImpacts=positions.map(({x,y,h})=>({x,y,h}));
  for(let i=0;i<positions.length;i++){
    const q=positions[i],e=q.e;
    // 既存属性を継ぐ。分裂/虫/竜巻などの再派生は1波で近い3体まで。残りも親と同じ威力で直撃。
    if(boltEligible(e))fHit(f,e,f.boltPower,[0,1],f.boltStage,i<3);
    // 彗星色は地上の落下地点だけに残す。空中の雷を床の連鎖軌道として描かない。
    cometSegment(f,q.x,q.y,q.x,q.y);
    B.fx.push({k:'bolt',x:q.x,y:q.y-q.h*.70-2.7,x2:q.x,y2:q.y-q.h*.70,t:0,l:.16,sd:0,col:color});
    fx('fx_thunder',q.x,q.y-q.h*.70,(f.mini?.60:1.10)*(f.range||1),.25);
  }
}
function boltDraw(f){
  const im=IMG.fx_thunder_hammer||IMG.fx_thunder,range=f.range||1;
  if(!im||!im.width)return;
  const u=clamp(f.t/f.boltDrop,0,1),k=f.boltStruck?clamp(1-(f.t-f.boltDrop)/.14,0,1):1;
  if(k<=0)return;
  // 全対象で共通の時間曲線。真上の同じxから加速落下、頭の下面が敵の上部へ到達する。
  const points=f.boltStruck?f.boltImpacts:f.boltTargets.filter(boltEligible).map(e=>({x:e.x,y:e.y,h:e.h||1.5}));
  const w=T*(f.mini?.58:f.rankExtra?.88:1.08)*range,hh=w*im.height/im.width,drop=T*(f.mini?1.7:3.0)*(1-u*u);
  g.save();g.globalAlpha*=k;
  for(const q of points){
    const x=X(q.x),y=Y(q.y-q.h*.70)-drop;
    g.drawImage(im,x-w/2,y-hh,w,hh);
  }
  g.restore();
}
function formMake(S, a, o, mult=1, rankExtra=false,origin=null,five=null){
  if(S.form==='egg')return eggCreate(S,a,o,mult);
  const p = origin || (o ? {x: o.x, y: o.y} : B.p), sc = o ? o.sc : 1, range=orbRange(S), f = {k: S.form, s: S, mult, range, x: p.x, y: p.y, ox: p.x, oy: p.y, sc, mini: !!o, rankExtra, dv: rankExtra ? DV_MAX : o ? o.dv : 0, vx: Math.cos(a), vy: Math.sin(a), a, t: 0, hc: new Map(), got: new Set(), lv: S.dmg,five}; B.fm = B.fm || [];shapeReturnRecord(f,p.x,p.y);
  if(five&&S.eQuakeBlast&&S.form==='quake')fiveQuakeStart(S,five,p.x,p.y,a,mult);
  if(five&&S.eBloomHalo&&S.form==='aura')fiveBloomStart(S,five,a,mult);
  if (f.k === 'beam') { const pts = [[p.x, p.y]]; let x = p.x, y = p.y, dx = f.vx, dy = f.vy, n = 0, L = 0; while (L < 34 * sc * range && n <= (o ? 1 : (S.bounce || 6))) { const nx = x + dx * .12, ny = y + dy * .12; if (solid(nx, ny)) { const hx = solid(nx, y), hy = solid(x, ny); if (hx || !hy) dx = -dx; if (hy || !hx) dy = -dy; pts.push([x, y]); n++; continue; } x = nx; y = ny; L += .12; } pts.push([x, y]); f.pts = pts;for(const q of pts.slice(1,-1).slice(0,3)){f.gardenNext=0;shapeGardenAt(f,...q);}if(S.orbComet) for(let i=1;i<pts.length;i++)cometSegment(f,...pts[i-1],...pts[i],i-1); f.beamLive=.6*(o?.6:1);f.l=f.beamLive+(S.radiationBeam?(o?.42:.85):0); if(S.echoBeam)beamEcho(f); if (!o) se('shoot'); }
  else if (f.k === 'spin') { f.l = 1.8 * sc; f.v = 9; if (!o) se('shoot'); }
  else if (f.k === 'wave') { f.l = 1.6 * sc; f.v = 6; f.d = .3; f.bn = o ? 0 : 1; if (!o) se('shoot'); }
  else if (f.k === 'aura') { f.l = o ? 1.1 : FIRE_T; f.r = (1.9 + Math.min(.9, S.dmg / 60)) * sc * range; } /* 2026-12-26 弱かったので広く */
  else if (f.k === 'bolt') {
    const live=B.en.filter(boltEligible).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y)||a.id-b.id);
    // 真上から落ちるので本体は床の壁と照準に左右されない。派生小雷槌は旧来の2体上限・近距離。
    f.boltTargets=o?live.filter(e=>hyp(e.x-p.x,e.y-p.y)<=9*sc*range).slice(0,2):live;
    f.boltCount=f.boltTargets.length;
    // 全員同じ基礎倍率と同じ虹/加速段階。敵リストの順番は倍率に影響しない。
    f.boltStage=Math.min(ACCEL_STEPS,Math.floor(Math.log2(Math.max(1,f.boltCount))));
    f.boltPower=o?.85:Math.max(1.15,2.1/Math.pow(Math.max(1,f.boltCount),.19));
    f.boltDrop=Math.max(.16,.32/formTempo(f,f.boltStage));f.l=f.boltDrop+.20;f.boltImpacts=[];
    if(o)B.miniBolt=(B.miniBolt||0)+1;
    B.fm.push(f);if(!rankExtra)satColorAdd(f,S,'bolt');g4Emit('cast',S,f,{x:p.x,y:p.y,a,pts:f.pts});return f;
  }
  else if (f.k === 'tornado') { f.l = o ? 1.2 : 3.2; f.v = o ? 1.2 : 2.4; if(S.vortexCore){f.tr=o?1.9:2.9;f.pull=o?2:3.2;f.vortexSeen=new Set();} }
  else if (f.k === 'sat') { f.l = o ? 1.2 : FIRE_T; f.n2 = o ? 2 : S.formRank===3?6:S.formRank===2?4:S.dmg>40?4:3; f.blocks=o?1:S.formRank===3?6:S.formRank===2?5:4;
    // 10枠すべて形Ⅲでも余裕がある。高速再発射の極端な重複だけ全体144小衛星で止める。
    const kids=o?0:Math.max(0,(S.formRank||1)-1),used=B.fm.filter(q=>q.k==='sat'&&q.t<q.l).reduce((n,q)=>n+(q.satChildren||0)*q.n2,0);
    f.satChildren=used+kids*f.n2<=144?kids:0;
  }
  else if (f.k === 'quake') { f.v = 6.5; f.travel = 1.8 * sc * range; f.l = f.travel + .22; f.maxR = f.v * f.travel; f.rad = 0; f.fullCircle=!o&&(S.formRank||1)>=2;f.half=f.fullCircle?Math.PI:(o?.36:.50)*range; f.th = .30 * (o ? .65 : 1) * range; f.rays = Array.from({length:f.fullCircle?73:o?13:25},()=>Infinity); if (!o) se('shoot'); }
  else if (f.k === 'chain') { f.l = 1.6 * sc; f.v = 8; if (!o) se('shoot'); }
  else if (f.k === 'virus') { f.v=5.4; f.maxDist=8*sc*range; f.travel=0; f.l=2*sc*range; f.r=.31*(o?.66:1)*range;if(!o){B.virusSporeN=(B.virusSporeN||0)+1;if(rankExtra)B.virusRankSporeN=(B.virusRankSporeN||0)+1;else se('shoot');} }
  if(laserMoving(f)){const rate=shapeLaserRate(f);if(f.k==='quake'){f.travel/=rate;f.l=f.travel+.22;}else f.l/=rate;}
  B.fm.push(f); if(!rankExtra)satColorAdd(f,S,'form');g4Emit('cast',S,f,{x:p.x,y:p.y,a,pts:f.pts});return f;
}
// 衝撃波は発射地点を中心とした前方の弧。格子を正確に横切り、壁・壊せる壁の両方でその方向だけ止まる。
// 元の衝撃波と同じく壁は壊さない。ほかの攻撃で壁を壊しても通過済みの波は復活しない。
function quakeWall(ox,oy,a,reach){
  const dx=Math.cos(a),dy=Math.sin(a),sx=Math.sign(dx),sy=Math.sign(dy),tx=Math.abs(dx)>1e-9?1/Math.abs(dx):Infinity,ty=Math.abs(dy)>1e-9?1/Math.abs(dy):Infinity;
  let x=Math.floor(ox),y=Math.floor(oy),nx=tx===Infinity?Infinity:(sx>0?x+1-ox:ox-x)*tx,ny=ty===Infinity?Infinity:(sy>0?y+1-oy:oy-y)*ty;
  const blocked=(i,j)=>i<0||j<0||i>=CO||j>=RO||B.m[j][i]>0;
  if(blocked(x,y))return 0;
  while(Math.min(nx,ny)<=reach){
    const d=Math.min(nx,ny);
    if(Math.abs(nx-ny)<1e-8){if(blocked(x+sx,y)||blocked(x,y+sy))return Math.max(0,d-.001);x+=sx;y+=sy;nx+=tx;ny+=ty;}
    else if(nx<ny){x+=sx;nx+=tx;}else{y+=sy;ny+=ty;}
    if(blocked(x,y))return Math.max(0,d-.001);
  }
  return Infinity;
}
function quakeStep(f,dt){
  const prev=f.rad,r=f.rad=Math.min(f.maxR,prev+f.v*formTempo(f)*dt),n=f.rays.length,da=2*f.half/(n-1);
  if(r<=prev)return;
  for(let i=0;i<n;i++)if(f.rays[i]>r+f.th)f.rays[i]=Math.min(f.rays[i],quakeWall(f.ox,f.oy,f.a-f.half+i*da,r+f.th));
  if(f.s.orbComet)for(let i=0;i<n;i+=f.fullCircle?12:f.mini?3:4){const a=f.a-f.half+i*da,rr=Math.min(r,f.rays[i]);if(rr>prev)cometSegment(f,f.ox+Math.cos(a)*prev,f.oy+Math.sin(a)*prev,f.ox+Math.cos(a)*rr,f.oy+Math.sin(a)*rr,i);}
  // 円と掃引した弧帯の距離。角度ごとの遮蔽を残すことで壁を抜けない。弧の先端も実際の当たり範囲に含める。
  for(const e of B.en){
    if(e.dead||e.under||e.gone>B.t||f.got.has(e))continue;
    const dx=e.x-f.ox,dy=e.y-f.oy,d=hyp(dx,dy),ang=Math.atan2(dy,dx),off=Math.atan2(Math.sin(ang-f.a),Math.cos(ang-f.a)),q=clamp(off,-f.half,f.half),a=f.a+q,dr=off-q;
    if((!f.fullCircle&&Math.abs(off)>Math.PI/2)||d>r+f.th+e.r||d<prev-f.th-e.r)continue;
    const u=clamp((q+f.half)/da,0,n-1),stop=Math.min(f.rays[Math.floor(u)],f.rays[Math.ceil(u)]);
    const reach=Math.min(r,stop);if(reach<prev-f.th||stop===0)continue;
    const along=d*Math.cos(dr),side=d*Math.sin(dr),rr=clamp(along,Math.min(prev,reach),reach);
    if(hyp(along-rr,side)>f.th+e.r)continue;
    // 中心までの線も確認。隣の見える角度から壁越しに当てない。
    if(quakeWall(f.ox,f.oy,ang,d)!==Infinity||d>stop+e.r)continue;
    f.got.add(e);fHit(f,e,.85,[Math.cos(a),Math.sin(a)]);e.slow=Math.max(e.slow,.8);e.slowK=e.big?.8:.55;
  }
}
// 彗星：通った場所そのものに残光を残す。残光は通常命中・属性連鎖・反射を再発動しない。
const COMET_T=.95, COMET_MAX=420, COMET_MINI_MAX=96, COMET_CD=.42;
function cometSegment(o,ax,ay,bx,by,lane=0){
  g4Trail(o.s,o,ax,ay,bx,by);
  if(!o.s.orbComet||B.state!=='play'||solid(ax,ay))return;
  const d=hyp(bx-ax,by-ay),a=Math.atan2(by-ay,bx-ax),wall=d>0?quakeWall(ax,ay,a,d):Infinity;
  if(wall!==Infinity){bx=ax+Math.cos(a)*wall;by=ay+Math.sin(a)*wall;if(wall<.02)return;}
  const mini=!!(o.mini||o.small),range=orbRange(o.s),r=.23*range*(mini?.60:1),refl=o.s.prismaticTrail?clamp(Math.floor(o.k==='beam'?lane:(o.cometReflect??o.refl??0)),0,5):0;
  const damage=o.s.dmg*.24*(o.mult||1)*(1+.25*refl),life=(COMET_T+.18*refl)*(mini?.65:1);
  const tails=B.cometTails||(B.cometTails=[]);
  // 短い移動のコマをまとめる。曲がり角では別の区間にする。
  const lanes=o.cometLanes||(o.cometLanes=[]),last=lanes[lane];
  if(last&&tails.includes(last)&&last.refl===refl&&B.t-last.t<.075&&hyp(last.bx-ax,last.by-ay)<.025&&d>.001){
    const ld=hyp(last.bx-last.ax,last.by-last.ay),dot=(last.bx-last.ax)*(bx-ax)+(last.by-last.ay)*(by-ay);
    if(ld<1.2&&dot>ld*d*.985){last.bx=bx;last.by=by;return;}
  }
  if(mini&&tails.filter(q=>q.mini).length>=COMET_MINI_MAX){const i=tails.findIndex(q=>q.mini);tails.splice(i,1);}
  if(tails.length>=COMET_MAX){const i=tails.findIndex(q=>q.mini);tails.splice(i<0?0:i,1);}
  const q={ax,ay,bx,by,r,t:B.t,l:life,damage,src:o.s.stat,mini,refl,prismaticTrail:!!o.s.prismaticTrail};tails.push(q);lanes[lane]=q;
  if(q.prismaticTrail&&refl>0&&o.prismSignatureRefl!==refl){o.prismSignatureRefl=refl;signatureFx(26,ax,ay,.90*range*(mini?.65:1),.28,a);}
}
function cometStep(){
  if(!B.cometTails)return;
  B.cometTails=B.cometTails.filter(q=>B.t-q.t<q.l);
  // 重なった残光は最大威力の1つだけ。敵ごとに間隔を共有し、分裂・衛星・多重装備で暴走させない。
  for(const e of B.en){
    if(e.dead||e.under||e.gone>B.t||e.peace||e.cometNext>B.t)continue;
    let best=null;
    for(const q of B.cometTails){
      if(best&&q.damage<=best.damage)continue;
      if(e.x<Math.min(q.ax,q.bx)-q.r-e.r||e.x>Math.max(q.ax,q.bx)+q.r+e.r||e.y<Math.min(q.ay,q.by)-q.r-e.r||e.y>Math.max(q.ay,q.by)+q.r+e.r)continue;
      if(segD(e.x,e.y,q.ax,q.ay,q.bx,q.by)>q.r+e.r)continue;
      const dx=q.bx-q.ax,dy=q.by-q.ay,u=clamp(((e.x-q.ax)*dx+(e.y-q.ay)*dy)/(dx*dx+dy*dy||1),0,1),x=q.ax+u*dx,y=q.ay+u*dy;
      if(quakeWall(x,y,Math.atan2(e.y-y,e.x-x),hyp(e.x-x,e.y-y))!==Infinity)continue;
      best=q;
    }
    if(best){e.cometNext=B.t+COMET_CD;hurt(e,best.damage,{sub:true,src:best.src});B.unlockN=B.unlockN||{};B.unlockN.comet=(B.unlockN.comet||0)+1;}
  }
}
function cometDraw(){
  if(!B.cometTails?.length)return;
  // 実際に残る軌跡を粘土の光の帯で表示。軌跡の寿命と当たり判定半径は同じ。
  for(const q of B.cometTails){
    const a=clamp(1-(B.t-q.t)/q.l,0,1);if(a<=0)continue;
    const d=hyp(q.bx-q.ax,q.by-q.ay),x=(q.ax+q.bx)/2,y=(q.ay+q.by)/2,col=q.prismaticTrail?['#77e7d7','#ffeaa0','#ef9ccc','#aeb9ff','#a6ffc0','#fff0ff'][q.refl||0]:null;
    if(d<.025){shDraw('fx_clay_spark',0,'#8aefff',X(x),Y(y),q.r*2.05*T,.5,.5,0,a*.75);continue;}
    const im=IMG.fx_comet_trail;if(!im)continue;
    // 区間の端は柔らかく重なる。判定幅を越えた太い帯や直線の芯は描かない。
    const n=Math.min(6,Math.max(1,Math.ceil(d/1.6))),w=(d/n+q.r*.95)*T/.88,h=q.r*2*T/.78,ang=Math.atan2(q.by-q.ay,q.bx-q.ax);
    for(let j=0;j<n;j++){const k=(j+.5)/n;shDraw('fx_comet_trail',0,col,X(q.ax+(q.bx-q.ax)*k),Y(q.ay+(q.by-q.ay)*k),w,.5,.5,ang,a*(n>1?.58:.78),h/(w*im.height/im.width));}
  }
}
/* 衛星: 楕円の長軸は発射方向。照準を動かしても軌道は跳ねない。
   円の面そのものを攻撃するオーラとは違い、見える衛星の中心にだけ接触判定がある。 */
function satellitePoints(f){
  const p=B.p,cx=f.mini?f.ox:p.x,cy=f.mini?f.oy:p.y,rr=(f.mini?.6:1)*f.range;
  // 形Ⅰは従来の楕円。Ⅱ・Ⅲでは発射方向の長軸を残し、角度の違う楕円ごとに2個を配置。
  // 各衛星の番号は軌道順で固定し、彗星の残光も同じ衛星を追う。
  const rank=f.mini?1:(f.s.formRank||1),offsets=rank===3?[0,Math.PI/3,-Math.PI/3]:rank===2?[0,Math.PI/2]:[0],orbits=[],nodes=[];
  for(let j=0;j<offsets.length;j++){
    const a=f.a+offsets[j],rx=2.4*rr,ry=.9*rr,c=Math.cos(a),s=Math.sin(a),count=rank>1?2:f.n2;
    const orbit={cx,cy,rx,ry,a,index:j};orbits.push(orbit);
    for(let i=0;i<count;i++){
      const phase=(f.o||0)+i*TAU/count+(rank>1?j*Math.PI/(offsets.length+1):0),u=Math.cos(phase)*rx,v=Math.sin(phase)*ry;
      nodes.push({x:cx+c*u-s*v,y:cy+s*u+c*v,r:.4*rr,owner:f,col:f.s.col,orbit:j,lane:nodes.length});
    }
  }
  // 小衛星は主衛星を中心に旋回。派生ミニ本体には付けず、親1個につき最大2個。
  const parents=nodes.slice(),childN=f.satChildren??rank-1,childOrbit=.65*rr;
  for(const parent of parents)for(let i=0;i<childN;i++){
    const a=(f.o||0)*2.7+parent.lane*.63+i*TAU/childN;
    nodes.push({x:parent.x+Math.cos(a)*childOrbit,y:parent.y+Math.sin(a)*childOrbit,r:.16*rr,owner:f,col:f.s.col,orbit:parent.orbit,lane:nodes.length,sub:true,parent,childOrbit});
  }
  return {cx,cy,rx:orbits[0].rx,ry:orbits[0].ry,a:f.a,orbits,nodes};
}
function satNodeActive(n){return !solid(n.x,n.y)&&(!n.parent||!solid(n.parent.x,n.parent.y));}
function satCanReach(n,e){return !e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&hyp(e.x-n.x,e.y-n.y)<e.r+n.r&&quakeWall(n.x,n.y,Math.atan2(e.y-n.y,e.x-n.x),hyp(e.x-n.x,e.y-n.y))===Infinity;}
function satColorAdd(carrier,s,kind){
  if(!s.orbSat||carrier.satAdded)return;
  carrier.satAdded=true;
  const list=B.satColors ||= [];
  // 本体を優先する。派生の色は残すが、同時12個までの小衛星とする。
  const mini=!!(carrier.mini||carrier.small||s.mini||carrier.dv);
  if(list.length>=12){const i=list.findIndex(q=>q.mini);if(mini||i<0)return;list.splice(i,1);}
  list.push({carrier,s,kind,mini,t:0,l:kind==='bolt'?1.2:3.5,blocks:1,hc:new Map(),a:carrier.a??Math.atan2(carrier.vy||0,carrier.vx||1)});
}
function satColorStep(dt){
  for(const b of B.balls)if(!b.dead&&!b.hold)satColorAdd(b,b.s,'ball');
  if(!B.satColors)return;
  B.satColors=B.satColors.filter(q=>{
    const c=q.carrier;q.t+=dt;
    if(q.t>=q.l||c.dead||c.hold||q.kind==='form'&&c.t>=c.l&&q.t>=1.2)return false; // 短い技でも小衛星は1.2秒まで残る
    let x=c.x,y=c.y;
    if(q.kind==='form'){
      if(c.k==='wave'&&Number.isFinite(c.fx)){x=c.fx;y=c.fy;}
      else if(!c.mini&&['aura','sat'].includes(c.k)){x=B.p.x;y=B.p.y;}
    }
    const rr=(q.mini?.65:1)*orbRange(q.s),u=Math.cos(q.t*6)*.8*rr,v=Math.sin(q.t*6)*.38*rr,ca=Math.cos(q.a),sa=Math.sin(q.a);
    const n=q.node={x:x+u*ca-v*sa,y:y+u*sa+v*ca,r:.19*rr,owner:q,col:D.BALLS.sat.col};
    if(!satNodeActive(n))return true;
    B.satNodes.push(n);if(!q.mini)g4Emit('satstep',q.s,q,{x:n.x,y:n.y,angle:q.t*6,dt});
    // 小衛星は固定の小威力追撃。合成の再発動や自己増殖を起こさず、持ち主の武器統計に入る。
    for(const e of B.en)if(satCanReach(n,e)&&!(q.hc.get(e)>B.t)){q.hc.set(e,B.t+.5);const hp=e.hp;hurt(e,q.s.dmg*(q.mini?.10:.18),{sub:true,src:q.s.stat});if(!q.mini&&e.hp<hp)g4Emit('sathit',q.s,q,{e,x:e.x,y:e.y,d:Math.min(hp,hp-e.hp),angle:q.t*6});}
    return true;
  });
}
function satelliteGuard(b,ox,oy){
  // 通常の飛び弾だけ。禁呪の特殊オーブやボスの波、接触・床攻撃は防げない。
  if(b.dead||b.orb||B.satGuardNext>B.t||!B.satNodes?.length)return false;
  for(const n of B.satNodes){
    const f=n.owner;if((f.blocks||0)<=0||f.blockNext>B.t)continue;
    if(segD(n.x,n.y,ox,oy,b.x,b.y)>=n.r+b.r)continue;
    f.blocks--;f.blockNext=B.t+.45;B.satGuardNext=B.t+.12;b.dead=true;g4Emit('absorb',f.s,f,{q:b,x:b.x,y:b.y});B.satBlocks=(B.satBlocks||0)+1;
    if(B.fx.length<240)B.fx.push({k:'pop',x:b.x,y:b.y,t:0,l:.2,r:.34,col:n.col});
    spark(n.x,n.y-LIFT*.6,4,n.col,4);se('clank');return true;
  }
  return false;
}
// Mirror color on a non-ball shape: use its actual live collision path, not a
// screen-wide aura. One primary cast can cancel at most three ordinary shots.
// Mirrors on ordinary returning balls retain their established behavior.
const MIRROR_FORM_LIMIT=3,MIRROR_FORM_CD=.12;
const mirrorFormEligible=f=>!!f?.s?.mirror&&!f.s.newE64&&!f.mini&&!f.rankExtra&&!f.dead;
function mirrorFormBefore(){
  return [...(B.fm||[]),...(B.eggs||[])].filter(mirrorFormEligible).map(f=>({f,
    x:f.k==='wave'?(f.fx??f.ox):f.x,y:f.k==='wave'?(f.fy??f.oy):f.y,
    rad:f.rad||0,boltStruck:!!f.boltStruck,state:f.state,t:f.t}));
}
function mirrorFormAfter(old){
  // A shape spawned by another primary attack is included only on its first real
  // movement tick, never by a speculative hitbox. Native satellite nodes remain separate.
  B.mirrorContacts=old.filter(q=>{
    const f=q.f;if(!mirrorFormEligible(f))return false;
    if(f.k==='sat')return false;
    if(f.k==='bolt')return !q.boltStruck&&f.boltStruck&&f.boltImpacts?.length;
    if(q.t>=f.l||f.k==='beam'&&q.t>=(f.beamLive||.6))return false;
    if(f.k==='egg')return q.state==='flight'&&Number.isFinite(f.x)&&Number.isFinite(f.y);
    return true;
  });
}
function mirrorSegDistance(ax,ay,bx,by,cx,cy,dx,dy){
  // Segment crossing plus endpoint distances also works for stationary shots.
  const cross=(x,y,u,v)=>x*v-y*u,u=bx-ax,v=by-ay,w=dx-cx,z=dy-cy,den=cross(u,v,w,z);
  if(Math.abs(den)>1e-9){const i=cross(cx-ax,cy-ay,w,z)/den,j=cross(cx-ax,cy-ay,u,v)/den;if(i>=0&&i<=1&&j>=0&&j<=1)return 0;}
  return Math.min(segD(ax,ay,cx,cy,dx,dy),segD(bx,by,cx,cy,dx,dy),segD(cx,cy,ax,ay,bx,by),segD(dx,dy,ax,ay,bx,by));
}
function mirrorPathTouches(b,ox,oy,ax,ay,bx,by,r){
  if(![ax,ay,bx,by,r].every(Number.isFinite)||mirrorSegDistance(ox,oy,b.x,b.y,ax,ay,bx,by)>r+b.r)return false;
  // Test the nearest point on each real path; do not borrow a nearby attack through a wall.
  const d=(bx-ax)**2+(by-ay)**2,u=d?clamp(((b.x-ax)*(bx-ax)+(b.y-ay)*(by-ay))/d,0,1):0;
  return los(ax+(bx-ax)*u,ay+(by-ay)*u,b.x,b.y);
}
function mirrorShapeTouches(q,b,ox,oy){
  const f=q.f,R=f.range||orbRange(f.s),path=(a,c,d,e,r)=>mirrorPathTouches(b,ox,oy,a,c,d,e,r);
  if(f.k==='beam'){
    const w=beamHalfWidth(f);
    return f.pts.some(([x,y],i)=>i>0&&path(...f.pts[i-1],x,y,w));
  }
  if(f.k==='bolt')return f.boltImpacts.some(p=>path(p.x,p.y,p.x,p.y,.34*R));
  if(f.k==='aura')return path(f.x,f.y,f.x,f.y,f.r);
  if(f.k==='quake'){
    // Same angular ray stops as enemy damage; never across a blocked ray.
    const count=f.rays.length,da=2*f.half/(count-1),hits=(x,y)=>{
      const dx=x-f.ox,dy=y-f.oy,d=hyp(dx,dy),a=Math.atan2(dy,dx),off=Math.atan2(Math.sin(a-f.a),Math.cos(a-f.a));
      const o=clamp(off,-f.half,f.half),angle=f.a+o,dr=off-o;
      const u=clamp((o+f.half)/da,0,count-1),stop=Math.min(f.rays[Math.floor(u)],f.rays[Math.ceil(u)]),reach=Math.min(f.rad,stop);
      if((!f.fullCircle&&Math.abs(off)>Math.PI/2)||reach<q.rad-f.th||stop===0||d>reach+f.th+b.r)return false;
      const along=d*Math.cos(dr),side=d*Math.sin(dr),rr=clamp(along,Math.min(q.rad,reach),reach);
      return hyp(along-rr,side)<f.th+b.r&&quakeWall(f.ox,f.oy,a,d)===Infinity&&d<=stop+b.r;
    };
    return [0,.25,.5,.75,1].some(t=>hits(ox+(b.x-ox)*t,oy+(b.y-oy)*t));
  }
  if(f.k==='wave'){
    // Wave front, including the visible width, rather than the center of the caster.
    const x=f.fx,y=f.fy,w=f.w;
    if(![x,y,w].every(Number.isFinite)||solid(x,y))return false;
    return path(x-f.vy*w,y+f.vx*w,x+f.vy*w,y-f.vx*w,.5*R);
  }
  if(f.k==='tornado')return path(q.x,q.y,f.x,f.y,(f.mini?.7:1.1)*R);
  if(f.k==='chain'||f.k==='spin')return path(q.x,q.y,f.x,f.y,.45*R);
  if(f.k==='virus'||f.k==='egg')return path(q.x,q.y,f.x,f.y,f.r||.18*R);
  return false;
}
function mirrorFormAbsorb(f,b,cd=MIRROR_FORM_CD){
  if((f.mirrorFormBlocks||0)>=MIRROR_FORM_LIMIT||(f.mirrorFormNext||0)>B.t)return false;
  f.mirrorFormBlocks=(f.mirrorFormBlocks||0)+1;f.mirrorFormNext=B.t+cd;
  b.dead=true;B.mirK=(B.mirK||0)+1;B.mirrorFormBlocks=(B.mirrorFormBlocks||0)+1;
  g4Emit('absorb',f.s,f,{q:b,x:b.x,y:b.y});
  if(f.s.reversalShield)reversalCharge(f.s,b.x,b.y);
  if(b.exileArrow&&b.bow&&!b.bow.dead){shard(b.x,b.y,Math.atan2(b.bow.y-b.y,b.bow.x-b.x),1.3,f.s);se('deflect');}
  else if(f.s.maze){const q=nearEn(b.x,b.y,99)[0];if(q)shard(b.x,b.y,Math.atan2(q.y-b.y,q.x-b.x),1.2,f.s);}
  if(B.fx.length<240)B.fx.push({k:'pop',x:b.x,y:b.y,t:0,l:.16,r:.30,col:'#f0d060'});
  se('clank');return true;
}
function mirrorFormGuard(b,ox,oy){
  if(B.state!=='play'||b.dead||b.orb||b.rf||b.mine)return false;
  for(const q of B.mirrorContacts||[]){
    const f=q.f;
    if((f.mirrorFormBlocks||0)>=MIRROR_FORM_LIMIT||(f.mirrorFormNext||0)>B.t)continue;
    if(mirrorShapeTouches(q,b,ox,oy)&&mirrorFormAbsorb(f,b))return true;
  }
  // Preserve native satellite's original four-shot budget and its .45s rate,
  // then add the three mirror-only charges on the same existing satellite nodes.
  if(B.satGuardNext>B.t)return false;
  for(const n of B.satNodes||[]){
    const f=n.owner;
    if(f?.k!=='sat'||!mirrorFormEligible(f)||(f.blocks||0)>0||f.blockNext>B.t||(f.mirrorFormBlocks||0)>=MIRROR_FORM_LIMIT)continue;
    if(pathTouchesNode(n,b,ox,oy)&&mirrorFormAbsorb(f,b,.45)){f.blockNext=B.t+.45;B.satGuardNext=B.t+.12;return true;}
  }
  return false;
}
const pathTouchesNode=(n,b,ox,oy)=>segD(n.x,n.y,ox,oy,b.x,b.y)<n.r+b.r&&los(n.x,n.y,b.x,b.y);

/* ウイルスは魔法の胞子。感染自体は継続ダメージではなく、倒した敵を弱い味方に変える印。
   味方を敵リストに入れないので、敵のターゲット・撃破数・勝利判定を汚さない。 */
const VIRUS_COL='#d8879d',VIRUS_MAX=24,VIRUS_ALLY_MAX=6;
const virusOn=e=>!!(e.virus&&e.virus.until>B.t&&!e.dead);
const virusEligible=e=>!e.dead&&!e.under&&!e.eyeOf&&!e.pin&&!e.peace&&!(e.gone>B.t);
function virusMark(e,s,small=false){
  if(B.state!=='play'||!virusEligible(e)||(!s.virusColor&&s.form!=='virus'))return false;
  const color=!!(s.form!=='virus'||s.mini&&s.virusColor),rank=color?1:clamp(s.formRank||1,1,3),range=orbRange(s),dur=color?4:small?5:[0,7,8,9][rank];
  // 同じ感染は期限を延ばすだけ。再命中で拡散予算をリセットして無限増殖しない。
  const old=e.virus;
  if(virusOn(e)&&(!old.color||color)&&old.rank>=rank){old.until=Math.max(old.until,B.t+dur);return true;}
  if(!virusOn(e)&&B.en.filter(virusOn).length>=VIRUS_MAX)return false;
  e.virus={until:B.t+dur,next:B.t+1.15,src:s.stat,rank,color,range,
    depth:0,maxDepth:color?0:small?1:rank+1,pool:{left:color?0:small?1:2+rank*2},
    spreadR:(color?0:[0,1.55,2,2.35][rank])*range*(small?.7:1),
    dmg:clamp(s.dmg*(color?.13:small?.14:.22),2,color?12:35),life:color?5:small?4:[0,6,8,10][rank],cap:color?1:rank+2};
  if(B.fx.length<240)B.fx.push({k:'ring',x:e.x,y:e.y,t:0,l:.4,col:VIRUS_COL,r:.64*range});
  B.virusN=(B.virusN||0)+1;return true;
}
function virusSporeStep(f,dt){
  if(f.t>=f.l)return;
  formHomeTurn(f,dt);const d=Math.min(f.maxDist-f.travel,f.v*formTempo(f)*dt),ox=f.x,oy=f.y;
  if(d<=0){f.t=f.l;return;}
  const a=Math.atan2(f.vy,f.vx),wall=quakeWall(ox,oy,a,d),reach=Math.min(d,wall),nx=ox+f.vx*reach,ny=oy+f.vy*reach;
  let hit=null,best=Infinity;
  for(const e of B.en){
    if(!virusEligible(e)||f.got.has(e)||segD(e.x,e.y,ox,oy,nx,ny)>e.r+f.r||!los(ox,oy,e.x,e.y))continue;
    const order=hyp(e.x-ox,e.y-oy);if(order<best){best=order;hit=e;}
  }
  cometSegment(f,ox,oy,nx,ny);f.x=nx;f.y=ny;f.travel+=reach;shapeReturnRecord(f,nx,ny);
  if(hit){f.got.add(hit);fHit(f,hit,.64);if(!f.s.pierce||f.mini||f.rankExtra||f.got.size>=2)f.t=f.l;else B.virusPierceN=(B.virusPierceN||0)+1;}
  else if(wall!==Infinity||f.travel>=f.maxDist-1e-6)f.t=f.l;
}
function virusSpread(){
  const infected=B.en.filter(virusOn);let n=infected.length;
  for(const e of infected){
    const q=e.virus;if(n>=VIRUS_MAX)break;if(q.pool.left<=0||q.depth>=q.maxDepth||q.next>B.t||!virusEligible(e))continue;
    q.next=B.t+1.15;
    const t=B.en.filter(z=>z!==e&&virusEligible(z)&&!virusOn(z)&&hyp(z.x-e.x,z.y-e.y)<=q.spreadR&&los(e.x,e.y,z.x,z.y)).sort((a,b)=>hyp(a.x-e.x,a.y-e.y)-hyp(b.x-e.x,b.y-e.y))[0];if(!t)continue;
    q.pool.left--;t.virus={...q,depth:q.depth+1,until:Math.min(q.until,B.t+5),next:B.t+1.15};n++;
    B.virusSpreadN=(B.virusSpreadN||0)+1;
    if(B.fx.length<240){B.fx.push({k:'bolt',x:e.x,y:e.y-.2,x2:t.x,y2:t.y-.2,col:VIRUS_COL,t:0,l:.22,sd:rnd(99)});B.fx.push({k:'ring',x:t.x,y:t.y,t:0,l:.25,col:VIRUS_COL,r:.5});}
  }
}
function virusRevive(e,o){
  const q=e.virus;
  if(B.state!=='play'||!q||q.until<=B.t||e.big||e.rare||e.eyeOf||e.pin||o.noStats||o.virusAlly)return;
  const as=B.virusAllies ||= [],active=as.filter(a=>!a.dead&&a.until>B.t&&a.hp>0);
  if(active.length>=VIRUS_ALLY_MAX||active.filter(a=>q.color?a.color:!a.color).length>=q.cap)return;
  const br=.24,[x,y]=nearestFloor(e.x,e.y,br),hp=Math.round(clamp(e.max*.12,8,34));
  as.push({x,y,br,r:.28,h:Math.min(1.46,e.h*.76),img:e.img,face:e.face||1,t:0,until:B.t+q.life,hp,max:hp,dmg:q.dmg,src:q.src,color:q.color,cd:.45,next:0,ifr:0});
  B.virusAllied=(B.virusAllied||0)+1;
  if(B.fx.length<240)B.fx.push({k:'ring',x,y,t:0,l:.65,col:'#b0f8e6',r:1.05});
  fx('fx_heal',x,y-.3,.8,.55);if(!(B.virusSE>B.t)){B.virusSE=B.t+.2;se('appear');}
}
function virusAllyStep(dt){
  if(!B.virusAllies)return;
  B.virusAllies=B.virusAllies.filter(a=>{
    if(a.dead||a.hp<=0||B.t>=a.until){if(B.fx.length<240)B.fx.push({k:'ring',x:a.x,y:a.y,t:0,l:.25,col:VIRUS_COL,r:.5});return false;}
    if(!bodyClear(a.x,a.y,a.br)){[a.x,a.y]=nearestFloor(a.x,a.y,a.br);a.next=0;}
    a.t+=dt;a.cd-=dt;
    if(!a.target||!virusEligible(a.target)||a.next<=B.t){
      a.target=B.en.filter(virusEligible).sort((p,q)=>hyp(p.x-a.x,p.y-a.y)-hyp(q.x-a.x,q.y-a.y))[0];a.next=B.t+.32;
      if(a.target){const [x,y]=nearestFloor(a.target.x,a.target.y,.2);a.gf=flow(x,y);}
    }
    const e=a.target;if(!e)return true;const d=hyp(e.x-a.x,e.y-a.y),see=los(a.x,a.y,e.x,e.y);
    if(d>e.r+a.r+.16||!see){const dir=see?[(e.x-a.x)/(d||1),(e.y-a.y)/(d||1)]:step(a.gf,a.x,a.y);if(dir){move(a,dir[0]*2.1*dt,dir[1]*2.1*dt,a.br);if(Math.abs(dir[0])>.1)a.face=dir[0]>0?1:-1;}}
    if(see&&d<e.r+a.r+.20&&a.cd<=0){a.cd=.78;a.attack=B.t+.18;hurt(e,a.dmg,{sub:true,src:a.src,noChain:true,virusAlly:true});B.virusAllyHits=(B.virusAllyHits||0)+1;
      if(B.fx.length<240)B.fx.push({k:'pop',x:e.x,y:e.y,t:0,l:.18,col:'#a0f2da',r:.36});
    }
    // 接近し続ければ敵からも反撃を受ける。敵の全パターンを味方に複製しない。
    if(!e.dead&&see&&d<e.r+a.r+.16&&!(a.ifr>B.t)){a.hp-=clamp(Math.round((e.touch||8)*.55),3,9);a.ifr=B.t+.68;}
    return a.hp>0;
  });
}
function virusAllyBullet(b,ox,oy){
  if(b.dead||b.orb||!B.virusAllies?.length)return false;
  for(const a of B.virusAllies){if(a.dead||a.hp<=0||a.ifr>B.t||segD(a.x,a.y,ox,oy,b.x,b.y)>a.r+b.r)continue;
    a.hp-=clamp(Math.round(b.dmg*.68),3,12);a.ifr=B.t+.32;if(a.hp<=0)a.dead=true;b.dead=true;
    if(B.fx.length<240)B.fx.push({k:'pop',x:a.x,y:a.y,t:0,l:.16,col:'#a0f2da',r:.35});
    return true;
  }
  return false;
}
function virusStep(dt){if(B.state!=='play'||(!B.virusN&&!B.virusAllies?.length))return;virusSpread();virusAllyStep(dt);}

// 卵：持続する本体と短命な色・派生を別枠で管理。宿主に追従し、死亡後も数を増やさず移動する。
const eggList=()=>B.eggs ||= [];
const eggKey=s=>s.stat?.key||('egg:'+s.img);
const eggOwnerCount=sl=>eggList().filter(q=>!q.dead&&q.kind==='main'&&q.owner===sl).length;
const eggRank=sl=>clamp(sl.s.formRank||1,1,3);
function eggCreate(S,a,o,mult=1,owner=null,lane=0,five=null){
  const list=eggList(),R=D.EGG_RULES,kind=o?'mini':'main',key=eggKey(S),pos=o||B.p;
  if(kind==='main'&&list.filter(q=>!q.dead&&q.kind==='main').length>=R.mainCap)return null;
  if(kind==='mini'&&(list.filter(q=>!q.dead&&q.kind==='mini').length>=R.miniCap||list.filter(q=>!q.dead&&q.kind==='mini'&&q.key===key).length>=R.miniPerSource))return null;
  const q={k:'egg',kind,key,owner,lane,s:S,mult,rankExtra:lane>0,mini:kind==='mini',dv:kind==='mini'||lane>0?DV_MAX:0,x:pos.x,y:pos.y,ox:pos.x,oy:pos.y,vx:Math.cos(a),vy:Math.sin(a),a,t:0,l:kind==='mini'?R.miniLife:Infinity,r:.18*orbRange(S)*(kind==='mini'?.66:1),state:'flight',host:null,expire:kind==='mini'?B.t+R.miniLife:Infinity,hops:kind==='mini'?1:Infinity,n:0,five};
  list.push(q);shapeReturnRecord(q,q.x,q.y);if(!q.rankExtra)satColorAdd(q,S,'form');g4Emit('cast',S,q,{x:q.x,y:q.y,a});return q;
}
function eggFire(sl,a,mult=1,five=null){
  const rank=eggRank(sl),list=eggList(),used=new Set(list.filter(q=>!q.dead&&q.kind==='main'&&q.owner===sl).map(q=>q.lane)),angles=rank===1?[0]:rank===2?[-.12,.12]:[0,-.2,.2];
  let created=0;for(let i=0;i<rank;i++)if(!used.has(i)){const factor=D.EGG_RULES.rankPower[i],S=i?{...sl.s,dmg:sl.s.dmg*factor,burn:(sl.s.burn||0)*factor,poison:(sl.s.poison||0)*factor,formRank:1,jackpot:null}:sl.s;if(eggCreate(S,a+angles[i],null,mult,sl,i,created?null:five))created++;}
  if(created)se('shoot');return created;
}
function eggCanHost(q,e){
  if(!e||e===q.excludeHost||e.dead||e.hp<=0||e.under||e.peace||e.pin||e.eyeOf||e.gone>B.t)return false;
  if(e.big&&e.gim&&!(e.down>B.t)&&!(e.gOff>B.t)&&gh(e,'reflect')&&e.bar>B.t)return false;
  const cap=q.kind==='main'?D.EGG_RULES.hostMain:q.kind==='mini'?D.EGG_RULES.hostMini:D.EGG_RULES.hostColor;
  let count=0;for(const a of eggList())if(a!==q&&!a.dead&&a.kind===q.kind&&a.state==='attached'&&a.host===e&&++count>=cap)return false;return true;
}
function eggAttach(q,e){
  if(!eggCanHost(q,e))return false;
  const transferring=q.state!=='flight';q.host=e;q.goal=null;q.nav=null;q.state='attached';q.x=e.x;q.y=e.y;q.next=B.t+D.EGG_RULES.dotInterval/formTempo(q);if(q.s.timeCocoon){q.cocoonAt=B.t+2;q.cocoonHatched=false;}
  if(transferring)B.eggTransfers=(B.eggTransfers||0)+1;
  B.eggAttachN=(B.eggAttachN||0)+1;g4Emit('attach',q.s,q,{e,x:e.x,y:e.y});
  if(q.kind!=='color')fHit(q,e,D.EGG_RULES.attachHit);if(!transferring&&q.kind==='main'){shapeReturnRecord(q,e.x,e.y);shapeReturnFinish(q);}
  if(!transferring&&q.kind==='main'&&!q.rankExtra&&q.s.pierce&&!q.piercePaid){q.piercePaid=true;const a=Math.atan2(q.vy,q.vx),x=e.x+q.vx*.20,y=e.y+q.vy*.20;if(bodyClear(x,y,.10)){const n=eggCreate({...q.s,dmg:q.s.dmg*.55},a,{x,y,sc:MINI,dv:DV_MAX},q.mult);if(n){n.excludeHost=e;B.eggPierceN=(B.eggPierceN||0)+1;}}}
  if(B.fx.length<240)B.fx.push({k:'ring',x:e.x,y:e.y,t:0,l:.28,r:.42,col:D.BALLS.egg.col});
  return true;
}
// 色の卵は直接命中した武器の統計に一つだけ、3秒間。小玉・追加形から再増殖しない。
function eggColorHit(b,e){
  const s=b.s,key=eggKey(s),list=eggList(),R=D.EGG_RULES;
  if(!s.orbEgg||b.small||b.dv||list.some(q=>!q.dead&&q.kind==='color'&&q.key===key)||list.filter(q=>!q.dead&&q.kind==='color').length>=R.colorCap)return;
  const q={k:'egg',kind:'color',key,s,mult:1,mini:true,dv:DV_MAX,x:e.x,y:e.y,vx:1,vy:0,a:0,t:0,l:R.colorLife,r:.12*orbRange(s),state:'flight',host:null,expire:B.t+R.colorLife,hops:1,n:0};
  if(!eggCanHost(q,e))return;list.push(q);eggAttach(q,e);
}
function eggContact(q){let hit=null,best=Infinity;for(const e of B.en)if(eggCanHost(q,e)){const d=hyp(e.x-q.x,e.y-q.y);if(d<q.r+e.r&&d<best&&los(q.x,q.y,e.x,e.y)){hit=e;best=d;}}return hit&&eggAttach(q,hit);}
function eggSeek(q,dt){
  if(!eggCanHost(q,q.goal)){q.goal=null;q.nav=null;let d=Infinity;for(const e of B.en)if(eggCanHost(q,e)){const l=hyp(q.x-e.x,q.y-e.y);if(l<d){d=l;q.goal=e;}}}
  const e=q.goal;if(!e){q.state='waiting';return;}q.state='seeking';if(eggContact(q))return;
  if(solid(q.x,q.y)){[q.x,q.y]=nearestFloor(q.x,q.y,q.r);q.nav=null;}
  const d=hyp(e.x-q.x,e.y-q.y)||1;let dx=(e.x-q.x)/d,dy=(e.y-q.y)/d;
  if(!los(q.x,q.y,e.x,e.y)){
    if(!q.nav||!(q.navAt>B.t)){const [tx,ty]=nearestFloor(e.x,e.y,q.r);q.nav=flow(tx,ty);q.navAt=B.t+.2;}
    const dir=step(q.nav,q.x,q.y);if(!dir){q.nav=null;return;}[dx,dy]=dir;
  }
  const x=q.x,y=q.y,v=Math.min(d,Math.min(16,q.s.spd||7)*formAccel(q)*dt);q.vx=dx;q.vy=dy;
  move(q,dx*v,dy*v,q.r);if(q.kind!=='color')cometSegment(q,x,y,q.x,q.y);eggContact(q);
}
// 時の繭：宿主に乗っている間だけ減速。孵化は1宿主につき1回・3拍。
// 卵自体は消費しない。宿主が倒れれば従来の移動へ、古い孵化予約は無効。
function cocoonStep(q,e){
  if(!q.s.timeCocoon)return;
  const prior=e.slow>0?(e.slowK||1):1;
  e.slow=Math.max(e.slow||0,.20);e.slowK=Math.min(prior,e.big?.82:.55);
  if(q.cocoonHatched||B.t<q.cocoonAt)return;
  q.cocoonHatched=true;const battle=B,at=q.cocoonAt;
  B.cocoonHatchN=(B.cocoonHatchN||0)+1;
  const pulse=()=>{if(B!==battle||B.state!=='play'||q.dead||q.host!==e||q.cocoonAt!==at||e.dead||e.under||e.peace||e.gone>B.t)return;
    const r=.75*orbRange(q.s),d=q.s.dmg*(q.kind==='color'?.23:.48)*q.mult*formGrow(q);
    if(B.fx.length<240)B.fx.push({k:'boom',x:e.x,y:e.y,t:0,l:.24,r,col:q.s.col});signatureFx(25,e.x,e.y-.2,2*r,.22);
    for(const target of [e,...nearEn(e.x,e.y,r,e).filter(z=>!z.peace&&!(z.gone>B.t)&&los(e.x,e.y,z.x,z.y)).slice(0,2)])hurt(target,d*(target===e?1:.45),{sub:true,noChain:true,src:q.s.stat});
    B.cocoonPulseN=(B.cocoonPulseN||0)+1;se('pop');
  };
  pulse();later(.2,pulse);later(.4,pulse);
}
function eggStep(dt){
  if(!B.eggs?.length)return;if(B.state!=='play')return;
  const R=D.EGG_RULES;
  // Snapshot: fHit may spawn a mini egg, but its first frame is the next tick, never recursive.
  for(const q of B.eggs.slice()){
    if(q.dead)continue;q.t+=dt;g4Emit('step',q.s,q,{dt});if(B.t>=q.expire){q.dead=true;g4Emit('expire',q.s,q);continue;}
    if(q.state==='attached'){
      const e=q.host;if(!e||e.dead||e.hp<=0){
        q.host=null;q.goal=null;q.nav=null;if(q.hops<=0){q.dead=true;continue;}q.hops--;q.state='seeking';eggSeek(q,dt);continue;
      }
      const x=q.x,y=q.y;q.x=e.x;q.y=e.y;if(q.kind!=='color')cometSegment(q,x,y,q.x,q.y);if(e.under||e.gone>B.t||e.peace)continue;
      cocoonStep(q,e);if(e.dead)continue;
      if(B.t>=q.next){
        q.next=B.t+R.dotInterval/formTempo(q);
        const dmg=q.s.dmg*(q.kind==='color'?R.colorDot:R.mainDot)*q.mult*formGrow(q);
        hurt(e,dmg,{dot:true,src:q.s.stat,noChain:q.kind!=='main'});
        if(B.fx.length<240)B.fx.push({k:'ring',x:e.x,y:e.y,t:0,l:.15,r:.25,col:D.BALLS.egg.col});
      }continue;
    }
    if(q.state!=='flight'){eggSeek(q,dt);continue;}
    if(q.t>R.flightTime){q.dead=true;continue;}
    formHomeTurn(q,dt);const v=Math.min(16,q.s.spd||7)*formAccel(q)*dt,n=Math.max(1,Math.ceil(v/.12));
    for(let i=0;i<n&&!q.dead&&q.state==='flight';i++){
      const nx=q.x+q.vx*v/n,ny=q.y+q.vy*v/n;
      if(!bodyClear(nx,ny,q.r*.6)){q.dead=true;break;}
      cometSegment(q,q.x,q.y,nx,ny);q.x=nx;q.y=ny;shapeReturnRecord(q,nx,ny);eggContact(q);
    }
  }for(const q of B.eggs)if(q.dead)shapeReturnFinish(q);B.eggs=B.eggs.filter(q=>!q.dead);
}
function eggDraw(){
  if(!B.eggs?.length||B.state!=='play')return;const groups=new Map(),counts=new Map();for(const q of B.eggs)if(!q.dead&&q.state==='attached'&&q.host)counts.set(q.host,(counts.get(q.host)||0)+1);
  for(const q of B.eggs){if(q.dead)continue;const im=q.s.timeCocoon?IMG.evo_25||IMG.b_egg:IMG.b_egg;let x=q.x,y=q.y-LIFT,z=(q.kind==='main'?.53:.36)*orbRange(q.s)*T;
    if(q.state==='attached'&&q.host&&!q.host.dead){const e=q.host,i=groups.get(e)||0;groups.set(e,i+1);const a=(i%6)*TAU/Math.min(6,counts.get(e)||1),rad=Math.max(.27,e.r*.6)*(1+.45*Math.floor(i/6));x=e.x+Math.cos(a)*rad;y=e.y-e.h*.55+Math.sin(a)*rad*.65;}
    g.save();if(q.state==='waiting')g.globalAlpha=.75+.2*Math.sin(B.t*5);
    if(im&&im.width){g.translate(X(x),Y(y));if(q.state!=='attached')g.rotate(Math.atan2(q.vy,q.vx)+Math.PI/2);g.drawImage(im,-z/2,-z*im.height/im.width/2,z,z*im.height/im.width);}
    else {g.fillStyle=D.BALLS.egg.col;g.beginPath();g.ellipse(X(x),Y(y),z*.34,z*.45,0,0,TAU);g.fill();}
    g.restore();
  }
}
const beamHalfWidth=f=>(f.s.sword?(f.mini?.32:.54):.22)*(f.range||1);
function formStep(dt){
  if (!B.fm) return; const p = B.p;
  for (const f of B.fm) { f.t += dt; const range=f.range||1,tick = (e, cd, k, stage=formStage(f)) => { if ((f.hc.get(e) || 0) > B.t) return; f.hc.set(e, B.t + cd/(f.k==='sat'?1:formTempo(f,stage))); if(f.k==='tornado')vortexMark(f,e); fHit(f, e, k,undefined,stage); };
    if(f.k!=='sat')g4Emit('step',f.s,f,{dt});
    if (f.k === 'beam') {
      const hot=f.s.radiationBeam&&!f.echoReplay,after=hot&&f.t>(f.beamLive||.6),width=Math.max(beamHalfWidth(f),f.s.radiationBeam?.34*range:0);
      if(after&&!f.radiationSignature){f.radiationSignature=true;const j=Math.max(1,Math.floor(f.pts.length/2)),[ax,ay]=f.pts[j-1],[bx,by]=f.pts[j],d=hyp(bx-ax,by-ay);if(d>.1)signatureFx(27,(ax+bx)/2,(ay+by)/2-LIFT,Math.min(2.1,d),.38,Math.atan2(by-ay,bx-ax));}
      for(const e of B.en)if(!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t))for(let i=1;i<f.pts.length;i++){
        const [ax,ay]=f.pts[i-1],[bx,by]=f.pts[i];if(segD(e.x,e.y,ax,ay,bx,by)>=e.r+width)continue;
        // 広い熱線でも壁の向こう・階段外に熱を伝えない。
        if(hot){const dx=bx-ax,dy=by-ay,u=clamp(((e.x-ax)*dx+(e.y-ay)*dy)/(dx*dx+dy*dy||1),0,1);if(!los(ax+dx*u,ay+dy*u,e.x,e.y))continue;}
        if(!after)tick(e,.12,f.s.sword?.48:.32,Math.min(ACCEL_STEPS,i-1+formStage(f)));
        else if(!(e.radiationNext>B.t)){e.radiationNext=B.t+.25;signatureFx(27,e.x,e.y-.3,.8*range,.22);hurt(e,f.s.dmg*.19*(f.mult||1),{dot:true,noChain:true,src:f.s.stat});B.radiationN=(B.radiationN||0)+1;}
        break;
      }
    }
    else if (f.k === 'bolt') boltStep(f);
    else if (f.k === 'quake') quakeStep(f,dt);
    else if (f.k === 'virus') virusSporeStep(f,dt);
    else if (f.k === 'spin' || f.k === 'chain' || f.k === 'tornado') { formHomeTurn(f,dt);const v = f.v * formTempo(f) * dt, nx = f.x + f.vx * v, ny = f.y + f.vy * v;
      if (f.stop) continue; if (solid(nx, ny)) { if (f.k === 'tornado') {shapeGardenAt(f,f.x,f.y);f.refl=(f.refl||0)+1;const sx=solid(nx,f.y),sy=solid(f.x,ny);if(sx||!sy)f.vx=-f.vx;if(sy||!sx)f.vy=-f.vy;g4Emit('reflect',f.s,f,{phase:'wall',a:Math.atan2(f.vy,f.vx)});} else { f.t = f.l; continue; } } else { cometSegment(f,f.x,f.y,nx,ny); f.x=nx;f.y=ny;shapeReturnRecord(f,nx,ny); }
      if (f.k === 'tornado') { const R = (f.tr || (f.mini ? 1.5 : 2.2))*range, hr = (f.mini ? .7 : 1.1)*range; for (const e of B.en) if (!e.dead) { const d = hyp(e.x - f.x, e.y - f.y); if (!e.big && d < R && d > .2) {const ox=e.x,oy=e.y;move(e,(f.x-e.x)/d*(f.pull||2.2)*(laserMoving(f)?shapeLaserRate(f):1)*dt,(f.y-e.y)/d*(f.pull||2.2)*(laserMoving(f)?shapeLaserRate(f):1)*dt,e.br);if(hyp(e.x-ox,e.y-oy)>1e-5)vortexMark(f,e);} if (d < hr) tick(e, .3, .22); } }
      else for (const e of B.en) { if (e.dead || f.got.has(e)) continue; const w = .45 * (f.mini ? .7 : 1)*range, along = (e.x - f.x) * f.vx + (e.y - f.y) * f.vy, side = Math.abs((e.x - f.x) * -f.vy + (e.y - f.y) * f.vx); if (Math.abs(along) < e.r + .3*range && side < e.r + w) { f.got.add(e);
        if (f.k === 'chain') { fHit(f, e, 1); let from = e, sk = new Set([e]); for (let i=0;i<2+(!f.mini&&!f.rankExtra&&f.s.pierce?1:0);i++){const t=nearF(from.x,from.y,3*range,sk); if (!t) break; sk.add(t); B.fx.push({k: 'bolt', x: from.x, y: from.y, x2: t.x, y2: t.y, t: 0, l: .2, sd: rnd(99)}); cometSegment(f,from.x,from.y,t.x,t.y); cometSegment(f,t.x,t.y,t.x,t.y); fHit(f, t, .7); from = t; } if(!f.mini&&!f.rankExtra)for(let i=1;i<(f.s.formRank||1);i++){const t=nearF(e.x,e.y,3.6*range,sk);if(!t)break;sk.add(t);B.fx.push({k:'bolt',x:e.x,y:e.y,x2:t.x,y2:t.y,t:0,l:.3,sd:rnd(99)});fHit({...f,rankExtra:true,s:{...f.s,dmg:f.s.dmg*.45,burn:(f.s.burn||0)*.45,poison:(f.s.poison||0)*.45,jackpot:null}},t,.7);} f.t = f.l; break; }
        fHit(f, e, 1.4); } } }
    else if (f.k === 'wave') {if(!f.refl&&f.d>=0)formHomeTurn(f,dt,f.fx??f.ox,f.fy??f.oy);f.d += f.v * formTempo(f) * dt; const ox = f.mini ? f.ox : p.x, oy = f.mini ? f.oy : p.y, fx = ox + f.vx * f.d, fy = oy + f.vy * f.d, w = (.6 + f.t*(laserMoving(f)?shapeLaserRate(f):1)*1.2) * (f.mini ? .6 : 1)*range; const oldX=f.fx??f.ox,oldY=f.fy??f.oy;cometSegment(f,oldX,oldY,fx,fy); f.fx=fx;f.fy=fy;f.w=w;if(!solid(fx,fy))shapeReturnRecord(f,fx,fy);if(solid(fx,fy)) {const end=g4Clip(oldX,oldY,fx,fy)||[oldX,oldY],vx=f.vx,vy=f.vy,hx=solid(fx,oldY),hy=solid(oldX,fy),ra=Math.atan2(hy||!hx?-vy:vy,hx||!hy?-vx:vx);if(f.bn-- > 0){shapeGardenAt(f,...end);f.refl=(f.refl||0)+1; f.vx = -f.vx; f.vy = -f.vy; f.d = -f.d;g4Emit('reflect',f.s,f,{x:end[0],y:end[1],a:Math.atan2(f.vy,f.vx),reflectA:ra,phase:'wall'});}else if(!f.g4WallImpact){f.g4WallImpact=true;g4Emit('reflect',f.s,f,{x:end[0],y:end[1],a:ra,reflectA:ra,phase:'wall',terminal:true});} } for (const e of B.en) { if (e.dead || f.got.has(e)) continue; const along = (e.x - ox) * f.vx + (e.y - oy) * f.vy, side = Math.abs((e.x - ox) * -f.vy + (e.y - oy) * f.vx); if (Math.abs(along - f.d) < .5*range + e.r && side < w) { f.got.add(e); fHit(f, e, .65); } } }
    else if (f.k === 'aura') { if (!f.mini) { if(hyp(p.x-f.x,p.y-f.y)>.02)cometSegment(f,f.x,f.y,p.x,p.y); f.x = p.x; f.y = p.y; } for (const e of B.en) if (!e.dead && hyp(e.x - f.x, e.y - f.y) < f.r + e.r * .5) tick(e, .35, .5); }
    else if (f.k === 'sat') {
      if(f.t>=f.l)continue;
      // 月色は衛星の楕円全体を近くの活動中の敵へ少しずつ向ける。
      // 描画も接触判定も同じ f.a を使う。月なしは従来どおり発射時の角度を保持。
      if(f.s.home>0){
        const cx=f.mini?f.ox:p.x,cy=f.mini?f.oy:p.y;
        let d=5.5*range,target=null;
        for(const e of B.en)if(!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)){
          const q=hyp(e.x-cx,e.y-cy);if(q>.08&&q<d){d=q;target=e;}
        }
        if(target){const a=Math.atan2(target.y-cy,target.x-cx)-f.a;
          const da=Math.atan2(Math.sin(2*a),Math.cos(2*a))*.5,limit=Math.min(f.s.home,2.4)*dt;
          f.a+=clamp(da,-limit,limit);}
      }
      f.o=(f.o||0)+dt*3.2*formTempo(f);g4Emit('step',f.s,f,{dt});
      for(const n of satellitePoints(f).nodes){const i=n.lane;
        if(f.s.orbComet&&!n.sub){const pts=f.cometSat||(f.cometSat=[]),old=pts[i]||[n.x,n.y];cometSegment(f,...old,n.x,n.y,i);pts[i]=[n.x,n.y];}
        if(!satNodeActive(n))continue;
        B.satNodes.push(n);
        for(const e of B.en)if(satCanReach(n,e)){
          if(!n.sub)tick(e,.3,.7);
          else {const hc=f.childHC||(f.childHC=new Map());if(!(hc.get(e)>B.t)){hc.set(e,B.t+.48);hurt(e,f.s.dmg*.15*(f.mult||1)*formGrow(f),{sub:true,src:f.s.stat});}}
        }
      }
    } }
  for(const f of B.fm.slice())if(f.t>=f.l){shapeReturnFinish(f);if(f.k==='tornado')vortexCollapse(f);g4Emit('expire',f.s,f);}
  B.fm = B.fm.filter(f => f.t < f.l);
}
/* 範囲エフェクトの絵（ti-yo 12/27 納品。横一列のシート）。白い粘土の素地を、ゲームが玉の色に染める（染めたコマは小さく作って取っておく）。
   判定は変えず、表示は絵の大きさを実際の攻撃範囲に合わせる。読み込みに失敗したときだけ線などで危険を伝える。 */
let shN = 0, shT = -1; const shBudget = () => { const t = B ? B.t : 0; if (t !== shT) { shT = t; shN = 3; } return shN--; };
const SH = {fx_pebble:1,fx_orbit_trail:1,fx_comet_trail:1,fx_clay_spark:1,fx_target_marker:1,fx_aura_sheet: 8, fx_wave_sheet: 10, fx_tornado_sheet: 15, fx_quake_sheet: 9, fx_boom_sheet: 10, fx_warn_sheet: 10, fx_pool_sheet: 6, fx_forbid_circle_sheet: 14, fx_forbid_safe_sheet: 6, fx_forbid_orb_sheet: 6, fx_forbid_gate_sheet: 10, fx_escape_gate_sheet: 12, fx_beam_sheet: 6, fx_beam_end_sheet: 4, fx_bolt_sheet: 6, fx_ebeam_sheet: 10, fx_hit_sheet: 5, fx_ring_sheet: 8, fx_wallwarn_sheet: 6, fx_page_sheet: 6, fx_letters_sheet: 10, fx_gaze_sheet: 10, fx_eyebeam_sheet: 6, el_rare_maskbook_book_sheet: 6, el_rare_eyemage_eye_sheet: 6, ...Object.fromEntries(['forest','cave','desert','glacier','volcano','ruins','space','mirror','overworld'].map(k=>['eb_'+k,4]))}, shTint = new Map();
function shFrame(name, i, col){ const im = IMG[name]; if (!im || !im.width) return null; const n = SH[name], fw = im.width / n, fh = im.height; i = Math.max(0, Math.min(n - 1, i | 0)); if (!col) return {im, sx: i * fw, sw: fw, sh: fh};
  const key = name + '|' + i + '|' + col; let c = shTint.get(key); if (c) { shTint.delete(key); shTint.set(key, c); } else if (shBudget() <= 0) return {im, sx: i * fw, sw: fw, sh: fh}; /* 1コマに作る色づけは3つまで。間に合わないコマは白い粘土のまま描く（重さの安全） */ else { while (shTint.size > 96) shTint.delete(shTint.keys().next().value);
    c = document.createElement('canvas'); const k = Math.min(1, 320 / Math.max(fw, fh)); c.width = Math.max(1, Math.round(fw * k)); c.height = Math.max(1, Math.round(fh * k)); const x = c.getContext('2d'); x.drawImage(im, i * fw, 0, fw, fh, 0, 0, c.width, c.height); if(name==='fx_pebble'){
      // Status beads retain the photographed clay shading instead of flattening it with a tint.
      x.globalCompositeOperation='color';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);
      x.globalCompositeOperation='destination-in';x.drawImage(im,i*fw,0,fw,fh,0,0,c.width,c.height);
    }else{x.globalCompositeOperation='source-atop';x.globalAlpha=.55;x.fillStyle=col;x.fillRect(0,0,c.width,c.height);}
    shTint.set(key,c); }
  return {im: c, sx: 0, sw: c.width, sh: c.height}; }
/* x, y は画面の px。w は描く幅（px）。ax, ay は絵の中の中心（割合）。hk は縦の伸ばし */
function shDraw(name, i, col, x, y, w, ax = .5, ay = .5, rot = 0, a = 1, hk = 1){ const f = shFrame(name, i, col); if (!f) return false; if (B && B.shLog) { const q = B.shLog[name] = B.shLog[name] || new Set(); q.add(Math.max(0, Math.min(SH[name] - 1, i | 0))); } /* 確かめ用: どのコマを描いたか */ const h = w * f.sh / f.sw * hk; g.save(); g.globalAlpha *= a; g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(f.im, f.sx, 0, f.sw, f.sh, -w * ax, -h * ay, w, h); g.restore(); return true; }
// Attack previews: organic clay dust and softly lit cracked earth, not vector outlines.
// Keep all radii, ray endpoints, palette and timing supplied by the existing simulation.
// The clip paths are invisible masks only; never draw a geometric border or connect
// dots with a line. Visual randomness is stable and independent of gameplay RNG.
const warningMix=(seed,i)=>{const z=Math.sin(seed*87.67+i*19.47)*43758.5453;return z-Math.floor(z);};
function warningLog(name){if(B?.shLog){const q=B.shLog[name]=B.shLog[name]||new Set();q.add(0);}}
// Reuse tiny feathered textures per palette, avoiding dozens of freshly
// allocated gradients every frame when a horde is previewing several attacks.
const warningMistCache=new Map();
function warningMistPx(x,y,rx,ry,col,alpha){
 if(!(rx>0&&ry>0&&alpha>0))return;
 let im=warningMistCache.get(col);
 if(!im){
   if(warningMistCache.size>=64)warningMistCache.delete(warningMistCache.keys().next().value);
   im=document.createElement('canvas');im.width=im.height=64;const c=im.getContext('2d');
   const gr=c.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,col);gr.addColorStop(.52,col);gr.addColorStop(1,'transparent');
   c.fillStyle=gr;c.fillRect(0,0,64,64);warningMistCache.set(col,im);
 }
 g.save();g.globalAlpha*=alpha;
 g.drawImage(im,x-rx,y-ry,rx*2,ry*2);g.restore();
}
function warningSparkPx(x,y,size,col,alpha,rot=0){
 if(!shDraw('fx_clay_spark',0,col,x,y,size,.5,.5,rot,alpha))
   warningMistPx(x,y,size*.46,size*.38,col,alpha*.88);
}
function warningRay(x1,y1,x2,y2,col='#ffd8e5',height=.2,alpha=.82,delay=0){
 const length=hyp(x2-x1,y2-y1);if(length<.05)return;
 const a=Math.atan2(y2-y1,x2-x1),w=Math.max(.14,height),n=Math.min(30,Math.max(1,Math.ceil(length/(delay>0?.38:.32))));
 const seed=x1*.79+y1*.53+x2*.37+y2*.29,soft=!!set?.soft;
 warningLog('warning_ray');
 g.save();g.translate(X(x1),Y(y1));g.rotate(a);
 // Sparks occupy the advertised segment, so a wall-clipped ray ends at the wall.
 g.beginPath();g.rect(0,-w*T/2,length*T,w*T);g.clip();
 for(let i=0;i<n;i++){
   const seedJ=warningMix(seed,i),u=(i+.22+seedJ*.56)/n,
      px=u*length*T,py=(warningMix(seed,i+80)-.5)*w*T*.46,
      z=Math.min(w*T*.96,T*(.11+warningMix(seed,i+160)*.15)),
      pulse=soft?1:.83+.17*Math.sin(B.t*4+i*.8-delay*2);
   warningSparkPx(px,py,z,col,alpha*pulse*(delay>0?.83:1),.7+i*.61);
   if(i%3===0&&w>.23)warningMistPx(px,py,w*T*.52,w*T*.42,col,alpha*.21);
 }
 g.restore();
}
function warningPatch(x,y,r,col,alpha=.78,on=false,kind='crack',holes=[]){
 if(!(r>0))return;warningLog('warning_patch');
 const px=X(x),py=Y(y),R=r*T,seed=x*.79+y*.57+r*.41;
 g.save();g.beginPath();g.arc(px,py,R,0,TAU);
 for(const q of holes){g.moveTo(X(q[0])+q[2]*T,Y(q[1]));g.arc(X(q[0]),Y(q[1]),q[2]*T,0,TAU);}
 if(holes.length)g.clip('evenodd');else g.clip();
 // A feathered stain with overlapping unequal flecks instead of a rigid disk.
 if(kind==='ice')warningMistPx(px,py,R,R,'#426078',alpha*.44);
 if(col==='#c69aee')warningMistPx(px,py,R,R,'#6c369b',alpha*.29);
 if(col==='#ffb858')warningMistPx(px,py,R,R,'#4d1e19',alpha*.43);
 warningMistPx(px,py,R,R,col,alpha*(on?.46:.29));
 for(let i=0;i<7;i++){
   const a=i*2.399+seed,d=(.27+.44*warningMix(seed,i))*R,
     qx=px+Math.cos(a)*d,qy=py+Math.sin(a)*d,
     rx=R*(.26+.12*warningMix(seed,i+30)),ry=rx*(.74+warningMix(seed,i+40)*.38);
   warningMistPx(qx,qy,rx,ry,col,alpha*(on?.64:.41));
 }
 if(kind==='portal'){
   if(IMG.fx_dark?.width){g.save();g.globalAlpha*=alpha;const w=1.62*R;g.drawImage(IMG.fx_dark,px-w/2,py-w/2,w,w);g.restore();}
 }else if(kind==='crack'){
   // Stick to the existing photographed/clay crack atlas; no line overlay.
   for(let i=0;i<3;i++){
     const a=seed+i*2.399,d=R*(i?.34:.04),qx=px+Math.cos(a)*d,qy=py+Math.sin(a)*d;
     shDraw('fx_quake_sheet',4,i===0?col:null,qx,qy,R*(i?1.05:1.34),.5,.5,a,alpha*(on?.91:.65),1.12);
   }
 }else if(kind==='ice'&&IMG.fx_ice?.width){
   const w=.93*R,im=IMG.fx_ice,h=w*im.height/im.width;g.save();g.globalAlpha*=alpha*.45;g.drawImage(im,px-w/2,py-h/2,w,h);g.restore();
 }
 for(let i=0;i<8;i++){
   const a=seed+i*2.399,d=R*(.18+.63*warningMix(seed,i+55)),z=Math.min(R*.2,T*(.10+.10*warningMix(seed,i+70)));
   warningSparkPx(px+Math.cos(a)*d,py+Math.sin(a)*d,z,col,alpha*.72,a);
 }
 g.restore();
}
function warningWave(x,y,r,th,col,alpha){
 if(!(r>0))return;warningLog('warning_wave');
 const wide=th>.2,n=Math.min(set.soft?48:80,Math.max(6,Math.ceil(TAU*r/.28))),seed=x*.74+y*.62;
 for(let i=0;i<n;i++){
   const a=(i+warningMix(seed,i)*.70)*TAU/n,
     salt=warningMix(seed,i+90),pr=Math.max(.02,r+(salt-.5)*Math.max(.04,th)*1.05),
     xx=X(x+Math.cos(a)*pr),yy=Y(y+Math.sin(a)*pr),
     z=T*Math.min(.34,Math.max(.16,th*.61))*(.70+.51*warningMix(seed,i+32));
   // Uneven clay-like light and mist travel with the real wave front. No
   // geometric stroke / dash: the bright fragments are embedded in soft
   // material, not equally spaced vector marks.
   g.save();g.translate(xx,yy);g.rotate(a+Math.PI/2);
   warningMistPx(0,0,T*Math.min(.72,Math.max(.30,TAU*r/n*(.94+.48*salt))),T*(wide?th*(.43+.20*salt):.10+.08*salt),col,alpha*(wide?.35:.19)*(.58+.42*salt));
   g.restore();
   if(warningMix(seed,i+57)>(wide?.22:.42))warningSparkPx(xx,yy,z,col,alpha*(.75+.25*salt),a+i*.49);
 }
}
/* World-space textured line; keep the texture aspect/thickness independent of length.
   Maximum three tiles per segment to keep overdrive drawing bounded. */
function shLine(name, i, col, x1,y1,x2,y2, height, alpha = 1, coverage = 1){
  const len = hyp(x2-x1,y2-y1); if (len < .001) return;
  // Index 2 on enemy beam and index 1 on the eye beam are PREVIEWS,
  // not live laser damage. Keep live texture rendering for the actual attack.
  if((name==='fx_ebeam_sheet'&&i===2)||(name==='fx_eyebeam_sheet'&&i===1)){
    warningRay(x1,y1,x2,y2,col||(name==='fx_eyebeam_sheet'?'#ff6a6a':'#ff594c'),height,alpha);return;
  }
  const a = Math.atan2(y2-y1,x2-x1), im = IMG[name], n = Math.min(name==='fx_beam_sheet'?6:3, Math.max(1, Math.ceil(len/(name==='fx_beam_sheet'?2.1:4))));
  if (!im || !im.width) { if(name==='fx_ebeam_sheet'||name==='fx_eyebeam_sheet')warningRay(x1,y1,x2,y2,col||'#fff',height,alpha);else{g.save();g.globalAlpha*=alpha;g.strokeStyle=col||'#fff';g.lineWidth=height*T;g.beginPath();g.moveTo(X(x1),Y(y1));g.lineTo(X(x2),Y(y2));g.stroke();g.restore();} return; }
  const width = len*T/n, hk = (height*T/coverage)/(width*im.height/(im.width/SH[name]));
  for(let j=0;j<n;j++){ const u=(j+.5)/n; shDraw(name,i,col,X(x1+(x2-x1)*u),Y(y1+(y2-y1)*u),width,.5,.5,a,alpha,hk); }
}
function artCircle(name,i,col,x,y,r,a=1,bound=.86,hk=1){
  if(shDraw(name,i,col,X(x),Y(y),2*r*T/bound,.5,.5,0,a,hk)) return;
  g.save(); g.globalAlpha*=a; g.strokeStyle=col||'#fff'; g.lineWidth=2; g.beginPath(); g.arc(X(x),Y(y),r*T,0,TAU); g.stroke(); g.restore();
}
function spawnRift(x,y,progress,scale=1){
  const k=clamp(progress,0,1),a=.45+.4*Math.sin(k*Math.PI/2),r=(.59+.13*Math.sin(k*Math.PI))*scale;
  warningLog('warning_portal');warningPatch(x,y,r,'#b18aff',a,false,'portal');
}
const FPS = 12; // 粘土らしく、1秒12コマ
function fsp(im, w, dx = 0, dy = 0){ const h = w * im.height / im.width; g.drawImage(im, (dx - w / 2) * T, (dy - h / 2) * T, w * T, h * T); } /* 今の原点を中心に、幅 w マスで絵を置く */
// 連続する見える弧を、既存の粘土地割れシートの短い接線タイルで描く。幅の拡大と各方向の遮蔽は判定と同じ。
function quakeDraw(f){
  if(!f.rays||f.rad<.015)return;
  const n=f.rays.length,da=2*f.half/(n-1),r=f.rad,fade=clamp((f.l-f.t)/.22,0,1),col=f.s.col,alpha=(f.mini?.68:.94)*fade;
  const i0=Math.max(0,Math.floor(f.ox-r-f.th-1)),i1=Math.min(CO-1,Math.floor(f.ox+r+f.th+1)),j0=Math.max(0,Math.floor(f.oy-r-f.th-1)),j1=Math.min(RO-1,Math.floor(f.oy+r+f.th+1));
  g.save();g.beginPath();for(let y=j0;y<=j1;y++)for(let x=i0;x<=i1;x++)if(!B.m[y][x])g.rect(X(x),Y(y),T,T);g.clip();
  const visible=i=>f.rays[i]>=r-.18,runs=[];let i=0;
  while(i<n){
    if(!visible(i)){i++;continue;}const lo=i;while(i+1<n&&visible(i+1))i++;const hi=i++;
    const a0=f.a-f.half+Math.max(0,lo-.25)*da,a1=f.a-f.half+Math.min(n-1,hi+.25)*da;
    runs.push({a0,a1,len:Math.max(.08,r*(a1-a0)),tiles:1});
  }
  // 一発の描画負荷は固定上限（単独の離れた弧にも最低1タイル）。余った分は長い弧へ。
  let extra=Math.max(0,(f.fullCircle?18:f.mini?7:13)-runs.length);
  while(extra--){let longest=null;for(const q of runs)if(q.len/q.tiles>1.15&&(!longest||q.len/q.tiles>longest.len/longest.tiles))longest=q;if(!longest)break;longest.tiles++;}
  for(const {a0,a1,len,tiles} of runs){
    // 地割れシートの細い溝が明るい床でも読めるように、同じ弧の直下に浅い地面の陰と土色の縁を重ねる。
    // 輪郭は実際の弧帯の幅より細く、壁側への描き足しはしない。
    g.save();g.globalAlpha*=alpha*.38;g.strokeStyle='#372b25';g.lineWidth=T*f.th*.95;g.beginPath();g.arc(X(f.ox),Y(f.oy),r*T,a0,a1);g.stroke();
    g.globalAlpha*=1.35;g.strokeStyle=col||'#e0b070';g.lineWidth=T*f.th*.42;g.stroke();g.restore();
    for(let j=0;j<tiles;j++){
      const a=a0+(a1-a0)*(j+.5)/tiles,rad=Math.min(r,f.rays[Math.round(clamp((a-f.a+f.half)/da,0,n-1))]);
      const x=f.ox+Math.cos(a)*rad,y=f.oy+Math.sin(a)*rad,w=Math.max(.12,len/tiles)/.72*T,hk=(2*f.th*T/.65)/(w*.5);
      const qi=f.t>=f.travel?6+Math.floor((1-fade)*3):Math.floor(f.t*FPS+j*.7)%6;
      if(!shDraw('fx_quake_sheet',qi,col,X(x),Y(y),w,.5,.5,a+Math.PI/2,alpha,hk)){
        g.save();g.globalAlpha*=alpha;g.strokeStyle=col;g.lineWidth=T*f.th;g.beginPath();g.arc(X(f.ox),Y(f.oy),rad*T,a0+(a1-a0)*j/tiles,a0+(a1-a0)*(j+1)/tiles);g.stroke();g.restore();
      }
    }
  }
  g.restore();
}
// 軌道は攻撃面ではなく、衛星を追う薄い粘土の残光。長短軸と回転は接触点の計算値を使う。
function satOrbitDraw(cx,cy,rx,ry,ang,col,alpha){
  const im=IMG.fx_orbit_trail;if(!im)return;
  const w=2*rx*T/.88,h=2*ry*T/.88;
  shDraw('fx_orbit_trail',0,col,X(cx),Y(cy-LIFT*.6),w,.5,.5,ang,alpha,h/(w*im.height/im.width));
}
function satDrawNode(n){
  const x=X(n.x),y=Y(n.y-LIFT*.6);
  glow(n.col,n.x,n.y-LIFT*.6,n.r*1.45,.24);
  // 元の星入りの玉をそのまま使い、色だけ親の属性に馴染ませる。円の輪郭を別に描かない。
  const blade=n.owner?.s?.eBladeRing;
  const im=blade?(IMG.fx_blade||IMG.fx_sat):IMG.fx_sat&&tint('fx_sat',n.col+'38');
  if(im){g.save();g.translate(x,y);if(blade)g.rotate(B.t*24+(n.lane||0)*.9);fsp(im,n.r*2.25);g.restore();}
}
function satColorDraw(){if(B.state!=='play')return;for(const q of B.satColors||[])if(q.node&&satNodeActive(q.node))satDrawNode(q.node);}
// プレイヤーの実射レーザー：白熱する細い芯と属性色の柔らかい光。
// 方向・反射・幅は既存の pts と beamHalfWidth に従う。敵の予告とは別の描画。
// 小さな帯を色ごとに再利用（端末負荷・一時メモリを増やさない）。
const laserLightCache=new Map();
function laserLightStrip(col,after){
 const key=col+'|'+after;let im=laserLightCache.get(key);if(im)return im;
 if(laserLightCache.size>=40)laserLightCache.delete(laserLightCache.keys().next().value);
 im=document.createElement('canvas');im.width=8;im.height=96;const c=im.getContext('2d'),gr=c.createLinearGradient(0,0,0,96);
 for(const [u,v] of [[0,'transparent'],[.12,col+'20'],[.32,col+'a8'],[.43,col],[.485,after?col:'#fffdf5'],[.515,after?col:'#fffdf5'],[.57,col],[.68,col+'a8'],[.88,col+'20'],[1,'transparent']])gr.addColorStop(u,v);
 c.fillStyle=gr;c.fillRect(0,0,8,96);laserLightCache.set(key,im);return im;
}
function laserLight(x,y,xx,yy,width,col,alpha,frame,after){
 const len=hyp(xx-x,yy-y);if(len<.001)return;
 // The older handmade strand gives the edge an irregular luminous grain.
 // Its opacity is subdued; the actual center is a continuous optical strip.
 if(!set.soft&&IMG.fx_beam_sheet?.width)shLine('fx_beam_sheet',frame,col,x,y,xx,yy,width,alpha*(after?.33:.36),1);
 const im=laserLightStrip(col,after),w=len*T,h=width*T;
 g.save();g.translate(X(x),Y(y));g.rotate(Math.atan2(yy-y,xx-x));g.globalAlpha*=Math.min(1,alpha*(after?.74:1.46));
 g.drawImage(im,0,-h/2,w,h);g.restore();
}
function laserFlash(x,y,col,size,alpha,angle,hit=false){
 const px=X(x),py=Y(y),sz=T*size;
 warningMistPx(px,py,sz*.7,sz*.7,col,alpha*.44);
 warningSparkPx(px,py,sz*.78,'#fffdf5',alpha,angle);
 if(set.soft)return;
 // Small handmade flecks around the real reflection/contact, never dummy endpoints.
 for(let i=0;i<(hit?3:2);i++){
   const a=angle+(i%2?1:-1)*(1.05+i*.29),d=sz*(.24+i*.12);
   warningSparkPx(px+Math.cos(a)*d,py+Math.sin(a)*d,sz*(.20+i*.04),col,alpha*.70,a);
 }
}
function laserFormDraw(f,k){
 const col=/^#[0-9a-f]{6}$/i.test(f.s.col||'')?f.s.col:'#ffffff',range=f.range||1,after=f.s.radiationBeam&&!f.echoReplay&&f.t>(f.beamLive||.6),
   alpha=(after?.48:f.echoReplay?.52:f.mini?.36:.72)*(.3+.7*k),
   frame=set.soft?2:Math.min(5,Math.floor(f.t/f.l*6)),
   width=Math.max(f.s.sword?beamHalfWidth(f)*2:0,(f.s.radiationBeam?.68:f.echoReplay?.44:f.mini?.28:.44)*range);
 if(!f.pts?.length)return;warningLog('laser_light');
 for(let j=1;j<f.pts.length;j++){
   const [x,y]=f.pts[j-1],[xx,yy]=f.pts[j],len=hyp(xx-x,yy-y);if(len<.001)continue;
   const angle=Math.atan2(yy-y,xx-x);
   laserLight(x,y-LIFT,xx,yy-LIFT,width,col,alpha,frame,after);
   // Only a genuine turn or a blocked endpoint flashes. No star at a free range cutoff.
   const next=f.pts[j+1],turn=next&&hyp(next[0]-xx,next[1]-yy)>.001,
     wall=typeof solid==='function'&&B.m&&solid(xx+Math.cos(angle)*.18,yy+Math.sin(angle)*.18);
   if(!after&&(turn||wall)){laserFlash(xx,yy-LIFT,col,width*1.20,alpha,angle);warningLog('laser_reflect');}
 }
 // Hit-cooldown is written only by the actual beam hit loop. Use its current
 // target and closest real segment, instead of decorating arbitrary spots.
 if(!after&&f.hc&&typeof f.hc.entries==='function'){
   let count=0;for(const [e,until] of f.hc.entries()){
     if(e.dead||e.under||until<=B.t||count>=(set.soft?3:7))continue;
     let q=null,dist=Infinity;
     for(let j=1;j<f.pts.length;j++){
       const [ax,ay]=f.pts[j-1],[bx,by]=f.pts[j],dx=bx-ax,dy=by-ay,u=clamp(((e.x-ax)*dx+(e.y-ay)*dy)/(dx*dx+dy*dy||1),0,1),
         x=ax+dx*u,y=ay+dy*u,d=hyp(e.x-x,e.y-y);
       if(d<dist){dist=d;q=[x,y,Math.atan2(dy,dx)];}
     }
     if(!q||dist>=(e.r||0)+Math.max(beamHalfWidth(f),f.s.radiationBeam?.34*range:0))continue;
     laserFlash(q[0],q[1]-LIFT,col,width*1.08,alpha*.9,q[2],true);warningLog('laser_hit');count++;
   }
 }
}
function formDraw(){
  if (!B.fm) return; const p = B.p;
  for (const f of B.fm) { const c = f.s.col, range=f.range||1, k = 1 - f.t / f.l; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (f.k === 'beam') laserFormDraw(f,k);
    else if (f.k === 'bolt') boltDraw(f);
    else if (f.k === 'spin' && IMG.fx_blade) { g.translate(X(f.x), Y(f.y - LIFT)); g.rotate(f.t * 22); fsp(IMG.fx_blade, 1.0 * (f.sc || 1)*range); }
    else if (f.k === 'spin') { g.translate(X(f.x), Y(f.y - LIFT)); g.rotate(f.t * 22); g.strokeStyle = c; g.lineWidth = T * .12 * range; for (let i = 0; i < 2; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-T * .4*range, 0); g.lineTo(T * .4*range, 0); g.stroke(); } }
    else if (f.k === 'wave' && f.fx !== undefined && IMG.fx_wave_sheet) { shDraw('fx_wave_sheet', Math.floor(f.t/f.l*10), c, X(f.fx), Y(f.fy-LIFT), 2*f.w*T/.7,.5,180/256,Math.atan2(f.vy,f.vx)+Math.PI/2,.88); }
    else if (f.k === 'wave' && f.fx !== undefined) { g.globalAlpha = .75 * k + .2; g.strokeStyle = c; g.lineWidth = T * .28 * (f.mini ? .6 : 1)*range; const ox = -f.vy, oy = f.vx; g.beginPath(); g.moveTo(X(f.fx + ox * f.w - f.vx * .4), Y(f.fy + oy * f.w - f.vy * .4 - LIFT)); g.quadraticCurveTo(X(f.fx + f.vx * .3), Y(f.fy + f.vy * .3 - LIFT), X(f.fx - ox * f.w - f.vx * .4), Y(f.fy - oy * f.w - f.vy * .4 - LIFT)); g.stroke(); }
    else if (f.k === 'aura') { const a=(f.mini?.32:.65)*(f.mini?Math.min(1,k*3):1); artCircle('fx_aura_sheet',Math.floor((B.t+(f.ph||0))*8/.7)%8,c,f.x,f.y,f.r,a,.89,1.76); }
    else if (f.k === 'tornado' && IMG.fx_tornado) { artCircle('fx_aura_sheet',Math.floor(B.t*12)%8,c,f.x,f.y,(f.mini?.7:1.1)*range,.35,.89,1.76); const tl = f.l - f.t, ti = f.t < .25 ? f.t / .25 * 3 : tl < .33 ? 11 + (1 - tl / .33) * 4 : 3 + Math.floor((f.t - .25) * FPS) % 8; if (!shDraw('fx_tornado_sheet', ti, c, X(f.x + Math.sin(f.t * 9) * .04), Y(f.y + .2), 2.1 * T * (f.mini ? .55 : 1)*range, .5, 370 / 384)) { g.globalAlpha = Math.min(1, k * 4); g.translate(X(f.x + Math.sin(f.t * 9) * .06), Y(f.y + .2)); g.scale((Math.sin(f.t * 14) > 0 ? 1 : -1) * (f.mini ? .55 : 1), f.mini ? .55 : 1); fsp(IMG.fx_tornado, 1.9*range, 0, -.95); } }
    else if (f.k === 'tornado') { g.strokeStyle = c; g.lineWidth = T * .1; for (let i = 0; i < 4; i++) { g.globalAlpha = .7 - i * .12; g.beginPath(); g.ellipse(X(f.x), Y(f.y - i * .35), T * (.35 + i * .18)*range, T * (.12 + i * .05)*range, f.t * 8 + i, 0, TAU); g.stroke(); } }
    else if (f.k === 'sat') {const o=satellitePoints(f);
      // 軌跡は攻撃しない。各衛星の表示だけが接触範囲を伝える。
      for(const q of o.orbits)satOrbitDraw(q.cx,q.cy,q.rx,q.ry,q.a,c,f.mini?.19:.32);
      for(const n of o.nodes)if(n.sub&&satNodeActive(n.parent)&&!n.parent.childRing){n.parent.childRing=true;satOrbitDraw(n.parent.x,n.parent.y,n.childOrbit,n.childOrbit,0,c,.18);}
      for(const n of o.nodes)if(satNodeActive(n))satDrawNode(n);
    }
    else if(f.k==='virus'){const r=f.r*T,x=X(f.x),y=Y(f.y-LIFT*.6),im=IMG[f.s.img]||IMG.b_virus;glow(VIRUS_COL,f.x,f.y-LIFT*.6,f.r*1.7,.55);if(im){g.translate(x,y);g.rotate(f.t*4);fsp(im,f.r*2.3);}else{g.fillStyle=VIRUS_COL;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}}
    else if (f.k === 'quake') quakeDraw(f);
    else if (f.k === 'chain' && IMG.fx_chain) { g.translate(X(f.x), Y(f.y - LIFT)); g.rotate(f.a + Math.sin(f.t * 10) * .25); fsp(IMG.fx_chain, .78 * (f.sc || 1)*range); }
    else if (f.k === 'chain') { g.fillStyle = c; g.strokeStyle = '#3a3a48'; g.lineWidth = 3; g.beginPath(); g.ellipse(X(f.x), Y(f.y - LIFT), T * .26*range, T * .16*range, f.a, 0, TAU); g.fill(); g.stroke(); }
    g.restore(); }
}
const limitOn = () => B.limitUntil > B.t;
// 瀕死からの逆転。ジャスト回避の既存判定だけで進む（空回避、同じ弾、連打は不可）。
const COMEBACK={hp:.30,need:3,heal:.18,damage:1.25,duration:8,gap:.70};
const comebackOn=()=>B.comebackUntil>B.t;
function comebackDodge(threat){
  if(B.state!=='play'||B.god||!B.p.roll||B.comebackUsed||B.hp<=0||B.hp>B.P.maxHp*COMEBACK.hp||!threat||threat.dead||threat.rf)return;
  const seen=B.comebackSeen||=(new WeakSet());
  if(seen.has(threat))return;
  seen.add(threat);
  if(B.comebackAt>B.t)return;
  B.comebackAt=B.t+COMEBACK.gap;
  B.comebackCharge=(B.comebackCharge||0)+1;
  if(B.comebackCharge<COMEBACK.need){comebackHud();return;}
  // 戦闘中一度だけ。ボスの復活・形態変化でもリセットしない。
  B.comebackUsed=true;B.comebackUntil=B.t+COMEBACK.duration;
  const old=B.hp;
  B.hp=Math.min(B.P.maxHp,B.hp+Math.max(0,Math.round(B.P.maxHp*COMEBACK.heal*(B.P.heal??1))));
  B.txt.push({x:B.p.x,y:B.p.y-1.9,t:0,v:'逆転！ HP +'+(B.hp-old),w:1,col:'#ffe2a1'});
  se('limitbreak');fx('fx_heal',B.p.x,B.p.y-.5,1.6,.8);
  hud();
}
function comebackHud(){
  const el=$('comebackStatus');if(!el)return;
  const active=B.state==='play'&&comebackOn(),low=B.state==='play'&&!B.god&&B.hp>0&&B.hp<=B.P.maxHp*COMEBACK.hp;
  const label=active?'逆転 威力+25% '+Math.ceil(B.comebackUntil-B.t)+'秒':low?(B.comebackUsed?'逆転 発動済':'逆転 '+(B.comebackCharge||0)+'/'+COMEBACK.need):'';
  if(el.textContent!==label)el.textContent=label;
  if(el.hidden===!!label)el.hidden=!label;
  if(B.comebackHudPowered!==active){B.comebackHudPowered=active;el.classList.toggle('powered',active);}
}

function ionEcho(sl,a){if(!B.P.ionPower||sl.small||pw('dbl')||!evOk()||B.balls.length>=70)return;const S=sl.s,p=B.p;
 if(S.form&&S.form!=='ball'){if((B.fm||[]).filter(f=>f.mini).length>=24)return;formMake({...S,dmg:S.dmg*.75,burn:(S.burn||0)*.5,poison:(S.poison||0)*.5,jackpot:null},a+.18,{x:p.x,y:p.y,sc:MINI,dv:DV_MAX});}
 else {const v=S.spd;B.balls.push({s:{...S,dmg:S.dmg*.75,burn:(S.burn||0)*.5,poison:(S.poison||0)*.5,jackpot:null},slot:null,x:p.x,y:p.y,vx:Math.cos(a+.18)*v,vy:Math.sin(a+.18)*v,bn:S.bounce,t:0,ret:false,k:1,n:0,tr:[],rot:rnd(TAU),small:true,dv:DV_MAX});}
 B.ionEchoN=(B.ionEchoN||0)+1;
}
const FIRE_T = 3.5; // 玉が戻らなくても、撃ってから この秒数で次を撃てる（2026-12-26 春さんの決め。数字は仮）
const pact=k=>!!B.P.pacts?.includes(k);
function launch(s){
  if(towerNoAttack()||slotBlocked(s))return;
  if(!s.small&&s.s.form==='egg'&&eggOwnerCount(s)>=eggRank(s)){s.ready=false;s.reT=.5;return;}
  const p = B.p, a = B.aim + (s.small ? rnd(-.09, .09) : 0); C.recordDamage(B.weaponStats, s.s.stat, 0, {shot: true}); s.ready = false; if (!s.small) { s.gen = (s.gen || 0) + 1; s.reT = (B.P.hexReload || FIRE_T)*(B.P.curseReload||1); } /* 戻ってくるか、3.5秒たったら次を撃てる（仮） */
  if(!s.small)g4Emit('precast',s.s,s,{x:p.x,y:p.y,a});
  if (!s.small && s.s.barrier) {
    // Evolved barrier is a BASE form only; a barrier color retains rank I.
    const rank=s.s.els?.[0]==='barrier'?(s.s.formRank||1):1;
    if(!p.orbBarrier||rank>=(p.orbBarrierRank||1)){
      p.orbBarrier=true;p.orbBarrierRank=rank;p.orbBarrierCharges=rank>=3?2:1;p.jpWard=s.s.jackpot==='sanctuary';
      p.reversalSource=s.s.reversalShield?s.s:null;p.g4BarrierSource=s.s;
    }
    if(B.P.ionPower)hud();
  } /* 再発射は補充のみ、重複なし。下位の色バリアで進化バリアを上書きしない。 */
  let k0 = 1; const sp = bon('spd') ? 1.3 : 1; if (!s.small) { B.shots = (B.shots || 0) + 1; if (B.gearN) { k0 = 2; B.gearN = false; } if (B.P.gear && B.shots % 10 === 0) B.gearN = true; }
  if(erasedSlot(s))k0*=.55;
  if(s.g4Boost){k0*=clamp(s.g4Boost,1,2.5);s.g4Boost=0;}
  if(!s.small){if(pact('still')&&(p.mvA||0)<.08)k0*=1.3;if(pact('ember')&&B.hp<=B.P.maxHp*.35)k0*=1.35;if(pact('restraint')&&!B.statBombs)k0*=1.3;} /* 時計仕掛けの歯車: 10回撃つと、次の玉が2倍 */
  if (!s.small && s.s.form && s.s.form !== 'ball') {if(s.s.form==='bolt'){if(s.s.accel)s.reT/=Math.min(1.5,1+s.s.accel*2);if(s.s.laser)s.reT/=1.15;s.reT/=s.s.ionTempo||1;}formFire(s,a,k0);ionEcho(s,a);if(B.P.bells&&battleRandom()<.3){formFire(s,a+rnd(-.25,.25),1,false);B.bellK=(B.bellK||0)+1;}return;} /* 形を問わず、歯車と双子の鈴が有効 */
  B.balls.push({s: pwS(s.s), slot: s, gen: s.gen, x: p.x, y: p.y, vx: Math.cos(a) * s.s.spd * sp, vy: Math.sin(a) * s.s.spd * sp, bn: s.s.bounce, t: 0, ret: false, k: k0, n: 0, tr: [], rot: rnd(TAU), small: s.small,five:s.small?null:fiveCast(s.s)});g4Emit('cast',s.s,B.balls[B.balls.length-1],{x:p.x,y:p.y,a});ionEcho(s,a);
  if (!s.small && pw('dbl')) for (const q of [-.22, .22]) { const a2 = a + q; B.balls.push({s: s.s, slot: null, x: p.x, y: p.y, vx: Math.cos(a2) * s.s.spd, vy: Math.sin(a2) * s.s.spd, bn: s.s.bounce, t: 0, ret: false, k: .8, n: 0, tr: [], rot: rnd(TAU), small: true}); } /* 玉が3つに分かれる */ if (!s.small && B.P.bells && battleRandom() < .3) { const a2 = a + rnd(-.25, .25); B.balls.push({s: s.s, slot: null, x: p.x, y: p.y, vx: Math.cos(a2) * s.s.spd, vy: Math.sin(a2) * s.s.spd, bn: s.s.bounce, t: 0, ret: false, k: 1, n: 0, tr: [], rot: rnd(TAU), small: false}); B.bellK = (B.bellK || 0) + 1; } /* 双子の鈴 */ p.cast = .16; p.face = Math.cos(a) > 0 ? 1 : -1; if (!s.small) se('shoot'); if (!s.small && B.fx.length < 240) B.fx.push({k: 'pop', x: p.x + Math.cos(a) * .45, y: p.y + Math.sin(a) * .45, t: 0, l: .09, r: .34, col: s.s.col}); // 杖の先が光る
}
/* ジャスト回避: 敵の弾や波を、転がって直前でかわすと、玉がドバっと全方向に出る（1回転がるごとに1回。数と強さは仮） */
function justBurst(threat){ if(towerNoAttack())return; if(B.apex){B.apexChain=0;B.apexLastHit=-99;} const p = B.p, sl = B.slots.filter(q => q.s && q.s.dmg && !slotBlocked(q)).sort((a, b) => b.s.dmg - a.s.dmg)[0]; if (!sl) {comebackDodge(threat);return;} const n = bon('roll') ? 16 : 12, o = rnd(TAU);
  B.justN = (B.justN || 0) + 1;
  if(pact('parry')&&B.justN%3===0&&(B.pactBombN||0)<2&&!B.labUnlimitedBombs&&B.bombs_left<B.P.bombs+2){B.pactBombN=(B.pactBombN||0)+1;B.bombs_left++;B.txt.push({x:p.x,y:p.y-1.8,t:0,v:'契約：爆弾 +1',w:1});hud();}
  if (B.hp > 0 && B.hp <= B.P.maxHp * .35 && !(B.limitCd > B.t)) {
    B.limitUntil = B.t + 6; B.limitCd = B.t + 18; B.limitN = (B.limitN || 0) + 1;
    for (const q of B.slots) if (!q.ready && q.reT > 0) q.reT = Math.min(q.reT, .35);
    B.txt.push({x:p.x,y:p.y-1.8,t:0,v:'限界突破！',w:1,col:'#ffacdc'});
    se('limitbreak'); fx('fx_star',p.x,p.y-.5,1.8,.75);
  }
  comebackDodge(threat);
  B.stop = set.soft ? 0 : .06; glare('#fff6d8', .35, .25); B.shake = Math.max(B.shake || 0, .25); se('confirm');
  B.fx.push({k: 'ring', x: p.x, y: p.y, t: 0, l: .35, col: sl.s.col || '#fff3c8', r: 2.2}); spark(p.x, p.y - .5, 14, sl.s.col || '#ffe27a', 8);
  const credit={kind:'retaliation',n:B.justN,x:p.x,y:p.y,heard:false};
  for (let i = 0; i < n; i++) {const q=shard(p.x,p.y,o+i/n*TAU,1,sl.s,100);if(q)q.feedbackCredit=credit;} }
/* 壁から出るアイテム（2026-12-27 春さんの案。確率・長さ・強さは仮） */
const PK = {heal: {img: 'pk_heal', w: 10}, fire: {img: 'pk_fire', w: 2, d: 8}, metal: {img: 'pk_metal', w: 2, d: 6}, time: {img: 'pk_time', w: 1.5, d: 3}, boom: {img: 'pk_boom', w: 1.5}, dbl: {img: 'pk_dbl', w: 2, d: 8}, spd: {img: 'pk_spd', w: 2, d: 8}, star: {img: 'pk_star', w: 1.2, d: 5}, magnet: {img: 'pk_magnet', w: 1.5, d: 12}, big: {img: 'pk_big', w: 1.5, d: 8}, pierce: {img: 'pk_pierce', w: 1.5, d: 8}, roll: {img: 'pk_roll', w: 1.5, d: 8}, gold: {img: 'pk_gold', w: 1.5, d: 10}, curse: {img: 'pk_curse', w: 1.5, d: 8}}; /* 絵: ti-yo 第9弾・追加 */ /* 絵: ti-yo 第9弾 */
function pkRoll(){ if (battleRandom() >= (B.P.trait === 'mocha' ? .34 : .22)+(pact('mason')?.20:0)) return null; const ks = Object.keys(PK), tot = ks.reduce((a, k) => a + PK[k].w, 0); let r = battleRandom() * tot; for (const k of ks) if ((r -= PK[k].w) < 0) return k; return 'heal'; } /* 22%で何か出る。半分近くは回復 */
const pw = k => B.pw && B.pw[k] > B.t; // 補助の効果が続いているか
function pkUse(k){ const p = B.p; B.pw = B.pw || {}; B.pkUse = B.pkUse || {}; B.pkUse[k] = (B.pkUse[k] || 0) + 1; const say = (v, col) => { if (B.txt.length < 40) B.txt.push({x: p.x, y: p.y - 1.4, t: 0, v, w: 1, col}); };
  if (k === 'heal') { const v = Math.max(1, Math.round(Math.max(4, B.P.maxHp * .08) * (B.P.hexHeal || 1))), a = Math.min(v, B.P.maxHp - B.hp); B.hp += a; se('heal'); fx('fx_heal', p.x, p.y - .6, .8, .4); say('+' + a, '#7dff9a'); hud(); return; }
  se('confirm'); glare('#fff6d8', .25, .2); B.fx.push({k: 'ring', x: p.x, y: p.y, t: 0, l: .35, col: '#fff3c8', r: 1.6});
  if (k === 'time') { B.stopT = Math.max(B.stopT || 0, PK.time.d); glare('#bfe6ff', .45, .5); return; } /* 敵と敵の弾が止まる */
  if (k === 'boom') { B.shake = .9; if (!set.soft) B.stop = .1; glare('#fff2c0', .7, .45); B.eb = []; for (const e of B.en) if (!e.dead) { hurt(e, 60 * B.P.bpow * (e.big ? .5 : 1), {bomb: true, src: C.otherStat('pk_boom', '壁アイテム・爆発', 'pk_boom')}); fx('fx_fire', e.x, e.y - .4, 1.2, .4); } se('bomb'); return; } /* 画面全体が爆発 */
  B.pw[k] = Math.max(B.pw[k] || 0, B.t) + PK[k].d; }
function pwStep(dt){ if (!B.pw) return; const p = B.p;
  if (pw('fire') && (B.fwT = (B.fwT || 0) - dt) <= 0) { B.fwT = .4; const s = {stat: C.otherStat('pk_fire', '壁アイテム・炎', 'pk_fire'), img: 'b_fire', col: '#ff7a3a', dmg: 7 * (B.P.atk || 1), spd: 7, r: .14}; B.fwA = (B.fwA || 0) + .5; for (let i = 0; i < 4; i++) shard(p.x, p.y, B.fwA + i * TAU / 4, 1, s, 100); } /* まわりに火が飛ぶ */
  if (pw('metal')) { p.inv = Math.max(p.inv, .05); for (const e of B.en) if (!e.dead && !e.under && hyp(e.x - p.x, e.y - p.y) < e.r + .45 && (e.hc.get(p) || 0) <= B.t) { e.hc.set(p, B.t + .4); hurt(e, 22 * (B.P.atk || 1), {src: C.otherStat('pk_metal', '壁アイテム・メタル', 'pk_metal')}); spark(e.x, e.y - .4, 6, '#e8eef5', 6); se('clank'); } } /* メタル: 当たらない・体当たりで攻撃 */
  if (pw('star')) { p.inv = Math.max(p.inv, .05); for (const e of B.en) if (!e.dead && !e.under && hyp(e.x - p.x, e.y - p.y) < e.r + .55 && (e.hc.get(p) || 0) <= B.t) { e.hc.set(p, B.t + .25); hurt(e, 70 * (B.P.atk || 1) * (e.big ? .4 : 1), {src: C.otherStat('pk_star', '壁アイテム・無敵', 'pk_star')}); spark(e.x, e.y - .4, 10, ['#ff6a6a', '#ffd84a', '#7dff9a', '#7ab8ff'][Math.floor(B.t * 10) % 4], 8); } if (battleRandom() < dt * 30 && B.fx.length < 220) spark(p.x + rnd(-.4, .4), p.y - rnd(.2, 1), 1, ['#ff6a6a', '#ffd84a', '#7dff9a', '#7ab8ff', '#e08aff'][Math.floor(battleRandom() * 5)], 4); } /* 無敵: 当たらない・速い・さわった敵に大ダメージ */
  if (pw('magnet') && B.pk) for (const h of B.pk) { const d = hyp(p.x - h.x, p.y - h.y); if (d > .1) { const v = Math.min(d, 7 * dt); h.x += (p.x - h.x) / d * v; h.y += (p.y - h.y) / d * v; } } /* 磁石: 落ちているアイテムを吸い寄せる */
  if (pw('curse')) for (const e of B.en) if (!e.dead) { e.slow = Math.max(e.slow, .2); e.slowK = Math.min(e.slowK || 1, e.big ? .75 : .55); } /* のろい返し: 敵がのろく、もろくなる */ }
const pwS = sp => pw('big') || pw('pierce') ? {...sp, r: pw('big') ? (sp.r || .2) * 1.6 : sp.r, dmg: sp.dmg * (pw('big') ? 1.5 : 1), pierce: sp.pierce || pw('pierce')} : sp; /* 大玉・つらぬき */
/* ---------- キャラの特性（2026-12-27。発動の条件と上限つき。数字は仮） ---------- */
const nearEn = (x, y, r, skip) => B.en.filter(q => !q.dead && !q.under && q !== skip && hyp(q.x - x, q.y - y) < r).sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y));
const bestSlot = () => B.slots.filter(q => q.s && q.s.dmg && !slotBlocked(q)).sort((a, b) => b.s.dmg - a.s.dmg)[0];
function trCombo(){ if (B.P.trait !== '' || B.cb % 10 || !(B.t > (B.trCT || 0))) return; B.trCT = B.t + 1.2; const sl = bestSlot(); if (!sl) return; const o = rnd(TAU); for (let i = 0; i < 3; i++) shard(B.p.x, B.p.y, o + i * TAU / 3, 1, sl.s, 90); B.trN = (B.trN || 0) + 1; spark(B.p.x, B.p.y - .5, 8, '#ffe9c8', 6); } /* まほう使い: コンボ10ごとに小玉3つ（1.2秒に1回まで） */
function ykFreeze(e){ if (B.P.trait !== 'yuki' || !(B.t > (B.ykT || 0))) return; B.ykT = B.t + .6; B.ykTry = (B.ykTry || 0) + 1; let n = 0; for (const q of nearEn(e.x, e.y, 2.4, e)) { if (q.big || n >= 3) continue; q.frz = Math.max(q.frz || 0, .9); fx('fx_ice', q.x, q.y, .7, .4); n++; } if (n) B.trN = (B.trN || 0) + 1; } /* ユキ: 凍った敵のまわりも凍る（0.6秒に1回・3体まで・ボスとエリートは凍らない） */
function knSpore(e){ if (B.P.trait !== 'kinoko' || !(e.poi > 0) || !(B.t > (B.knT || 0))) return; B.knT = B.t + .25; let n = 0; for (const q of nearEn(e.x, e.y, 2.6, e)) { if (n >= 2) break; q.poi = Math.min(5, (q.poi || 0) + 2); statusSource(q, 'poiD', e.poiD || 3, e.poiDSrc || C.otherStat('trait_kinoko', '特性・胞子', 'hero_kinoko')); q.poiD = Math.max(q.poiD || 0, e.poiD || 3); q.poiT = 5; spark(q.x, q.y - .4, 6, '#9ad84a', 5); n++; } if (n) B.trN = (B.trN || 0) + 1; } /* キノコ: 毒の敵を倒すと、近くの2体に毒（0.25秒に1回） */
function gogChain(e){ if (!(B.t > (B.ggT || 0)) || battleRandom() > .35) return; B.ggT = B.t + .15; const x = e.x, y = e.y; later(.12, () => { if (!B) return; B.fx.push({k: 'boom', x, y, t: 0, l: .28, r: .9}); se('pop'); for (const q of B.en) if (!q.dead && q !== e && hyp(q.x - x, q.y - y) < .9 + q.r) hurt(q, 12 * B.P.bpow, {sub: true, src: C.otherStat('trait_goggle', '特性・追加爆発', 'hero_goggle')}); B.trN = (B.trN || 0) + 1; }); } /* ゴーグル: 爆発が当たると、35%で小さな爆発（続かない・0.15秒に1回） */
function nkShadow(){
  if(B.P.trait!=='neko')return;
  const targets=nearEn(B.p.x,B.p.y,6).filter(q=>!q.under&&!q.peace&&!(q.gone>B.t)).slice(0,3);
  if(!targets.length)return;
  const fight=B;
  for(let i=0;i<3;i++)later(.08+i*.09,()=>{
    if(B!==fight||B.state!=='play')return;
    const live=targets.filter(q=>!q.dead&&!q.under&&!q.peace&&!(q.gone>B.t));
    const q=live.length?targets[i%targets.length]:null;
    const e=q&&live.includes(q)?q:live[0];
    if(!e)return;
    hurt(e,26*(B.P.atk||1),{sub:true,src:C.otherStat('trait_neko','特性・影の追撃','hero_neko')});
    spark(e.x,e.y-.5,10,'#2a1a3a',7);
    B.fx.push({k:'ring',x:e.x,y:e.y,t:0,l:.2,col:'#6a4a8a',r:.8});
  });
  B.trN=(B.trN||0)+1;
} /* ネロ：最大3体に計3斬。単体なら3回、倒れた対象の残りは生存対象へ。 */
function hsStar(e){ if (B.P.trait !== 'hoshi' || !(B.t > (B.hsT || 0))) return; const al = nearEn(e.x, e.y, 7, e); if (!al.length) return; B.hsT = B.t + .3; const q = al[Math.floor(battleRandom() * al.length)]; later(.15, () => { if (!B || q.dead) return; spark(q.x, q.y - 1, 10, '#ffe27a', 8); B.fx.push({k: 'pop', x: q.x, y: q.y - .4, t: 0, l: .16, r: .6}); hurt(q, 14 * (B.P.atk || 1), {sub: true, src: C.otherStat('trait_hoshi', '特性・星の追撃', 'hero_hoshi')}); B.trN = (B.trN || 0) + 1; }); } /* ホシ: 会心で、別の敵に星（0.3秒に1回） */
function mcWall(x,y){
  if(B.P.trait!=='mocha')return;
  B.mcH=B.mcH||0;
  if(B.mcH<20&&B.hp<B.P.maxHp){const a=Math.min(2,20-B.mcH,B.P.maxHp-B.hp);B.hp+=a;B.mcH+=a;fx('fx_heal',B.p.x,B.p.y-.6,.5,.3);hud();}
  const seedSlot=B.slots.find(q=>q.s&&q.s.seed),sl=seedSlot||bestSlot(),t=nearEn(x,y,8)[0];
  if(sl&&t){
    // Retain the actual owned seed power. If it was traded away, the
    // character still produces seed, not a copy of an unrelated orb.
    // Preserve the previous best-slot damage, stat attribution and target.
    const seed=seedSlot?sl.s:{...C.spec(C.mk('seed',B.run.balls[sl.i]?.lv||1,B.run),B.P),dmg:sl.s.dmg,stat:sl.s.stat,rangeScale:sl.s.rangeScale};
    shard(x,y,Math.atan2(t.y-y,t.x-x),1,seed,90);
  }
  B.trN=(B.trN||0)+1;
} /* モカ：1戦最大20回復、近い敵へ種の小玉1つ。 */
function lnStep(dt){ if (B.P.trait !== 'luna' || (B.lnN || 0) >= 3 || !B.small[0]) return; if ((B.lnT = (B.lnT || 0) + dt) < 8) return; B.lnT = 0; B.lnN = (B.lnN || 0) + 1; B.small.push({s: B.small[0].s, ready: true, cd: 0, i: -1, small: true}); spark(B.p.x, B.p.y - .7, 10, '#fff3c8', 6); se('heal'); B.trN = (B.trN || 0) + 1; } /* ルナ: 8秒ごとに月の小玉が1つ増える（3つまで） */
/* 爆弾の補充（2026-12-27 爆弾ビルド。数字は仮）: 倒した数・コンボ30・時間で1つずつ。1回の戦闘で3つまで（ゴーグルは5つ）。持てる数の上限は「最初の数+2」 */
function bombGain(why){if(B.labUnlimitedBombs)return; const gog = B.P.trait === 'goggle', need = Math.round((gog ? 12 : 20) * (B.P.fuse ? .6 : 1)); if (why === 'kill') { if ((B.bgK = (B.bgK || 0) + 1) < need) return; B.bgK = 0; }
  const cap = (gog ? 5 : 3), max = B.P.bombs + 2; if ((B.bgN || 0) >= cap || B.bombs_left >= max) return; B.bgN = (B.bgN || 0) + 1; B.bombs_left++; se('pick'); if (B.txt.length < 40) B.txt.push({x: B.p.x, y: B.p.y - 1.6, t: 0, v: '+爆弾', w: 1, col: '#ffb648'}); hud(); }
/* 破片・分かれた玉: 親の色（属性の効き目）と形を、小さく受け継ぐ（12/27 春さん）。玉以外の形なら、その形のミニチュアを当たった所から出す。
   威力・広さ・長さは小さく。dv（何代目か）は3代まで、1コマの派生は48こまで（暴走とフリーズの安全のため） */
const miniS = s => ({...s, dmg: s.dmg * .38, r: Math.min(.14*orbRange(s), (s.r || .2) * .6), bounce: 3, home: (s.home || 0) * .6, rang: false, tour: false, eternal: false, burn: (s.burn || 0) * .5, poison: (s.poison || 0) * .5, boom: s.boom ? s.boom * .6 : 0, chain: Math.min(s.chain || 0, 1), grav: (s.grav || 0) * .6, wind: (s.wind || 0) * .6, tornC: (s.tornC || 0) * .7, freeze: s.shard ? Math.max(s.freeze || 0, .22) : (s.freeze || 0), ice: s.shard ? Math.max(s.ice || 0, .5) : (s.ice || 0), mini: true});
function shard(x, y, a, k, s, cap = 70, dv = 1){ if (B.balls.length > cap || dv > DV_MAX || !evOk()) return; if (s.form && s.form !== 'ball' && !s.mini) return miniForm(s, x, y, a, dv); B.balls.push({s: s.mini ? s : miniS(s), slot: null, x, y, vx: Math.cos(a) * 7*(s.ionTempo||1), vy: Math.sin(a) * 7*(s.ionTempo||1), bn: 3, t: 0, ret: false, k, n: 0, tr: [], rot: 0, small: true, ig: .12, dv});return B.balls.at(-1); }
/* 巡りの雷玉・永遠のブーメラン: 当てたら、まだ当てていない近くの敵へまっすぐ飛ぶ。巡りは全員に当てたら戻る。永遠は10秒とび続ける */
function hop(b, e){ (b.hit = b.hit || new Set()).add(e); let t = null, td = 99; const pick = ok => { for (const q of B.en) if (!q.dead && q !== e && ok(q)) { const l = hyp(q.x - b.x, q.y - b.y); if (l < td) { td = l; t = q; } } };
  pick(q => !b.hit.has(q)); if (!t && b.s.eternal) { b.hit.clear(); pick(() => true); } if (!t) { b.ret = true; return; }
  const v = hyp(b.vx, b.vy) || b.s.spd, a = Math.atan2(t.y - b.y, t.x - b.x); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.bn = Math.max(b.bn, 2); if (b.s.tour) B.fx.push({k: 'bolt', x: b.x, y: b.y, x2: t.x, y2: t.y, t: 0, l: .15, sd: rnd(99)}); B.hopK = (B.hopK || 0) + 1; }
/* 食いしんぼう: 玉を1つ吸いこみ、1.3秒おなかにためて、弾といっしょに吐き出す。吸うたびに大きくかたくなる（4回まで）。おなかに玉があるあいだは、ほかの玉が1.5倍効く */
function swallow(e, b){ e.held = b; b.hold = e; b.holdT = 1.3; e.gl = (e.gl || 0) + 1; e.h *= 1.1; e.r += .04; e.hp += e.max * .12; e.max *= 1.12; e.sq = 1; se('gulp'); B.swal = (B.swal || 0) + 1; if (B.txt.length < 40) B.txt.push({x: e.x, y: e.y - e.h, t: 0, v: '吸引！', w: 1, col: '#e0a0ff'}); }
const MV_ACC = .06, MV_DEC = .08; /* 動き出し・止まるまでのなめらかさ（秒・仮） */
const CX_MAX = 3; /* 玉1つが1回の投げで消せる敵の弾の数（仮） */
const EB_MORE = [1, 1.15, 1.3]; /* 層ごとの敵の攻撃の回数の倍率。相殺で楽になった分を後半で戻す（仮） */
function stepBall(b, dt){
  if (b.hold) { const e = b.hold; b.x = e.x; b.y = e.y - .2; if ((b.holdT -= dt) <= 0 || e.dead) { b.hold = null; e.held = null; b.ret = true; if (!e.dead) { e.sq = 1; for (const q of [-.3, 0, .3]) shoot(e.x, e.y, toP(e) + q, 3.6); } } return; }
  const p = B.p, s = b.s; b.t += dt; b.rot += dt * 7; if (b.sq > 0) b.sq = Math.max(0, b.sq - dt * 9); if (b.ig) b.ig = Math.max(0, b.ig - dt);g4Emit('step',s,b,{dt});
  if (!b.slot && (b.bn < 0 || b.t > 3)) { b.dead = true; return; }
  if (!b.ret && b.slot && bon('quick') && b.t > 1) b.ret = true;
  if (bon('mag') && !b.ret) { let t = null, td = 5; for (const e of B.en) if (!e.dead) { const q = hyp(e.x - b.x, e.y - b.y); if (q < td) { td = q; t = e; } } if (t) { const a = Math.atan2(b.vy, b.vx); let da = Math.atan2(t.y - b.y, t.x - b.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); const na = a + clamp(da, -3 * dt, 3 * dt), v = hyp(b.vx, b.vy); b.vx = Math.cos(na) * v; b.vy = Math.sin(na) * v; } }
  if (!b.ret && b.slot && (s.eternal ? b.t > 10 : (b.bn < 0 || b.t > 6.5 || (s.rang && !s.tour && b.t > 1.1)))) b.ret = true;
  if (s.mirror) for (const q of B.eb) if (!q.dead && hyp(q.x - b.x, q.y - b.y) < s.r + .3*orbRange(s)) { if(q.exileArrow&&q.bow&&!q.bow.dead){shard(q.x,q.y,Math.atan2(q.bow.y-q.y,q.bow.x-q.x),1.3,s);se('deflect');}q.dead = true;g4Emit('absorb',s,b,{q,x:q.x,y:q.y}); if(s.reversalShield)reversalCharge(s,q.x,q.y); B.mirK = (B.mirK || 0) + 1; if (s.maze && !(q.exileArrow&&q.bow&&!q.bow.dead)) { let t = null, td = 99; for (const e of B.en) if (!e.dead) { const l = hyp(e.x - q.x, e.y - q.y); if (l < td) { td = l; t = e; } } if (t) shard(q.x, q.y, Math.atan2(t.y - q.y, t.x - q.x), 1.2, s); } /* 鏡の迷宮玉 */ B.fx.push({k: 'pop', x: q.x, y: q.y, t: 0, l: .15, r: .3, col: '#f0d060'}); }
  if (!s.mirror && !b.hold && (b.cx || 0) < (B.cxM ?? CX_MAX)) for (const q of B.eb) if (!q.dead && hyp(q.x - b.x, q.y - b.y) < (s.r || .2) + q.r + .05) { q.dead = true;g4Emit('absorb',s,b,{q,x:q.x,y:q.y}); if(s.reversalShield)reversalCharge(s,q.x,q.y); b.cx = (b.cx || 0) + 1; B.cxK = (B.cxK || 0) + 1; if (B.fx.length < 300) B.fx.push({k: 'pop', x: q.x, y: q.y, t: 0, l: .16, r: .28, col: '#fff4c8'}); if (b.cx >= (B.cxM ?? CX_MAX)) break; } /* 自分の玉で敵の弾を相殺（1回投げるごとに CX_MAX 個まで・仮） */
  const d = hyp(p.x - b.x, p.y - b.y);
  if (b.slot && (b.ret || b.t > .45) && d < (b.ret ? .5 : .55)){ b.dead = true; if (b.gen === b.slot.gen && !b.slot.ready) { b.slot.ready = true; b.slot.cd = pact('recall')?0:.12; } return; } /* 前に撃った玉が戻っても、もう次を撃っていたら数えない */
  if (b.ret){ const ox=b.x,oy=b.y,v = (s.rang ? 10 : 13)*(pact('recall')?1.5:1); b.x += (p.x - b.x) / d * v * dt; b.y += (p.y - b.y) / d * v * dt; if (s.rang) for (const e of B.en) if (!e.dead && hyp(b.x - e.x, b.y - e.y) < e.r + s.r && (e.hc.get(b) || 0) <= B.t) { e.hc.set(b, B.t + .3); strike(b, e); B.rangK = (B.rangK || 0) + 1; } cometSegment(b,ox,oy,b.x,b.y); trail(b); return; }
  for (const e of B.en) if (gh(e,'guard')&&e.gd && !e.dead) for (const q of e.gd) if (q.ok && q.x !== undefined && hyp(b.x - q.x, b.y - q.y) < .42 + (s.r || .2)) { q.ok = false; q.t = B.t + 6; b.vx *= -1; b.vy *= -1; b.cometReflect=(b.cometReflect||0)+1;g4Emit('reflect',s,b,{phase:'enemy',e,a:Math.atan2(b.vy,b.vx)}); spark(q.x, q.y, 8, '#cfe0ff', 6); se('clank'); if (e.gd.every(w => !w.ok)) { later(.1, () => B && se('confirm')); B.txt.push({x: e.x, y: e.y - e.h - .2, t: 0, v: '盾破壊！', w: 1}); } } /* 護衛の盾 */
  { const e = bigFoe(); if (e && e.down > B.t && b.slot) { const a = Math.atan2(b.vy, b.vx); let da = Math.atan2(e.y - b.y, e.x - b.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); const na = a + clamp(da, -9 * dt, 9 * dt), v = hyp(b.vx, b.vy); b.vx = Math.cos(na) * v; b.vy = Math.sin(na) * v; } } /* ブレイク中は玉がボスに吸いこまれる */
  if (s.home){ let t = null, td = 5.5*orbRange(s); for (const e of B.en){ const q = hyp(e.x - b.x, e.y - b.y); if (q < td && (b.x - e.x) * b.vx + (b.y - e.y) * b.vy < 0) { td = q; t = e; } }
    if (t){ const a = Math.atan2(b.vy, b.vx); let da = Math.atan2(t.y - b.y, t.x - b.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); const na = a + clamp(da, -s.home * dt, s.home * dt), v = hyp(b.vx, b.vy); b.vx = Math.cos(na) * v; b.vy = Math.sin(na) * v; } }
  ruinsCurrentBall(b,dt);
  const n = Math.ceil(hyp(b.vx, b.vy) * dt / .12), h = dt / n;
  for (let i = 0; i < n && !b.dead && !b.ret; i++){
    const nx = b.x + b.vx * h, ny = b.y + b.vy * h;
    if (solid(nx, ny)){
      const a = solid(nx, b.y), c = solid(b.x, ny), hx = Math.floor(nx), hy = Math.floor(ny);
      if (a && !c) b.vx = -b.vx; else if (c && !a) b.vy = -b.vy; else { b.vx = -b.vx; b.vy = -b.vy; }
      if (B.m[hy] && B.m[hy][hx] === BRK) crack(hx, hy, b.small ? 1 : 2);
      if (B.co.mirror && B.m[hy] && B.m[hy][hx] === WALL && (b.mn = (b.mn || 0) + 1) <= 8) { b.bn++; if (b.k < 1.6) b.k += .07; spark(b.x, b.y - LIFT, 5, '#e8f8ff', 6); B.gl[hx + ',' + hy] = B.t; } // 鏡の壁: はねる回数が減らず、少し強くなる
      se('wall'); b.feedbackWall=(b.feedbackWall||0)+1; b.cometReflect=(b.cometReflect||0)+1; bounced(b);g4Emit('reflect',s,b,{phase:'wall',a:Math.atan2(b.vy,b.vx)}); continue;
    }
    cometSegment(b,b.x,b.y,nx,ny); b.x = nx; b.y = ny;
    for (const e of B.en){ if (e.under) continue; const ex = b.x - e.x, ey = b.y - e.y, q = hyp(ex, ey), r = e.r + s.r * (bon('giant') && b.slot ? 1.6 : 1); if (q > r || b.ig) continue; if ((e.hc.get(b) || 0) > B.t) continue; if (e.peace) { if (b.slot && !b.n && !s.home && (B.tapT || 0) > e.app) rareFight(e, '戦闘開始'); else continue; } /* 放浪者: タップでねらって、はね返っていない玉だけが「攻撃」 */
      e.hc.set(b, B.t + (s.pierce ? .35 : .12)); if (e.glut && !e.held && (e.gl || 0) < 4 && b.slot) { swallow(e, b); break; } strike(b, e); if ((s.tour || s.eternal) && b.slot) { hop(b, e); break; }
      if (!s.pierce){ const l = q || 1, ux = ex / l, uy = ey / l, dot = b.vx * ux + b.vy * uy; if (dot < 0) { b.vx -= 2 * dot * ux; b.vy -= 2 * dot * uy; b.cometReflect=(b.cometReflect||0)+1;g4Emit('reflect',s,b,{phase:'enemy',e,a:Math.atan2(b.vy,b.vx)}); } b.x = e.x + ux * (r + .01); b.y = e.y + uy * (r + .01); if (solid(b.x, b.y)) { b.x = nx; b.y = ny; } bounced(b); break; }
    }
  }
  trail(b);
}
function trail(b){ b.tr.push(b.x, b.y); if (b.tr.length > (b.small ? 8 : b.s.laser ? 30 : 14)) b.tr.splice(0, 2); } // レーザーは長い光の尾
function bounced(b){ b.sq = Math.max(b.sq || 0, .7); b.bn--; b.n++; if (b.s.garden && (B.tur = B.tur || []).length < 8 && !(b.gt > B.t)) { b.gt = B.t + .25; B.tur.push({x: b.x, y: b.y, t: 0, l: 5, cd: .5, dmg: b.s.dmg * .3, range:orbRange(b.s), src: b.s.stat}); } /* 花園の玉 */ if(b.s.accel){const next=accelFactor(b.s,b.n),scale=next/(b.accelMul||1);b.accelMul=next;b.vx*=scale;b.vy*=scale;if(scale>1.00001)g4Emit('speed',b.s,b,{speed:next});} if (b.s.grow) b.k = Math.min(rainbowCap(b.s), b.k + b.s.grow); if (b.n < 12) B.fx.push({k: 'ring', x: b.x, y: b.y, t: 0, l: .2, col: b.s.col, r: .3}); const v = hyp(b.vx, b.vy), a = Math.atan2(b.vy, b.vx) + rnd(-.03, .03); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; }
const spark = (x, y, n, col, v = 5) => { if (B.fx.length > 240) return; n = Math.ceil(n * (set.soft ? .4 : 1) * (1 + Math.min(B.cb, 60) / 45)); for (let i = 0; i < n; i++){ const a = rnd(TAU), q = v * rnd(.4, 1); B.fx.push({k: 'spark', x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, l: rnd(.16, .34), col}); } };
const se = (k, p) => { if (window.ADAPT && ADAPT.ready && ADAPT.MAP[k] && ADAPT.se(ADAPT.MAP[k])) return; if (window.SFX) SFX.play(k, p); }; /* 試作の音楽のときは、いくつかを試作の効果音に */ // 効果音
const later = (t, f, keep=false) => B.later.push({t: B.t + t, f,keep}), glare = (c, a, l) => { if (!set.soft) B.glare = {c, a, l, t: 0}; };
/* 状態異常の威力は元の実装通り最大値。発生元もその最大値に合わせる。 */
function statusSource(e, k, d, src) { if (src && d >= (e[k] || 0)) e[k + "Src"] = src; }
// 実績で解放される属性。親も派生も同じ属性を保持するが、全体・敵ごとの間隔で暴走を防ぐ。
function unlockHit(b, e){
  const s = b.s, range=orbRange(s), cd = (key, t) => { B.unlockCD = B.unlockCD || {}; if (B.unlockCD[key] > B.t) return false; B.unlockCD[key] = B.t + t; return true; };
  const note = (key, x=e.x, y=e.y, r=1) => { B.unlockN = B.unlockN || {}; B.unlockN[key] = (B.unlockN[key] || 0)+1; if(B.fx.length<240)B.fx.push({k:'ring',x,y,t:0,l:.35,col:D.BALLS[key].col,r}); };
  if (s.boltColor && cd('boltColor',.7)) {
    const r=1.35*range, x=e.x, y=e.y;
    const targets=[...(!e.dead&&!e.under?[e]:[]),...nearEn(x,y,r,e)].slice(0,3);
    for(const q of targets){hurt(q,s.dmg*.45,{sub:true,src:s.stat});if(B.fx.length<240)B.fx.push({k:'bolt',x:q.x-.22,y:q.y-2.1,x2:q.x,y2:q.y,t:0,l:.28,sd:rnd(99),col:'#ffe95a'});}
    if(targets.length){note('bolt',x,y,r);se('chain');}
  }
  if (s.echoStrike && !(s.echoBeam&&s.form==='beam'&&!b.small) && !e.dead && !e.under && cd('echo',.45)) {
    note('echo'); later(.35,()=>{if(!B||e.dead||e.under)return; B.fx.push({k:'pop',x:e.x,y:e.y-.3,t:0,l:.18,r:.45,col:D.BALLS.echo.col}); if(s.echoBeam)signatureFx(22,e.x,e.y-.3,.95,.25);hurt(e,s.dmg*.4,{sub:true,src:s.stat});});
  }
  if(s.neutronStar&&cd('neutron',.8)){
    // 密度の高い星から短い重力の脈動。固定された命中点で3回だけ。
    // 星喰いのブラックホールのように長時間敵を吸い続けない。
    const battle=B,x=e.x,y=e.y;
    const pulse=i=>{if(B!==battle||B.state!=='play')return;const r=(1.1+.36*i)*range;signatureFx(28,x,y,2*r,.30);
      if(B.fx.length<240)B.fx.push({k:'ring',x,y,t:0,l:.32,r,col:s.col},{k:'pop',x,y,t:0,l:.18,r:.5,col:s.col});
      for(const q of nearEn(x,y,r).filter(z=>!z.peace&&!(z.gone>B.t)&&los(x,y,z.x,z.y)).slice(0,4)){
        if(!q.big)move(q,(x-q.x)*.14,(y-q.y)*.14,q.br);
        hurt(q,s.dmg*(.34-.05*i),{sub:true,noChain:true,src:s.stat});
      }B.neutronPulseN=(B.neutronPulseN||0)+1;se('pop');
    };pulse(0);later(.22,()=>pulse(1));later(.44,()=>pulse(2));
  }
  if(s.radiationBeam&&s.form!=='beam'&&!e.dead&&!e.under&&!(e.radiationColorNext>B.t)){
    const battle=B;e.radiationColorNext=B.t+.85;
    later(.4,()=>{if(B!==battle||B.state!=='play'||e.dead||e.under||e.gone>B.t)return;signatureFx(27,e.x,e.y-.3,.85*range,.25);hurt(e,s.dmg*.25,{dot:true,noChain:true,src:s.stat});if(B.fx.length<240)B.fx.push({k:'pop',x:e.x,y:e.y-.3,t:0,l:.24,r:.6,col:s.col});B.radiationN=(B.radiationN||0)+1;});
  }
  if (s.orbClock && cd('clock',.6)) {
    const shots = B.eb.filter(q=>!q.dead&&hyp(q.x-e.x,q.y-e.y)<2.2*range);
    if(shots.length){for(const q of shots){if(!((q.clockUntil||0)>B.t))combatSupport(s.stat,2);q.clockUntil=Math.max(q.clockUntil||0,B.t+1.2);}note('clock',e.x,e.y,2.2*range);}
  }
  if (s.orbDeflect && cd('deflect',.55)) {
    const q=B.eb.filter(q=>!q.dead&&hyp(q.x-e.x,q.y-e.y)<2.6*range).sort((a,b)=>hyp(a.x-e.x,a.y-e.y)-hyp(b.x-e.x,b.y-e.y))[0];
    const t=!e.dead&&!e.under?e:nearEn(e.x,e.y,2.6*range,e)[0];
    if(q&&t){q.dead=true;g4Emit('absorb',s,b.g4Owner||b,{q,x:q.x,y:q.y,e:t});note('deflect',q.x,q.y,.5);B.fx.push({k:'bolt',x:q.x,y:q.y,x2:t.x,y2:t.y,t:0,l:.25,sd:rnd(99)});hurt(t,s.dmg*.65,{sub:true,src:s.stat});if(s.reversalShield)reversalCharge(s,q.x,q.y);se('chain');}
  }
  if (s.orbSeal && !e.dead && !e.under && !(e.orbSealNext>B.t)) {
    const dur=e.big?.4:.9; e.orbSealNext=B.t+(e.big?4.5:2.6); e.orbSealUntil=B.t+dur;
    e.mute=Math.max(e.mute||0,e.orbSealUntil);e.cd=Math.max(e.cd||0,dur+.05);
    for(const sl of e.slots||[])if(!sl.act)sl.cd=Math.max(sl.cd||0,dur+.05);
    combatSupport(s.stat,3);note('seal',e.x,e.y,1.2);
  }
  if (s.orbResonance && cd('resonance',.6)) {
    const q=B.slots.filter(q=>!q.ready&&q.reT>0&&q.s!==s&&q.s.stat?.key!==s.stat?.key).sort((a,b)=>b.reT-a.reT)[0];
    if(q){const before=q.reT;q.reT=Math.max(.01,q.reT-.7);combatSupport(s.stat,8*Math.max(0,before-q.reT)/.7);note('resonance',B.p.x,B.p.y,1.3);B.fx.push({k:'bolt',x:e.x,y:e.y,x2:B.p.x,y2:B.p.y,t:0,l:.22,sd:rnd(99)});}
  }
}
function abyssCoreHit(b,e,actual,x=e.x,y=e.y){
  const q=D.ABYSS_RULES?.resonance;if(!B.P.abyssCore||!q||B.state!=='play'||actual<=0||b.small||e.eyeOf||e.peace)return;
  const s=b.s,owner=b.g4Owner,idx=s.stat?.growthIndex,slot=Number.isInteger(idx)?B.slots[idx]:null;
  if(!slot||slot.s.stat.key!==s.stat.key)return;
  // Main ball must come from its slot. Main form/egg must be a genuine live carrier.
  if(owner){if(owner.rankExtra||owner.mini||owner.small||owner.dv||owner.kind==='color'||owner.kind==='mini'||!(B.fm?.includes(owner)||B.eggs?.includes(owner)))return;}
  else if(b.slot!==slot||b.dv)return;
  const form=slot.s.form||'ball',hits=e.abyssCoreHits||(e.abyssCoreHits=new Map());
  for(const [k,t] of hits)if(B.t-t>q.window)hits.delete(k);
  const paired=[...hits.keys()].some(k=>k!==form);hits.set(form,B.t);
  if(!paired||B.abyssCoreAt>B.t)return;
  B.abyssCoreAt=B.t+q.cooldown;hits.clear();B.abyssCoreN=(B.abyssCoreN||0)+1;
  const lv=B.run.balls[idx]?.lv||1,d=q.base+q.perLevel*lv,src=C.otherStat('abyss_core',D.ARTS.abyss_core.name,D.ARTS.abyss_core.img);
  const targets=nearEn(x,y,q.radius).filter(t=>g4Live(t)&&los(x,y,t.x,t.y)).slice(0,q.maxTargets);
  g4Visual('ring',{col:'#e9c3ff'},x,y,q.radius,.45);se('chain');
  for(const t of targets)hurt(t,d,{sub:true,noChain:true,g4Derived:true,src});
}
// Water/bubble status uses an absolute combat-time expiry and a source slot.
// All real forms enter strike(); child projectiles keep their parent's stat.
// Secondary hurt() calls never enter this hook, so marks cannot chain themselves.
const WATER_MARK={life:2.5,normal:.35,lightning:.55,cooldown:1.2};
const BUBBLE_MARK={life:1.5,power:.55,radius:1.4,near:3,cooldown:1.2};
function orbMarkSource(s){const q=s?.stat;return Number.isInteger(q?.growthIndex)?'slot:'+q.growthIndex:q?.key||null;}
function orbMarkLive(e){return B.state==='play'&&e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&!e.eyeOf;}
function orbMarkVisual(k,x,y,h){
  const im=k==='water'?'b_water':'b_bubble';if(IMG[im]&&B.fx.length<220)fx(im,x,y-h*.55,.52,.28);
}
function orbBubblePop(e){
  const m=e.orbBubbleMark;if(!m)return;delete e.orbBubbleMark;e.orbBubbleAt=B.t+BUBBLE_MARK.cooldown;
  const x=e.x,y=e.y;orbMarkVisual('bubble',x,y,e.h||1);
  // One host plus up to three other living targets, no damage through walls.
  const neighbors=nearEn(x,y,BUBBLE_MARK.radius*m.range,e).filter(q=>orbMarkLive(q)&&los(x,y,q.x,q.y)).slice(0,BUBBLE_MARK.near);
  const targets=orbMarkLive(e)?[e,...neighbors]:neighbors;
  for(const q of targets)hurt(q,m.dmg*BUBBLE_MARK.power,{sub:true,src:m.src,noChain:true,g4Derived:true});
  B.orbBubblePops=(B.orbBubblePops||0)+1;
}
function orbMarkHit(b,e){
  if(!e||e.eyeOf)return;if(B.state!=='play'){delete e.orbWaterMark;delete e.orbBubbleMark;return;}const s=b.s,key=orbMarkSource(s);
  if(!key)return;
  const old=e.orbWaterMark;
  if(old&&old.until<=B.t)delete e.orbWaterMark;
  else if(old&&old.key!==key){
    delete e.orbWaterMark;e.orbWaterAt=B.t+WATER_MARK.cooldown;
    if(orbMarkLive(e)){
      const lightning=s.chain>0||s.boltColor||s.form==='bolt'||s.els?.includes('thunder');
      hurt(e,old.dmg*(lightning?WATER_MARK.lightning:WATER_MARK.normal),{sub:true,src:old.src,noChain:true,g4Derived:true});
      orbMarkVisual('water',e.x,e.y,e.h||1);B.orbWaterHits=(B.orbWaterHits||0)+1;
    }
  }
  const bubble=e.orbBubbleMark;
  // Don't pop multiple hits from one simultaneous volley on its first frame.
  if(bubble&&(bubble.until<=B.t||B.t> bubble.at+.08||e.dead))orbBubblePop(e);
  if(!orbMarkLive(e))return;
  if(s.orbWater&&!e.orbWaterMark&&!(e.orbWaterAt>B.t))e.orbWaterMark={key,src:s.stat,dmg:s.dmg,until:B.t+WATER_MARK.life};
  if(s.orbBubble&&!e.orbBubbleMark&&!(e.orbBubbleAt>B.t))e.orbBubbleMark={src:s.stat,dmg:s.dmg,range:orbRange(s),at:B.t,until:B.t+BUBBLE_MARK.life};
}
function orbMarkTick(e){
  if(e.orbWaterMark&&e.orbWaterMark.until<=B.t)delete e.orbWaterMark;
  if(e.orbBubbleMark&&e.orbBubbleMark.until<=B.t){if(orbMarkLive(e))orbBubblePop(e);else delete e.orbBubbleMark;}
}
function strike(b, e){
  if(towerNoAttack()||storyBlocked(e))return;
  if(e.dead || e.under || e.gone>B.t) return;
  const s = b.s, range=orbRange(s), wasFrz = e.frz > 0; let crit = battleRandom() < s.crit; if (s.sure && (b.growStage??b.n) >= s.sure) crit = true; if (B.P.first && (B.fc||0)<3 && !b.small) { crit = true; B.fc = (B.fc||0)+1; } /* 先手の羽根 */ if (s.meteor) { if (battleRandom() < meteorCritChance(b)) crit = true; } /* 加速流星玉 */ if (bon('scope') && battleRandom() < .5) crit = true;
  se(crit ? 'crit' : B.cb > 25 ? 'fever' : 'hit', {n: B.cb, el: s.els && s.els[b.n % s.els.length], evo: s.evo != null || s.ult}); /* 玉の種類ごとに、当たる音の上に一層かさねる */ /* 25を超えたら当たりの音色 */ let d = s.dmg * b.k * (crit ? (B.P.critDamage||2) : 1) * rnd(.92, 1.08) * (1 + Math.min(B.cb+1, 40) * .01);
  { const v = hyp(b.vx, b.vy) || 1; e.kk = 1; e.kx = b.vx / v; e.ky = b.vy / v; e.sq = e.big ? .5 : 1; b.sq = 1; if (B.fx.length < 240) B.fx.push({k: 'pop', x: (b.x + e.x) / 2, y: (b.y + e.y) / 2, t: 0, l: crit ? .16 : .11, r: (b.small ? .32 : .5) * (crit ? 1.5 : 1), col: crit ? '#fff2a0' : '#fff'}); if (crit && !set.soft && !(B.hs > B.t)) { B.stop = .045; B.hs = B.t + .2; B.shake = Math.max(B.shake, .1); } spark(b.x, b.y - LIFT, b.small ? 3 : crit ? 12 : 6, crit ? '#fff2a0' : s.col, crit ? 8 : 5.5); }
  d = react(b, e, d); if (e.held) d *= 1.5; if (e.down > B.t) d *= 2; else brkAdd(e, crit); if (B.P.backw && B.hp <= B.P.maxHp / 2) d *= 1.4; if (bon('pow')) d *= 1.6; if (pw('curse')) d *= 1.3; if (bon('rage')) d *= 2; if (B.ash) d *= 1.6; if (bon('giant')) d *= 1.3; if (bon('inc')) { e.poi = Math.min(5, e.poi + 2); statusSource(e, 'poiD', s.dmg * .12, s.stat); e.poiD = Math.max(e.poiD, s.dmg * .12); e.poiT = 5; } if (bon('fire')) { statusSource(e, 'burn', s.dmg * .4, s.stat); e.burn = Math.max(e.burn, s.dmg * .4); e.burnT = 3; } if (B.P.drum && B.t < 10) d *= 1.5; const eggHp=s.orbEgg?e.hp:0,fiveHp=b.five?e.hp:0,g4Hp=e.hp;hurt(e, d, {crit, b});const abyssActual=B.P.abyssCore?Math.max(0,Math.min(g4Hp,g4Hp-e.hp)):0,abyssX=e.x,abyssY=e.y;if(e.hp<g4Hp)g4Emit('hit',s,b.g4Owner||b,{e,x:e.x,y:e.y,d:Math.min(g4Hp,g4Hp-e.hp),crit,a:Math.atan2(b.vy,b.vx),raw:b}); if(b.five&&e.hp<fiveHp)fiveHit(b,e,d); unlockHit(b, e);if(s.orbEgg&&!e.dead&&e.hp<eggHp)eggColorHit(b,e);if(e.hp<g4Hp&&(s.orbWater||s.orbBubble||e.orbWaterMark||e.orbBubbleMark))orbMarkHit(b,e);
  if(B.prismRank>=2&&!b.small&&!e.under&&!(B.prismSplitAt>B.t)){
    const q=D.PRISM_EFFECTS[1],other=nearEn(e.x,e.y,q.radius,e).find(z=>!z.peace&&!(z.gone>B.t)),valid=!e.dead&&!e.peace&&!(e.gone>B.t),target=valid?e:other;
    if(target){
      B.prismSplitAt=B.t+q.cooldown;B.prismSplitN=(B.prismSplitN||0)+1;
      B.fx.push({k:'bolt',x:b.x,y:b.y,x2:target.x,y2:target.y-.4,t:0,l:.25,sd:7});hurt(target,q.damage,{sub:true,src:C.otherStat('rift_prism','異界のプリズム・分光','ar_rift_prism')});
      // 追撃とは別に元玉からの実体分光を一つ。派生上限を共有し、分光から分光は出ない。
      const aim=other&&!other.dead?other:!target.dead?target:null;
      if(aim){let dx=aim.x-e.x,dy=aim.y-e.y,l=hyp(dx,dy),x=e.x,y=e.y;if(l<.35){dx=b.vx||1;dy=b.vy||0;l=hyp(dx,dy)||1;[x,y]=nearestFloor(e.x-dx/l*.85,e.y-dy/l*.85,.16);}
        const a=Math.atan2(dy,dx);shard(x,y,a,1,s,70,DV_MAX);
        B.fx.push({k:'ring',x,y,t:0,l:.22,col:s.col||'#c7f1ff',r:.65});
      }
      if(B.txt.length<40)B.txt.push({x:target.x,y:target.y-target.h-.1,t:0,v:'分光',w:1,col:'#c9f3ff'});
    }
  }
  if ((B.P.tseed && (B.tsN = (B.tsN || 0) + 1) % 3 === 0) || bon('zap')) { let from = e; const done = new Set([e]); for (let i = 0; i < 2; i++) { let t = null, td = 3.4; for (const q of B.en) if (!done.has(q) && !q.dead) { const l = hyp(q.x - from.x, q.y - from.y); if (l < td) { td = l; t = q; } } if (!t) break; done.add(t); B.fx.push({k: 'bolt', x: from.x, y: from.y, x2: t.x, y2: t.y, t: 0, l: .22, sd: rnd(99)}); hurt(t, d * .4, {sub: true, src: s.stat}); from = t; } if (done.size === 1) fx('fx_thunder', e.x, e.y, .6, .25); } /* 雷の種 */
  if (s.burn) { statusSource(e, 'burn', s.burn, s.stat); e.burn = Math.max(e.burn, s.burn); e.burnT = 3; } if (s.poison) { e.poi = Math.min(5, e.poi + 1); statusSource(e, 'poiD', s.poison * .6, s.stat); e.poiD = Math.max(e.poiD, s.poison * .6); e.poiT = 5; if (s.spread) {e.spread = true;e.spreadRange=Math.max(e.spreadRange||1,range);} }
  if (s.ice && battleRandom() < s.ice) { e.slow = 1.8; e.slowK = e.big ? .75 : .5; } if (s.freeze && battleRandom() < s.freeze * (e.big ? .35 : 1)) { e.frz = e.big ? .45 : 1; fx('fx_ice', e.x, e.y, .9, .5); ykFreeze(e); }
  if(e.hp<g4Hp)g4Emit('status',s,b.g4Owner||b,{e,x:e.x,y:e.y,d:Math.min(g4Hp,g4Hp-e.hp),crit,wasFrz,a:Math.atan2(b.vy,b.vx),raw:b});
  if (s.chain){ let from = e; const done = new Set([e]); for (let i = 0; i < s.chain; i++){ let t = null, td = 3.4*range; for (const q of B.en) if (!done.has(q)) { const l = hyp(q.x - from.x, q.y - from.y); if (l < td) { td = l; t = q; } } if (!t) break; done.add(t); B.fx.push({k: 'bolt', x: from.x, y: from.y, x2: t.x, y2: t.y, t: 0, l: .22, sd: rnd(99)}); hurt(t, d * .45, {sub: true, src: s.stat}); from = t; } if (done.size === 1) fx('fx_thunder', e.x, e.y, .6, .25); }
  if (s.boom && !(b.bt > B.t)){ b.bt = B.t + .3; if (B.P.trait === 'goggle') gogChain(e); B.fx.push({k: 'boom', col: s.col, sd: rnd(-.3, .3), x: b.x, y: b.y, t: 0, l: .35, r: s.boom}); for (const q of B.en) if (q !== e && hyp(q.x - b.x, q.y - b.y) < s.boom + q.r) hurt(q, s.dmg * .6, {sub: true, src: s.stat});g4Emit('bomb',s,b.g4Owner||b,{e,x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx),r:s.boom,d:s.dmg*.6,raw:b}); }
  if (s.split && battleRandom() < s.split && (b.dv || 0) < DV_MAX){ const a = rnd(TAU); for (let i = 0; i < (s.shard ? 3 : 2); i++) shard(b.x, b.y, a + i * 2.1, b.k, s, 70, (b.dv || 0) + 1); }
  if (s.vamp && battleRandom() < s.vamp && B.hp < B.P.maxHp) { const old=B.hp;B.hp = Math.min(B.P.maxHp, B.hp + 1);combatSupport(s.stat,2*(B.hp-old)); fx('fx_heal', B.p.x, B.p.y - .6, .6, .35); hud();g4Emit('vamp',s,b.g4Owner||b,{e,x:e.x,y:e.y,gain:B.hp-old,amount:B.hp-old,raw:b}); } // 吸血
  if (s.bug && battleRandom() < s.bug && B.balls.length < 70 && (b.dv || 0) < DV_MAX && evOk()) { const a = rnd(TAU), m = miniS(s); B.balls.push({s: {...m, img: 'b_bug', col: s.col, bugCol: s.col, dmg: s.dmg * .3, home: 7, bounce: 2, r: .13*range, poison: Math.max(m.poison || 0, s.bugP ? s.dmg * .2 : 0), bug: s.bug * .5, form: 'ball', laser: false, rang: false}, slot: null, x: e.x, y: e.y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, bn: 2, t: 0, ret: false, k: 1, n: 0, tr: [], rot: 0, small: true, ig: .15, dv: (b.dv || 0) + 1}); } // 虫: 見た目は虫のまま、親の色（効き目と色）を受け継ぐ。3代まで虫が虫を呼べる
  if (s.grav) { for (const q of B.en) if (q !== e && !q.dead && !q.big) { const dx = e.x - q.x, dy = e.y - q.y, l = hyp(dx, dy); if (l < s.grav + q.r && l > .3) move(q, dx * .45, dy * .45, q.br); } B.fx.push({k: 'ring', x: e.x, y: e.y, t: 0, l: .3, col: '#9a70c8', r: s.grav}); } // 重力
  if (s.tornC && !(b.tt > B.t) && (b.dv || 0) < DV_MAX) { b.tt = B.t + .6; miniForm({...s, form: 'tornado', tornC: s.tornC * .7}, e.x, e.y, rnd(TAU), (b.dv || 0) + 1); const f = B.fm[B.fm.length - 1]; if (f && f.mini && f.k === 'tornado') { f.pull = 1.6 * s.tornC; f.tr = 1.3 + .3 * s.tornC; } } // 竜巻の色: 当たった所に小さな竜巻（本当に引きよせる。小さな竜巻からまた竜巻が起きる＝渦の連鎖、3代まで）
  if (s.wind) { const v = hyp(b.vx, b.vy) || 1, w = s.wind * (e.big ? .2 : 1); move(e, b.vx / v * w, b.vy / v * w, e.br); e.kk = 1; } // 風
  if (s.seed && !s.newE26 && battleRandom() < s.seed && (B.tur = B.tur || []).length < 6) B.tur.push({x: e.x, y: e.y, t: 0, l: 6, cd: .5, dmg: s.dmg * .35, range, src: s.stat}); // 種: 花が咲いて撃つ
  if (B.P.trait === 'yuki' && s.ice && !wasFrz && battleRandom() < .12) { e.frz = Math.max(e.frz || 0, e.big ? .3 : .8); fx('fx_ice', e.x, e.y, .8, .4); ykFreeze(e); } /* ユキ: 氷の玉がときどき凍らせる */
  if (wasFrz) ykFreeze(e); if (crit && !b.small) hsStar(e);
  if (s.blade && crit) later(.08, () => { if (B && !e.dead) { hurt(e, d * .7, {sub: true, src: s.stat}); spark(e.x, e.y - .5, 6, '#dfe6ff', 7); } }); // 刃: 会心なら2回切る
  /* 第2弾の進化 */
  if (s.zero) { for (const q of B.en) if (!q.dead && hyp(q.x - e.x, q.y - e.y) < 2*range + q.r) q.frz = Math.max(q.frz, q.big ? .6 : 1.6); fx('fx_ice', e.x, e.y, 1.8*range, .5); }
  if (s.sword) { for (const q of B.en) if (q !== e && !q.dead && hyp(q.x - e.x, q.y - e.y) < 1.5*range + q.r) hurt(q, d * .6, {sub: true, src: s.stat}); B.fx.push({k: 'ring', x: e.x, y: e.y, t: 0, l: .25, col: '#c8ecff', r: 1.5*range}); }
  if (s.storm) later(.25, () => { if (B && !e.dead) { fx('fx_thunder', e.x, e.y - .6, 1.2, .3); hurt(e, d * .8, {sub: true, src: s.stat}); } });
  if (s.trio) {
    // 次の発射に切り替わっても同じ玉の拍を持続。形・小玉も同じ発生元の拍を受け継ぐ。
    const beats=B.trioBeats||(B.trioBeats=Object.create(null)),key=s.stat?.key||'trio',t=beats[key]||0;beats[key]=(t+1)%3;
    if (t === 0) { statusSource(e,'burn',s.dmg*.75,s.stat);e.burn=Math.max(e.burn,s.dmg*.75);e.burnT=3; }
    else if (t === 1) {e.frz=Math.max(e.frz,e.big?.6:1.2);fx('fx_ice',e.x,e.y,.9*range,.5);}
    else {
      // 雷の番は単体にも落雷。既存の周囲への追撃を残し、同じ命中から再帰しない。
      if(!e.dead){hurt(e,s.dmg*.55,{sub:true,src:s.stat});B.fx.push({k:'bolt',x:e.x,y:e.y-1.8,x2:e.x,y2:e.y,t:0,l:.25,sd:rnd(99)});}
      let q=null,qd=3.4*range;
      for(const z of B.en)if(z!==e&&!z.dead){const l=hyp(z.x-e.x,z.y-e.y);if(l<qd){qd=l;q=z;}}
      if(q){B.fx.push({k:'bolt',x:e.x,y:e.y,x2:q.x,y2:q.y,t:0,l:.25,sd:rnd(99)});hurt(q,d*.6,{sub:true,src:s.stat});}
    }
  }
  if (s.eater && !(b.ht > B.t)) { b.ht = B.t + 1; const x = e.x, y = e.y; for (const q of B.en) if (!q.dead && !q.big && hyp(q.x - x, q.y - y) < 2.6*range) move(q, (x - q.x) * .5, (y - q.y) * .5, q.br); B.fx.push({k: 'ring', x, y, t: 0, l: .8, col: '#5a3a8a', r: 2.6*range}); later(.8, () => { if (!B) return; B.fx.push({k: 'boom', x, y, t: 0, l: .4, r: 1.3*range}); for (const q of B.en) if (!q.dead && hyp(q.x - x, q.y - y) < 1.3*range + q.r) hurt(q, s.dmg * 2.5, {sub: true, src: s.stat}); }); }
  if (s.genesis) for (const q of B.en) if (!q.dead && hyp(q.x - e.x, q.y - e.y) < 1.8*range + q.r) { statusSource(q, 'burn', s.dmg * .4, s.stat); q.burn = Math.max(q.burn, s.dmg * .4); q.burnT = 3; q.poi = Math.min(5, q.poi + 1); statusSource(q, 'poiD', s.dmg * .1, s.stat); q.poiD = Math.max(q.poiD, s.dmg * .1); q.poiT = 5; q.slow = 2; q.slowK = .5; if (q !== e) hurt(q, d * .3, {sub: true, src: s.stat}); }
  if (s.end && !(b.et > B.t)) { b.et = B.t + .3; for (const q of B.en) if (q !== e && !q.dead && hyp(q.x - e.x, q.y - e.y) < 2.5*range + q.r) { if (!q.big) move(q, (e.x - q.x) * .5, (e.y - q.y) * .5, q.br); hurt(q, d * .5, {sub: true, src: s.stat}); } B.fx.push({k: 'ring', x: e.x, y: e.y, t: 0, l: .3, col: '#801828', r: 2.5*range}); }
  if (s.pool && !(b.pt > B.t) && B.hz.filter(h => h.mine && h.pool).length < 24) { /* 光の輪（床）: 強さは残し、重さの安全のためだけに同時24枚まで（12/27 実測の最大は14枚、月の進化は3枚） */ b.pt = B.t + .8; B.hz.push({pool: true, col: s.col, ph: rnd(1), mine: true, x: e.x, y: e.y, r: .95*range, warn: 0, t: 0, dur: 2.4, tick: 0, dmg: s.dmg * .32, src: s.stat, k: 'fire'}); }
  if(abyssActual>0)abyssCoreHit(b,e,abyssActual,abyssX,abyssY);
}
/* 属性の組み合わせ（Magickaの考え方）。敵の状態×玉の属性で、強い反応が起きる。
   凍った敵：炎でとける（濡れる）・ほかの玉で砕ける。燃えている敵＋氷：蒸気（まわりにも当たり、濡れる）。
   濡れた敵＋雷：感電（強く・電気がよくとび、少し止まる）。毒が2つ以上＋炎：引火して爆発。 */
const RX = {oilfire: ['大炎上！', '#ffb040'], melt: ['とけた！', '#9fdcff'], shatter: ['砕けた！', '#dff4ff'], steam: ['蒸気！', '#eef6ff'], shock: ['感電！', '#ffe45a'], ignite: ['引火！', '#c6ff5a']};
function react(b, e, d){
  const s = b.s,range=orbRange(s); if (e.rxT > B.t && !bon('cat')) return d; let k = null;
  if (e.oil > 0 && s.burn) { k = 'oilfire'; const R = 1.8*range; e.oil = 0; B.fx.push({k: 'boom', x: e.x, y: e.y, t: 0, l: .45, r: R}); for (const q of B.en) if (q !== e && !q.dead && hyp(q.x - e.x, q.y - e.y) < R + q.r) hurt(q, s.dmg * 1.6, {sub: true, src: s.stat}); d += s.dmg * 1.6; } else
  if (e.frz > 0 && s.burn) { k = 'melt'; d *= 1.6; e.frz = 0; e.wet = 4; }
  else if (e.frz > 0 && !s.ice && !s.freeze) { k = 'shatter'; d *= 2.5; e.frz = 0; for (let i = 0; i < 6; i++) { const a = rnd(TAU); B.fx.push({k: 'spark', x: e.x, y: e.y - .4, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, t: 0, l: .4, col: '#dff4ff'}); } }
  else if (e.burnT > 0 && (s.ice || s.freeze)) { k = 'steam'; e.burnT = 0; e.wet = 4; fx('fx_smoke', e.x, e.y - .3, 1.5*range, .6); for (const q of B.en) if (q !== e && !q.dead && hyp(q.x - e.x, q.y - e.y) < 1.7*range + q.r) { hurt(q, s.dmg * .8, {sub: true, src: s.stat}); q.wet = 4; } }
  else if (e.wet > 0 && s.chain) { k = 'shock'; d *= 1.8; e.wet = 0; e.stun = e.big ? .25 : .6; let from = e; const done = new Set([e]); for (let i = 0; i < 3; i++) { let t = null, td = 4.5*range; for (const q of B.en) if (!done.has(q) && !q.dead) { const l = hyp(q.x - from.x, q.y - from.y); if (l < td) { td = l; t = q; } } if (!t) break; done.add(t); B.fx.push({k: 'bolt', x: from.x, y: from.y, x2: t.x, y2: t.y, t: 0, l: .3, sd: rnd(99)}); hurt(t, d * .5, {sub: true, src: s.stat}); from = t; } }
  else if (e.poi >= 2 && s.burn) { k = 'ignite'; const R = (1.2 + e.poi * .25)*range, dm = s.dmg * .35 * e.poi; e.poi = 0; e.poiT = 0; B.fx.push({k: 'boom', x: e.x, y: e.y, t: 0, l: .4, r: R}); for (const q of B.en) if (q !== e && !q.dead && hyp(q.x - e.x, q.y - e.y) < R + q.r) hurt(q, dm, {sub: true, src: s.stat}); d += dm; }
  if (!k) return d; if (bon('cat')) d *= 1.5;
  e.rxT = B.t + .35; B.rx = (B.rx || 0) + 1; B.rxK = B.rxK || {}; B.rxK[k] = (B.rxK[k] || 0) + 1; se('rx', {k});
  B.fx.push({k: 'ring', x: e.x, y: e.y, t: 0, l: .35, col: RX[k][1], r: 1.3*range});
  if (B.txt.length < 40) B.txt.push({x: e.x, y: e.y - e.h * .9, t: 0, v: RX[k][0], w: 1, col: RX[k][1]});
  if (B.o.onSeen) B.o.onSeen('rx_' + k);
  return d;
}
// 覚醒コンボ: 100 / 200 / 300 / 500 / 1000 HIT。最大段階はコンボが切れるまで維持。
const CB = [100,200,300,500,1000],CB_LABEL=['覚醒！','OVERDRIVE！','限界の向こうへ！','超越！','神域！'],CB_COL=['#ffe27a','#ffb0e0','#b8e8ff','#ffad70','#fff1aa'];
const cbStage=n=>CB.reduce((stage,t,i)=>n>=t?i:stage,-1);
// Presentation only: never add to gameplay FX/TXT queues or advance combat RNG.
// A credit follows an actual projectile or miniature form, not a weapon name.
function payFeedback(kind,data,once=.12){
 if(B.state!=='play'||B.forcedWin||B.forcedRecord)return;
 const z=B.payoff||(B.payoff={counts:{},recent:[],soundAt:{}});
 z.counts[kind]=(z.counts[kind]||0)+1;
 z.recent=z.recent.filter(q=>q.at+q.life>B.t);
 const ev={...data,kind,at:B.t,life:kind==='awakening'?[.72,.84,1.02,1.18,1.36][data.stage]:.64};
 z.recent.push(ev);if(z.recent.length>12)z.recent.shift();
 if(!(z.soundAt[kind]>B.t)){z.soundAt[kind]=B.t+once;se(kind,data);}
}
function hitFeedback(o,e,actual){
 if(B.state!=='play'||B.forcedWin||o.noStats||!o.b||!(actual>0)||!Number.isFinite(actual))return;
 const b=o.b,owner=b.g4Owner||b,credit=owner.feedbackCredit||b.feedbackCredit;
 if(credit?.kind==='retaliation'&&!credit.heard){
   credit.heard=true;payFeedback('retaliation',{n:credit.n,x:e.x,y:e.y,fromX:credit.x,fromY:credit.y,img:b.s.img,amount:actual});
 }
 const n=b.feedbackWall||0;
 if(n>=3&&!b.small&&(n-(b.feedbackReported||0)>=3)){
   b.feedbackReported=n;payFeedback('rebound_hit',{n,x:e.x,y:e.y,img:b.s.img,multiplier:b.s.grow?b.k:1,amount:actual});
 }
}
function deathFeedback(e,o){
 if(B.state!=='play'||B.forcedWin||o.noStats||o.noChain||!(o.feedbackActual>0))return;
 const b=o.b,credit=b&&(b.g4Owner?.feedbackCredit||b.feedbackCredit);
 if(credit?.kind!=='cascade'||!credit.root)return;
 const root=credit.root,n=++root.kills;
 payFeedback('cascade',{n,x:e.x,y:e.y,fromX:credit.x,fromY:credit.y,img:b.s.img,origin:root.id},.075);
 // Reuse the same root if the deceased enemy starts another actual chain.
 o.feedbackRoot=root;
}

// One HIT for each real, positive direct orb/bomb impact. Secondary and
// damage-over-time pulses are rate-limited per enemy AND source; legitimate
// support sustains an existing chain without inventing a damage hit.
function combatSupport(src,points){
 C.recordSupport(B.weaponStats,src,points);
 if(B.state==='play'&&B.cb>0&&Number.isInteger(src?.growthIndex)&&points>0){
  const m=B.comboSupportAt||(B.comboSupportAt={}),idx=src.growthIndex;
  if(!(m[idx]>B.t)){m[idx]=B.t+.4;B.cbT=B.t;B.cbShow=B.t;}
 }
}
function comboDamage(e,src,o,amount){
 if(B.state!=='play'||o.noStats||!(amount>0)||!src?.key)return;
 if(!(src.key.startsWith('ball:')||src.key.startsWith('bomb:')||src.key==='other:moon'||src.key==='other:rift_prism'))return;
 const m=e.comboCredit||(e.comboCredit=new Map()),key=String(src.growthIndex??src.key);
 if(o.dot){
  if(m.get(key+':dot')>B.t)return;m.set(key+':dot',B.t+.8);
  if(m.get(key+':hit')>B.t){if(B.cb>0){B.cbT=B.t;B.cbShow=B.t;}return;}
 }
 if(m.get(key+':hit')>B.t)return;m.set(key+':hit',B.t+.16);
 B.hitN=(B.hitN||0)+1;combo();
}
// Keep record DPS independent from rounded HUD damage. A combo must span at least 1 second
// from its first to last damaging event; the idle timeout, pause and cut-ins are not included.
function recordComboActual(amount,o){
 if(B.state!=='play'||!B.cb||o.noStats||!(amount>0)||!Number.isFinite(amount))return;
 if(!B.recordCombo)B.recordCombo={start:B.t,last:B.t,damage:0};
 B.recordCombo.last=B.t;B.recordCombo.damage+=amount;
}
function finishRecordCombo(){
 const q=B.recordCombo;if(!q)return;
 const sec=q.last-q.start;
 B.recordComboDamage=Math.max(B.recordComboDamage||0,q.damage);
 if(B.cb>=2&&sec>=1)B.recordComboDps=Math.max(B.recordComboDps||0,q.damage/sec);
 B.recordCombo=null;
}
function recordEnemyDeath(e,o){
 if(B.state!=='play'||o.noStats||e.recordKillSeen)return;
 e.recordKillSeen=true;deathFeedback(e,o);
 B.recordKills=(B.recordKills||0)+1;B.recordStreak=(B.recordStreak||0)+1;
 B.recordStreakPeak=Math.max(B.recordStreakPeak||0,B.recordStreak);
}
function combo(){
  B.cb++; trCombo(); if (B.cb === 30) bombGain('combo');
  if(pact('rhythm')&&B.cb%50===0&&(B.pactCoinN||0)<4){B.pactCoinN=(B.pactCoinN||0)+1;B.coins+=5;B.txt.push({x:B.p.x,y:B.p.y-1.5,t:0,v:'契約：+5金',w:1,col:'#ffd24a'});}
  if (window.MUS) MUS.heat(B.cb); B.cbT = B.t; B.cbShow = B.t; B.cbMax = Math.max(B.cbMax,B.cb);
  const i = CB.indexOf(B.cb); if (i < 0) return;
  B.cbBig = {t:B.t,n:B.cb,stage:i}; B.awakeN = (B.awakeN || 0) + 1;
  payFeedback('awakening',{n:B.cb,stage:i,x:B.p.x,y:B.p.y},0);
  spark(B.p.x,B.p.y-.6,Math.min(36,12+i*8),CB_COL[i],5+i*2);
  if(i>=3&&B.fx.length<200){B.fx.push({k:'ring',x:B.p.x,y:B.p.y,t:0,l:.55,col:CB_COL[i],r:i===4?2.8:2.1,payoffHidden:true});}
  for(let j=0;j<=i;j++) fx('fx_star',B.p.x+(j-i/2)*.65,B.p.y-.55,1.05,.65);
}
const cbCol=n=>CB_COL[cbStage(n)]||'#fff';
function specialThresholds(){return B.P.mask?[3/4,1/2,1/4]:B.P.maskI?[1/2]:[2/3,1/3];}
function releaseApexGate(e){if(!e.apexGate)return;e.apexPassed=Math.max(e.apexPassed||0,e.apexGate.phase+1);e.apexGate=null;se('opening');fx('fx_star',e.x,e.y-e.h*.45,1.7,.5);if(B.txt.length<40)B.txt.push({x:e.x,y:e.y-e.h,t:0,v:'防壁崩壊',w:1});}
function apexGateDamage(e,d){
  if(!B.apex||B.li===0||!e.big||e.rare||e.pin||(e.boss&&!e.sp)||(!e.boss&&B.apexElite&&B.apexElite!==e))return d;
  if(e.apexGate){if(B.t<e.apexGate.until)return 0;e.apexTimeouts=(e.apexTimeouts||0)+1;releaseApexGate(e);}
  const phase=Math.max(e.spN||0,e.apexPassed||0),th=(e.boss?specialThresholds():[.5])[phase];
  if(th&&e.hp-d<e.max*th){
    const floor=e.max*th-.01;
    e.apexGate={phase,elite:!e.boss,at:B.t,until:B.t+(e.boss?16:8)};if(!e.boss)B.apexElite=e;e.apexPhases=(e.apexPhases||0)+1;e.cd=0;
    se('shield');fx('fx_dark',e.x,e.y-e.h*.45,2.1,.6);
    B.txt.push({x:e.x,y:e.y-e.h,t:0,v:'相転移・防壁',w:1,col:'#d6baff'});
    return Math.max(0,e.hp-floor);
  }
  return d;
}
function hurt(e, d, o = {}){
  if (e.dead || e.under || B.state==='phaseChange'||B.state==='mirrorFold'||B.state==='rareIntro'||(B.state==='intro'&&B.rareEntry)) return;
  if(towerNoAttack()&&!B.forcedWin)return;
  if(e.cardBeast&&e.cardShown>B.t&&!B.forcedWin)return;
  if(storyBlocked(e)){if(!e.cardShieldTell||e.cardShieldTell<=B.t){e.cardShieldTell=B.t+.5;se('armorhit');spark(e.x,e.y-.9,4,'#c8a575',3);}return;}
  if(e.big?.id==='l3_exile'&&!B.forcedWin&&e.exileRollUntil>B.t&&!o.dot){se('dodge');return;}
  if(e.big?.id==='l3_exile'&&!B.forcedWin&&e.bar>B.t&&!o.dot){if(!e.parryAt||e.parryAt<=B.t){e.parryAt=B.t+.35;se('deflect');}return;}
  const src = o.src || (o.b && o.b.s && o.b.s.stat) || (o.bomb ? C.bombStat(B.P.bombT) : C.otherStat('unattributed', 'その他・発生元不明', 'ic_bomb'));
  if(pact('venom')&&o.dot&&src.key?.startsWith('ball:'))d*=1.35;
  // 通常の玉攻撃（炎・毒を含む）にのみ、実際の命中時に威力を加える。派生・爆弾の重複強化はしない。
  if(comebackOn()&&!o.noStats&&!o.g4Derived&&!o.bomb&&src.key?.startsWith('ball:'))d*=COMEBACK.damage;
  if (e.eyeOf) { const actual=Math.max(0,Math.min(d,e.hp));if (!o.noStats) C.recordDamage(B.weaponStats, src, actual, {dot: o.dot});comboDamage(e,src,o,actual); recordComboActual(actual,o); hitFeedback(o,e,actual); e.hp -= d; e.hit = .1; if (e.hp <= 0) { e.under = true; e.reT = B.t + 8; e.hp = 0; se('crumble'); spark(e.x, e.y - .3, 10, '#ff8080', 7); const w = e.eyeOf; if (w && !w.dead) { w.eyeDn = B.t + .9; } } return; } /* 四つ眼の術師の眼: 壊すと8秒止まる */
  if (e.peace) { if (o.bomb) rareFight(e, '戦闘開始'); else return; } /* 放浪者: 最初の10秒は、こちらの攻撃（ねらった玉・爆弾）以外は当たらない */
  if (e.rare === 'maskbook' && !(e.open2 > B.t) && o.b && o.b.vx * (e.face || 1) < 0) d *= .5; /* 本の盾: 本が開いている間は、正面からの玉が半分 */
  if (e.rare === 'eyemage' && rEyes(e).filter(q => !q.under).length >= 3) d *= .75; /* 眼が3つ以上: 効きにくい */ if (e.auraT > B.t && !o.dot) d *= .5; if (e.open2 > B.t) { d *= 1.5; if (e.pun !== e.rs) { e.pun = e.rs; se('punish'); } } /* 守り役の輪・フェイントのすき */
  if (e.big && e.gim && !(e.down > B.t) && !(e.gOff > B.t)){ // ギミック（ブレイク中は効かない）
    if (gh(e, 'phase') && e.gone > B.t) return;
    if (gh(e, 'reflect') && e.bar > B.t && !o.dot) { se('deflect'); if (!(e.barTx > B.t) && B.txt.length < 40) { e.barTx = B.t + .5; B.txt.push({x: e.x, y: e.y - e.h * .8, t: 0, v: '反射', w: 1}); spark(e.x, e.y - e.h * .5, 6, '#bfe8ff', 6); } return; }
    if (gh(e, 'thorns') && o.b) { e.th = (e.th || 0) + 1; if (e.th % 5 === 4) se('tel'); /* トゲ: 次で反撃が来る */ if (e.th % 5 === 0) { se('thorn'); for (const q of [-.32, 0, .32]) shoot(e.x, e.y, toP(e) + q, 3.3); } }
    e.lastHit = B.t; }
  const fr = ((B.boss === e||B.abyss&&Number.isInteger(e.abyssIndex)) && ((e.big.shield&&(e.boss||gimActive(e))) || gh(e, 'front')) || e.shieldF) && o.b, fw = fr && (o.b.vx * (B.p.x - e.x) + o.b.vy * (B.p.y - e.y)) < 0, K = fw && e.act === null ? .55 : gh(e, 'armor') && !(e.open > B.t) ? .5 : 1; d *= K;
  if (o.b) { if (K < 1) se('armorhit'); else if (gh(e, 'armor') && e.open > B.t && e.apun !== e.open) { e.apun = e.open; se('punish'); B.txt.push({x: e.x, y: e.y - e.h - .2, t: 0, v: '鎧貫通！', w: 1}); } else if (fr && !fw && !(e.bkT > B.t)) /* 背中から当てたときだけ（前から当てて技の最中で盾が効かなかったときは出さない） */ { e.bkT = B.t + 1.2; se('backstab'); B.txt.push({x: e.x, y: e.y - e.h - .2, t: 0, v: '背後！', w: 1}); } } /* 鎧・前盾: 防がれた音と、抜いた手ごたえ */
  if(B.apex){d=apexGateDamage(e,d);if(d<=0)return;}
  if(e.big?.id==='l3_nighthunter'&&!B.forcedWin)d*=1-(e.nightArmor||0);
  if(e.big?.id==='l3_towerknight'&&e.towerBlock>0&&!B.forcedWin){const used=Math.min(d,e.towerBlock);e.towerBlock-=used;d-=used;if(used>0)se('armorhit');if(d<=0)return;}
  const moonGate=e.big?.id==='l3_storykeeper'&&!e.moonCalled&&!B.forcedWin;
  if(moonGate&&e.hp-d<=e.max/3){d=Math.max(0,e.hp-e.max/3);e.moonCalled=true;storySummon(e,['moon'],true);}
  if(d>0&&!o.noStats&&o.b?.s)virusMark(e,o.b.s,!!o.b.small);
  const actual = Math.max(0, Math.min(d, e.hp)); if (!o.noStats) C.recordDamage(B.weaponStats, src, actual, {dot: o.dot, kill: d >= e.hp && !phaseOne(e) && !exileCanRevive(e) && !nightCanRevive(e)}); comboDamage(e,src,o,actual); recordComboActual(actual,o); hitFeedback(o,e,actual); e.hp -= d; e.lhS = B.t;if(actual>0&&!o.g4Derived&&!o.noStats)g4Emit('damage',null,null,{e,d:actual,source:o.b?.s||src,raw:o}); if (B.cb > 0) B.cbD = (B.cbD || 0) + Math.min(d, e.hp + d); if (!o.dot && !(e.hitAt > B.t)) { e.hit = .07; e.hitAt = B.t + .22; } if (!o.dot) { const q = e.tx; if (q && q.t < .32 && !q.c && !o.crit && B.txt.includes(q)) { q.d += actual; q.v = Math.max(0, Math.round(q.d)); q.t = .02; q.n = (q.n || 1) + 1; } else if (B.txt.length < 40) { e.tx = {x:e.x+(o.returnHit?0:rnd(-.3,.3)),y:e.y-e.h*.7,vx:o.returnHit?0:rnd(-1.1,1.1),d:actual, t: 0, v: Math.max(0, Math.round(actual)), c: o.crit, s: o.sub, g: K < 1}; B.txt.push(e.tx); } } // 続けて当たった分は1つの数字にまとめて、出し直す
  if (gh(e, 'split') && !e.boss && !e.split && e.hp > 0 && e.hp < e.max / 2) { // 分裂: 半分を切ったら2体になる
    e.split = true; se('squish'); const h = e.hp / 2; e.hp = h; e.h *= .86; let [x, y] = [e.x + .9, e.y]; if (solid(x, y)) [x, y] = freeSpot(1.5); const c = addEnemy({big: e.big, img: e.img, clone: true}, x, y); Object.assign(c, {hp: h, max: e.max, split: true, h: e.h, born: .3}); c.sib = e; e.sib = c; /* 分かれた2体。両方たおすと成功の音 */ B.total++; fx('fx_smoke', c.x, c.y - .4, 1.4, .4); se('elite'); }
  if (B.P.scythe && !(e.big?.id==='l3_storykeeper'&&(!e.moonCalled||storyBlocked(e))) && e.hp > 0 && e.hp <= e.max * .1) { if (!o.noStats) C.recordDamage(B.weaponStats, C.otherStat('scythe', '死神の鎌', 'ar_scythe'), e.hp, {kill: !phaseOne(e)&&!exileCanRevive(e)&&!nightCanRevive(e)}); recordComboActual(e.hp,o); e.hp = 0; o = {...o, noChain:true}; B.txt.push({x: e.x, y: e.y - e.h, t: 0, v: '即時撃破！', w: 1}); } /* 死神の鎌 */
  if (e.hp <= 0) die(e, {...o, src,feedbackActual:actual});
}
/* 連鎖撃破: 1体につき一度、元の玉の属性・形の小玉を放つ。DoT、合成、
   反応、派生も発生元のキーから復元する。敵自爆・開発用撃破・爆弾は対象外。
   新規分は次のフレームへ。8件/フレーム、2体/件で連鎖の処理を分散する。 */
function queueKillChain(e,o){
  if (B.state !== 'play' || o.noStats || o.noChain || o.bomb || !o.src || e.chainQueued) return;
  const S = [...B.slots,...B.small].find(q=>q.s.stat?.key===o.src.key)?.s;
  if (!S || !S.dmg) return;
  e.chainQueued = true;const root=o.feedbackRoot||(o.feedbackActual>0?{id:(B.feedbackOrigin=(B.feedbackOrigin||0)+1),kills:1}:null); (B.killQueue ||= []).push({x:e.x,y:e.y,S,t:B.t+.07,root});
}
function killChainStep(){
  if (!B.killQueue?.length || B.state !== 'play') return;
  let budget=8;
  while(budget-- > 0 && B.killQueue.length && B.killQueue[0].t <= B.t){
    const {x,y,S,root}=B.killQueue.shift(), boost=limitOn(), targets=nearEn(x,y,(boost?3.1:2.35)*orbRange(S)).filter(q=>!q.peace && !(q.gone>B.t)).slice(0,(boost?2:1)+(pact('link')?1:0));
    if (!targets.length) continue;
    B.chainN=(B.chainN||0)+1;
    if(B.txt.length<40) B.txt.push({x,y:y-1.2,t:0,v:'連鎖撃破',w:1,col:S.col,payoffHidden:true});
    for(const q of targets){
      // 元の形を縮小して実際に飛ばす。初撃も属性付きの小玉として通常の命中処理へ。
      const a=Math.atan2(q.y-y,q.x-x), m=miniS(S),credit={kind:'cascade',root,x,y};
      strike({s:m,slot:null,x:q.x,y:q.y,vx:Math.cos(a),vy:Math.sin(a),k:boost?1.05:.85,n:0,t:0,tr:[],small:true,dv:DV_MAX,feedbackCredit:credit},q);
      const p=shard(x,y,a,.65,S,70,DV_MAX);if(p)p.feedbackCredit=credit;
      spark(x,y-.4,5,S.col,5);
    }
  }
}
// The three vessels are a single boss encounter: only the last death counts.
// Inactive shells never attack, block movement, or contribute loot.
const EXILE_MOVES=[
 ['exile_combo','exile_parry','exile_roll','exile_flint','exile_pan','exile_cursed'],
 ['exile_combo','exile_turret','exile_lance','exile_dashrush','exile_combo','exile_parry','exile_club'],
 ['exile_combo','exile_greatsword','exile_combo','exile_scythe','exile_flint','exile_lance','exile_combo','exile_turret','exile_club']
];
// 永夜の狩人：『覚醒』は自身に宿る札を一枚ずつ消費する。別の器や子分ではない。
const NIGHT_LIVES=4,NIGHT_RESTORE=[1,.54,.56,.58],NIGHT_INITIAL_HP=1.65;
function nightAwakeSetup(e){
  const stage=B.nightLife??(B.nightLife=0);
  e.nightStage=stage;e.hp*=NIGHT_INITIAL_HP*(1+stage*.08);
  e.nightArmor=stage*.06;e.spd*=1+stage*.07;e.touch=Math.round(e.touch*(1+stage*.07));
}
function nightCanRevive(e){return e.boss&&e.big?.id==='l3_nighthunter'&&(e.nightStage||0)<NIGHT_LIVES-1&&!B.forcedWin;}
// Prepare the body-only arrangement while the revival animation runs.
// Use a monotonic battle-owned phase index even when the audio is muted.
function primeRareMusicPhase(index){
  if(!B?.rareBgm||!window.MUS?.on||!window.RAREBGM)return;
  RAREBGM.prime?.(B.rareBgm,{phase:index,decodeNow:true});
}
function changeRareMusicPhase(index){
  if(!B?.rareBgm)return;B.rareBgmPhase=index;
  if(window.MUS?.on&&window.RAREBGM)RAREBGM.start?.(B.rareBgm,{phase:index,fade:.18});
}
function beginNightAwakening(e){
  const index=(e.nightStage||0)+1,from=[e.x,e.y];
  B.nightLife=index;primeRareMusicPhase(index);e.hp=0;e.dead=true;e.act=null;e.hc.clear();
  for(const q of B.en)q.dead=true;B.en=[];B.boss=null;
  clearPhaseField();B.state='phaseChange';B.st=0;B.phaseChange={night:true,from,index,face:e.face,t:0,dur:set.soft?1.0:2.85};
  B.stop=B.slowT=0;B.p.roll=null;B.p.svx=B.p.svy=0;clearInput();se('brk');hud();
}
function nightAwakeningStep(dt){
  const q=B.phaseChange;q.t+=dt;
  if(!q.card&&q.t>=q.dur*.22){q.card=true;se('reveal');}
  if(!q.burn&&q.t>=q.dur*.55){q.burn=true;se('dark');}
  if(!q.rise&&q.t>=q.dur*.78){q.rise=true;se('appear');}
  if(q.t<q.dur)return;
  clearPhaseField();
  const def=D.BOSS_RARE.find(b=>b.id==='l3_nighthunter');
  const [x,y]=nearestFloor(q.from[0],q.from[1],.46);
  const e=addEnemy({big:def,img:def.img,boss:true},x,y);
  e.hp=e.max*NIGHT_RESTORE[q.index];e.spN=1;e.pi=q.index*2;e.born=.2;e.cd=1.8;e.face=q.face;
  B.p.inv=Math.max(B.p.inv,1.4);B.state='play';B.st=.3;B.phaseChange=null;clearInput();changeRareMusicPhase(q.index);se('boss');hud();
}
function nightAwakeningDraw(q){
  const k=clamp(q.t/q.dur,0,1),[x,y]=q.from,fade=clamp(k/.18,0,1);
  // Real arena, fallen hunter at its original coordinates. The card drifts
  // above the cloak, consumes into golden ash, then the same body rises.
  shadow(x,y+.23,.64,.3);
  if(k<.78){
    const im=IMG.rare_night_defeat;if(im)rider(im,x,y,2.1,q.face,0,0,{a:1-clamp((k-.60)/.26,0,1)*.8});
  }
  const card=IMG.rare_night_arcana;
  if(card&&k>=.15&&k<.80){
    const u=clamp((k-.15)/.18,0,1),burn=clamp((k-.52)/.28,0,1),h=2.15*(.84+.16*u),w=h*card.width/card.height;
    const cy=Math.max(2.2,y-1.65-.70*u-burn*.42);
    glow('#d9af63',x,cy,.8+.42*burn,u*(1-burn*.65));
    g.save();g.translate(X(x),Y(cy));g.rotate(.16*Math.sin(Math.PI*u));g.globalAlpha=Math.min(1,u*2)*(1-burn*.88);
    g.drawImage(card,-w*T*.5,-h*T*.5,w*T,h*T);g.restore();
    if(burn>0&&IMG.fx_fire){
      const im=IMG.fx_fire;
      for(let i=0;i<5;i++){const a=(i-2)*.22,z=T*(.29+burn*.41)*(1+.16*Math.sin(q.t*17+i));g.save();g.globalAlpha=(1-burn)*u*.85;g.drawImage(im,X(x+a)-z*.5,Y(cy+.34-.95*burn-.13*Math.sin(i+q.t*9)),z,z*im.height/im.width);g.restore();}
    }
  }
  if(k>.63){
    const rise=clamp((k-.63)/.31,0,1),pose=rise<.38?'rare_night_hurt':rise<.80?'rare_night_hover':'el_l3_nighthunter',im=IMG[pose]||IMG.el_l3_nighthunter;
    if(im){glow('#d9af63',x,y-1.1,.86,Math.sin(rise*Math.PI)*.8);rider(im,x,y,2.75*(.84+.16*rise),q.face,0,0,{a:rise,up:.18*Math.sin(rise*Math.PI)});}
  }
  if(k>.36&&k<.91)sprAt(q.index+'/3',Math.round(T*.45),'#f8daa1',T*.12,X(x),Y(Math.max(1.15,y-3.65)));
}
function nightShot(e,x,y,a,v,o={}){
  const n=e.nightStage||0;
  shoot(x,y,a,v*(1+n*.07),{...o,dmg:(o.dmg||9)*(1+n*.07),r:(o.r||.13)*(1+n*.06),l:(o.l||8)*(1+n*.05)});
}
function nightZone(e,x,y,r,w,dur,dmg,type,art){
  const n=e.nightStage||0;
  zone(x,y,r*(1+n*.06),w,dur*(1+n*.05),dmg*(1+n*.07),type,art);
}
function exileCanRevive(e){return e.big?.id==='l3_exile'&&e.boss&&B.exileVessels?.index<2&&!B.forcedWin;}
function exileStage(e,index){
  e.big={...e.big,pats:[...EXILE_MOVES[index]]};e.exileStage=index;e.pi=0;
  e.spd*=[1.24,1.56,1.90][index];e.touch*=[1,1.12,1.27][index];
  if(index){e.hp=e.max=Math.round(e.max*[1,.78,.65][index]);e.spN=0;}
}
function beginExileRebirth(e){
  const v=B.exileVessels,from=[e.x,e.y],to=nearestFloor(...v.pts[v.index+1],.46);
  v.pts[v.index]=from;v.pts[v.index+1]=to;v.index++;primeRareMusicPhase(v.index);
  e.hp=0;for(const other of B.en)other.dead=true;B.en=[];B.boss=null;
  clearPhaseField();B.state='phaseChange';B.st=0;B.phaseChange={exile:true,from,to,t:0,dur:set.soft?.85:3.5};
  B.stop=B.slowT=0;B.p.roll=null;B.p.svx=B.p.svy=0;clearInput();se('brk');hud();
}
function exileRebirthStep(dt){
  const q=B.phaseChange;q.t+=dt;if(!q.left&&q.t>=q.dur*.18){q.left=true;se('vanish');}if(!q.housed&&q.t>=q.dur*.63){q.housed=true;se('appear');}if(q.t<q.dur)return;
  clearPhaseField();const def=D.BOSS_RARE.find(x=>x.id==='l3_exile'),e=addEnemy({big:def,img:def.img,boss:true},q.to[0],q.to[1]);
  exileStage(e,B.exileVessels.index);e.born=.2;e.cd=1.15;B.p.inv=Math.max(B.p.inv,.8);B.state='play';B.st=.3;B.phaseChange=null;clearInput();changeRareMusicPhase(B.exileVessels.index);se('boss');hud();
}
function exileRebirthDraw(q){
  const k=clamp(q.t/q.dur,0,1),a=clamp((k-.12)/.48,0,1),s=a*a*(3-2*a),from=q.from,to=q.to;
  const xx=from[0]+(to[0]-from[0])*s,yy=from[1]+(to[1]-from[1])*s;
  const im=IMG.rare_exile_flame;if(im&&k<.7){
    const lift=Math.sin(s*Math.PI)*1.3;glow('#ef8141',xx,yy-.7-lift,.8,.6);
    rider(im,xx,yy-.48,.86,1,0,0,{up:lift,a:1});
  }
  const frame=k<.63?['rare_exile_empty',1.65]:k<.68?['rare_exile_inbetween_ember',1.85]:k<.73?['rare_exile_inbetween_lift',2.0]:k<.78?['rare_exile_kneel',2.22]:k<.85?['rare_exile_inbetween_half',2.40]:k<.91?['rare_exile_rise',2.61]:k<.97?['rare_exile_inbetween_stand',2.66]:['rare_exile_motion_guard',2.75];
  const [pose,h]=frame;
  if(IMG[pose]){shadow(to[0],to[1]+.23,.65,.32);rider(IMG[pose],to[0],to[1],h,1,0,0);}
}
// Beasts are real damageable actors. The shield is an exact guard on damage
// before stats, combo, status procs, executions or damage multipliers.
const STORY_BEASTS=['mole','mantis','bear','wolf'];
function storyBlocked(e){return e.big?.id==='l3_storykeeper'&&!B.forcedWin&&B.en.some(q=>q.cardBeast&&!q.dead);}
function storySummon(e,keys,forceMoon=false){
  if((storyBlocked(e)||e.moonCalled)&&!forceMoon)return; // after the moon, no more beast cycles
  if(keys.includes('moon')&&B.en.some(q=>q.cardBeast==='moon'&&!q.dead))return;
  const used=[];
  for(const [i,k] of keys.entries()){
    const [x,y]=freeSpot(k==='moon'?3.3:2.7,0,k==='moon'?.50:.38,used);used.push([x,y]);
    const q=addEnemy('rush',x,y,true);
    const cfg={mole:[70,1.10,1.65],mantis:[46,1.28,1.75],bear:[100,1.12,2.05],wolf:[48,2.1,1.58],moon:[0,0,3.6]}[k];
    q.cardBeast=k;q.img=k==='moon'?'rare_story_moon':'rare_beast_'+k;q.hp=q.max=k==='moon'?Math.ceil(e.max*.68):cfg[0]*B.sc;q.spd=cfg[1]*B.asc.move;q.h=cfg[2];q.r=k==='moon'?.85:.45;q.br=k==='moon'?.50:.34;q.cd=k==='moon'?1.9:1.0+i*.32;q.born=.2;q.cardShown=B.t+.65;q.minion=true;if(k==='moon'){q.touch=0;e.act=null;e.lastHit=B.t;}
    fx(k==='moon'?'rare_story_moon':'rare_card_'+k,x,y-.6,1.1,.65);
  }
  bossHud();se('shield');
}
function stepStoryBeast(e,dt,k,d){
  if(e.cardShown>B.t)return;
  const kind=e.cardBeast,a=toP(e);
  if(kind==='moon'){
    // The lunar tide begins with a 1.5s visible forecast, then expands across
    // the entire arena. Gravity acts only during the first second of warning;
    // keep a clean half-second before impact and a full recovery afterward.
    if(e.cd<=0&&!B.rw?.some(w=>w.lunar&&!w.cancel)){
      const lead=1.5,v=5.2,maxR=Math.hypot(CO-2,RO-2)+1;
      (B.rw||=[]).push({owner:e,x:e.x,y:e.y,age:0,r:WAVE_START,previewR:WAVE_START,v,dmg:20,th:.50,maxR,lead,hit:false,live:false,lunar:true});
      e.moonPullUntil=B.t+1.0;e.cd=lead+maxR/v+1.65;
      se('warn');fx('rare_story_moon',e.x,e.y-e.h*.52,2.4,1.5);
    }
    // Non-damaging attraction respects walls, player rolls, and invulnerability.
    if(e.moonPullUntil>B.t&&d>1.7&&!B.p.roll&&B.p.inv<=0&&los(e.x,e.y,B.p.x,B.p.y)){
      const force=1.25+Math.min(.45,d*.035);move(B.p,(e.x-B.p.x)/d*force*dt,(e.y-B.p.y)/d*force*dt,.27);
    }
    return; // no generic rush/contact hit
  }else if(kind==='mantis'){
    if(e.cd<0&&!e.cardWind){e.cardWind=.65;e.cardAim=a;se('warn');}
    if(e.cardWind>0){
      e.cardWind-=dt;
      if(e.cardWind<=0){
        if(kind==='moon'){for(let i=0;i<12;i++)shoot(e.x,e.y,i*TAU/12+e.cardAim,2.9,{dmg:9,l:4.4});}
        else for(const off of [-.44,0,.44])shoot(e.x,e.y,e.cardAim+off,3.8,{dmg:10,l:4});
        e.cd=kind==='moon'?2.0:1.9;e.cardWind=0;
      }
    }else if(kind==='mantis'&&d>3)move(e,Math.cos(a)*e.spd*dt,Math.sin(a)*e.spd*dt,e.br);
  }else if(kind==='bear'||kind==='wolf'){
    if(e.cd<=0&&!e.cardCharge){e.cardCharge={t:0,a};se('warn');}
    if(e.cardCharge){const q=e.cardCharge;q.t+=dt;if(q.t>.55&&q.t<1.03)move(e,Math.cos(q.a)*(kind==='bear'?4.5:6.2)*dt,Math.sin(q.a)*(kind==='bear'?4.5:6.2)*dt,e.br);
      if(q.t>=1.03){e.cardCharge=null;e.cd=kind==='bear'?2.3:1.25;}
    }else move(e,Math.cos(a)*e.spd*k*dt,Math.sin(a)*e.spd*k*dt,e.br);
  }else move(e,Math.cos(a)*e.spd*k*dt,Math.sin(a)*e.spd*k*dt,e.br);
  e.face=Math.cos(a)<0?-1:1;if(d<e.r+.24)damage(kind==='bear'?13:kind==='wolf'?10:7,e,true);
}
function exileBow(e,dt){
  if(e.cd<=0&&!e.bowWind){e.bowWind=.43;e.bowAim=toP(e);se('warn');}
  if(e.bowWind>0){e.bowWind-=dt;if(e.bowWind<=0){for(const n of [-.13,.13])shoot(e.x,e.y,e.bowAim+n,4.9,{dmg:9,l:4,ex:{exileArrow:true,physical:true,bow:e}});e.cd=1.85;e.bowWind=0;}}
}
function phaseOne(e){return !!(B.phase2Def&&B.phaseIndex===1&&e===B.boss&&e.boss);}
function clearPhaseField(){
  // 予告中の壁／敵・残留弾・全範囲攻撃を次の形態に持ち越さない。
  for(const k of ['eb','hz','rw','warn','grw','bombs','rainbowShots','balls','q','eggs','fm','satNodes','satColors','cometTails','virusAllies','fiveBooms','fiveFlowers','fiveBlades','fiveMists','shapeReturns','mirrorContacts','killQueue','tur','gates','chants','fx','txt'])B[k]=[];B.p.reversalSource=null;B.reversalCharges?.clear();B.p.g4BarrierSource=null;B.g4Epoch=(B.g4Epoch||0)+1;B.g4Lines=[];B.g4Signs=[];B.g4Banks?.clear();if(typeof g4BioReset==='function')g4BioReset();if(typeof g4DefenseReset==='function')g4DefenseReset();if(typeof g4TerrainReset==='function')g4TerrainReset();B.g4ScienceFields=[];B.g4ResonancePoints=[];g5TwoAReset();if(typeof g5TwoBReset==='function')g5TwoBReset();if(typeof g5FourAReset==='function')g5FourAReset();if(typeof g5FourBReset==='function')g5FourBReset();
  B.spc=null;B.forbid=null;B.gate=null;B.qT=0;B.virusN=0;B.later=B.later.filter(q=>q.keep&&!q.done);
  if(B.morph){B.morph.erase=[];B.morph.phase='rest';B.morph.wait=2.5;}
  // 発射済みの玉は手元へ戻す。既に消費された爆弾・薬やHPは戻さない。
  for(const slot of [...B.slots,...B.small])if(!slot.ready){slot.ready=true;slot.reT=0;slot.cd=Math.max(.12,slot.cd||0);}
}
// Final literal ???: the reflections copy the equipped orb identity (including
// fused shape, color, secondary properties) but use hostile, bounded attacks.
// No copied permanent character traits, player invulnerability, or recursive
// ally/kill-chains. The original boss definition remains the actual last phase.
const MIRROR_COUNTS=[1,3,5];
function mirrorActive(){return B.mirrorTrial&&B.mirrorTrial.stage<3;}
function mirrorBuild(){
  return B.slots.map(({s,i})=>({i,img:s.img,col:s.col,dots:[...(s.dots||[])],els:[...(s.els||[])],form:s.form||'ball',
    burn:!!s.burn,ice:!!s.ice,freeze:!!s.freeze,poison:!!s.poison,boom:!!s.boom,split:!!s.split,chain:!!s.chain,home:!!s.home,
    rang:!!s.rang,mirror:!!s.mirror,grav:!!s.grav,accel:!!s.accel,wind:!!s.wind,seed:!!s.seed,bug:!!s.bug,vamp:!!s.vamp,
    pierce:!!s.pierce,laser:!!s.laser,barrier:!!s.barrier,echo:!!s.echoStrike,level:B.run.balls[i]?.lv||1,evo:s.evo}));
}
function mirrorSpots(n){
  const p=B.p,all=floorSpots(.36),out=[];
  const goals=n===1?[[5.5,4.5]]:n===3?[[3.5,4.5],[7.5,4.5],[5.5,7.5]]:[[2.5,4.5],[8.5,4.5],[5.5,3.5],[3.5,8.5],[7.5,8.5]];
  for(const [gx,gy] of goals){
    const valid=all.filter(([x,y])=>hyp(x-p.x,y-p.y)>3.2&&out.every(q=>hyp(x-q[0],y-q[1])>=1.65));
    const pool=valid.length?valid:all.filter(([x,y])=>hyp(x-p.x,y-p.y)>2&&out.every(q=>hyp(x-q[0],y-q[1])>=1.1));
    if(!pool.length)throw Error('鏡像の出現位置がありません');
    out.push(pool.sort((a,b)=>hyp(a[0]-gx,a[1]-gy)-hyp(b[0]-gx,b[1]-gy))[0]);
  }
  return out;
}
// The cut-in is followed by a field-space summoning shot, not a live enemy.
// These positions and the cinematic clock are deliberately outside B.en/B.t.
function mirrorOpeningBegin(){
  const p=B.p,boss=nearestFloor(5.5,3.5,.46),legal=floorSpots(.34).filter(([x,y])=>hyp(x-boss[0],y-boss[1])>=2.55&&hyp(x-p.x,y-p.y)>3.2);
  const pool=legal.length?legal:mirrorSpots(1);
  const clone=pool.slice().sort((a,b)=>hyp(a[0]-5.5,a[1]-6.5)-hyp(b[0]-5.5,b[1]-6.5))[0];
  B.mirrorTrial.opening={t:0,dur:set.soft?.64:1.60,boss,clone,cast:false,arrived:false,done:false};
}
function mirrorOpeningStep(dt){
  const q=B.mirrorTrial.opening;q.t=Math.min(q.dur,q.t+dt);const u=q.t/q.dur;
  if(!q.cast&&u>=.30){q.cast=true;se('tel');}
  if(!q.arrived&&u>=.63){q.arrived=true;se('appear');}
  if(u>=1){q.done=true;return true;}return false;
}
function mirrorOpeningDraw(q){
  const u=clamp(q.t/q.dur,0,1),[bx,by]=q.boss,[cx,cy]=q.clone,boss=IMG[B.bossKey],hero=IMG[B.hk],shard=IMG.mirror_shard;
  const bossA=clamp(u/.12,0,1)*(1-clamp((u-.76)/.24,0,1)),cloneA=clamp((u-.54)/.25,0,1);
  g.save();g.fillStyle='#171020';g.globalAlpha=.23*Math.min(1,u*9,(1-u)*7);g.fillRect(0,0,W,H);g.restore();
  // Original authored boss sprite is a visual subject only. Both figures sit
  // on their actual arena floor positions; no full-screen illustration warp.
  if(boss?.width&&bossA>0){reflect(boss,bx,by,2.75,-1,.24*bossA);rider(boss,bx,by,2.75,-1,0,0,{a:bossA,up:0});}
  if(hero?.width&&cloneA>0){const im=tint(B.hk,'rgba(108,167,218,.28)');reflect(hero,cx,cy,1.62,1,.22*cloneA);rider(im,cx,cy,1.62,1,0,0,{a:.85*cloneA,up:0});const first=B.mirrorTrial.build[0],orb=first&&IMG[first.img];if(orb?.width){const w=T*.36,h=w*orb.height/orb.width;g.save();g.globalAlpha=.92*cloneA;g.drawImage(orb,X(cx+.38)-w/2,Y(cy-1.62*.55)-h/2,w,h);g.restore();}}
  // Clay shards and small textured luminous flecks travel from the boss's
  // hand height to the exact new reflection, with staggered irregular arcs.
  // The effect is purely visual and never creates damage, hazards or bullets.
  if(shard?.width&&u>=.28&&u<=.96){
    const count=set.soft?4:12,flow=clamp((u-.28)/.50,0,1);
    for(let i=0;i<count;i++){
      const phase=clamp(flow*1.65-i*.065,0,1),a=Math.sin(phase*Math.PI)*Math.min(1,(1-u)*10);
      if(a<=0)continue;
      const x=bx+(cx-bx)*phase+Math.sin(phase*Math.PI)*Math.sin(i*2.39)*.55;
      const y=by-1.0+(cy-.78-(by-1.0))*phase+Math.sin(phase*Math.PI)*Math.cos(i*2.39)*.24;
      const z=T*(.27+(i%3)*.08);g.save();g.translate(X(x),Y(y));g.globalAlpha=a*.94;g.rotate(set.soft?i*.22:i*.68+phase*1.5);g.drawImage(shard,-z/2,-z*shard.height/shard.width/2,z,z*shard.height/shard.width);g.restore();
      warningSparkPx(X(x),Y(y),T*.43,'#d3f0ff',a*.92,i*.7);
    }
  }
  // Last sparks leave the exact boss position as the art fades; keep the
  // summoned clone fully visible and ready to become the sole live enemy.
  if(u>.76&&shard?.width){for(let i=0;i<(set.soft?3:6);i++){
    const f=clamp((u-.76)/.24,0,1),a=i*2.399,z=T*.20;
    g.save();g.globalAlpha=(1-f)*.75;g.translate(X(bx+Math.cos(a)*f*.55),Y(by-1.2+Math.sin(a)*f*.65));g.rotate(a);g.drawImage(shard,-z/2,-z*shard.height/shard.width/2,z,z*shard.height/shard.width);g.restore();
  }}
}

function mirrorStartWave(stage){
  const m=B.mirrorTrial;m.stage=stage;m.next=B.t+1.2;m.bombUsed=false;m.bombAt=B.t+8;m.history.push(stage===3?0:MIRROR_COUNTS[stage]);B.p.inv=Math.max(B.p.inv,.85);
  if(stage===3){B.morph=m.morph;B.morph.wait=2.8;if(set.mirrorFold===true||FOLD_ENABLE)B.mirrorFold={r:C.rng(C.hash(B.o.seed,'mirror-space-fold')),wait:2.8,cycle:0,committed:0,skipped:0,turns:[],orig:{},pending:null,moving:null};spawnWave();B.pT=3;B.kT=5;B.hexTrialAt=B.t+7;se('boss');return;}
  const spots=stage===0&&m.opening?[m.opening.clone]:mirrorSpots(MIRROR_COUNTS[stage]);
  for(let i=0;i<spots.length;i++){
    const [x,y]=spots[i],e=addEnemy({mirrorClone:true,index:i,stage},x,y,true);
    e.born=.2;if(!(stage===0&&m.opening?.done))fx('fx_smoke',x,y-.35,1.3,.5);
  }
}
function mirrorBeginChange(){
  const m=B.mirrorTrial,from=m.stage,next=from+1;
  B.state='phaseChange';B.st=0;B.phaseChange={mirror:true,from,next,t:0,dur:set.soft?.55:[1.25,1.45,1.65][from]};
  B.en=[];B.boss=null;clearPhaseField();B.stop=0;B.slowT=0;B.p.roll=null;B.p.svx=B.p.svy=0;clearInput();se('brk');hud();
}
function mirrorChangeStep(dt){
  const q=B.phaseChange;q.t+=dt;if(q.t<q.dur)return;
  clearPhaseField();B.state='play';B.st=.3;B.phaseChange=null;clearInput();mirrorStartWave(q.next);hud();
}
// Every cast is locked to its announced origin/ray or patch. Keep one active
// warning at a time, at most 12 hostile clone projectiles, and a walking escape
// that remains clear of current bullet trajectories and other clone bodies.
function mirrorEscape(a){
  const p=B.p,spd=B.P.spd*(p.slow>0?.6:1),limit=spd*a.warn*.80,bul=B.eb.filter(b=>!b.dead&&Number.isFinite(b.vx)&&Number.isFinite(b.vy));
  return floorSpots(.28).some(([x,y])=>{
    const d=hyp(x-p.x,y-p.y);if(d>limit||B.en.some(e=>!e.dead&&hyp(x-e.x,y-e.y)<e.r+.36)||B.hz.some(h=>!h.mine&&!h.dead&&hyp(x-h.x,y-h.y)<h.r+.33))return false;
    if((a.area||a.secondary)&&hyp(x-a.tx,y-a.ty)<a.r+.34||!a.area&&a.rays.some(r=>segD(x,y,a.x,a.y,r.x,r.y)<.42))return false;
    if(bul.some(b=>segD(x,y,b.x,b.y,b.x+b.vx*a.warn,b.y+b.vy*a.warn)<b.r+.33))return false;
    const n=Math.ceil(d/.18);for(let j=1;j<n;j++){const u=j/n,xx=p.x+(x-p.x)*u,yy=p.y+(y-p.y)*u,t=d*u/Math.max(.1,spd);if(!bodyClear(xx,yy,.28)||bul.some(b=>hyp(xx-b.x-b.vx*t,yy-b.y-b.vy*t)<b.r+.33))return false;}
    return true;
  });
}
function mirrorAttackPlan(e,s){
  const p=B.p,form=s.form,angle=toP(e),ray=['beam','bolt','chain'].includes(form),area=['aura','quake','egg','virus','bomb'].includes(form)||s.barrier&&!s.laser,secondary=!area&&(s.boom||s.poison||s.burn||s.grav)&&hyp(p.x-e.x,p.y-e.y)>2.5;
  const warn=ray?1.12:area?1.15:1.0,reach=ray?7.5:form==='wave'?7:5.5;
  const offsets=ray?[0]:form==='wave'?[-.33,0,.33]:form==='sat'?[-.45,0,.45]:s.split||s.chain||s.echo||s.seed||s.bug?[-.22,.22]:[0];
  const lens=offsets.map(d=>{const a=angle+d,L=Math.min(reach,quakeWall(e.x,e.y,a,reach));return {a,len:L,x:e.x+Math.cos(a)*L,y:e.y+Math.sin(a)*L};}).filter(r=>r.len>.4);
  const self=form==='aura',tx=self?e.x:p.x,ty=self?e.y:p.y,r=self?1.45:form==='quake'||form==='bomb'?1.35:secondary?.78:1.08;
  return {s,form,ray,area,secondary,warn,t:0,x:e.x,y:e.y,tx,ty,r,rays:lens};
}
function mirrorFire(e,a){
  const s=a.s,m=B.mirrorTrial,cap=Math.max(0,12-B.eb.filter(b=>b.mirrorShot&&!b.dead).length),dmg=a.ray?6:a.area?5:5;
  const stat={form:a.form,slot:s.i,els:[...s.els],img:s.img,phase:m.stage};m.casts.push(stat);if(m.casts.length>300)m.casts.shift();
  if(a.area||a.secondary){
    if(solid(a.tx,a.ty))return;
    // Logical patch is the actual announced footprint; art is a clay orb/texture.
    const k=s.burn?'fire':s.poison?'poison':s.ice?'ice':'dark';
    B.hz.push({x:a.tx,y:a.ty,r:a.r,t:.01,warn:0,dur:.22,dmg,k,mirrorCloneHit:true,art:{kind:'mirrorClone',img:s.img,col:s.col,form:a.form}});if(a.area)return;
  }
  if(a.ray){
    e.mirrorFlash={...a,until:B.t+.21};
    for(const z of a.rays)if(segD(B.p.x,B.p.y,a.x,a.y,z.x,z.y)<.31&&!solid(B.p.x,B.p.y)){const hp=B.hp;damage(dmg,{x:a.x,y:a.y,vx:Math.cos(z.a),vy:Math.sin(z.a)});if(s.ice&&B.hp<hp)B.p.slow=Math.max(B.p.slow||0,.4);break;}
    return;
  }
  for(const z of a.rays.slice(0,cap)){
    const v=s.accel?4.1:a.form==='tornado'?2.6:3.4;
    shoot(a.x,a.y,z.a,v,{dmg,r:.14,slow:s.ice||s.freeze||s.grav?1:0,home:s.home?.4:0,wv:a.form==='tornado'?.18:a.form==='wave'?.08:0,l:Math.min(2.6,z.len/Math.max(.1,v)+.15),ex:{mirrorShot:true,mirrorImg:s.img,mirrorCol:s.col,mirrorForm:a.form,mirrorEls:s.els,bn:0,ret:s.rang?1.0:0}});
  }
}
function mirrorCloneStep(e,dt,k,d){
  const m=B.mirrorTrial,p=B.p;
  if(e.mirrorTell){const a=e.mirrorTell;a.t+=dt;
    if(hyp(e.x-a.x,e.y-a.y)>.4||!bodyClear(a.x,a.y,.3)){e.mirrorTell=null;e.cd=.6;return;}
    if(a.t>=a.warn){mirrorFire(e,a);e.mirrorTell=null;e.cd=2.45+e.mirrorIndex*.12;m.next=B.t+(B.hard?.8:1.05);}return;
  }
  // Every clone cycles the same copied loadout, with different initial slot
  // offsets; global gate staggers cast starts instead of firing 5 at once.
  if(e.cd<=0&&B.t>=m.next&&!B.en.some(q=>!q.dead&&q.mirrorTell)&&B.eb.filter(b=>b.mirrorShot&&!b.dead).length<10&&e.born>.65&&d<9&&los(e.x,e.y,p.x,p.y)){
    const bomb=m.bomb&&!m.bombUsed&&B.t>=m.bombAt,s=bomb?m.bomb:m.build[e.mirrorSlot%m.build.length],a=s&&mirrorAttackPlan(e,s);
    if(a&&(a.area||a.rays.length)&&mirrorEscape(a)){if(bomb)m.bombUsed=true;else e.mirrorSlot++;e.mirrorTell=a;m.next=B.t+a.warn+.2;se('tel');return;}
    e.cd=.35;
  }
  let mx=0,my=0;if(d>4.4||!los(e.x,e.y,p.x,p.y)){const v=step(B.flow,e.x,e.y)||[0,0];[mx,my]=v;}else if(d<2.4){mx=-(p.x-e.x)/(d||1);my=-(p.y-e.y)/(d||1);}else{const a=toP(e)+(e.mirrorIndex%2?1:-1)*Math.PI/2;mx=Math.cos(a)*.35;my=Math.sin(a)*.35;}
  for(const q of B.en){if(q===e||q.dead)continue;const x=e.x-q.x,y=e.y-q.y,l=hyp(x,y);if(l<1.2&&l>.001){mx+=x/l*.7;my+=y/l*.7;}}
  const speed=e.spd*k*(B.en.some(q=>q.mirrorTell&&!q.dead)?.62:1);move(e,mx*speed*dt,my*speed*dt,e.br);look(e,mx,dt);
  if(d<e.r+.22&&e.born>.7)damage(3,e,true);
}
// Clay relief is a visual pass only. The original bar dimensions and fill
// fractions are unchanged; no hit area, HP, guard timing or attack geometry changes.
function clayWorldGauge(x,y,w,h,fill,col,bg='#2b1a12',edge=2){
  if(w<=0||h<=0)return;
  g.save();
  const rounded=(bx,by,bw,bh)=>{if(bw<=0||bh<=0)return;g.beginPath();g.roundRect(bx,by,bw,bh,Math.min(bw,bh)*.43);g.fill();};
  g.fillStyle=bg;rounded(x-edge,y-edge,w+edge*2,h+edge*2);
  const f=clamp(fill,0,1),fw=w*f;
  if(fw>0){const v=g.createLinearGradient(0,y,0,y+h);v.addColorStop(0,'#fff3d7');v.addColorStop(.32,col);v.addColorStop(.79,col);v.addColorStop(1,'#9a5949');g.fillStyle=v;rounded(x,y,fw,h);}
  g.restore();
}
function mirrorCloneDraw(e){
  const im=IMG[e.img];if(!im?.width)return;
  // Same player sprite, cooler translucent reflection + the exact held orb image.
  const ghost=tint(e.img,'rgba(108,167,218,.28)'),pop=Math.min(1,e.born/.2);
  rider(ghost,e.x,e.y,e.h*pop,e.face,e.lean,e.t,{a:.85,up:0});
  const s=e.mirrorTell?.s||B.mirrorTrial.build[e.mirrorSlot%B.mirrorTrial.build.length];const orb=s&&IMG[s.img];
  if(orb?.width){const w=T*.36,h=w*orb.height/orb.width;g.save();g.globalAlpha=.92;g.drawImage(orb,X(e.x+e.face*.38)-w/2,Y(e.y-e.h*.55)-h/2,w,h);g.restore();}
  const a=e.mirrorTell;if(a){
    if(a.area||a.secondary)warningPatch(a.tx,a.ty,a.r,a.s.col,.86,false,'crack');
    if(!a.area)for(const r of a.rays)warningRay(a.x,a.y,r.x,r.y,a.s.col,.18,.88);
  }
  if(e.mirrorFlash?.until>B.t){const a=e.mirrorFlash;for(const r of a.rays)shLine(a.form==='bolt'?'fx_bolt_sheet':'fx_ebeam_sheet',2,a.s.col,a.x,a.y,r.x,r.y,.24,.9,1);}
  if(e.hp<e.max){const w=T*.75,x=X(e.x)-w/2,y=Y(e.y-e.h+.08);clayWorldGauge(x,y,w,3,e.hp/e.max,'#b9dbeb','#362840',1);}
}
function mirrorChangeDraw(q){
  const u=clamp(q.t/q.dur,0,1),cx=W/2,cy=H*.43,m=B.mirrorTrial,im=IMG[B.hk],boss=IMG[B.bossKey],shard=IMG.mirror_shard;
  g.save();g.fillStyle='#100d25';g.globalAlpha=.78*Math.min(1,u*7,(1-u)*8);g.fillRect(0,0,W,H);
  const fade=Math.min(1,u*6,(1-u)*6),from=MIRROR_COUNTS[q.from],to=MIRROR_COUNTS[q.next]||1;
  if(shard?.width){for(let i=0;i<(set.soft?6:14);i++){
    const a=i*2.399+q.from*.61,spread=q.next===3?(1-u)*W*.62:Math.sin(Math.PI*u)*W*(.19+q.from*.07),z=Math.min(W,H)*(.035+(i%3)*.013);
    g.save();g.globalAlpha=fade*.82;g.translate(cx+Math.cos(a)*spread,cy+Math.sin(a)*spread*.8);g.rotate(a+(set.soft?0:u*1.7));g.drawImage(shard,-z/2,-z*shard.height/shard.width/2,z,z*shard.height/shard.width);g.restore();
  }}
  const paint=(n,alpha,asset,spread)=>{if(!asset?.width)return;const h=Math.min(H*.26,W*(n===5?.19:n===3?.25:.48)),w=h*asset.width/asset.height;
    for(let i=0;i<n;i++){const x=cx+(i-(n-1)/2)*spread,y=cy+(n>1?(i%2)*H*.045:0);g.save();g.translate(x,y);if(asset===im&&i%2)g.scale(-1,1);g.globalAlpha=alpha;g.drawImage(asset,-w/2,-h/2,w,h);g.restore();}};
  const f=clamp((u-.35)/.45,0,1);paint(from,fade*(1-f)*.78,im,W*(from===5?.19:from===3?.28:.13));paint(to,fade*f,q.next===3?boss:im,W*(q.next===2?.19:.28)*(.82+f*.18));g.restore();
}

function beginSecondPhase(e){
  B.state='phaseChange';B.st=0;B.phaseChange={x:e.x,y:e.y,img:e.img,t:0};e.hp=0;
  for(const q of B.en)q.dead=true;B.en=[];B.boss=null;clearPhaseField();B.stop=0;B.slowT=0;B.p.roll=null;B.p.svx=B.p.svy=0;
  se('brk');hud();
}
function phaseChangeStep(dt){
  if(B.phaseChange.mirror)return mirrorChangeStep(dt);
  if(B.phaseChange.exile)return exileRebirthStep(dt);
  if(B.phaseChange.night)return nightAwakeningStep(dt);
  const q=B.phaseChange;q.t+=dt;
  if(q.t<1.7)return;
  clearPhaseField();B.phaseIndex=2;
  let [x,y]=nearestFloor(q.x,q.y,.46);if(hyp(x-B.p.x,y-B.p.y)<2.8)[x,y]=freeSpot(3,0,.46);
  const e=addEnemy({big:B.phase2Def,img:B.phase2Def.img,boss:true,phase2:true},x,y);e.born=0;e.cd=Math.max(1.6,e.cd);B.p.inv=Math.max(B.p.inv,1.25);
  B.pT=3;B.kT=5;B.state='play';B.st=1;B.phaseChange=null;se('boss');hud();
}
function die(e, o){ if (e.dead || B.state==='phaseChange') return;if(e.mirrorClone){recordEnemyDeath(e,o);if(!o.g4Derived&&!o.noStats)g4Emit('kill',null,null,{e,x:e.x,y:e.y,source:o.b?.s||o.src,raw:o});virusRevive(e,o);queueKillChain(e,o);if(e.frz>0)ykFreeze(e);knSpore(e);e.dead=true;e.hp=0;e.hc.clear();B.mirrorTrial.killed++;se('crumble');fx('fx_smoke',e.x,e.y-.35,1.3,.45);if(!B.en.some(q=>q.mirrorClone&&!q.dead))mirrorBeginChange();else hud();return;}if(exileCanRevive(e)){beginExileRebirth(e);return;}if(nightCanRevive(e)){beginNightAwakening(e);return;}if(phaseOne(e)){beginSecondPhase(e);return;}
  if(e.big?.rareBoss){const img={l3_exile:'rare_exile_empty',l3_storykeeper:'rare_story_motion_down',l3_nighthunter:'rare_night_defeat',l3_towerknight:'rare_tower_collapse'}[e.big.id];if(IMG[img])B.rareDeath={img,x:e.x,y:e.y,h:e.h*(e.big.id==='l3_exile'?.6:.78),face:e.face,at:B.t};}
  recordEnemyDeath(e,o);if(!o.g4Derived&&!o.noStats)g4Emit('kill',null,null,{e,x:e.x,y:e.y,source:o.b?.s||o.src,raw:o}); virusRevive(e,o); queueKillChain(e,o); if(!e.riftMob)bombGain('kill'); if (e.frz > 0) ykFreeze(e); knSpore(e);
  e.dead = true;if(B.abyss&&Number.isInteger(e.abyssIndex)){B.abyssDefeated++;B.abyssAttackAt=Math.max(B.abyssAttackAt||0,B.t+.6);B.abyssFissureAt=Math.min(B.abyssFissureAt||B.t+3,B.t+3);}
  if(e.riftMob){if(B.riftSwarm)B.riftSwarm.killed++;}else B.kills++; se('kill'); if (e.rare) { B.rareWin = e.rare; for (const q of B.en) if (q.eyeOf === e) q.dead = true; B.txt.push({x: e.x, y: e.y - e.h - .3, t: 0, v: '禁呪を、しのいだ', w: 1}); glare('#fff2c0', .6, .5); } if (e.rage || (e.sib && e.sib.dead)) { se('confirm'); B.txt.push({x: e.x, y: e.y - (e.h || 1) - .2, t: 0, v: e.rage ? '鎮圧！' : '分裂撃破！', w: 1}); } /* 怒り・分裂の成功 */ if (!e.riftMob && B.P.fang && B.kills % 5 === 0 && B.hp < B.P.maxHp) { B.hp = Math.min(B.P.maxHp, B.hp + 2); fx('fx_heal', B.p.x, B.p.y - .6, .7, .4); hud(); } /* 狩人の牙 */ if (!e.riftMob && bon('soul') && B.hp < B.P.maxHp) { B.hp = Math.min(B.P.maxHp, B.hp + 3); hud(); } if (B.P.leech && !e.minion && B.hp > 0 && B.hp < B.P.maxHp) { let healed=0;for(const [rate,cap,key] of [[B.P.bloodLeech,B.P.bloodLeechCap,'curseBloodHeal'],[B.P.hungerLeech,B.P.hungerLeechCap,'curseHungerHeal']]){const h=Math.min(B.P.maxHp-B.hp,rate||0,Math.max(0,(cap||0)-(B[key]||0)));if(h>0){B.hp+=h;B[key]=(B[key]||0)+h;healed+=h;}}if(healed)fx('fx_heal', B.p.x, B.p.y - .6, .7, .4); } if (o.bomb&&!e.riftMob) B.bombK++; e.hc.clear();
  fx('fx_smoke', e.x, e.y - .3, e.big ? 1.6 : 1.3, .5); for (let i = 0; i < (set.soft ? 3 : e.big ? 8 : 7); i++) B.fx.push({k: 'star', x: e.x, y: e.y - .5, vx: rnd(-3.4, 3.4), vy: rnd(-4.4, 0), t: 0, l: rnd(.5, .9), s: rnd(.22, .44)});
  if (e.pin) { se('pop'); burstTo(e.x, e.y, 5, .9); B.pinN = (B.pinN || 0) + 1; spark(e.x, e.y - .3, 14, '#ffe27a', 8); }
  if (e.loot) { B.coins += e.loot * 2; B.txt.push({x: e.x, y: e.y - 1.4, t: 0, v: `奪還！ +${e.loot * 2}金`, w: 1, col: '#ffd24a'}); for (let i = 0; i < 5; i++) B.fx.push({k: 'coin', x: e.x, y: e.y - .3, vx: rnd(-2, 2), vy: -3, t: 0, l: .8, s: .36}); if (e.held) { e.held.hold = null; e.held.ret = true; } }
  if (e.held) { e.held.hold = null; e.held.ret = true; e.held = null; }
  if (!e.minion) { const n = ((e.big ? 0 : 1 + (battleRandom() < .5 ? 1 : 0)) + (B.P.swarmG && !e.big ? 1 : 0)) * (pw('gold') ? 3 : 1); B.coins += n; for (let i = 0; i < n; i++) B.fx.push({k: 'coin', x: e.x, y: e.y - .3, vx: rnd(-1, 1), vy: -2.5, t: 0, l: .7, s: .34}); }
  if (e.spread) for (const q of B.en) if (!q.dead && hyp(q.x - e.x, q.y - e.y) < 2.6*(e.spreadRange||1)) { q.poi = Math.min(5, q.poi + 3); statusSource(q, 'poiD', e.poiD, e.poiDSrc); q.poiD = Math.max(q.poiD, e.poiD); q.poiT = 5; q.spread = true;q.spreadRange=Math.max(q.spreadRange||1,e.spreadRange||1); }

  if (e.role === 'split' && !e.child) { for (let i = 0; i < 2; i++){ const a = rnd(TAU), nx = e.x + Math.cos(a) * .5, ny = e.y + Math.sin(a) * .5; const c = addEnemy('x:' + e.xq.id, solid(nx, ny) ? e.x : nx, solid(nx, ny) ? e.y : ny, 'child'); c.born = .2; B.total++; } } // 分裂: 小さい2体になる
  if (e.k === 'rush' && e.d.pat === 'boom') B.hz.push({x: e.x, y: e.y, r: 1.25, warn: .7, t: 0, dur: .18, dmg: 10, k: 'fire'});
  B.fx.push({k: 'ring', x: e.x, y: e.y, t: 0, l: .28, col: '#fff3c8', r: e.big ? 2.4 : .95}); spark(e.x, e.y - .5, e.big ? 30 : 9, '#ffe27a', e.big ? 11 : 7); if (!e.big && !set.soft && !(B.hs > B.t)) { B.stop = .03; B.hs = B.t + .25; }
  if (!e.big && !e.minion && B.kind === 'battle' && B.wave >= B.waves.length && !B.warn.length && B.en.every(q => q.dead)) { if (!set.soft) B.slowT = .28; spark(e.x, e.y - .5, 16, '#fff', 10); }
  const rest = e.big && B.en.find(q => q !== e && !q.dead && q.big);
  if(e.big&&!rest&&B.riftSwarm)riftSwarmCancel();
  if (e.big && !rest) for (const q of B.en) if (q.pin && !q.dead) q.dead = true; /* ボスが倒れたら、くす玉も消える */
  if (rest) { B.boss = rest; fx('fx_smoke', e.x, e.y - .5, 2, .5); spark(e.x, e.y - .5, 24, '#ffe27a', 9); B.shake = .4; bossHud(); }
  else if (e.big){ // 大物は、ゆっくり光ってから大きく弾ける
    const x = e.x, y = e.y, h = e.h; B.fx.push({k: 'corpse', x, y, t: 0, l: .34, img: e.img, h, face: e.face}); if (!set.soft) B.slowT = e.boss ? .85 : .5; B.later = [];
    for (let i = 0; i < (e.boss ? 5 : 3); i++) later(.05 + i * .055, () => { const a = x + rnd(-.8, .8), b = y - rnd(0, h * .7); fx('fx_smoke', a, b, 1.1, .35); spark(a, b, 8, '#ffd24a', 7); });
    later(.34, () => { glare('#fff6d8', e.boss ? .75 : .5, .4); B.shake = e.boss ? .9 : .6; B.fx.push({k: 'boom', x, y: y - .4, t: 0, l: .55, r: e.boss ? 3.4 : 2.4}, {k: 'ring', x, y, t: 0, l: .5, col: '#ffe27a', r: e.boss ? 5 : 3.4}); fx('fx_smoke', x, y - .5, e.boss ? 4 : 2.8, .7); spark(x, y - .5, 40, '#fff2a0', 14); for (let i = 0; i < (set.soft ? 8 : e.boss ? 34 : 18); i++) B.fx.push({k: 'star', x, y: y - .7, vx: rnd(-6, 6), vy: rnd(-7, .5), t: 0, l: rnd(.7, 1.3), s: rnd(.25, .6)}); for (let i = 0; i < (e.boss ? 10 : 6); i++) B.fx.push({k: 'coin', x, y: y - .5, vx: rnd(-4, 4), vy: rnd(-6, -2), t: 0, l: 1, s: .4}); });
    B.shake = .5; B.stop = set.soft ? 0 : .1; B.eb = []; B.hz = B.hz.filter(h => h.mine); for (const q of B.en) if (q !== e && !q.dead&&!q.riftMob) { q.dead = true; fx('fx_smoke', q.x, q.y, 1, .5); } B.warn = []; }
}

// ---------- 爆弾 ----------
function bomb(){ if (!B || towerNoAttack() || B.state !== 'play' || (!B.labUnlimitedBombs&&B.bombs_left <= 0) || paused) return;
  if(B.labUnlimitedBombs&&B.bombs.length>=12)return;
  const cost=B.P.hexBomb||0;if(cost>0&&B.hp<=cost)return;
  if(cost){B.hp=Math.min(B.P.maxHp,B.hp-cost);B.txt.push({x:B.p.x,y:B.p.y-1.2,t:0,v:cost>0?'-'+cost:'+'+(-cost),me:cost>0?1:0,w:cost<0?1:0});}
  if(B.P.echo){const lost=Math.min(3,Math.max(0,B.hp-1));B.hp-=lost;if(lost)B.txt.push({x:B.p.x,y:B.p.y-1.2,t:0,v:'-'+lost,me:1});}
  if(!B.labUnlimitedBombs)B.bombs_left--; B.statBombs = (B.statBombs || 0) + 1; C.recordDamage(B.weaponStats, C.bombStat(B.P.bombT), 0, {shot: true}); se('place'); B.bombs.push({x: B.p.x, y: B.p.y, t: 0, type:B.P.bombT||null}); if (!B.P.echo) blank(); hud(); }
/* 置いた瞬間に、画面の敵の弾をぜんぶ消す（Enter the Gungeon の Blank）。0.5秒だけ当たらない */
function blank(){ const p = B.p; let n = 0; for (const q of B.eb) if (!q.dead) { q.dead = true; n++; if (n < 30) B.fx.push({k: 'pop', x: q.x, y: q.y, t: 0, l: .18, r: .3, col: '#cfe9ff'}); } B.fx.push({k: 'ring', x: p.x, y: p.y, t: 0, l: .45, col: '#cfe9ff', r: 9}); p.inv = Math.max(p.inv || 0, .5); B.blanked = (B.blanked || 0) + n; glare('#e8f4ff', .35, .25); if (n) se('blank'); }
/* 鏡の盾: 5秒ごとに、いちばん近い敵の弾を、玉にして敵へはね返す */
function mirrorShield(){ const p = B.p; let q = null, qd = 3; for (const b of B.eb) if (!b.dead) { const l = hyp(b.x - p.x, b.y - p.y); if (l < qd) { qd = l; q = b; } } if (!q) return; B.msT = 0; q.dead = true; let t = null, td = 99; for (const e of B.en) if (!e.dead) { const l = hyp(e.x - q.x, e.y - q.y); if (l < td) { td = l; t = e; } } const s = B.slots[0] ? B.slots[0].s : null; if (s && t) shard(q.x, q.y, Math.atan2(t.y - q.y, t.x - q.x), 1.6, s); B.fx.push({k: 'ring', x: q.x, y: q.y, t: 0, l: .3, col: '#e8f4ff', r: .8}); B.msK = (B.msK || 0) + 1; }
/* レジェンドのメテオ。全域を3×5区画に分け、順に各区画へ落とす。
   近くの敵を狙う初期爆弾「流星」とは別。軌道は絵、ダメージは着弾点の円で管理する。 */
function meteorLegendRain(){
  const me = B, cols = 3, rows = 5, N = cols * rows, count = 40, interval = .2, flight = .32,
    cw = (CO - 2) / cols, ch = (RO - 2) / rows, first = Math.floor(rnd(N)), R = 1.35 * (B.P.brad || 1),
    dmg = 26 * B.P.bpow * (1 + .1 * B.row);
  for (let i = 0; i < count; i++) later(.04 + i * interval, () => {
    if (B !== me || B.state !== 'play') return;
    const cell = (first + i * 7) % N, cx = cell % cols, cy = Math.floor(cell / cols), x0 = 1 + cx * cw, y0 = 1 + cy * ch;
    const ts = B.en.filter(e => !e.dead && !e.under && !(e.gone > B.t) && e.x >= x0 && e.x < x0 + cw && e.y >= y0 && e.y < y0 + ch);
    const q = ts.length ? ts[Math.floor(rnd(ts.length))] : null,
      x = q ? clamp(q.x, 1.15, CO - 1.15) : x0 + cw * rnd(.18, .82),
      y = q ? clamp(q.y, 1.15, RO - 1.15) : y0 + ch * rnd(.18, .82);
    B.fx.push({k: 'meteorFall', x, y, t: 0, l: flight, r: R});
    later(flight, () => {
      if (B !== me || B.state !== 'play') return;
      B.fx.push({k: 'meteorImpact', x, y, t: 0, l: .42, r: R});
      B.meteorN = (B.meteorN || 0) + 1;
      B.shake = Math.max(B.shake || 0, .10); if (i % 3 === 0) se('bomb'); /* 5連/秒でも同時発音を抑える */
      for (const e of B.en) if (!e.dead && hyp(e.x - x, e.y - y) < R + e.r) hurt(e, dmg, {bomb: true, sub: true});
      for (const q of B.eb) if (!q.dead && hyp(q.x - x, q.y - y) < R + q.r) q.dead = true;
    });
  });
}
const ionHoleRadius=()=>6*(B.P.brad||1);
function ionHolePull(b,dt){if(!B.P.ionPower||b.dead)return false;let h=null,d=Infinity;for(const q of B.bombs)if(!q.dead&&q.type==='hole'){const r=hyp(q.x-b.x,q.y-b.y);if(r<ionHoleRadius()&&r<d){h=q;d=r;}}if(!h)return false;const v=Math.min(d,(12+Math.max(0,ionHoleRadius()-d)*2.5)*dt);if(d<.34+v){b.dead=true;B.ionAbsorbed=(B.ionAbsorbed||0)+1;if(B.fx.length<220)B.fx.push({k:'pop',x:h.x,y:h.y,t:0,l:.15,r:.3,col:'#a48de7'});}else{b.x+=(h.x-b.x)/d*v;b.y+=(h.y-b.y)/d*v;}return true;}
// Seven actual short-lived light projectiles, separate from the ordinary blast.
// A light is consumed by exactly one hit (or the wall/expiry); no hidden global damage.
const RAINBOW_LIGHTS=['#f46870','#ffa451','#ffe27b','#84df94','#6dd9de','#7ea3ff','#c49aef'];
function rainbowFlash(b){
 const B0=B, range=7*(B.P.brad||1), candidates=B.en.filter(e=>!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t)&&hyp(e.x-b.x,e.y-b.y)<range+e.r).sort((a,c)=>hyp(a.x-b.x,a.y-b.y)-hyp(c.x-b.x,c.y-b.y));
 const list=B.rainbowShots||(B.rainbowShots=[]);
 for(let i=0;i<7;i++){
   const q=candidates.length?candidates[i%candidates.length]:null,a=q?Math.atan2(q.y-b.y,q.x-b.x)+(i-3)*.30:(B.aim||0)+i*TAU/7;
   list.push({x:b.x,y:b.y,a,col:RAINBOW_LIGHTS[i],target:q,wait:i*.022,t:0,life:1.25,range,dmg:12*B.P.bpow*(1+.1*B.row),src:C.bombStat('rainbow_flash')});
 }
 B0.rainbowLightN=(B0.rainbowLightN||0)+7;
}
function rainbowFlashStep(dt){
 if(!B.rainbowShots?.length)return;
 const live=e=>e&&!e.dead&&!e.under&&!e.peace&&!(e.gone>B.t);
 for(const q of B.rainbowShots){
  if(B.state!=='play')break;
  if(q.dead||(q.wait-=dt)>0)continue;
  q.t+=dt;if(q.t>q.life){q.dead=true;continue;}
  if(!live(q.target))q.target=B.en.filter(e=>live(e)&&hyp(e.x-q.x,e.y-q.y)<q.range).sort((a,b)=>hyp(a.x-q.x,a.y-q.y)-hyp(b.x-q.x,b.y-q.y))[0];
  if(q.target){const want=Math.atan2(q.target.y-q.y,q.target.x-q.x),da=Math.atan2(Math.sin(want-q.a),Math.cos(want-q.a));q.a+=clamp(da,-dt*7,dt*7);}
  const d=10*dt, steps=Math.max(1,Math.ceil(d/.16));
  for(let i=0;i<steps&&!q.dead;i++){
    q.x+=Math.cos(q.a)*d/steps;q.y+=Math.sin(q.a)*d/steps;
    if(solid(q.x,q.y)){q.dead=true;break;}
    const e=B.en.find(e=>live(e)&&hyp(e.x-q.x,e.y-q.y)<(e.r||.4)+.14);
    if(e){q.dead=true;hurt(e,q.dmg,{bomb:true,sub:true,src:q.src});B.rainbowLightHits=(B.rainbowLightHits||0)+1;spark(q.x,q.y-.3,set.soft?2:5,q.col,5);}
  }
 }
 if(B.state==='play')B.rainbowShots=B.rainbowShots.filter(q=>!q.dead);
}
function rainbowFlashDraw(){
 for(const q of B.rainbowShots||[])if(!q.dead&&q.wait<=0){
  const a=q.a,x=X(q.x),y=Y(q.y-.28),soft=set.soft;
  shDraw('fx_comet_trail',0,q.col,x-T*.27*Math.cos(a),y-T*.27*Math.sin(a),T*1.35,.5,.5,a,soft?.50:.78,.62);
  shDraw('fx_clay_spark',0,q.col,x,y,T*.65,.5,.5,a,soft?.85:1,.90);
  shDraw('fx_clay_spark',0,'#fff4df',x,y,T*.23,.5,.5,a,soft?.55:.78,.90);
 }
}
function explode(b){
  const T_ = Object.hasOwn(b,'type')?b.type:B.P.bombT, src=b.item==='barrel'?C.otherStat('barrel','火薬だる',D.ITEMS.barrel.img):C.bombStat(T_); if (T_ === 'flower') { b.dead = true; se('heal'); const h = Math.min(B.P.maxHp - B.hp, 15); B.hp += Math.max(0, h); fx('fx_heal', B.p.x, B.p.y - .6, 1.4, .6); B.fx.push({k: 'ring', x: b.x, y: b.y, t: 0, l: .5, col: '#ffb0d0', r: 2}); hud(); return; } // 癒しの花: 爆発のかわりに回復
  if (T_ === 'hole' && !b.pulled) { b.pulled = true; b.t = .4;if(B.P.ionPower)b.holeDelay=1.4; for (const e of B.en) if (!e.dead && !e.big && hyp(e.x - b.x, e.y - b.y) < 4) move(e, (b.x - e.x) * .7, (b.y - e.y) * .7, e.br); B.fx.push({k: 'ring', x: b.x, y: b.y, t: 0, l: .6, col: '#7a40c0', r: 4}); return; } // ブラックホール: 吸いこんでから爆発
  if (T_ === 'firework' && !b.fw) { b.fw = 1; for (let i = 1; i <= 4; i++) later(i * .3, () => { if (!B) return; const x = b.x + rnd(-1.6, 1.6), y = b.y + rnd(-1.6, 1.6); se('bomb'); B.fx.push({k: 'boom', x, y, t: 0, l: .35, r: 1.2}); for (const e of B.en) if (hyp(e.x - x, e.y - y) < 1.2 + e.r) hurt(e, 18 * B.P.bpow, {bomb: true}); }); } // 花火
  if (T_ === 'sand') B.stopT = 3; if (T_ === 'barrier') B.barT = 5;
  const R = 2.3 * (B.P.brad || 1) * (b.big ? 1.6 : 1) * (T_ === 'starf' ? 1.6 : 1); /* 星花: 広い */ se('bomb'); b.dead = true; B.shake = .4; if(T_==='rainbow_flash'){for(const col of RAINBOW_LIGHTS)spark(b.x,b.y-.2,set.soft?2:4,col,6);fx('fx_clay_spark',b.x,b.y-.15,.8,.24);}else{B.fx.push({k: 'boom', x: b.x, y: b.y, t: 0, l: .5, r: R});fx('fx_smoke', b.x, b.y, 2.2, .6);}
  let bh = 0; for (const e of B.en) if (hyp(e.x - b.x, e.y - b.y) < R + e.r) { bh++; hurt(e, 48 * B.P.bpow * (1 + .1 * B.row), {bomb: true,src}); if (T_ === 'ice') e.frz = e.big ? .8 : 2.4; if (T_ === 'stitch') { e.frz = Math.max(e.frz || 0, e.big ? 1 : 2.6); spark(e.x, e.y - .4, 8, '#3a2a4a', 6); } if (T_ === 'root') { e.slow = Math.max(e.slow, e.big ? 1.6 : 3); e.slowK = e.big ? .4 : .05; spark(e.x, e.y, 8, '#8a6a3a', 5); } if (B.P.trait === 'goggle') gogChain(e); } if (bh) later(.12, () => B && se('confirm')); /* 当たったら「決まった」 */
  if (T_ === 'thunder') { let from = {x: b.x, y: b.y}; const done = new Set(); for (let i = 0; i < 5; i++) { let t = null, td = 5; for (const q of B.en) if (!done.has(q) && !q.dead) { const l = hyp(q.x - from.x, q.y - from.y); if (l < td) { td = l; t = q; } } if (!t) break; done.add(t); B.fx.push({k: 'bolt', x: from.x, y: from.y, x2: t.x, y2: t.y, t: 0, l: .3, sd: rnd(99)}); hurt(t, 22 * B.P.bpow, {sub: true, src: C.bombStat(T_)}); from = t; } }
  if (T_ === 'meteor') { const ts = B.en.filter(q => !q.dead && hyp(q.x - b.x, q.y - b.y) < 7); for (let i = 0; i < 6; i++) later(.12 + i * .13, () => { if (!B) return; const al = ts.filter(q => !q.dead), q = al.length ? al[i % al.length] : null, x = q ? q.x : b.x + rnd(-2, 2), y = q ? q.y : b.y + rnd(-2, 2); B.fx.push({k: 'boom', x, y, t: 0, l: .3, r: .9}); spark(x, y - .4, 10, '#ffe27a', 8); se('crit'); for (const e of B.en) if (!e.dead && hyp(e.x - x, e.y - y) < .9 + e.r) hurt(e, 26 * B.P.bpow, {bomb: true, sub: true}); }); } /* 流星 */
  if (T_ === 'meteor_legend') meteorLegendRain();
  if(T_==='rainbow_flash') rainbowFlash(b);
  if (T_ === 'poison') B.hz.push({mine: true, x: b.x, y: b.y, r: R * .8, warn: 0, t: 0, dur: 5, tick: 0, dmg: 6 * B.P.bpow, src: C.bombStat(T_), k: 'fire'});
  if (T_) { B.bombT = (B.bombT || {}); B.bombT[T_] = (B.bombT[T_] || 0) + 1; }
  if (B.P.shrap && !b.sub) { const sl = bestSlot(); if (sl) for (let i = 0; i < 8; i++) shard(b.x, b.y, i * TAU / 8, 1, sl.s, 100); } /* はじける破片 */
  if (B.P.twin && !b.sub) later(.5, () => { if (!B) return; const R2 = R * .8; B.fx.push({k: 'boom', x: b.x, y: b.y, t: 0, l: .35, r: R2}); se('bomb'); for (const e of B.en) if (!e.dead && hyp(e.x - b.x, e.y - b.y) < R2 + e.r) { hurt(e, 36 * B.P.bpow * (1 + .1 * B.row), {bomb: true, sub: true,src}); if (B.P.trait === 'goggle') gogChain(e); } }); /* ふたごの火種 */
  for (const q of B.eb) if (hyp(q.x - b.x, q.y - b.y) < R + .6) q.dead = true;
  for (let y = 1; y < RO - 1; y++) for (let x = 1; x < CO - 1; x++) if (B.m[y][x] === BRK && hyp(x + .5 - b.x, y + .5 - b.y) < R + .2) crack(x, y, 99);
}
// 壊れる壁は、戦闘中にあちこちで生えてくる。生える前に0.9秒の予告を出し、だれかがいる所には生えない
/* ---------- ボス戦・エリート戦を気持ちよく ----------
   柱: ボスのまわりに壊れる柱が生え、玉が柱とボスのあいだで跳ね回る。壊れるとかけらがボスへ飛ぶ
   くす玉: ボスがときどき出す、攻撃しない手下。倒すと小玉になってボスへ飛ぶ
   ブレイク: 当て続けるとゲージがたまり、満タンでボスが3秒ダウン（ダメージ2倍、玉がボスに吸いこまれ、小玉がどっと出る）
   合計: コンボ中のダメージの合計を大きく出す */
const bigFoe = () => B.kind !== 'battle' && B.boss && !B.boss.dead ? B.boss : null;
function burstTo(x, y, n, k = .8, target=null){ const e = target&&!target.dead?target:bigFoe() || near1(x, y), s = B.slots[0] && B.slots[0].s; if (!e || !s) return; /* ボスがいないときは、いちばん近い敵へ */ const a = Math.atan2(e.y - y, e.x - x); for (let i = 0; i < n; i++) shard(x, y, a + (i - (n - 1) / 2) * .22, k, s); B.burstN = (B.burstN || 0) + n; se('burst', {n: B.burstN}); }
function bossFun(dt){ const e = bigFoe(); if (!e || B.state !== 'play') return;
  if(e.big?.id==='l3_towerknight')return;
  if(B.abyss){for(const q of B.abyssEnemies)if(q&&!q.dead&&q.down>B.t){q.abyssDownT=(q.abyssDownT||0)-dt;if(q.abyssDownT<=0){q.abyssDownT=.25;const a=rnd(TAU);burstTo(q.x+Math.cos(a)*2.8,q.y+Math.sin(a)*2.8,1,1,q);}}return;}
  if ((B.pT = (B.pT ?? 2) - dt) <= 0) { B.pT = rnd(3.5, 5); let n = 0; for (let y = 1; y < RO - 1; y++) for (let x = 1; x < CO - 1; x++) if (B.m[y][x] === BRK && hyp(x + .5 - e.x, y + .5 - e.y) < 3.2) n++;
    for (let i = 0, add = 0; i < 40 && n + add < 6 && add < 3; i++) { const a = rnd(TAU), r = rnd(1.7, 2.9), x = Math.floor(e.x + Math.cos(a) * r), y = Math.floor(e.y + Math.sin(a) * r); if (x < 1 || y < (B.whiteArena?WHITE_GROW_MIN:2) || x > CO - 2 || y > RO - 3 || B.m[y][x] || B.grw.some(w => w.x === x && w.y === y) || hyp(x + .5 - B.p.x, y + .5 - B.p.y) < 2.4) continue; B.grw.push({x, y, t: 0}); add++; B.pilN = (B.pilN || 0) + 1; } }
  // The four homage bosses fight using authored mechanics only. Pinseed remains a player item.
  if (!D.BOSS_RARE.some(q=>q.id===e.big?.id) && (B.kT = (B.kT ?? 5) - dt) <= 0) { B.kT = rnd(6, 8); if (B.en.filter(q => q.pin && !q.dead).length < 4) for (let i = 0; i < 2; i++) { const a = rnd(TAU), x = e.x + Math.cos(a) * 1.6, y = e.y + Math.sin(a) * 1.6; if (solid(x, y)) continue; const q = addEnemy('pinata', x, y, true); q.bossAttendant=true; q.img='attendant_'+B.co.id; B.total++; fx('fx_smoke', q.x, q.y - .3, .9, .35); } }
  if (e.down > B.t) { if ((B.dT = (B.dT || 0) - dt) <= 0) { B.dT = .22; const a = e.whiteCore?rnd(Math.PI):rnd(TAU); burstTo(e.x + Math.cos(a) * 3, e.y + Math.sin(a) * 3, 1, 1); } } }
function brkAdd(e, crit){ if(towerNoAttack())return; if (!e.big || e.down > B.t || e.dead) return; e.bg = (e.bg || 0) + (crit ? 2 : 1); e.bgN = e.bgN || (e.boss ? 40 : 28); if (e.bg < e.bgN) return;
  if(e.apexGate&&((e.act?.k.startsWith('sp_')&&e.spN>e.apexGate.phase)||(e.apexGate.elite&&e.act?.apexTrial&&e.act.went))){e.apexInterrupted=(e.apexInterrupted||0)+1;releaseApexGate(e);}
  e.bg = 0; e.bgN = Math.round(e.bgN * 1.35); e.down = B.t + 3; e.act = null;if(B.abyss&&Number.isInteger(e.abyssIndex))B.abyssAttackAt=Math.max(B.abyssAttackAt||0,B.t+.55); B.brkN = (B.brkN || 0) + 1; B.shake = .6; glare('#fff6d8', .5, .3); se('brk'); later(.4, () => se('down')); if (!set.soft) B.stop = .12; B.brkT = B.t;
  for (let i = 0; i < 10; i++) { const a = e.whiteCore?i/9*Math.PI:i/10*TAU; burstTo(e.x + Math.cos(a) * 2.6, e.y + Math.sin(a) * 2.6, 1, 1,B.abyss?e:null); } B.fx.push({k: 'ring', x: e.x, y: e.y, t: 0, l: .5, col: '#ffe27a', r: 3.2}); }
// ？？？の地形変化。外周は固定、床の見通しだけが変わる。壁はダメージ源ではない。
// 先に崩れる壁を予告・消去し、その後に生える壁の予告。重なった瞬間に押し出す処理はしない。
const innerWalls = () => { const a = []; for (let y = B.whiteArena?WHITE_GROW_MIN:1; y < RO - 1; y++) for (let x = 1; x < CO - 1; x++) if (B.m[y][x]===WALL||B.m[y][x]===BRK) a.push({x,y}); return a; };
const MORPH_CAP = 15; // 135床のうち最大15マスを変形させる。ボスの攻撃中も逃げ道は広く保つ。
function morphCanGrow(x, y){
  if (x <= 0 || x >= CO - 1 || y <= 0 || y >= RO - 1 || B.m[y][x] || (B.whiteArena&&y<WHITE_GROW_MIN)) return false;
  if(B.owIsland?.spine.has(y*CO+x))return false;
  const cx = x + .5, cy = y + .5;
  // 予告後にプレイヤーが逃げ込んだ場合も中止。回避の進行方向も覆わない。
  if (hyp(B.p.x - cx, B.p.y - cy) < 2.35 || taken(x, y)) return false;
  // 弾の途中に壁を生やして、不自然に反射させたり壁の中へ置いたりしない。
  if (B.eb.some(b=>!b.dead&&Math.floor(b.x)===x&&Math.floor(b.y)===y)) return false;
  const protectedSpots = [B.gate, ...B.bombs, ...(B.pk || []), ...(B.tur || []), ...(B.wells || []), ...(B.hz || []).filter(h => !h.dead)];
  // 禁呪の安全地帯・回復・召喚の床などを塞がない。味方の仕掛けや爆弾も壊さない。
  if (B.forbid?.safe) protectedSpots.push(...B.forbid.safe.map(([x,y,r]) => ({x,y,r})));
  if (protectedSpots.some(o => o && Number.isFinite(o.x) && !o.dead && hyp(cx-o.x,cy-o.y) < (o.r || .5) + .72)) return false;
  if (innerWalls().length >= (B.morph.cap || MORPH_CAP) || !opens(x, y)) return false;
  return true;
}
// Encounter-only stage codex hook: no combat state, RNG or reward changes.
function stageSeen(id){
  if(!B||B.lab||B.state!=='play'||!B.o.onSeen)return;
  const seen=B.stageDexSeen||(B.stageDexSeen=new Set());if(seen.has(id))return;
  seen.add(id);B.o.onSeen(id);
}
function morphPlanAdd(m, removed){
  let n = 0;
  const ar = [];
  for (let y = 2; y <= RO - 3; y++) for (let x = 1; x < CO - 1; x++) if (!B.m[y][x] && !removed.some(w=>w.x===x&&w.y===y)) ar.push({x,y,k:m.r()});
  ar.sort((a,b)=>a.k-b.k);
  for (const p of ar) {
    if (n >= m.want || innerWalls().length + B.grw.length >= (m.cap || MORPH_CAP)) break;
    if (B.grw.some(w=>w.x===p.x&&w.y===p.y) || !morphCanGrow(p.x,p.y)) continue;
    // 鏡板（反射する壁）と割れる柱を混ぜる。通常の柱は従来の効果。
    B.grw.push({x:p.x,y:p.y,t:0,w:m.growW||1.25,v:m.r()<(m.overworld?.5:.65)?WALL:BRK,shift:true});
    n++;
  }
  if(n){stageSeen(m.overworld?'sg_ow_morph':'sg_mirror_morph');se('warn');}
}
// Experimental literal ???-only spatial fold. The irregular thirteen-cell
// patch is a true permutation of the same walls/floor (not a remove/spawn).
// Enabled only for a developer prototype or explicit set.mirrorFold.
const FOLD_ENABLE=/(?:[?&])dev=1(?:&|$)/.test(location.search)&&/(?:[?&])mirrorfold=1(?:&|$)/.test(location.search);
const foldKey=(x,y)=>x+','+y;
function foldCells(cx,cy,turn){
 const cells=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+Math.abs(dy)<=2){
   const [nx,ny]=turn===1?[-dy,dx]:[-dx,-dy];cells.push({x:cx+dx,y:cy+dy,tx:cx+nx,ty:cy+ny});
 }return cells;
}
function foldGrid(plan){const m=B.m.map(r=>r.slice());for(const q of plan.cells)m[q.ty][q.tx]=B.m[q.y][q.x];return m;}
function foldBody(grid,o,r){
 if(!o||o.dead||!Number.isFinite(o.x)||!Number.isFinite(o.y))return true;
 for(let y=Math.floor(o.y-r);y<=Math.floor(o.y+r);y++)for(let x=Math.floor(o.x-r);x<=Math.floor(o.x+r);x++){
   if(grid[y]?.[x]===0)continue;const dx=o.x-clamp(o.x,x,x+1),dy=o.y-clamp(o.y,y,y+1);if(dx*dx+dy*dy<r*r-1e-8)return false;
 }return true;
}
function foldConnected(m,p){
 const x=Math.floor(p.x),y=Math.floor(p.y);if(m[y]?.[x]!==0)return false;
 const seen=new Set([foldKey(x,y)]),q=[[x,y]];for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=q[i][0]+dx,ny=q[i][1]+dy,k=foldKey(nx,ny);
   if(m[ny]?.[nx]===0&&!seen.has(k)){seen.add(k);q.push([nx,ny]);}
 }return seen.size===m.flat().filter(x=>x===0).length;
}
function foldInside(plan,o,r=0){
 if(!o||o.dead||!Number.isFinite(o.x)||!Number.isFinite(o.y))return false;
 return plan.cells.some(c=>{const dx=o.x-clamp(o.x,c.x,c.x+1),dy=o.y-clamp(o.y,c.y,c.y+1);return dx*dx+dy*dy<=r*r;});
}
function foldValidate(plan){
 // No one is involuntarily carried by a turn. A player stepping onto the
 // warning or live boss crossing the panel cancels the fold before motion.
 if(foldInside(plan,B.p,.34)||B.en.some(e=>!e.dead&&foldInside(plan,e,e.br+.05))||B.grw.some(w=>plan.mask.has(foldKey(w.x,w.y)))||B.warn.some(w=>foldInside(plan,w,.5)))return false;
 const next=foldGrid(plan);if(!foldConnected(next,B.p)||!foldBody(next,B.p,.27)||B.en.some(e=>!e.dead&&!foldBody(next,e,e.br||.28)))return false;
 for(const a of [...B.eb,...B.balls,...B.bombs,...(B.pk||[]),...(B.tur||[]),...(B.wells||[]),...(B.virusAllies||[]),...(B.hz||[]),B.gate].filter(Boolean))if(!a.dead&&foldInside(plan,a,a.r||a.s?.r||.22)&&!foldBody(next,a,Math.min(.31,a.r||a.s?.r||.22)))return false;
 return plan.cells.some(q=>B.m[q.y][q.x]!==B.m[q.ty][q.tx]);
}
function foldPlan(){
 const f=B.mirrorFold,choices=[];
 for(let y=3;y<=RO-4;y++)for(let x=3;x<=CO-4;x++)for(const turn of [(f.cycle%2)+1,((f.cycle+1)%2)+1]){
   const cells=foldCells(x,y,turn),walls=cells.filter(q=>B.m[q.y][q.x]);if(!walls.length)continue;
   const plan={x,y,turn,cells,mask:new Set(cells.map(q=>foldKey(q.x,q.y))),t:0,warn:1.05,dur:set.soft?.42:.92};
   if(foldValidate(plan))choices.push({plan,rank:f.r()+Math.max(0,2-walls.filter(q=>q.x!==q.tx||q.y!==q.ty).length)*1.1});
 }
 choices.sort((a,b)=>a.rank-b.rank);return choices[0]?.plan||null;
}
function mirrorFoldTick(dt){
 const f=B.mirrorFold;if(!f)return;
 if(f.pending){
   const q=f.pending;q.t+=dt;if(q.t<q.warn)return;
   f.pending=null;
   if(!foldValidate(q)){f.skipped++;f.wait=1.1;se('confirm');return;}
   f.moving=q;q.t=0;B.state='mirrorFold';B.p.svx=B.p.svy=0;clearInput();se('dark');return;
 }
 if((f.wait-=dt)>0)return;
 const q=foldPlan();if(!q){f.wait=.65;return;}
 f.pending=q;f.cycle++;stageSeen('sg_mirror_morph');se('tel');
}
// Rounded clay contours surround actual rotating cells, staying quarter-turn
// symmetric at the endpoint. Never expose square tile grid seams.
function foldClayPath(x,px,py){
 x.beginPath();const t=T;
 for(let n=0;n<4;n++){
   const a=n*Math.PI/2,cs=Math.cos(a),sn=Math.sin(a),P=(u,v)=>[px+t*(u*cs-v*sn),py+t*(u*sn+v*cs)];
   if(!n)x.moveTo(...P(0,-2.58));
   x.bezierCurveTo(...P(.47,-2.57),...P(.64,-1.90),...P(1.08,-1.70));
   x.bezierCurveTo(...P(1.50,-1.40),...P(1.68,-1.38),...P(1.76,-.98));
   x.bezierCurveTo(...P(1.98,-.57),...P(2.59,-.58),...P(2.58,0));
 }x.closePath();
}
function foldApplyFloor(plan){
 // Preserve the rotated clay floor texture after the effect and on layout
 // rebuild. The clip is the irregular patch, not a rectangular HUD element.
 if(!floorCv)return;const c=document.createElement('canvas');c.width=floorCv.width;c.height=floorCv.height;const cx=c.getContext('2d');cx.drawImage(floorCv,0,0);
 const x=floorCv.getContext('2d'),px=X(plan.x+.5),py=Y(plan.y+.5);
 x.save();x.setTransform(DPR,0,0,DPR,0,0);foldClayPath(x,px,py);x.clip();
 x.translate(px,py);x.rotate(plan.turn*Math.PI/2);x.drawImage(c,-px,-py,W,H);x.restore();
}
function mirrorFoldStep(dt){
 const f=B.mirrorFold,q=f.moving;q.t+=dt;if(q.t<q.dur)return;
 if(foldValidate(q)){
   const next=foldGrid(q),hp={},orig={},gl={};
   // A breakable pillar is the same object in its new cell. Damage state and
   // wall appearance follow it, so moving does not create a fresh reward.
   for(const c of q.cells){
     const src=foldKey(c.x,c.y),dst=foldKey(c.tx,c.ty);if(Object.hasOwn(B.hpB,src))hp[dst]=B.hpB[src];if(Object.hasOwn(B.gl,src))gl[dst]=B.gl[src];orig[dst]=f.orig[src]||[c.x,c.y];
   }
   for(const c of q.cells){const k=foldKey(c.x,c.y);delete B.hpB[k];delete B.gl[k];delete f.orig[k];}
   Object.assign(B.hpB,hp);Object.assign(B.gl,gl);Object.assign(f.orig,orig);B.m=next;
   f.turns.push({x:q.x,y:q.y,turn:q.turn,cells:q.cells});foldApplyFloor(q);f.committed++;B.flowT=0;se('crumble');
 }else f.skipped++;
 f.moving=null;f.wait=4.6+f.r()*1.8;B.state='play';B.p.svx=B.p.svy=0;clearInput();
}
function foldMovingCell(x,y){return B.state==='mirrorFold'&&B.mirrorFold?.moving?.mask.has(foldKey(x,y));}
function foldWarningDraw(){
 const q=B.mirrorFold?.pending;if(!q)return;const u=clamp(q.t/q.warn,0,1),sh=IMG.mirror_shard;
 // Use real destination mirrors/pillars' silhouettes plus the existing
 // clay shards along the crease; no added geometrical frame or hitbox icon.
 for(const c of q.cells){const v=B.m[c.y][c.x];if(v&&!B.m[c.ty][c.tx]){const im=terrainImage(c.x,c.y,v),[w,h]=terrainSize(im,v,c.tx,c.ty);g.save();g.globalAlpha=.18+.36*u;g.drawImage(im,X(c.tx+.5)-w/2,Y(c.ty+1.01)-h,w,h);g.restore();}
   if(sh?.width&&Math.abs(c.x-q.x)+Math.abs(c.y-q.y)===2){const z=T*.30;g.save();g.globalAlpha=.35+.35*u;g.translate(X(c.x+.5),Y(c.y+.5));g.rotate((c.x+c.y)*.8);g.drawImage(sh,-z/2,-z*sh.height/sh.width/2,z,z*sh.height/sh.width);g.restore();}
 }
}
function foldMotionDraw(){
 const q=B.mirrorFold?.moving;if(B.state!=='mirrorFold'||!q||!floorCv)return;
 const u=clamp(q.t/q.dur,0,1),ease=u*u*(3-2*u),rot=q.turn*Math.PI/2*ease,sq=set.soft?1:1-.33*Math.sin(Math.PI*u),px=X(q.x+.5),py=Y(q.y+.5),cs=Math.cos(rot),sn=Math.sin(rot);
 // A clay plate lifts from its asymmetric contours. Its moving image is
 // the actual arena floor, clipped to the diamond lobe, not an overlay
 // drawn to suggest a collision that does not exist.
 g.save();foldClayPath(g,px,py);g.clip();g.globalAlpha=.38*Math.sin(Math.PI*u);const shade=g.createRadialGradient(px,py,T*.32,px,py,T*2.6);shade.addColorStop(0,'#271d35');shade.addColorStop(1,'rgba(50,30,60,.1)');g.fillStyle=shade;g.fillRect(0,0,W,H);g.restore();
 g.save();g.translate(px,py);g.rotate(rot);g.scale(1,sq);foldClayPath(g,0,0);g.clip();g.drawImage(floorCv,-px,-py,W,H);g.restore();
 // Walls remain upright while their bases orbit continuously with the
 // plate. The endpoint equals the exact collision cell permutation.
 for(const c of q.cells){const v=B.m[c.y][c.x];if(!v)continue;const dx=c.x-q.x,dy=(c.y-q.y)*sq,xx=px+T*(dx*cs-dy*sn),yy=py+T*(dx*sn+dy*cs),im=terrainImage(c.x,c.y,v),[w,h]=terrainSize(im,v,c.x,c.y);g.drawImage(im,xx-w/2,yy+T*.51-h,w,h);}
}

function morphStep(dt){
  const m = B.morph;
  if (m.phase === 'erase') {
    m.t += dt;
    if (m.t < (m.eraseW||1.05)) return;
    let changed = false;
    for (const w of m.erase) {
      // 玉や爆弾で先に破壊済みなら何もしない。通常の破壊報酬を再発生させない。
      if (![WALL,BRK].includes(B.m[w.y][w.x]) || ![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!B.m[w.y+dy][w.x+dx])) continue;
      B.m[w.y][w.x] = FLOOR; delete B.hpB[w.x+','+w.y]; delete B.gl[w.x+','+w.y]; if(m.birth)delete m.birth[w.x+','+w.y];
      m.removed++; changed = true;
      spark(w.x+.5,w.y+.35,9,m.overworld?'#c9ecae':'#c0ebff',4);
      B.fx.push({k:'ring',x:w.x+.5,y:w.y+.5,t:0,l:.45,r:.75,col:m.overworld?'#cbb0ec':'#8ce7ff'});
    }
    if (changed) { B.flowT=0; se('crumble'); }
    morphPlanAdd(m,m.erase); m.erase = []; m.phase='rest';
    if(m.overworld){ const speed=B.hard?.88:1; m.wait=([1.5,1.05,.65][B.li]+m.r()*.35)*speed; } // 次の予告が前の成長と重なるほど絶え間なく変形
    else m.wait=4.6+m.r()*1.8;
    return;
  }
  if ((m.wait -= dt) > 0) return;
  m.cycle++;
  const mode=(m.cycle-1)%3; // 拡張 → 後退 → 組み替え。毎回壁が増えるだけにならない。
  const walls=innerWalls().filter(w=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!B.m[w.y+dy][w.x+dx]))
    .filter(w=>!m.overworld||B.t-(m.birth[w.x+','+w.y]??-1e9)>1.8) // 生えたばかりの壁は、すぐ消さず形を見せる
    .map(w=>({...w,k:m.r()})).sort((a,b)=>a.k-b.k);
  const n=m.overworld?[[1,3,2],[2,4,3],[2,5,4]][B.li][mode]:mode===0?1:mode===1?4:3;
  m.want=m.overworld?[[3,1,2],[4,2,3],[5,2,4]][B.li][mode]:mode===0?4:mode===1?1:3;
  // 壁の少ない時にも成長の演出が起きる。多数ある場合は先に空間を広げる。
  if (walls.length<=2) m.want=Math.max(m.want,3);
  m.erase=walls.slice(0,Math.min(walls.length,n)); m.phase='erase'; m.t=0;
  if(m.erase.length){stageSeen(m.overworld?'sg_ow_morph':'sg_mirror_morph');se('warn');}
  if (m.cycle===1) B.txt.push({x:CO/2,y:2.4,t:0,v:m.overworld?'世界が変わり続ける…':'迷宮が変わる…',w:1,col:m.overworld?'#c9ecae':'#c0ebff'});
}
function grow(dt){
  if(B.lab?.open)return;
  if(B.mirrorFold){mirrorFoldTick(dt);if(B.state==='mirrorFold')return;}else if (B.morph) morphStep(dt);
  for (const w of B.grw) w.t += dt;
  for (const w of B.grw.filter(w => w.t >= (w.w || .9))) {
    B.grw.splice(B.grw.indexOf(w), 1);
    if (B.whiteArena&&w.y<WHITE_GROW_MIN) continue;
    if (B.morph ? !morphCanGrow(w.x,w.y) : taken(w.x,w.y) || !opens(w.x,w.y)) { if(w.shift) B.morph.skipped++; continue; }
    B.m[w.y][w.x] = w.v || BRK;
    // 最終の円判定は独立。絶対に自機を壁の中へ押し出したり、壁のダメージを与えたりしない。
    if (B.morph && !bodyClear(B.p.x,B.p.y,.27)) { B.m[w.y][w.x]=FLOOR; if(w.shift)B.morph.skipped++; continue; }
    B.grown = (B.grown || 0) + 1; if(w.shift) B.morph.grown++; if(B.morph?.birth)B.morph.birth[w.x+','+w.y]=B.t;
    delete B.hpB[w.x + ',' + w.y]; B.flowT = 0;
    if(w.shift){ B.gl[w.x+','+w.y]=B.t; B.fx.push({k:'ring',x:w.x+.5,y:w.y+.5,t:0,l:.5,r:.8,col:B.morph.overworld?'#c9ecae':'#c0ebff'}); }
    else fx('fx_smoke', w.x + .5, w.y + .4, .9, .35);
    spark(w.x + .5, w.y + .2, 6, w.shift?(B.morph.overworld?'#c9ecae':'#afeaff'):'#fff3c8', 4); se('grow');
  }
  if (B.morph) return; // 通常のランダム壁の代わりに、変形する世界の地形変化を使用
  if ((B.wT -= dt) > 0) return; B.wT = rnd(3, 5.5) * (B.hard ? .8 : 1); let n = 0; for (const r of B.m) for (const v of r) if (v === BRK) n++; if (n + B.grw.length >= B.brk0 + 3) return;
  for (let i = 0; i < 30; i++){ const x = 1 + Math.floor(rnd(CO - 2)), y = 2 + Math.floor(rnd(RO - 4)); if (B.m[y][x] || B.grw.some(w => w.x === x && w.y === y) || hyp(x + .5 - B.p.x, y + .5 - B.p.y) < 2.4 || taken(x, y) || !opens(x, y)) continue; B.grw.push({x, y, t: 0}); return; }
}
const taken = (x, y) => {
  // 敵が出る予告の床と、召喚の門・着地/地上に戻る予定の床にも壁を生やさない。
  const landings = B.en.filter(e => !e.dead).flatMap(e => [e.act, e.rs, ...(e.slots || []).map(s => s.act)].filter(a => a && ['slam', 'warp', 'rise'].includes(a.k) && a.x != null && a.y != null).map(a => ({x: a.x, y: a.y, br: e.br})));
  const gates=B.whiteArena?B.en.flatMap(e=>(e.act?.summon||[]).map(([x,y])=>({x,y,br:.4}))):[];
  return [B.p, ...B.en, ...B.balls, ...B.warn, ...(B.gates || []), ...landings,...gates].some(o => {
    if (o.dead) return false;
    const dx = o.x - clamp(o.x, x, x + 1), dy = o.y - clamp(o.y, y, y + 1), r = o.br || (o.s && o.s.r) || .5;
    return (Math.abs(o.x - x - .5) <= .95 && Math.abs(o.y - y - .5) <= .95) || dx * dx + dy * dy < r * r;
  });
};
function opens(x, y){ // そこに壁ができても、すべての床がつながったままか
  B.m[y][x] = BRK; const s = [Math.floor(B.p.x), Math.floor(B.p.y)], seen = new Set([s + '']), q = [s]; let all = 0; B.m.forEach(r => r.forEach(v => { if (!v) all++; }));
  while (q.length){ const [a, b] = q.pop(); for (const [i, j] of [[1,0],[-1,0],[0,1],[0,-1]]){ const k = (a + i) + ',' + (b + j); if (!B.m[b + j][a + i] && !seen.has(k)) { seen.add(k); q.push([a + i, b + j]); } } }
  B.m[y][x] = FLOOR; return seen.size === all;
}
function crack(x, y, n){
  if(B.m[y]?.[x]===VOID)return; // the island's permanent abyss is never a breakable pillar
  if(B.whiteArena&&y<WHITE_GROW_MIN)return;
  const k = x + ',' + y; B.hpB[k] = (B.hpB[k] === undefined ? 6 : B.hpB[k]) - n; if (B.hpB[k] > 0) return;
  B.m[y][x] = FLOOR; if(B.morph?.birth)delete B.morph.birth[k]; B.flowT = 0; mcWall(x + .5, y + .5); fx('fx_smoke', x + .5, y + .3, 1, .4); if (bigFoe()) { se('crumble'); burstTo(x + .5, y + .5, 3); } /* ボス戦だけ: 壊れた壁は、かけらになってボスへ飛ぶ */ { const k = pkRoll(); if (k && (B.pk = B.pk || []).length < 3) { B.pk.push({x: x + .5, y: y + .5, t: 0, k}); B.pkMade = (B.pkMade || 0) + 1; } } /* 壊れた壁から、ときどき回復や補助のアイテム（長い戦いのため。確率と量は仮） */ if (battleRandom() < .45) { B.coins += 2; B.fx.push({k: 'coin', x: x + .5, y: y + .3, vx: 0, vy: -2.5, t: 0, l: .7, s: .36}); }
}
const fx = (img, x, y, s, l) => B.fx.push({k: 'img', img, x, y, s, t: 0, l});

// ---------- 敵 ----------
// No random calls here: do not perturb authored attack patterns or their RNG.
function tagEnemyAttr(b,o,x,y){
  if(B.rare||B.rareBoss||B.rift||B.abyss||B.mirrorTrial||B.whiteArena||o.physical||o.hexEcho||o.ex)return;
  const pool=D.ENEMY_ATTR_POOL[B.co.id];if(!pool?.length)return;
  const n=B.enemyAttrSerial=(B.enemyAttrSerial||0)+1,period=D.ENEMY_ATTR_RATE[B.li]||3;
  if(n%period!==0)return;
  const h=C.hash(B.run.seed,B.row,B.depth,n,Math.round(x*4),Math.round(y*4),o.home||0,o.bn||0,o.wv||0);
  b.enemyAttr=pool[h%pool.length];stageSeen(D.enemyAttrDex(B.co.id,b.enemyAttr));
}
function applyEnemyAttr(b){
  const p=B.p,q=D.ENEMY_ATTR[b?.enemyAttr];
  if(!q||b.rf||b.orb||b.mine||p.roll||B.t<(p.enemyAttrNext||0))return;
  p.enemyAttrNext=B.t+2.0;
  // Expiry belongs to this battle only. Movement/reload multipliers don't stack.
  p.enemyAttr=b.enemyAttr;p.enemyAttrUntil=B.t+q.duration;
  if(q.mode==='push'||q.mode==='pull'){
    const l=hyp(b.vx,b.vy),sign=q.mode==='pull'?-1:1;
    if(l>.001)move(p,sign*q.power*b.vx/l,sign*q.power*b.vy/l,.27);
  }
  fx(q.img,p.x,p.y-.85,.48,.50);
}
function enemyAttrFactor(mode){
  const p=B.p,q=D.ENEMY_ATTR[p.enemyAttr];return q?.mode===mode&&B.t<p.enemyAttrUntil&&!p.roll?q.power:1;
}
function shoot(x, y, a, v, o = {}){ if (B.eb.length > 180) return; const baseV=v; v *= B.P.ebul * B.asc.bullet; if (B.T && B.T.ebs) v *= B.T.ebs; /* コースごとの弾の速さ（開発用の案） */ if (B._re && B.T) { v *= B.T.spd || 1; o = {...o, dmg: (o.dmg || 9) * (B.T.dmg || 1)}; } /* 開発用の調整案 */ B.eb.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: o.r || .13, bn: (o.bn || 0) + (B.co.mirror ? 1 : 0), home: o.home || 0, wv: o.wv || 0, slow: o.slow, dmg: o.dmg || 9, t: 0, l: o.l || 8,...(o.physical===true?{physical:true}:{})}); if (o.ex) Object.assign(B.eb[B.eb.length - 1], o.ex); tagEnemyAttr(B.eb[B.eb.length-1],o,x,y);
  if(B.P.hexAftershot&&!o.hexEcho&&B.state==='play'&&B.t>=(B.hexEchoAt||0)&&B.eb.length<150){
    const fight=B; B.hexEchoAt=B.t+2.2;
    B.fx.push({k:'ring',tell:true,x,y,t:0,l:.7,col:'#ba8cff',r:.75});fx('fx_dark',x,y-.3,.7,.7);se('warn');
    later(.7,()=>{if(B!==fight||B.state!=='play'||solid(x,y))return;for(const d of [-.22,.22])shoot(x,y,a+d,baseV*.85,{dmg:7,l:3.5,hexEcho:true});});
  }
}
const toP = e => { if (bon('hollow')) return rnd(TAU); const q = B.decoy && B.decoy.t > B.t ? B.decoy : B.p; return Math.atan2(q.y - e.y, q.x - e.x) + (bon('smoke') ? rnd(-1.1, 1.1) : 0); }; // 虚ろの仮面・身代わり人形・けむり玉
// 宇宙の1〜2層だけ：星弾を構えてから3方向に発射。中央だけ追尾、左右の弾は直進。
const spaceSpread=e=>B.co.id==='space'&&B.li<2&&e.k==='shot'&&e.d.pat==='home';
const SPACE_SPREAD=[-.44,0,.44];
const hardSpread=e=>!!B.hard&&B.co.id!=='overworld'&&!B.lab&&!B.rift&&!e.nr&&!e.big&&e.k==='shot'&&!spaceSpread(e);
const HARD_FLANK=[-.67,-.335,.335,.67];
// 森・洞窟の通常1〜2層。入口の初戦は単発のまま、中盤は森5方向・洞窟3方向の予告を読む。
const entrySpread=e=>!B.hard&&!B.lab&&!B.rift&&B.kind==='battle'&&!B.rare&&B.li<2&&B.row>0&&['forest','cave'].includes(B.co.id)&&!e.nr&&!e.big&&e.k==='shot'&&['single','bounce'].includes(e.d.pat);
const ENTRY_SPREAD=[-.40,0,.40];
const forestEntry=()=>B.co.id==='forest'&&!B.hard&&!B.lab&&!B.rift&&!B.rare&&!B.rareBoss&&B.li<2;
const entryAngles=()=>forestEntry()?[-.64,-.32,0,.32,.64]:ENTRY_SPREAD;
function shotBy(e){ const a = toP(e) + rnd(-.08, .08), m = e.d.pat;
  if(spaceSpread(e)&&Number.isFinite(e.spaceAim)){const ang=e.spaceAim;delete e.spaceAim;
    for(const d of SPACE_SPREAD)shoot(e.x,e.y,ang+d,2.6,d===0?{home:1.3,r:.16,l:5}:{r:.13,dmg:7,l:5});
    return;
  }
  if(Number.isFinite(e.entryAim)){
    const ang=e.entryAim;delete e.entryAim;
    for(const d of entryAngles())shoot(e.x,e.y,ang+d,m==='bounce'?3.4:3.3,d===0?{bn:m==='bounce'?2:0}:{dmg:6,bn:m==='bounce'?1:0,l:4.5});
    return;
  }
  if(hardSpread(e)&&Number.isFinite(e.hardAim)){
    const ang=e.hardAim;delete e.hardAim;
    for(const d of HARD_FLANK)shoot(e.x,e.y,ang+d,3.15,{dmg:8,l:5,bn:m==='bounce'?1:0,slow:m==='slow'?1:0});
    if(m==='home')shoot(e.x,e.y,ang,2.6,{home:1.3,r:.16,l:5});
    else if(m==='bounce')shoot(e.x,e.y,ang,3.4,{bn:2});
    else if(m==='slow')shoot(e.x,e.y,ang,2.7,{slow:1,r:.17});
    else if(m==='burst')e.burst={n:3,t:0};
    else if(m==='twin'){shoot(e.x,e.y,ang,3.3,{l:6});shoot(e.x,e.y,Math.PI-ang,3.3,{bn:1,l:6});}
    else shoot(e.x,e.y,ang,3.3);
    return;
  }
  if (m === 'single') shoot(e.x, e.y, a, 3.3); if (m === 'bounce') shoot(e.x, e.y, a, 3.4, {bn: 2}); if (m === 'fan') for (const d of (B.co.id==='desert'&&B.li<2&&!B.hard?(B.li===0&&!B.lab&&!B.rift?[-1.05,-.70,-.35,0,.35,.70,1.05]:[-.70,-.35,0,.35,.70]):[-.28,0,.28])) shoot(e.x, e.y, a + d, 3.1, {dmg: 8});
  if (m === 'slow') { shoot(e.x, e.y, a, 2.7, {slow: 1, r: .17}); shoot(e.x, e.y, a + rnd(-.5, .5), 3.3, {slow: 1});if(B.co.id==='glacier'&&B.li<2&&!B.hard)for(const d of [-.92,-.60,-.30,.30,.60,.92])shoot(e.x,e.y,a+d,2.65,{slow:1,dmg:7}); } if (m === 'burst') e.burst = {n: 3, t: 0}; if (m === 'twin') { shoot(e.x, e.y, a, 3.3, {l: 6}); shoot(e.x, e.y, Math.PI - a, 3.3, {bn: 1, l: 6}); } if (m === 'home') shoot(e.x, e.y, a, 2.6, {home: 1.3, r: .16, l: 5}); if (m === 'trap') { zone(clamp(B.p.x + rnd(-.6, .6), 1.5, CO - 1.5), clamp(B.p.y + rnd(-.6, .6), 1.5, RO - 1.5), .95, 1.0, .3, 10, hzK()); shoot(e.x, e.y, a, 2.9); } }
function abyssFlankGoal(e){
  if(!B.abyss||!Number.isInteger(e.abyssIndex))return false;
  const mate=B.abyssEnemies[1-e.abyssIndex];if(!mate||mate.dead)return false;
  const p=B.p,sign=e.abyssIndex===0?-1:1,reach=flow(e.x,e.y),mx=mate.x-p.x,my=mate.y-p.y,ml=hyp(mx,my)||1;
  const goal=mate.goal||[mate.x,mate.y],gx=goal[0]-p.x,gy=goal[1]-p.y,gl=hyp(gx,gy)||1;
  let best=null,score=-1e9;
  for(const [x,y] of floorSpots(e.br)){
    const d=hyp(x-p.x,y-p.y),path=reach[Math.floor(y)*CO+Math.floor(x)];if(d<3.0||d>7.4||path<0)continue;
    const dx=x-p.x,dy=y-p.y,sep=hyp(x-mate.x,y-mate.y),goalSep=hyp(x-goal[0],y-goal[1]);
    // Prefer the other side of both the mate and its intended destination. If arena edge blocks left/right, angular separation provides a reachable alternative.
    const cos=(dx*mx+dy*my)/(d*ml),cosGoal=(dx*gx+dy*gy)/(d*gl),v=2.8*sign*dx/d-2.5*Math.max(0,cos+.15)-1.9*Math.max(0,cosGoal+.1)-1.4*Math.max(0,2.6-sep)-.8*Math.max(0,2.4-goalSep)-Math.abs(d-(B.hard?3.9:4.4))*.88-path*.20+(los(x,y,p.x,p.y)?2:0);
    if(v>score){score=v;best=[x,y];}
  }
  if(!best)return false;
  e.goal=best;e.gf=flow(best[0],best[1]);e.gT=(B.hard?1.20:1.45)/e.fast;e.abyssFlankGoal=best;B.abyssFlankN=(B.abyssFlankN||0)+1;return true;
}
function newGoal(e){ // 撃ちやすい場所へ動く
  if(abyssFlankGoal(e))return;
  let b = null, bs = -1e9; for (let i = 0; i < 14; i++){ const x = 1.5 + Math.floor(rnd(CO - 2)), y = 1.5 + Math.floor(rnd(RO - 2)); if (solid(x, y)) continue; const d = hyp(x - B.p.x, y - B.p.y), s = -Math.abs(d - (e.big ? 5 : 5.5)) - hyp(x - e.x, y - e.y) * .35 + (los(x, y, B.p.x, B.p.y) ? 2 : 0) + rnd(1.5); if (s > bs) { bs = s; b = [x, y]; } }
  e.goal = b; e.gT = rnd(1.8, 3.4) / e.fast; e.gf = b ? flow(b[0], b[1]) : null;
}
/* ---------- 新しい雑魚の動き（2026-12-26）。どれも予告（線・印・光・輪）を出してから攻撃する ---------- */
function stepRole(e, dt, d){
  const dA = B.T && B.T.rng ? d / B.T.rng : d, owPressure=B.co.id==='overworld'&&(B.depth===3||(B.hard&&B.depth===2)); // 攻撃を始める間合いだけ広げる（離れる距離は変えない）
  if (e.rs !== e.rsW) { e.rsW = e.rs; const k = e.rs && e.rs.k; if (k === 'tel' || k === 'wind') se('tel'); else if (k === 'dash') se('lunge'); else if (k === 'open') se('opening'); } /* 構え・発動・すきの音 */
  const p = B.p, r = e.nr, to = [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)], path = () => step(B.flow, e.x, e.y) || to, away = [-to[0], -to[1]], side = [-to[1] * (Math.sin(e.t * .7) > 0 ? 1 : -1), to[0] * (Math.sin(e.t * .7) > 0 ? 1 : -1)];
  const keep = (lo, hi) => d < lo ? away : d > hi ? path() : side; // 間合いをとる
  const sees = () => los(e.x, e.y, p.x, p.y), ready = () => e.cd <= 0 && e.born > 1.8 && !(e.mute > B.t); /* 出てすぐは撃たない */
  const S = e.rs; // 予告と攻撃の途中
  if (S) { S.t -= dt;
    if (S.k === 'wind') { if (S.t <= 0) { e.rs = null; S.go(); } return [0, 0]; }
    if (S.k === 'tel') { if (S.track && S.t > S.lock) S.a = toP(e); e.tel = {a: S.a, col: S.col, until: B.t + .05, len: S.len || 6,...(S.multi?{multi:S.multi}:{}),...(S.projectile?{projectile:true}: {})}; if (S.t <= 0) { e.tel = null; e.rs = null; S.go(S.a); } return [0, 0]; }
    if (S.k === 'dash') { move(e, Math.cos(S.a) * (S.speed||8) * dt, Math.sin(S.a) * (S.speed||8) * dt, e.br); if (S.t <= 0) { e.rs = null; e.cd = rnd(2.2, 3); } return [0, 0]; }
    if (S.k === 'open') { e.open2 = B.t + .05; if (S.t <= 0) { e.rs = {k: 'tel', t: .5, a: toP(e), col: 'rgba(255,60,50,.85)', go: a => { e.rs = {k: 'dash', t: .45, a}; }}; } return [0, 0]; }
    if (S.k === 'under') { e.under = true; if (S.t <= 0) { const [tx, ty] = nearestFloor(clamp(p.x + rnd(-.6, .6), 1.4, CO - 1.4), clamp(p.y + rnd(-.6, .6), 1.6, RO - 1.6), e.br); zone(tx, ty, owPressure?1.15:.85, BURROW_W, .12, 8, 'dark'); e.rs = {k: 'rise', t: BURROW_W, x: tx, y: ty}; /* 潜行の予告 1.0秒（前は0.7秒） */ } return [to[0] * 1.2, to[1] * 1.2, e.spd * 1.6]; }
    if (S.k === 'rise') { if (S.t <= 0) { e.under = false; landEnemy(e, S.x, S.y); fx('fx_smoke', e.x, e.y, 1.1, .4); const n=owPressure?9:5;for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(.5); shoot(e.x + Math.cos(a) * .45, e.y + Math.sin(a) * .45, a, owPressure?3.4:2.5, {dmg: 5}); } /* 出たときの5発は、体の外から（予告の床と重ならない） */ e.rs = null; e.cd = rnd(5, 6.2); } return [0, 0]; }
    if (S.k === 'fuse') { e.hit = Math.sin(B.t * 30) > 0 ? .07 : 0; e.sq = .3; if (S.t <= 0) { e.rs = null; spark(e.x, e.y - .4, 14, '#ffb050', 9); se('bomb'); hurt(e, 1e9, {sub: true, noStats: true}); } return [0, 0]; }
  }
  switch (r) {
    case 'homing': if (ready() && dA < (owPressure?9.5:7)) { e.cd = 3.6;
      if(owPressure){const fan=[-.78,-.39,0,.39,.78];e.rs={k:'tel',t:.95,a:toP(e),col:'#ffad82',len:7,multi:fan,projectile:true,go:a=>{for(const m of fan)shoot(e.x,e.y,a+m,m===0?3.1:4.15,{home:m===0?1.2:0,bn:m===0?0:1,dmg:6,l:5,r:.15});}};}
      else shoot(e.x, e.y, toP(e), 2.2, {home: 1.2, dmg: 6, l: 5}); } return keep(3.5, 6);
    case 'fan': if (ready() && dA < (B.co.id==='glacier'&&B.li<2&&!B.hard?8:7) && sees()) { e.cd = 3.6; e.sq = 1; e.rs = {k: 'wind', t: .55, go: () => { const a = toP(e),n=B.co.id==='glacier'&&B.li<2&&!B.hard?4:2; for (let i = -n; i <= n; i++) shoot(e.x, e.y, a + i * .26, 3, {dmg: 5}); }}; } return keep(3, 5.5);
    case 'wave': if (ready() && dA < 8) { e.cd = 3.4; const a = toP(e); for (const q of [-.45, .45]) shoot(e.x, e.y, a + q, 2.4, {wv: 1.1, dmg: 6}); } return keep(3.5, 6);
    case 'ring': if (ready() && dA < 6) { e.cd = 4.4; B.fx.push({k: 'ring', tell:true,x: e.x, y: e.y, t: 0, l: .9, col: '#ffe27a', r: 1.6}); e.rs = {k: 'wind', t: .9, go: () => { const n=owPressure?16:8;for (let i = 0; i < n; i++) shoot(e.x, e.y, i * TAU / n + e.t, owPressure?3.65:2.6, {dmg: 5,...(owPressure?{bn:1,l:6.8,r:.17}: {})}); }}; } return keep(2.5, 4.5);
    case 'mortar': if (ready() && dA < (owPressure?11:9)) { e.cd = 4; const frost=B.co.id==='glacier'&&B.li<2&&!B.hard; zone(p.x,p.y,owPressure?1.6:frost?1.20:.9,frost?1.40:1.2,owPressure?.5:.3,8,frost?'ice':'fire'); } return keep(4, 7);
    case 'kite': if (ready() && dA < 7 && sees()) { e.cd = 2.6; shoot(e.x, e.y, toP(e), 3.4, {dmg: 6}); } return keep(3, 5.5);
    case 'sniper': if (ready() && dA < 11 && sees()) { e.cd = 4.8; e.rs = {k: 'tel', t: 1.1, lock: .4, track: true, a: toP(e), col: 'rgba(255,90,80,.75)', len: 12, go: a => shoot(e.x, e.y, a, 8, {dmg: 9})}; } return keep(5, 8);
    case 'orbit': { if (!sees()) return path(); /* 見えないときは壁を回って近づく（前は壁に引っかかって何分も動けないことがあった） */ e.oa += dt * .8; const tx = p.x + Math.cos(e.oa) * 3, ty = p.y + Math.sin(e.oa) * 3, l = hyp(tx - e.x, ty - e.y) || 1; if (ready() && sees()) { e.cd = 2.6; shoot(e.x, e.y, toP(e), 3, {dmg: 6}); } return [(tx - e.x) / l, (ty - e.y) / l]; }
    case 'lancer': if (ready() && dA < (owPressure?7:5.5) && sees()) { e.rs = {k: 'tel', t: owPressure?.88:.65, a: toP(e), col: 'rgba(255,60,50,.85)',...(owPressure?{len:6.1}:{}),go: a => { e.rs = {k: 'dash', t: owPressure?.65:.45, a,...(owPressure?{speed:9.4}:{})}; }}; } return d > 3 ? path() : side;
    case 'feint': if (ready() && dA < 5.5 && sees()) { e.rs = {k: 'tel', t: .55, a: toP(e), col: 'rgba(255,255,255,.8)', go: () => { e.rs = {k: 'open', t: .65}; }}; } return d > 3 ? path() : side;
    case 'summon': if (ready() && dA < 9) { e.cd = 6; const mine = B.en.filter(q => q.from === e && !q.dead).length; if (mine < 3) for (let i = 0; i < 2; i++) { const a = rnd(TAU), x = e.x + Math.cos(a), y = e.y + Math.sin(a); if (!solid(x, y)) { const q = addEnemy('mini', x, y, true); q.from = e; B.total++; fx('fx_dark', q.x, q.y, .9, .35); } } } return keep(4, 7);
    case 'healer': if (ready()) { e.cd = 2.5; let t = null, w = 0; for (const q of B.en) if (q !== e && !q.dead && !q.big && hyp(q.x - e.x, q.y - e.y) < 4.5 && q.max - q.hp > w) { w = q.max - q.hp; t = q; } if (t) { t.hp = Math.min(t.max, t.hp + t.max * .3); e.beam = {q: t, until: B.t + .6}; fx('fx_heal', t.x, t.y - .5, .9, .4); } } return keep(3.5, 6.5);
    case 'aura': for (const q of B.en) if (q !== e && !q.dead && hyp(q.x - e.x, q.y - e.y) < 2.6) q.auraT = B.t + .2; return d > 2.5 ? path() : side;
    case 'bomber': if (d < 1.4 && e.born > .8) { e.rs = {k: 'fuse', t: 1.1}; zone(e.x, e.y, 1.6, 1.1, .15, 11, 'fire'); return [0, 0]; } return path();
    case 'burrow': if (ready() && dA < 9) { const m = (e.bn = (e.bn ?? Math.floor(rnd(3))) + 1) % 3; /* 潜る・土くれ投げ・地走りを順に（潜るのは3回に1回。2026-12-28 春さん「間延びする」） */
      if (m === 0) { e.rs = {k: 'under', t: 1.5}; fx('fx_smoke', e.x, e.y, 1, .4); }
      else if (m === 1) { e.cd = rnd(3.6, 4.6); fx('fx_smoke', e.x, e.y - .3, .8, .3); se('throw'); for (let i = 0; i < 3; i++) { const x = clamp(p.x + rnd(-1.7, 1.7), 1.4, CO - 1.4), y = clamp(p.y + rnd(-1.7, 1.7), 1.6, RO - 1.6); if (!solid(x, y)) zone(x, y, owPressure?1.0:.7, 1.0, .12, 7, 'dark'); } } /* 土くれ投げ: 3つの床（予告1.0秒） */
      else { e.cd = rnd(3.8, 4.8); const a = toP(e); se('quake'); for (let i = 1; i <= 7; i++) { const x = e.x + Math.cos(a) * i * .85, y = e.y + Math.sin(a) * i * .85; if (solid(x, y)) break; later(i * .07, () => { if (B) zone(x, y, owPressure?.78:.55, .75, .12, 7, 'dark'); }); } } } /* 地走り: 主人公の方へ床が順に割れる（予告0.75秒） */
      return keep(3, 6);
    case 'mason': if (ready() && dA < 8) { e.cd = 5; for (let n = 0, i = 0; i < 30 && n < 2; i++) { const a = rnd(TAU), rr = rnd(1.5, 2.4), x = Math.floor(p.x + Math.cos(a) * rr), y = Math.floor(p.y + Math.sin(a) * rr); if (x < 1 || y < 2 || x > CO - 2 || y > RO - 3 || B.m[y][x] || B.grw.some(w => w.x === x && w.y === y)) continue; B.grw.push({x, y, t: 0}); n++; } } return keep(3.5, 6);
  } return path(); }
/* ---------- 雑魚のスキル（開発用の案・数字は仮）。森の1層はなし。それ以降はみんな持つ。深い層・うしろのコースほど強く、3層は2つ ---------- */
const SKILLS = {shield: {name: '盾', col: '#cfe0ff'}, quick: {name: '俊足', col: '#7dff9a'}, blink: {name: 'またたき', col: '#c07aff'}, regen: {name: '再生', col: '#5dffb0'}, rage: {name: '逆上', col: '#ff5a3a'}};
/* 詠唱（2026-12-27 春さん）: 通常の技は文字なし。必殺技とギミックの前だけ、敵ごとの祝詞／決めゼリフ（人型は日本語・人外はネヴラ文字）。同じ敵は CH_CD 秒あける（仮） */
const CH_CD = 6, CH_L = 1.5;
function chant(e, kind){ if (!window.CHANT || !e.big || e.dead) return null; const nm = e.big.name, c = CHANT.chantOf(nm, kind, B.co.id, e.gims ? e.gims[0] : e.big.gim,B.phaseIndex||1); if (!c) return null; if (kind === 'g' && B.t < (e.chT || 0)) return null; e.chT = B.t + CH_CD; B.chants = (B.chants || []).filter(q => q.e !== e); B.chants.push({e, c, kind, t: 0, l: kind === 'sp' ? 1.6 : CH_L}); B.chN = (B.chN || 0) + 1; (B.chLog = B.chLog || []).push({nm, kind, j: c.j || null, n: c.n || null}); return c; }
function mobSkill(e){
  const lv = B.co.combatLv || B.co.lv || 1, li = B.li; if (lv === 1 && li === 0) return;
  const pw = 1 + .08 * (lv - 1) + .35 * li, ks = Object.keys(SKILLS); e.sks = []; e.skP = pw;
  for (let i = 0; i < (li >= 2 && B.T && B.T.sk3 ? 3 : li >= 2 || (B.T && B.T.sk2 && li >= 1) ? 2 : 1); i++) { /* うしろのコースは2層から スキル2つ */ const c = ks.filter(k => !e.sks.includes(k)); e.sks.push(c[Math.floor(battleRandom() * c.length)]); }
  if (e.sks.includes('shield')) e.shieldF = true; if (e.sks.includes('quick')) e.spd *= 1.15 + .12 * pw; if (e.sks.includes('blink')) e.bkC = rnd(2, 4);
}
function skStep(e, dt){
  const pw = e.skP, p = B.p;
  if (e.orbSealUntil > B.t && !e.bkW) return;
  if (e.sks.includes('regen') && !e.under && B.t - (e.lhS || 0) > 2.5 && e.hp < e.max) { e.hp = Math.min(e.max, e.hp + e.max * .02 * pw * dt / (LK ? LK.hp[B.li] : 1)); /* 長期戦でHPを増やしたぶん、再生の割合は下げる（回復する量は前と同じ） */ if (battleRandom() < dt * 4) spark(e.x, e.y - e.h * .5, 2, '#7dff9a', 3); }
  if (e.sks.includes('rage') && !e.rg && e.hp < e.max / 2) { e.rg = true; e.spd *= 1.2 + .1 * pw; se('growl'); }
  if (e.rg) e.cd -= dt * (.2 + .1 * pw);
  if (e.sks.includes('blink') && !e.under) { if (e.bkW) { if (B.t >= e.bkW) { e.bkW = 0; e.bkC = rnd(4, 6) / pw; for (let i = 0; i < 30; i++) { const x = p.x + rnd(-4.5, 4.5), y = p.y + rnd(-4.5, 4.5), d = hyp(x - p.x, y - p.y); if (d > 2.2 && d < 4.5 && x > 1.2 && x < CO - 1.2 && y > 1.2 && y < RO - 1.2 && bodyClear(x, y, e.br)) { landEnemy(e, x, y); break; } } fx('fx_dark', e.x, e.y - .4, 1, .4); se('appear'); } }
    else if ((e.bkC -= dt) <= 0) { e.bkW = B.t + .6; fx('fx_dark', e.x, e.y - .4, 1, .5); se('vanish'); } } /* 0.6秒の予告のあと、近くへ */
}
/* ボスの衝撃波。青白い光の粒は無害な予告、ちょうど1秒後に同心・同速度で赤橙の実波。
   予告から実波の出発点・速度・幅を共有するので、ボスが移動しても予告と判定がずれない。 */
const WAVE_LEAD = 1, WAVE_START = .6, WAVE_MAX = 22;
// 宇宙の早い関門：軌道衝撃波。第1層ボス・第2層の通常エリートと1〜2層の通常戦で、
// 回避を覚えたプレイヤーが反撃できる余地を作る。稀少敵と第3層の波は従来通り。
// 通常戦には波を出す星の魔法使いを同時に1体だけ。生存者から選ぶので倒して止められる。
const spacePulseNormal=e=>B.kind==='battle'&&!B.rare&&e.k==='shot'&&!e.nr&&!e.big&&B.en.find(q=>!q.dead&&q.k==='shot'&&!q.nr&&!q.big)===e;
const spacePulseFight = e => B.co.id==='space'&&!e.rare&&!B.rareBoss&&((B.li===0&&e.boss)||(B.li===1&&e.big&&!e.boss)||(B.li<2&&spacePulseNormal(e)));
// 高難度の各通常コース：一度に1体の術者だけが広い衝撃波を使用。倒す・ブレイク・回避で対処できる。
const hardPulse=e=>!!B.hard&&B.co.id!=='overworld'&&!B.lab&&!B.rift&&!e.rare&&!B.rareBoss&&
  !spacePulseFight(e)&&((e.boss||e.big)||spacePulseNormal(e));
// 森・洞窟の初戦以外と第一層ボス。森の第二層では通常エリート・ボスにも同じ予告。三層・高難度は不変。
const entryWave=e=>!B.hard&&!B.lab&&!B.rift&&!e.rare&&!B.rareBoss&&['forest','cave'].includes(B.co.id)&&((B.li===0&&e.boss)||(forestEntry()&&B.li===1&&(e.big||e.boss))||(B.li<2&&B.row>0&&spacePulseNormal(e)));
// 砂漠の通常戦では射手1体だけ、短い小砂嵐を使う。撃つ間は他の射撃を休止する。
const desertCaster=e=>!e.dead&&!e.under&&!e.big&&!e.mini&&!e.pin&&(e.k==='shot'&&!e.nr||['fan','mortar','wave','ring','homing','kite'].includes(e.nr));
const desertMobWave=e=>B.kind==='battle'&&!B.rare&&desertCaster(e)&&B.en.find(desertCaster)===e;
const desertWave = e => B.co.id==='desert'&&B.li<2&&!B.hard&&!B.lab&&!B.rift&&!e.rare&&!B.rareBoss&&(e.boss||e.big||desertMobWave(e));
// 混生圏の通常戦でも、1体だけが世界の輪を放つ。倒す・ブレイク・回避が対処法。
const owEarlyWave=e=>B.co.id==='overworld'&&!B.hard&&B.depth===1&&B.kind==='battle'&&!B.lab&&!B.rift&&desertCaster(e)&&B.en.find(desertCaster)===e;
function waveStep(e, dt){
  if(e.big?.id==='l3_storykeeper'&&B.en.some(q=>q.cardBeast==='moon'&&!q.dead))return;
  if(B.co.id==='overworld'&&B.depth>=3&&B.rw?.some(w=>w.owTerrain&&!w.cancel&&w.r<w.maxR))return;
  const space=spacePulseFight(e), normal=spacePulseNormal(e), sand=desertWave(e), sandMob=sand&&!e.big&&!e.boss, pressure=hardPulse(e), entry=entryWave(e), ow=owEarlyWave(e), wave=ow?{v:5.9}:entry?{v:5.8}:pressure?{v:6.6}:space?{v:6.6,f:normal?1.65:2.0}:sand?{v:sandMob?(B.li===0?5.6:5.0):(B.li===0?5.7:6.3)}:B.T?.wave;
  if (!wave || (!sand&&!pressure&&!entry&&!ow&&!B.T) || (!e.boss&&!space&&!sand&&!pressure&&!entry&&!ow) || e.dead || e.down > B.t) return;
  if (e.wvW) return;
  e.wvC = (e.wvC ?? (ow?2.5:entry?(forestEntry()?(normal?2.0:2.4):(normal?3.3:3.5)):pressure?2.2:sand?(sandMob?(B.li===0?2.4:2.5):2.0):space?3:5)) - dt*(e.apexRage?1.35:1);
  if (e.wvC <= 0 && !((space||pressure||entry)&&(e.waveClear>B.t||e.wind>0||B.rw?.some(w=>(w.space||w.pressure||w.entry)&&!w.cancel&&w.r<(w.maxR||WAVE_MAX)))) && !e.act && !e.apexGate && !(e.orbSealUntil > B.t)) {
    if(ow&&(e.wind>0||e.rs||e.waveClear>B.t||(B.rw||[]).some(w=>w.ow&&!w.cancel&&w.r<w.maxR)))return;
    if(sand&&((sandMob&&(e.wind>0||e.rs||e.waveClear>B.t))||(B.rw||[]).some(w=>w.sand&&!w.cancel&&(sandMob||!w.hit)&&w.r<w.maxR)))return;
    e.wvC = ow?6.2:entry?(forestEntry()?5.2:7.5):pressure?(normal?4.3:5.0):sand?(sandMob?(B.li===0?4.2:4.7):B.li===0?4.0:3.6):rnd(6.5, 8.5) / (wave.f || 1); e.wvW = B.t + WAVE_LEAD;
    (B.rw = B.rw || []).push({owner:e,x:e.x,y:e.y,age:0,r:WAVE_START,previewR:WAVE_START,v:(wave.v||6.5)*(e.apexRage?1.16:1),dmg:ow?17:entry?(forestEntry()?(normal?(B.li===0?15:18):22):(normal?(B.li===0?10:12):16)):pressure?(normal?20:27):sand?(sandMob?17:23):space?(normal?16:28):e.apexRage?18:14,space,sand,sandMob,pressure,entry,ow,th:.55,maxR:ow?12:sand?(sandMob?(B.li===0?10.0:7.8):12):WAVE_MAX,hit:false,live:false});
    if(sand&&!e.sandTold&&B.txt.length<40){e.sandTold=true;B.txt.push({x:e.x,y:e.y-e.h,t:0,v:'砂嵐の輪',w:1,col:'#ffdf8c'});}
    se('tel'); e.hit = .25;
  }
}
function waveAdvance(dt){
  if (!B.rw) return;
  const p=B.p;
  for(const w of B.rw){
    // 発射前に倒された・ブレイクされたときは予告ごと消す。実波は既発射の弾と同じ扱い。
    if(!w.live && (w.owner.dead || w.owner.down > B.t)){w.owner.wvW=0;w.cancel=true;continue;}
    w.age+=dt;w.previewR=WAVE_START+w.v*w.age;
    const lead=w.lead??WAVE_LEAD;
    if(w.age+1e-9<lead)continue; // 予告ではダメージ・無敵消費・回避成功判定を一切行わない
    if(!w.live){
      w.live=true;w.owner.wvW=0;
      if(w.sandMob||w.ow)w.owner.waveClear=B.t+w.maxR/w.v+.20;
      else if(w.space||w.pressure||w.entry)w.owner.waveClear=B.t+Math.hypot(CO-2,RO-2)/w.v+.2; // 実波が全域を抜けるまで別の必殺技を予約しない
      else if((w.sand||B.hard||B.co.strictDepth)&&w.owner.big&&!w.owner.rare)w.owner.waveClear=B.t+(w.sand?.85:.65);
      se('sp_go');B.shake=Math.max(B.shake,.2);
    }
    w.r=WAVE_START+w.v*Math.max(0,w.age-lead);
    if(!w.hit && Math.abs(hyp(p.x-w.x,p.y-w.y)-w.r)<w.th){
      w.hit=true;
      if(!(p.inv>0))damage(w.dmg||14,w.physical?{physical:true}:null);
      else if(p.roll){if(B.txt.length<40)B.txt.push({x:p.x,y:p.y-1.5,t:0,v:'貫通！',w:1});se('dodge');if(!p.roll.dg){p.roll.dg=1;justBurst(w);nkShadow();}}
    }
  }
  B.rw=B.rw.filter(w=>!w.cancel&&w.r<(w.maxR||WAVE_MAX));
}
// Smaller altered attackers cannot summon, split, drop items, heal elites or
// stack broad attacks. The range warning is a fixed-origin glow; aim never updates
// during its windup, and an elite or floor forecast takes precedence.
function mobDangerActive(e){
  const p=B.p,owners=volleyOwners().filter(q=>q&&!q.dead);
  return owners.some(q=>q.act&&q.act.t<q.act.w)||B.hz.some(h=>!h.mine&&!h.dead&&hyp(p.x-h.x,p.y-h.y)<h.r+1.2);
}
function stepRiftMob(e,dt,k,d){
  const p=B.p,shot=e.k==='shot';let mx=0,my=0,sp=e.spd*k;
  if(e.riftTell){
    const a=e.riftTell;a.t+=dt;
    if(e.mute>B.t||mobDangerActive(e)||hyp(e.x-a.x,e.y-a.y)>.42||!bodyClear(a.x,a.y,.20)){e.riftTell=null;e.cd=.7;return;}
    if(a.t>=a.w){
      const v=3.1*B.P.ebul*B.asc.bullet*(B.T?.ebs||1);
      for(const q of a.rays){const len=Math.min(q.len,quakeWall(a.x,a.y,q.angle,q.len));if(len>.3)shoot(a.x,a.y,q.angle,3.1,{dmg:6,r:.13,l:len/Math.max(.1,v),ex:{bn:0,riftMobShot:true}});}
      e.riftTell=null;e.cd=rnd(2.9,4.2);B.riftMobShotN=(B.riftMobShotN||0)+1;
    }
    return;
  }
  if(shot&&!(e.mute>B.t)&&d<8&&e.cd<=0&&e.born>.9&&los(e.x,e.y,p.x,p.y)&&!mobDangerActive(e)&&B.t>=(B.riftMobAttackAt||0)&&B.eb.filter(b=>b.riftMobShot&&!b.dead).length<4&&!B.en.some(q=>q.riftTell&&!q.dead)){
    const a=toP(e),x=e.x,y=e.y,w=.90,off=e.riftMob.origin==='smokebird'?[0]:[-.20,.20],rays=off.map(off=>{const angle=a+off,len=Math.min(5.5,quakeWall(x,y,angle,5.5));return {angle,len,x2:x+Math.cos(angle)*len,y2:y+Math.sin(angle)*len};}).filter(q=>q.len>.3);
    if(rays.length&&abyssVolleySafe(x,y,rays,w)){
      e.riftTell={x,y,w,t:0,rays};B.riftMobAttackAt=B.t+1.35;fx('fx_dark',x,y-.30,1.0,w);se('tel');return;
    }else e.cd=.4;
  }
  if(!shot||d>4.3||!los(e.x,e.y,p.x,p.y)){const v=step(B.flow,e.x,e.y)||[0,0];[mx,my]=v;}
  else if(d<2.6){mx=-(p.x-e.x)/(d||1);my=-(p.y-e.y)/(d||1);}
  for(const q of B.en){if(q===e||q.dead)continue;const x=e.x-q.x,y=e.y-q.y,len=hyp(x,y);if(len<e.r+q.r+.15&&len>.001){mx+=x/len*.85;my+=y/len*.85;}}
  // Keep at least one way out: melee is slowed as a major tell or floor attack plays.
  if(mobDangerActive(e))sp*=.52;
  move(e,mx*sp*dt,my*sp*dt,e.br);look(e,mx,dt);
  if(hyp(p.x-e.x,p.y-e.y)<e.r+.25&&e.born>.65)damage(e.touch,e,true);
}
function stepEnemy(e, dt){
  if(e.orbWaterMark||e.orbBubbleMark){orbMarkTick(e);if(e.dead)return;}
  if (e.eyeOf) { e.born += dt; e.t += dt; e.hit = Math.max(0, e.hit - dt); if (e.eyeOf.dead && !e.dead) { e.dead = true; } return; } /* 四つ眼の術師の眼: 術師が動かす */
  if(e.apexGate&&B.t>=e.apexGate.until){e.apexTimeouts=(e.apexTimeouts||0)+1;releaseApexGate(e);} // 状態異常等が続いても防壁は永久に残らない
  if(e.big?.id==='l3_towerknight'){repairEnemy(e);towerTurnStep(e,dt);return;}
  repairEnemy(e); // 壁の中に取り残された地上の敵も、足元が入るいちばん近い床へ戻す
  if ((B.P.clock && B.t < 3) || B.stopT > 0) return; if (e.down > B.t) { e.t += dt; e.hit = Math.max(0, e.hit - dt); return; } /* ブレイク中は動かない */ /* 止まった時計・時の砂時計 */
  if(B.apex&&B.li===2&&e.boss&&!e.apexRage&&e.hp<e.max*.5){e.apexRage=true;se('roar');fx('fx_dark',e.x,e.y-e.h*.45,2.6,.7);B.txt.push({x:e.x,y:e.y-e.h,t:0,v:'終極・狂乱',w:1,col:'#ff917e'});}
  const p = B.p; e.born += dt; e.t += dt; e.hit = Math.max(0, e.hit - dt); if (e.kk > 0) e.kk = Math.max(0, e.kk - dt * 6.5); if (e.sq > 0) e.sq = Math.max(0, e.sq - dt * 5.5);
  if (e.burnT > 0) { e.burnT -= dt; hurt(e, e.burn * dt, {dot: true, src: e.burnSrc}); } if (e.poiT > 0 && !e.dead) { e.poiT -= dt; hurt(e, e.poiD * e.poi * dt, {dot: true, src: e.poiDSrc}); if (e.poiT <= 0) e.poi = 0; } if (e.dead) return;
  e.slow = Math.max(0, e.slow - dt); if (e.oil > 0) e.oil -= dt; if (e.wet > 0) { e.wet -= dt; if (battleRandom() < dt * 6 && B.fx.length < 200) B.fx.push({k: 'spark', x: e.x + rnd(-.3, .3), y: e.y - e.h * .6, vx: 0, vy: 2.2, t: 0, l: .35, col: '#6fc4ff'}); } const forcePhase=e.apexGate&&B.t-e.apexGate.at>2.5; if (e.stun > 0) { e.stun -= dt; if(!forcePhase)return; } if (e.frz > 0) { e.frz -= dt; if(!forcePhase)return; }
  if(e.labDummy)return; // 状態異常・実ダメージ計算は通常通り、AI・攻撃だけ止める
  const k = e.slow > 0 ? e.slowK : 1; let mx = 0, my = 0, sp = e.spd * k; e.cd -= dt * B.asc.rate * (e.apexRage?1.35:1) * (e.slow > 0 ? .75 : 1) * (LK ? LK.cd[B.li] : 1) * ((B.ebM || EB_MORE)[B.li] || 1) * (B.T ? (e.nr ? B.T.cd : e.big ? B.T.cdBig : B.T.cdAll) || 1 : 1); if(e.mirrorClone)return mirrorCloneStep(e,dt,k,hyp(p.x-e.x,p.y-e.y)); if (e.sks) skStep(e, dt); if (!B.abyss&&!B.riftElite&&(e.boss||spacePulseFight(e)||desertWave(e)||hardPulse(e)||entryWave(e)||owEarlyWave(e))) waveStep(e, dt); /* 開発用の調整案: 攻撃の回数（新しい雑魚・ほかの雑魚・エリートとボス） */
  if(owEarlyWave(e)&&(e.wvW||e.waveClear>B.t))return; // 予告中と実波が抜けるまでは通常射撃を重ねない
  if(B.co.id==='desert'&&!B.hard&&B.li<2&&!e.big&&(e.wvW||e.waveClear>B.t)&&desertCaster(e))return; // 砂の詠唱と射撃を重ねない
  const d = hyp(p.x - e.x, p.y - e.y);
  if(e.riftMob)return stepRiftMob(e,dt,k,d);
  if (e.rare) return stepRare(e, dt, k, d);
  if(e.cardBeast)return stepStoryBeast(e,dt,k,d);
  if(e.exileBow)return exileBow(e,dt);
  if (e.big) return stepBig(e, dt, k, d);
  if (e.burst) { e.burst.t -= dt; if (e.burst.t <= 0) { shoot(e.x, e.y, toP(e) + rnd(-.06, .06), 4, {dmg: 8}); e.burst.t = .18; if (--e.burst.n <= 0) e.burst = null; } }
  if (e.nr) { B._re = e; const v = stepRole(e, dt, d); B._re = null; mx = v[0]; my = v[1]; if (v[2] !== undefined) sp = v[2] * k * B.asc.move; } else if (e.k === 'shot'){
    e.gT -= dt; if (!e.goal || e.gT <= 0 || hyp(e.goal[0] - e.x, e.goal[1] - e.y) < .25) { if (e.gT <= 0) newGoal(e); }
    if (e.gf && hyp(e.goal[0] - e.x, e.goal[1] - e.y) > .25) { const s = step(e.gf, e.x, e.y); if (s) [mx, my] = s; }
    if (e.wvW||e.waveClear>B.t) { if(e.wind>0){e.wind=0;delete e.spaceAim;delete e.hardAim;delete e.entryAim;} } else if (e.wind > 0) { e.wind -= dt; mx = my = 0; if (e.wind <= 0) { if (!(e.mute > B.t)) shotBy(e); delete e.spaceAim;delete e.hardAim;delete e.entryAim; e.cd = e.d.cd * 1.02 * (B.hard ? B.hard.cd : 1) * rnd(.85, 1.25); } } else if (e.cd <= 0 && e.born > .8) { if (los(e.x, e.y, p.x, p.y)) { e.wind = spaceSpread(e)||hardSpread(e)||entrySpread(e)?.62:.38; if(spaceSpread(e)){e.spaceAim=toP(e);se('tel');}else if(hardSpread(e)){e.hardAim=toP(e);se('tel');}else if(entrySpread(e)){e.entryAim=toP(e);se('tel');} } else e.cd = .3; }
  } else {
    const m = e.d.pat;
    if (e.act){ // 突進・ワープ
      const a = e.act; a.t += dt; if (a.t < a.w) { mx = my = 0; } else if (a.k === 'dash') { if (a.t < a.w + .5) { move(e, Math.cos(a.a) * 7.5 * k * dt, Math.sin(a.a) * 7.5 * k * dt, e.br); } else { e.act = null; e.cd = rnd(2, 3.2); } } else if (a.k === 'warp') { fx('fx_dark', e.x, e.y, .9, .35); landEnemy(e, a.x, a.y); fx('fx_dark', e.x, e.y, .9, .35); e.act = null; e.cd = rnd(2.6, 4) / e.fast; }
    } else {
      const v = d < 1.2 || e.fly ? [(p.x - e.x) / (d || 1), (p.y - e.y) / (d || 1)] : step(B.flow, e.x, e.y); if (v) [mx, my] = v; if (e.loot) { const fx_ = -(p.x - e.x) / (d || 1), fy = -(p.y - e.y) / (d || 1), w = Math.sin(e.t * 3) * .7; mx = fx_ - fy * w; my = fy + fx_ * w; } /* 盗っ人は逃げる */ if (e.fly) { const w = Math.sin(e.t * 2.4) * .6; mx -= my * w; my += mx * w; }
      if (m === 'zigzag') { const w = Math.sin(e.t * 5) * .9, x = mx - my * w, y = my + mx * w, l = hyp(x, y) || 1; mx = x / l; my = y / l; } if (m === 'slide') { e.sx = (e.sx || 0) + (mx - (e.sx || 0)) * dt * 1.6; e.sy = (e.sy || 0) + (my - (e.sy || 0)) * dt * 1.6; mx = e.sx; my = e.sy; }
      if (m === 'dash' && e.cd <= 0 && d < 4.5 && los(e.x, e.y, p.x, p.y)) e.act = {k: 'dash', t: 0, w: .5, a: toP(e)};
      if (m === 'warp' && e.cd <= 0 && d > 2.5) { for (let i = 0; i < 12; i++){ const a = rnd(TAU), x = p.x + Math.cos(a) * 2.4, y = p.y + Math.sin(a) * 2.4; if (bodyClear(x, y, e.br)) { e.act = {k: 'warp', t: 0, w: Math.max(.45, .6 / e.fast), x, y}; break; } } }
    }
  }
  for (const q of B.en) if (q !== e) { const x = e.x - q.x, y = e.y - q.y, l = hyp(x, y); if (l < e.r + q.r && l > .001) { mx += x / l * .7; my += y / l * .7; } }
  if (e.fly) { e.x = clamp(e.x + mx * sp * dt, 1 + e.br, CO - 1 - e.br); e.y = clamp(e.y + my * sp * dt, 1 + e.br, RO - 1 - e.br); } else move(e, mx * sp * dt, my * sp * dt, e.br); look(e, mx, dt);
  if (d < e.r + .3 && !e.under) { if (e.thief) { if (!e.loot) steal(e); } else if (e.touch) damage(e.touch, e,true); } /* 潜っている間は当たらない（2026-12-28 春さん） */
  if (e.thief && e.loot && (e.escT -= dt) <= 0) { e.dead = true; fx('fx_smoke', e.x, e.y - .3, 1.3, .5); B.txt.push({x: e.x, y: e.y - 1.4, t: 0, v: '逃走……', w: 1}); }
}
function steal(e){ const n = Math.min(15, Math.max(0, ((B.run && B.run.gold) || 0) + B.coins)); B.coins -= n; e.loot = Math.max(1, n); e.escT = 5; e.spd *= 1.15; se('steal'); B.stolen = (B.stolen || 0) + n; B.txt.push({x: B.p.x, y: B.p.y - 1.4, t: 0, v: `盗難！ -${n}金`, w: 1, col: '#ffd24a'}); }
function look(e, mx, dt){ if (Math.abs(mx) > .2) e.face = mx > 0 ? 1 : -1; else if (Math.abs(B.p.x - e.x) > .4) e.face = B.p.x > e.x ? 1 : -1; e.lean += (clamp(mx, -1, 1) * .13 - e.lean) * Math.min(1, dt * 6); }
function zone(x, y, r, warn, dur, dmg, k, art){ if (B._re && B.T && B.T.dmg) dmg *= B.T.dmg; /* 開発用の調整案（予告の長さは変えない） */ if (warn > .3) se('trap'); if (B.P.lamp) {if(warn)warn = Math.min(warn,Math.max(.35, warn * .5));dmg*=1.25;} if (B.P.lampI && warn) warn *= 1.4; /* 消えかけの灯 */ B.hz.push({x, y, r, warn, t: 0, dur, dmg, k, art,...(art?.physical===true?{physical:true}:{})}); }
const hzK = () => ({glacier: 'ice', mirror: 'ice', volcano: 'fire', space: 'dark', ruins:'dark', cave: 'dark', forest: 'poison', desert: 'fire', overworld:'dark'})[B.co.id];
// エリート・ボスの技。 w=ためる時間 dur=続く時間
// Last encounters: all striking lines are locked through the full warning; all delayed
// fragment eruptions use the ordinary floor warning and damage paths.
function fragmentSpots(e,a){
 const pts=[];for(const d of [-1,1]){const x=e.x+Math.cos(a.a+d*Math.PI/2)*2.1,y=e.y+Math.sin(a.a+d*Math.PI/2)*2.1;if(!solid(x,y))pts.push([x,y]);}
 if(!pts.length)pts.push([e.x,e.y]);return pts;
}
function fragmentWarn(e,a){a.a=toP(e);a.spots=fragmentSpots(e,a);for(const [x,y] of a.spots)fx('fx_star',x,y-.25,1.05,1.15);}
function fragmentFire(e,a){const n=a.n||1;const [x,y]=a.spots[(n-1)%a.spots.length];for(const d of [-.38,0,.38])shoot(x,y,a.a+d,3.0,{dmg:9,r:.16,l:4});if(!solid(x,y))zone(x,y,.74,.95,.26,10,'dark');}
function erasureHit(e,a){
 if(a.erased)return;
 const dx=B.p.x-e.x,dy=B.p.y-e.y,c=Math.cos(a.a),s=Math.sin(a.a);if(dx*c+dy*s<=0||Math.abs(dy*c-dx*s)>=.5)return;
 a.erased=true;const hp=B.hp;damage(9,e);if(B.hp>=hp||B.state!=='play'||B.erased?.until>B.t)return;
 const slot=B.slots.slice().sort((a,b)=>(b.s.dmg||0)-(a.s.dmg||0))[0];if(!slot)return;
 B.erased={slot,until:B.t+4};B.q=B.q.filter(q=>q!==slot);B.txt.push({x:B.p.x,y:B.p.y-1.6,t:0,v:B.slots.length>1?'玉の意味を失った':'玉の意味が薄れた',w:1,col:'#e9b3f8'});se('dark');trayHud();
}
const glacierSpread=()=>B.co.id==='glacier'&&B.li<2&&!B.hard&&!B.lab&&!B.rift;
// Weapon strikes use directional contact with the real actor; all approach
// motions use short swept collision steps. No ghost teleports and no damage rings.
function shImpact(e){fx('fx_smoke',e.x,e.y-.3,1.2,.3);B.shake=Math.max(B.shake,.17);}
const EXILE_BURST=[.10,.08,.065],EXILE_PAN_BEAT=[.25,.22,.19];
const EXILE_RETREAT=[.12,.095,.08];
// An actual collision-radius sweep validates the proposed escape route first.
function exileClearRoute(e,x,y){const dx=x-e.x,dy=y-e.y,d=hyp(dx,dy);if(d<.15)return false;const n=Math.ceil(d/.085);for(let i=1;i<=n;i++)if(!bodyClear(e.x+dx*i/n,e.y+dy*i/n,e.br))return false;return true;}
function exileEscapeSpot(e,away,span=3.6,threat=null){const p=B.p,stage=e.exileStage||0,side=(e.exileEscapeSide=e.exileEscapeSide===1?-1:1),offset=[.27,.52,.78][stage]*side,dirs=threat?[away,away+Math.PI,-away,away+side*.45,away-side*.45]:[away+offset,away-offset,away,away+side*Math.PI/2,away-side*Math.PI/2];const now=hyp(p.x-e.x,p.y-e.y);
 for(const r of [span,span*.72,span*.46])for(const an of dirs){const x=e.x+Math.cos(an)*r,y=e.y+Math.sin(an)*r;if(!exileClearRoute(e,x,y))continue;
  if(threat){const vx=threat.vx,vy=threat.vy,len=hyp(vx,vy)||1;if(Math.abs((x-threat.x)*vy-(y-threat.y)*vx)/len<e.br+.42)continue;}else if(hyp(x-p.x,y-p.y)<now+Math.min(1.1,r*.42))continue;
  return{x,y,an,dist:r};
 }return null;
}
function exileRetreatBegin(e,a,t){const stage=e.exileStage||0,away=Math.atan2(e.y-B.p.y,e.x-B.p.x),q=exileEscapeSpot(e,away,[3.25,3.65,4.0][stage]);if(!q){a.retreat={done:true};return;}
 a.retreat={...q,start:t,fromX:e.x,fromY:e.y,used:0,duration:EXILE_RETREAT[stage],trailN:0};a.pose='rare_exile_motion_sprint';delete a.panAngle;e.exileTactical={phase:'retreat',at:B.t,target:[q.x,q.y]};se('lunge');fx('fx_smoke',e.x,e.y+.12,.66,.18);
}
function exileRetreatStep(e,a,dt){const q=a.retreat;if(!q||q.done)return;
 q.used=Math.min(q.duration,q.used+dt);const goalX=q.fromX+(q.x-q.fromX)*q.used/q.duration,goalY=q.fromY+(q.y-q.fromY)*q.used/q.duration,dx=goalX-e.x,dy=goalY-e.y,d=hyp(dx,dy),n=Math.max(1,Math.ceil(d/.085)),ox=e.x,oy=e.y;
 for(let i=1;i<=n;i++){const x=ox+dx*i/n,y=oy+dy*i/n;if(!bodyClear(x,y,e.br)){q.done=true;break;}e.x=x;e.y=y;}
 if(!set.soft&&q.trailN<2&&q.used/q.duration>=[.30,.70][q.trailN]){q.trailN++;if(B.fx.length<220)B.fx.push({k:'exileAfterimage',img:'rare_exile_motion_sprint',x:e.x,y:e.y,h:e.h,face:Math.cos(q.an)<0?1:-1,t:0,l:.13,alpha:.15});}
 if(q.used>=q.duration-1e-6||q.done){q.done=true;e.exileTactical={phase:'ready',at:B.t,target:[e.x,e.y]};a.pose='rare_exile_motion_guard';a.a=toP(e);fx('fx_smoke',e.x,e.y+.12,.65,.17);}
}
function exilePostStrike(e,a,t,dt){if(a.lastStrike===undefined||t<a.lastStrike+.13)return;if(!a.retreat)exileRetreatBegin(e,a,t);if(a.retreat&&!a.retreat.done)exileRetreatStep(e,a,dt);}

function exileTargetLock(e,a){delete a.panAngle;a.target={x:B.p.x,y:B.p.y};a.a=toP(e);e.face=Math.cos(a.a)<0?-1:1;}
function exileDashBegin(e,a,{roll=false,reach=1.15,side=true}={}){
 const p=a.target||B.p,phase=e.exileStage||0,angle=Math.atan2(p.y-e.y,p.x-e.x),d=hyp(p.x-e.x,p.y-e.y),duration=EXILE_BURST[phase];
 let x=p.x,y=p.y,stop=reach;let evasive=false;if(a.k==='exile_evade'&&a.evadeFrom){const b=a.evadeFrom,an=Math.atan2(b.vy,b.vx)+Math.PI/2,q=a.evadeSpot&&exileClearRoute(e,a.evadeSpot.x,a.evadeSpot.y)?a.evadeSpot:exileEscapeSpot(e,an,[2.5,2.8,3.0][phase],b);if(q){x=q.x;y=q.y;stop=.06;evasive=true;}else{x=e.x;y=e.y;stop=.06;evasive=true;roll=false;}}
 // Roll toward a visible flank, or away to the side if already in melee.
 if(roll&&side&&!evasive){
  const sign=(e.exileRollSide=e.exileRollSide===1?-1:1),angles=[angle+sign*Math.PI*.5,angle-sign*Math.PI*.5,angle+Math.PI];
  for(const an of angles){const tx=p.x+Math.cos(an)*1.55,ty=p.y+Math.sin(an)*1.55;if(bodyClear(tx,ty,e.br)){x=tx;y=ty;stop=.12;break;}}
 }
 const dist=hyp(x-e.x,y-e.y);
 a.dash={x,y,px:p.x,py:p.y,used:0,duration,stop,route:flow(x,y),speed:Math.min(230,Math.max(30,(dist-stop)/duration)),roll,evasive,travel:0,trailN:0,trailPlan:[.14,.42,.72].map(k=>Math.max(.2,dist-stop)*k)};
 a.dashDur=duration;a.dashAt=Math.max(0,a.t-a.w);a.a=angle;a.moveAngle=angle;
 if(roll){e.exileRollUntil=B.t+duration;e.gone=e.exileRollUntil;e.exileEvadeAt=B.t+[3.5,3.1,2.75][phase];se('roll');}
 else se('lunge');
 fx('fx_smoke',e.x,e.y+.12,.72,.19); // clay dust from actual feet on takeoff
}
function exileDashStep(e,a,dt){
 const q=a.dash;if(!q)return;
 const whole=Math.min(dt,Math.max(0,q.duration-q.used));q.used+=whole;let left=q.speed*whole;
 while(left>1e-6){
  const d=hyp(q.x-e.x,q.y-e.y);if(d<=q.stop+.008)break;
  const near=hyp(B.p.x-e.x,B.p.y-e.y);if(!q.evasive&&near<=e.br+.30)break;
  // The body is collision-tested at <=.085-tile intervals, even at 230 tiles/s.
  const h=Math.min(.085,left,d-q.stop),an=Math.atan2(q.y-e.y,q.x-e.x),v=step(q.route,e.x,e.y);
  const candidates=los(e.x,e.y,q.x,q.y)?[[Math.cos(an),Math.sin(an)],v]:[v,[Math.cos(an),Math.sin(an)]];
  const oldX=e.x,oldY=e.y;let moved=false;for(const dir of candidates){if(!dir)continue;const [vx,vy]=dir,nx=e.x+vx*h,ny=e.y+vy*h;
   if(bodyClear(nx,ny,e.br)){e.x=nx;e.y=ny;moved=true;break;}
   if(Math.abs(vx)>.05&&bodyClear(nx,e.y,e.br)){e.x=nx;moved=true;break;}
   if(Math.abs(vy)>.05&&bodyClear(e.x,ny,e.br)){e.y=ny;moved=true;break;}
  }
  if(!moved)break;left-=h;
  q.travel+=hyp(e.x-oldX,e.y-oldY);a.moveAngle=Math.atan2(e.y-oldY,e.x-oldX);
  // Render up to three real sampled poses in their collision-checked positions.
  if(q.trailN<3&&q.travel>=q.trailPlan[q.trailN]){
   const n=q.trailN++;if(!set.soft&&B.fx.length<220)B.fx.push({k:'exileAfterimage',img:q.roll?('rare_exile_roll_phase_'+Math.min(2,n)):'rare_exile_motion_sprint',x:e.x,y:e.y,h:e.h,face:Math.cos(a.moveAngle)<0?1:-1,t:0,l:.16,alpha:.21-n*.025});
  }
 }
 if(!q.landed&&q.used>=q.duration-1e-6){q.landed=true;if(q.travel>.20)fx('fx_smoke',e.x,e.y+.12,.65,.18);}
 // Point toward the originally locked player, never retarget a dodging player.
 a.a=Math.atan2(q.py-e.y,q.px-e.x);e.face=Math.cos(a.a)<0?-1:1;
 if(q.used>=q.duration-1e-6&&(a.k==='exile_pan'||a.k==='exile_combo'&&!a.finish?.some(f=>f.lock)))a.panAngle??=a.a;
}
const EXILE_FX={pan:['pan',2.65,.15],great:['sword',4.2,.27],lance:['spear',4.4,.19],flint:['flint',3.7,.29],club:['club',3.1,.23],scythe:['scythe',4.5,.24],blade:['cursed',3.1,.19]};
function exileWeaponFx(e,a,kind,r){const [img,w,l]=EXILE_FX[kind]||EXILE_FX.blade,an=a.a,dist=Math.min(r*.5,w*.39);const emit=(name,x,y,s,life,flip=1,style=kind)=>B.fx.push({k:'exileWeaponFx',img:name,x,y,s,l:life,t:0,rot:an,flip,style});emit('rare_exile_fx_'+img,e.x+Math.cos(an)*dist,e.y+Math.sin(an)*dist-.36,Math.min(w,r*1.3),l,kind==='pan'&&(a.chainIndex||a.strikes)%2===0?-1:1);if(kind==='great'){emit('rare_tower_fracture',e.x+Math.cos(an)*r*.48,e.y+Math.sin(an)*r*.48,4.2,.32,1,'fracture');B.shake=Math.max(B.shake,.25);}else if(kind==='club'||kind==='flint')B.shake=Math.max(B.shake,.18);}
function exileAttackHit(e,a,{kind='blade',r=2.6,dmg=9,width=1.0}={}){
 const phase=e.exileStage||0,an=a.a,p=B.p,dx=p.x-e.x,dy=p.y-e.y,d=hyp(dx,dy);
 const forward=dx*Math.cos(an)+dy*Math.sin(an),side=Math.abs(dx*Math.sin(an)-dy*Math.cos(an));
 const sx=e.x+Math.cos(an)*Math.min(r*.5,1.35),sy=e.y+Math.sin(an)*Math.min(r*.5,1.35)-.40;
 exileWeaponFx(e,a,kind,r);
 if(kind==='pan')se('clank');
 else if(kind==='great'||kind==='flint'||kind==='club'){shImpact(e);se('sp_hit');}
 else se('lunge');
 const inArc=kind==='lance'?forward>-.08&&forward<=r&&side<.56:d<=r&&forward>=-.10&&Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-an),Math.cos(Math.atan2(dy,dx)-an)))<=width;
 if(!inArc||!los(e.x,e.y,p.x,p.y))return false;
 const old=B.hp;damage(dmg+phase,e,true);if(B.hp<old){spark(p.x,p.y-.4,kind==='pan'?11:7,kind==='pan'?'#ffe5a1':'#e5d2b4',5.5);if(kind==='pan')B.shake=Math.max(B.shake,.07);}return B.hp<old;
}
function exileMelee({w=.52,r=2.6,dmg=11,repeat=1,reach=1.1,fire=false,roll=false,kind='blade'}={}){
 // The 0.25s post-lock strike still has a genuine reaction window after the tiny dash.
 return {w,dur:.40+repeat*.25,wind(e,a){exileTargetLock(e,a);a.pose=roll?'rare_exile_motion_crouch':null;se('warn');},
 go(e,a){exileDashBegin(e,a,{roll,reach});if(roll)a.pose='rare_exile_roll';},
 tick(e,a,dt){const t=a.t-a.w,phase=e.exileStage||0;
   if(a.dash.used<a.dash.duration)exileDashStep(e,a,dt);else if(roll)a.pose='rare_exile_cursed';
   const i=Math.min(repeat,1+Math.floor((t-.25)/.25));if(t>=.25&&i>(a.strikes||0)){a.strikes=i;exileAttackHit(e,a,{kind,r,dmg});if(i===repeat)a.lastStrike=t;
    if(fire)for(let j=1;j<=3;j++){const x=e.x+Math.cos(a.a)*j*1.0,y=e.y+Math.sin(a.a)*j*1.0;if(!solid(x,y))zone(x,y,.55,.55+j*.08,.35,8+phase,'fire');}}
   if(a.strikes===repeat)exilePostStrike(e,a,t,dt);
 },end(e){e.gone=Math.min(e.gone||0,B.t);e.exileRollUntil=0;}};
}
function exileChain({w=.55,ultimate=false}={}){
 // Every vessel rolls into the panchaku sequence; additional blows and a
 // different finisher make the later vessels more dangerous, not just faster.
 return {w,dur:3.8,wind(e,a){const phase=e.exileStage||0;exileTargetLock(e,a);a.pose='rare_exile_motion_crouch';a.chainIndex=0;
   a.panTimes=Array.from({length:3+phase},(_,i)=>.25+i*EXILE_PAN_BEAT[phase]);
   const fin=a.panTimes.at(-1)+.68;
   a.finish=[{at:fin,kind:phase===2?'great':'lance'}];if(ultimate)a.finish.push({at:fin+.78,kind:phase===2?'lance':'great'});
   a.exileEnd=a.finish.at(-1).at+.48;se('warn');
 },go(e,a){exileDashBegin(e,a,{roll:true});a.pose='rare_exile_roll';},
 tick(e,a,dt){const t=a.t-a.w;
   if(a.dash.used<a.dash.duration)exileDashStep(e,a,dt);
   if(t<a.panTimes[0])a.pose=t<a.dash.duration?'rare_exile_roll':'rare_exile_motion_panchaku_wind';
   if(a.chainIndex<a.panTimes.length&&t>=a.panTimes[a.chainIndex]){
     a.chainIndex++;a.lastPan=t;a.pose='rare_exile_pan';exileAttackHit(e,a,{kind:'pan',r:2.45,dmg:7,width:.95});
   }
   if(a.chainIndex&&t-a.lastPan>.095&&a.chainIndex<a.panTimes.length)a.pose='rare_exile_motion_panchaku_wind';
   for(const f of a.finish){
     if(t>=f.at-.30&&!f.hit){if(!f.lock){f.lock=true;exileTargetLock(e,a);}a.pose=f.kind==='great'?'rare_exile_greatlift':'rare_exile_motion_sprint';}
     if(t>=f.at-.18&&!f.dashed){f.dashed=true;exileDashBegin(e,a,{reach:f.kind==='great'?1.25:1.65});}
     if(f.dashed&&a.dash.used<a.dash.duration&&t<f.at)a.pose='rare_exile_motion_sprint';
     if(!f.hit&&t>=f.at){f.hit=true;a.pose=f.kind==='great'?'rare_exile_greatslam':'rare_exile_lance';
       exileAttackHit(e,a,{kind:f.kind,r:f.kind==='great'?3.65:4.15,dmg:f.kind==='great'?16:13,width:1.12});if(a.finish.every(z=>z.hit))a.lastStrike=t;}
   }
   if(a.finish.every(f=>f.hit))exilePostStrike(e,a,t,dt);
   if(t>=a.exileEnd){a.pose=null;a.t=a.w+3.8;} // actual recovery, then normal cooldown
 },end(e){e.gone=Math.min(e.gone||0,B.t);e.exileRollUntil=0;se('opening');}};
}
function exileThreat(e){
 // Only an actually incoming nearby player projectile may trigger an
 // independent defensive roll; never interrupt a weapon attack or recovery.
 if((e.exileEvadeAt||0)>B.t)return false;
 return B.balls.find(b=>{if(b.dead||!Number.isFinite(b.vx)||!Number.isFinite(b.vy))return false;
  const dx=e.x-b.x,dy=e.y-b.y,v=b.vx*b.vx+b.vy*b.vy;if(v<.001)return false;
  const t=(dx*b.vx+dy*b.vy)/v;return t>=.16&&t<=.43&&hyp(dx-b.vx*t,dy-b.vy*t)<e.r+.33&&los(b.x,b.y,e.x,e.y);
 });
}
// Actual alternating card turns, independent from generic boss AI. Turn duration uses the
// same combat clock as cooldowns and is not advanced by intro, pause or external animations.
const TOWER_CARDS={
 tower_slash:['強打','rare_iron_card_bash'],tower_whirl:['旋風','rare_iron_card_whirl'],
 tower_block:['防御','rare_iron_card_block'],tower_slam:['体当たり','rare_iron_card_block'],
 tower_offering:['供物','rare_iron_card_offering'],sp_demon:['悪魔形態','rare_iron_card_offering']
};
const TOWER_HANDS=[['tower_slash','tower_whirl','tower_block'],['tower_slam','tower_offering','tower_block'],['tower_slash','tower_slam','tower_whirl','tower_block']];
function towerNoAttack(){const e=B?.boss,q=e?.towerTurn;return !!(e?.big?.id==='l3_towerknight'&&(!q||q.side==='enemy'||B.t>=q.until)&&!B.forcedWin);}
function towerBeginEnemy(e){
 const n=(e.towerTurn?.round||0)+1,hand=[...TOWER_HANDS[(n-1)%TOWER_HANDS.length]],th=specialThresholds()[e.spN||0];
 if(th&&e.hp<e.max*th)hand.unshift('sp_demon');
 e.towerTurn={side:'enemy',round:n,hand,index:0,nextAt:B.t+.75,start:B.t};
 e.act=null;e.down=0;e.stun=0;e.frz=0;
 // No projectiles or pending attack orders may carry through an enemy turn.
 // Equipment and reload timers remain unchanged, and passive defense remains intact.
 for(const k of ['q','balls','fm','eggs','satNodes','satColors','cometTails','fiveBooms','fiveFlowers','fiveBlades','fiveMists','shapeReturns','killQueue','rainbowShots','g4Lines','g4Signs','g4ScienceFields','g4ResonancePoints','tur','virusAllies'])B[k]=[];
 B.hz=B.hz.filter(h=>!h.mine);B.g4Epoch=(B.g4Epoch||0)+1;B.later=B.later.filter(q=>q.keep);B.qT=0;se('warn');
}
function towerBeginPlayer(e){
 const q=e.towerTurn;e.towerTurn={side:'player',round:q.round,start:B.t,until:B.t+7,hand:[],index:0};e.act=null;
 B.eb=[];B.rw=[];B.hz=B.hz.filter(h=>h.mine);e.wvW=null;e.waveClear=0;B.spc=null;B.p.towerVulnerableUntil=0;B.towerFracture=null;se('opening');
}
function towerTurnStep(e,dt){
 if(e.dead)return;
 e.born+=dt;e.t+=dt;e.hit=Math.max(0,e.hit-dt);
 if(!e.towerTurn)towerBeginEnemy(e);
 const q=e.towerTurn;
 if(e.demon&&e.towerPowerAt<=B.t){e.towerStrength=Math.min(10,(e.towerStrength||0)+e.demon);e.towerPowerAt=B.t+4;}
 if(q.side==='player'){
   if(B.t>=q.until){towerBeginEnemy(e);return;}
   if(e.burnT>0){e.burnT-=dt;hurt(e,e.burn*dt,{dot:true,src:e.burnSrc});}
   if(e.poiT>0&&!e.dead){e.poiT-=dt;hurt(e,e.poiD*e.poi*dt,{dot:true,src:e.poiDSrc});if(e.poiT<=0)e.poi=0;}
   return;
 }
 if(e.burnT>0)e.burnT=Math.max(0,e.burnT-dt);if(e.poiT>0)e.poiT=Math.max(0,e.poiT-dt);
 const a=e.act;
 if(a){const P=PAT[a.k];a.t+=dt;if(a.t>=a.w){if(!a.went){a.went=true;P.go?.(e,a);}if(a.t<a.w+(P.dur||.1))P.tick?.(e,a,dt);if(a.t>=a.w+(P.dur||.1)){P.end?.(e,a);e.act=null;q.index++;q.nextAt=B.t+.36;}}return;}
 if(B.t<q.nextAt)return;
 if(q.index>=q.hand.length){if(!B.hz.some(h=>!h.mine&&!h.dead)&&!B.eb.length&&!(B.rw||[]).length)towerBeginPlayer(e);return;}
 const key=q.hand[q.index],P=PAT[key];if(key==='sp_demon')e.spN=(e.spN||0)+1;
 e.act={k:key,t:0,w:P.w};P.wind?.(e,e.act);
}
function towerHandDraw(){
 const e=B?.boss,q=e?.towerTurn;if(!q||e.dead||B.state!=='play')return;
 g.save();g.setTransform(DPR,0,0,DPR,0,0);
 const count=q.side==='enemy'?q.hand.length:0,sz=Math.min(T*.75,30),gap=5,total=count*(sz+gap)-gap,x0=W*.5-total*.5,y=18;
 g.textAlign='center';g.font='900 12px "LittleHexesClay","Noto Sans CJK JP",sans-serif';g.fillStyle='#fff3d7';g.strokeStyle='#3e251c';g.lineWidth=3;const label=q.side==='enemy'?'剣士のターン　'+Math.min(q.index+1,count)+' / '+count:'攻撃のターン　'+Math.ceil(Math.max(0,q.until-B.t))+'秒';g.strokeText(label,W*.5,y);g.fillText(label,W*.5,y);
 for(let i=0;i<count;i++){const [name,key]=TOWER_CARDS[q.hand[i]],im=IMG[key],x=x0+i*(sz+gap);if(im){g.globalAlpha=i<q.index?.35:i===q.index?1:.68;const h=sz*im.height/im.width;g.drawImage(im,x,y+5,sz,h);g.globalAlpha=1;}g.font='900 9px "LittleHexesClay","Noto Sans CJK JP",sans-serif';g.strokeText(name,x+sz*.5,y+sz*1.55+7);g.fillText(name,x+sz*.5,y+sz*1.55+7);}
 if(e.towerBlock>0){g.font='900 10px "LittleHexesClay","Noto Sans CJK JP",sans-serif';const v='防御 '+Math.ceil(e.towerBlock);g.strokeText(v,W*.5,count?y+sz*1.55+20:y+14);g.fillText(v,W*.5,count?y+sz*1.55+20:y+14);}g.restore();
}
// Iron knight's card combat: raw block is spent by incoming damage; a slam consumes remaining block.
function towerCard(e,a,name,asset){a.card=name;a.cardImg=asset;se('warn');}
function towerMeleeHit(e,r,n,angle=null,vulnerable=false){
  const p=B.p,dx=p.x-e.x,dy=p.y-e.y,d=hyp(dx,dy);
  if(d>r||!los(e.x,e.y,p.x,p.y)||angle!==null&&Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle)))>1.05)return false;
  const old=B.hp;damage(n+(e.towerStrength||0),e,true);
  if(vulnerable&&B.hp<old){p.towerVulnerableUntil=B.t+3.0;se('hurt');}
  return B.hp<old;
}
// The card and windup announce the attack. The target is captured once as the
// windup ends; a ~150ms burst crosses clear ground, never follows a later dodge.
const TOWER_DASH=.15,TOWER_REACH=1.42,TOWER_STRIKE=.24;
function towerDashBegin(e,a,t=0){
 const p=B.p,d=hyp(p.x-e.x,p.y-e.y);
 a.dash={x:p.x,y:p.y,at:t,used:0,speed:Math.min(110,Math.max(26,(d-TOWER_REACH)/TOWER_DASH)),route:flow(p.x,p.y)};
 a.a=Math.atan2(p.y-e.y,p.x-e.x);e.face=Math.cos(a.a)<0?-1:1;
 se('lunge');fx('fx_smoke',e.x,e.y-.2,.7,.18);
}
function towerDashStep(e,a,t,dt){
 if(!a.dash)towerDashBegin(e,a,0);
 const q=a.dash,whole=Math.min(dt,Math.max(0,TOWER_DASH-q.used));q.used+=whole;
 // Sweep the actual collision radius in short steps, including path corners.
 // A blocked charge ends at the obstruction rather than teleporting behind it.
 let left=q.speed*whole;
 while(left>1e-6){
   const d=hyp(q.x-e.x,q.y-e.y),near=hyp(B.p.x-e.x,B.p.y-e.y);
   if(d<=TOWER_REACH+.01||near<=e.br+.31)break;
   const h=Math.min(.105,left,d-TOWER_REACH),an=Math.atan2(q.y-e.y,q.x-e.x),v=step(q.route,e.x,e.y);
   const candidates=los(e.x,e.y,q.x,q.y)?[[Math.cos(an),Math.sin(an)],v]:[v,[Math.cos(an),Math.sin(an)]];
   let moved=false;
   for(const dir of candidates){if(!dir)continue;const [vx,vy]=dir,nx=e.x+vx*h,ny=e.y+vy*h;
     if(bodyClear(nx,ny,e.br)){e.x=nx;e.y=ny;moved=true;break;}
     if(Math.abs(vx)>.05&&bodyClear(nx,e.y,e.br)){e.x=nx;moved=true;break;}
     if(Math.abs(vy)>.05&&bodyClear(e.x,ny,e.br)){e.y=ny;moved=true;break;}
   }
   if(!moved)break;left-=h;
 }
 a.a=Math.atan2(q.y-e.y,q.x-e.x);e.face=Math.cos(a.a)<0?-1:1;
}
function towerImpact(e,r,kind='whirl',angle=0){
 if(kind==='slash'){
   B.towerFracture={at:B.t,face:e.face||1};
   fx('rare_tower_fracture',e.x+Math.cos(angle)*.85,e.y-.45+Math.sin(angle)*.85,r*1.7,.16);
   B.shake=Math.max(B.shake,.29);se('sp_hit');
 }else if(kind==='slam'){
   fx('fx_smoke',e.x,e.y-.2,r*1.25,.22);B.shake=Math.max(B.shake,.22);se('crumble');
 }else if(kind==='offering'){
   fx('fx_dark',e.x,e.y-.35,r*1.2,.24);shImpact(e);se('sp_hit');
 }else{
   fx('fx_blade',e.x,e.y-.4,r*1.02,.18);shImpact(e);se('lunge');
 }
}
function towerFractureDraw(){
 const q=B.towerFracture,im=IMG.rare_tower_fracture;if(!q||!im?.width||!im.height||B.state!=='play')return;
 const age=B.t-q.at,life=set.soft?.20:.32;if(age<0||age>=life)return;
 // A short material fissure on the viewing plane; alpha-only texture, never a
 // colored band or new hitbox. Keep the cut narrow and let it disappear quickly.
 const w=Math.hypot(W*.94,H*.90)*.94,h=w*im.height/im.width;
 g.save();g.setTransform(DPR,0,0,DPR,0,0);g.globalAlpha=(set.soft?.48:.82)*Math.min(1,(1-age/life)*2.6);
 g.translate(W*.5,H*.46);g.scale(q.face<0?-1:1,1);g.rotate(-Math.atan2(H*.84,W*.92)+.44);g.drawImage(im,-w*.5,-h*.5,w,h);g.restore();
}
function storyMask(e,a,kind){a.maskImg='rare_story_mask_'+kind;a.x=B.p.x;a.y=B.p.y;a.a=toP(e);se('warn');}
function storyGold(e,a){const reserved=[];for(const off of [-1.2,0,1.2]){const x=a.x+Math.cos(a.a+Math.PI/2)*off,y=a.y+Math.sin(a.a+Math.PI/2)*off;if(!bodyClear(x,y,.44))continue;zone(x,y,.54,.8,1.6,9,'smoke',{kind:'storyGold',img:'rare_story_gold'});reserved.push([x,y]);}return reserved;}
function storyHook(e,a,dt){const t=a.t-a.w,p=B.p;if(t<.26)return;const r=hyp(a.x-p.x,a.y-p.y);
 if(a.hooked===undefined){a.hooked=r<.75&&!p.roll&&p.inv<=0&&los(e.x,e.y,p.x,p.y);if(a.hooked){const hp=B.hp;damage(8,e,true);a.hooked=B.hp<hp;}}
 if(a.hooked&&!p.roll&&t<.95){const d=hyp(e.x-p.x,e.y-p.y);if(d>1.5)move(p,(e.x-p.x)/d*3.4*dt,(e.y-p.y)/d*3.4*dt,.27);}
}
// All weapon attacks close distance first; only the deployed prop shoots.
const PAT = {
 mentor_parry:{w:1.05,dur:.65,wind(e,a){a.a=toP(e);fx('fx_barrier_active',e.x,e.y-.8,2,1);},go(e,a){e.bar=B.t+.5;for(let i=-2;i<=2;i++)shoot(e.x,e.y,a.a+i*.3,3.2,{dmg:9,l:4});},end(e){e.bar=B.t;e.gOff=B.t+1.15;se('opening');}},
 mentor_fragments:{w:1.2,dur:1.2,wind:fragmentWarn,tick(e,a){if(every(a,.6))fragmentFire(e,a);}},
 // 引力の最中に即時光線は撃たない。引力が終わった瞬間の狙いを
 // 1.15秒固定予告し、回避可能になって初めて剥離の光線を発射する。
 threat_pull_beam:{w:1.05,dur:2.35,wind(e,a){a.a=toP(e);},tick(e,a,dt){
   const t=a.t-a.w;
   if(t<.70){const p=B.p,d=hyp(e.x-p.x,e.y-p.y);if(d>1.5&&!p.roll)move(p,(e.x-p.x)/d*1.4*dt,(e.y-p.y)/d*1.4*dt,.27);return;}
   if(a.beamAt===undefined){a.a=toP(e);a.beamAt=a.t;se('warn');}
   if(a.t-a.beamAt>=1.15)erasureHit(e,a);
 }},
 // 門から出す召喚＋時間差のワープ扇。門は本体を移動させず、発射源だけを移す。
 threat_gate_fan:{w:1.25,dur:2.0,wind(e,a){
   a.spots=[2.15,8.85].map(x=>[x,e.y,Math.atan2(B.p.y-e.y,B.p.x-x)]);
   a.summon=[];let n=Math.min(2,3-B.en.filter(q=>!q.dead&&!q.pin).length-B.warn.length);
   for(const x of [2.5,8.5]){const y=8.5;if(n>0&&bodyClear(x,y,.33)&&hyp(x-B.p.x,y-B.p.y)>2.8&&!taken(Math.floor(x),Math.floor(y))){a.summon.push([x,y]);n--;}}
 },go(e,a){for(const [x,y] of a.summon){if(bodyClear(x,y,.33)&&hyp(x-B.p.x,y-B.p.y)>2.5){B.warn.push({x,y,t:0,s:'rush',mi:true});B.total++;}}},
 tick(e,a){const t=a.t-a.w;if(t<1.00)return;
   if(t-1+1e-8>=(a.n||0)*.46){a.n=(a.n||0)+1;const q=a.spots[(a.n-1)%2],dir=q[2]+(a.n%2?.18:-.18);for(const off of [-.62,-.31,.31,.62])shoot(q[0],q[1],dir+off,3.1,{dmg:9,l:3.3,r:.15});}
 }},
 threat_erasure:{w:1.45,dur:.55,line:2,wind(e,a){a.a=toP(e);},tick:erasureHit},
 threat_split:{w:1.15,dur:.95,wind(e,a){a.a=toP(e);if(e.whiteCore)a.spots=[2.15,8.85].map(x=>[x,e.y,Math.atan2(B.p.y-e.y,B.p.x-x)]);},tick(e,a){if(every(a,.48)){const q=a.spots?.[(a.n-1)%2]||[e.x,e.y,a.a],t=q[2]+(a.n%2?.32:-.32);for(let i=-2;i<=2;i++)if(i!==0)shoot(q[0],q[1],t+i*.4,3.3,{dmg:10,l:3.5,r:.16,bn:e.whiteCore?1:0,wv:e.whiteCore ? .08 : 0});}}},
 sp_shelter:{w:1.6,dur:2.2,wind(e,a){a.a=toP(e);fx('fx_barrier_active',e.x,e.y-.7,2.8,1.4);},go(e,a){e.bar=B.t+.6;},tick(e,a){if(every(a,.72)){const n=16,o=a.a+(a.n-1)*.17;for(let i=2;i<n-1;i++)shoot(e.x,e.y,o+i*TAU/n,2.65,{dmg:10,l:4});}},end(e){e.bar=B.t;e.gOff=B.t+1.35;se('opening');}},
 sp_memory:{w:1.6,dur:2.8,wind:fragmentWarn,tick(e,a){if(every(a,.7))fragmentFire(e,a);}},
 sp_unmake:{w:1.7,dur:2.2,wind(e,a){a.a=toP(e);a.x=B.p.x;a.y=B.p.y;},tick(e,a){if(every(a,.72)){const off=(a.n-2)*1.35,side=a.a+Math.PI/2;for(let i=-2;i<=2;i++){if(i===0)continue;const x=a.x+Math.cos(a.a)*i*1.35+Math.cos(side)*off,y=a.y+Math.sin(a.a)*i*1.35+Math.sin(side)*off;if(x>1.4&&x<CO-1.4&&y>1.4&&y<RO-1.4&&!solid(x,y))zone(x,y,.73,1.15,.3,11,'dark',e.whiteCore?{kind:'erosion'}:undefined);}for(const d of [-.6,.6])shoot(e.x,e.y,a.a+d+(a.n-2)*.23,3.2,{dmg:9,l:4});}}},

  single3:{w:.4, dur:.7, tick(e, a){ if (every(a, .22)) shoot(e.x, e.y, toP(e), 4.2); }}, fan3:{w:.45, go(e){ for (const d of (glacierSpread()?[-.56,-.28,0,.28,.56]:[-.25,0,.25])) shoot(e.x, e.y, toP(e) + d, 3.7); }}, fan5:{w:.5, dur:.5, go(e){ this.f(e); }, f(e){ const n=glacierSpread()?3:2;for (let i = -n; i <= n; i++) shoot(e.x, e.y, toP(e) + i * .24, 3.5); }, end(e){ if (e.hp < e.max / 2) this.f(e); }},
  ring:{w:.6, dur:.6, go(e){ this.f(e, 0); }, f(e, o){ const n=glacierSpread()?(e.boss?18:14):(e.boss?14:11); for (let i = 0; i < n; i++) shoot(e.x, e.y, (i + o) / n * TAU, 2.7, {slow: B.co.id === 'glacier'}); }, end(e){ if (e.boss) this.f(e, .5); }},
  spiral:{w:.5, dur:2.4, tick(e, a){ if (every(a, .11)) { const t = a.t * 2.6; shoot(e.x, e.y, t, 2.9, {dmg: 8}); shoot(e.x, e.y, t + Math.PI, 2.9, {dmg: 8}); } }},
  home3:{w:.5, go(e){ for (const d of [-.8, 0, .8]) shoot(e.x, e.y, toP(e) + d, 2.6, {home: 1.5, r: .17, l: 4.5}); }}, bouncers:{w:.5, go(e){ const n = e.boss ? 6 : 4, o = rnd(1); for (let i = 0; i < n; i++) shoot(e.x, e.y, toP(e) + (i - (n - 1) / 2) * .42 + o * .1, 3.4, {bn: 3, r: .17, l: 7}); }},
  charge:{w:.65, dur:.62, wind(e, a){ a.a = toP(e); }, line: 1, tick(e, a, dt){ move(e, Math.cos(a.a) * 9 * dt, Math.sin(a.a) * 9 * dt, e.br); }},
  slam:{w:.8, dur:.35, wind(e, a){ [a.x, a.y] = nearestFloor(clamp(B.p.x, 1.6, CO - 1.6), clamp(B.p.y, 1.6, RO - 1.6), e.br); zone(a.x, a.y, 1.7, .8, .15, 16, 'smoke',{physical:true}); }, air: 1, go(e, a){ landEnemy(e, a.x, a.y); B.shake = .3; for (let i = 0; i < 8; i++) shoot(e.x, e.y, i / 8 * TAU, 3); }},
  rain:{w:.35, dur:1.5, tick(e, a){ if (every(a, e.hp < e.max / 2 ? .2 : .28)) { const x = clamp(B.p.x + rnd(-2, 2), 1.5, CO - 1.5), y = clamp(B.p.y + rnd(-2, 2), 1.5, RO - 1.5); zone(x,y,glacierSpread()?1.16:.95,glacierSpread()?1.10:.85,.3,11,hzK()); } }},
  lob:{w:.45, go(e){ const n = e.boss ? 5 : 4; for (let i = 0; i < n; i++) zone(clamp(B.p.x + (i ? rnd(-2.6, 2.6) : 0), 1.5, CO - 1.5), clamp(B.p.y + (i ? rnd(-2.6, 2.6) : 0), 1.5, RO - 1.5), 1.15, .95 + i * .12, B.co.id === 'forest' ? 2 : .25, 11, e.big.id === 'bomber' ? 'bomb' : hzK()); }},
  summon:{w:.6, go(e){ const n = Math.min(e.boss ? 3 : 2, 5 - B.en.length); for (let i = 0; i < n; i++) { const [x, y] = freeSpot(3); B.warn.push({x, y, t: 0, s: i % 2 ? 'shot' : 'rush', mi: true}); } }},
  warpfan:{w:.45, dur:.7, go(e){ fx('fx_dark', e.x, e.y, 1.5, .4); const s = freeSpot(3.2, 0, e.br); landEnemy(e, s[0], s[1]); fx('fx_dark', e.x, e.y, 1.5, .4); }, end(e){ const n = e.boss ? 3 : 2; for (let i = -n; i <= n; i++) shoot(e.x, e.y, toP(e) + i * .22, 3.6); }},
  beam:{w:.95, dur:.55, wind(e, a){ a.a = toP(e); }, line: 2, tick(e, a){ const q = B.p, dx = q.x - e.x, dy = q.y - e.y, f = dx * Math.cos(a.a) + dy * Math.sin(a.a), s = Math.abs(-dx * Math.sin(a.a) + dy * Math.cos(a.a)); if (f > 0 && s < .5) damage(16, e); }},
  prism:{w:1.05, dur:.5, multi: [-.62, 0, .62], wind(e, a){ a.a = toP(e); }, line: 2, tick(e, a){ for (const m of this.multi) { const q = B.p, c = Math.cos(a.a + m), s = Math.sin(a.a + m), dx = q.x - e.x, dy = q.y - e.y; if (dx * c + dy * s > 0 && Math.abs(dy * c - dx * s) < .5) damage(15, e); } }},
  // 事象圏限定。狭い予告時間のまま無闇に密度を増やさず、線・床・散弾の範囲を拡大する。
  // 5本の光線は正面の扇に限定。幅は従来同じ、遠距離の隙間と左右の退避領域を残す。
  ow_prism_wide:{w:1.30,dur:1.08,multi:[-1.12,-.56,0,.56,1.12],wind(e,a){a.base=toP(e);a.a=a.base-.42;},updateTell(e,a){if(Number.isFinite(a.base))a.a=a.base-.42+.84*clamp((a.t-a.w)/this.dur,0,1);},line:2,tick(e,a){for(const m of this.multi){const c=Math.cos(a.a+m),s=Math.sin(a.a+m),dx=B.p.x-e.x,dy=B.p.y-e.y;if(dx*c+dy*s>0&&Math.abs(dy*c-dx*s)<.5)damage(15,e);}}},
  // 運命の糸：10発ずつ2列。中央は開け、二列目だけ角度をずらす。照準は予告開始時に固定。
  ow_thread_cross:{w:1.0,dur:1.32,projectileTell:true,multi:[-1.08,-.90,-.72,-.54,-.36,-.18,.18,.36,.54,.72,.90,1.08],wind(e,a){a.a=toP(e);zone(B.p.x,B.p.y,1.58,1.28,.55,13,'dark');},tick(e,a){if(every(a,.5))for(const m of this.multi)shoot(e.x,e.y,a.a+m+(a.n-1)*.15,4.0,{dmg:9,l:5.2,r:.16,bn:1});}},
  // 着地点を先に示してから、より広い扇状弾。飛んだ後の0.95秒に発射角が分かる。
  ow_warpfan:{w:.60,dur:.95,projectileTell:true,multi:[-1.15,-.92,-.69,-.46,-.23,0,.23,.46,.69,.92,1.15],go(e,a){fx('fx_dark',e.x,e.y,1.5,.4);const s=freeSpot(3.2,0,e.br);landEnemy(e,s[0],s[1]);fx('fx_dark',e.x,e.y,1.5,.4);a.a=toP(e);a.fanTell=true;zone(B.p.x,B.p.y,1.48,1.05,.45,12,'dark');se('warn');},end(e,a){for(const m of this.multi)shoot(e.x,e.y,a.a+m,4.1,{r:.16,bn:1,l:5});}},
  // 床半径を拡大した運命の雨。各床に1.15秒の予告を置き、重なっても先行の床から逃れる時間を確保。
  ow_rain:{w:.5,dur:1.86,tick(e,a){if(every(a,.3)){const x=clamp(B.p.x+rnd(-2.2,2.2),1.5,CO-1.5),y=clamp(B.p.y+rnd(-2.2,2.2),1.5,RO-1.5);zone(x,y,1.75,1.2,.58,13,hzK());}}},
  clones:{w:.6, go(e){ // 鏡像: 左右を入れかえた場所に、こわれやすい分身が出る
    const n = Math.min(2, 4 - B.en.length); fx('fx_dark', e.x, e.y, 1.6, .4); for (let i = 0; i < n; i++){ let x = CO - e.x, y = i ? RO - e.y : e.y; if (solid(x, y) || hyp(x - B.p.x, y - B.p.y) < 2.4 || hyp(x - e.x, y - e.y) < 1.2) [x, y] = freeSpot(3); const q = addEnemy('shot', x, y, true); q.img = e.img; q.h = 2.3; q.r = .55; q.ghost = true; q.hp = q.max = 30 * B.sc; q.cd = 1 + i * .4; fx('fx_dark', q.x, q.y, 1.6, .4); } hud(); }},
  // Fixed signature attacks for layer-exclusive common elites.
  // No instant damage here: normal bullets, existing zone warnings, or a telegraphed rush;
  // modest counts, deliberate gaps, and locked target points give readable escape windows.
  bell_echo:{w:.75,dur:.8,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.58)){const n=9,o=a.a+(a.n%2)*TAU/n/2;for(let i=1;i<n;i++)shoot(e.x,e.y,o+i*TAU/n,2.65,{dmg:8});}}},
  lamp_path:{w:.65,go(e){const a=toP(e);for(let i=1;i<=4;i++){const x=e.x+Math.cos(a)*i*1.25,y=e.y+Math.sin(a)*i*1.25;if(!solid(x,y))zone(x,y,.72,.8+i*.15,.55,9,'fire');}}},
  thread_cross:{w:.7,dur:.65,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.5))for(const d of [-1,0,1])for(const q of [-1,1])shoot(e.x,e.y,a.a+q*(.5+d*.26)+(a.n-1)*.25,3.3,{dmg:8,l:4});}},
  mask_duet:{w:.58,dur:.7,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.55)){const sign=a.n===1?-1:1;for(let i=0;i<5;i++)shoot(e.x,e.y,a.a+sign*(.18+i*.24),3.1,{dmg:8});}}},
  seal_press:{w:.65,go(e){const a=toP(e),p=B.p;for(const k of [-1,1])for(const d of [0,1]){const x=p.x+Math.cos(a+Math.PI/2)*k*(1.5+d*.8),y=p.y+Math.sin(a+Math.PI/2)*k*(1.5+d*.8);if(!solid(x,y))zone(x,y,.85,.95+d*.25,.3,11,'smoke');}}},
  candle_wind:{w:.7,dur:1.2,tick(e,a){if(every(a,.4)){const an=toP(e)+(a.n%2?.2:-.2);for(const d of [-.35,.35])shoot(e.x,e.y,an+d,3.1,{wv:.25,l:4,dmg:8});}}},
  compass_rose:{w:.7,dur:.85,tick(e,a){if(every(a,.7)){for(let i=0;i<4;i++)shoot(e.x,e.y,(i+(a.n%2)*.5)*Math.PI/2,3.8,{r:.17,dmg:9,bn:1,l:4});}}},
  jar_burst:{w:.7,go(e){const a=toP(e);for(let i=-2;i<=2;i++)shoot(e.x,e.y,a+i*.32,3.0,{bn:2,r:.18,dmg:9,l:5});}},
  chapel_chime:{w:.85,dur:1.1,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.5)){const n=8;for(let i=1;i<n;i++)shoot(e.x,e.y,a.a+i*TAU/n+(a.n-1)*.17,2.7,{dmg:8});}}},
  door_hunger:{w:.8,dur:.9,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.4))for(const q of [-1,1])shoot(e.x,e.y,a.a+q*(.9-a.n*.2),3.0,{home:.6,dmg:8,l:4});}},
  sand_count:{w:.7,go(e){const p=B.p,a=toP(e);for(let i=0;i<5;i++){const t=a+(i-2)*TAU/7,x=p.x+Math.cos(t)*1.8,y=p.y+Math.sin(t)*1.8;if(!solid(x,y))zone(x,y,.7,.85+i*.22,.4,9,'smoke');}}},
  hundred_fingers:{w:.65,dur:1.25,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.32))for(let i=-1;i<=1;i++)shoot(e.x,e.y,a.a+i*.34+Math.sin(a.n*1.5)*.24,3.5,{dmg:8,l:4});}},
  eye_lights:{w:.7,dur:1.2,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.42)){const n=5,o=a.a+(a.n-1)*.36;for(let i=1;i<n;i++)shoot(e.x,e.y,o+i*TAU/n,3.15,{r:.17,dmg:8,l:4,wv:.15});}}},
  chain_pounce:{w:.8,dur:.6,line:1,wind(e,a){a.a=toP(e)},tick(e,a,dt){move(e,Math.cos(a.a)*8.2*dt,Math.sin(a.a)*8.2*dt,e.br);if(every(a,.32))for(const d of [-1.1,1.1])shoot(e.x,e.y,a.a+d,2.75,{dmg:8,l:3});}},
  raven_flock:{w:.8,dur:1.2,tick(e,a){if(every(a,.5)){const an=toP(e);for(const d of [-.68,.68])shoot(e.x,e.y,an+d,2.8,{home:1.15,r:.15,dmg:8,l:4});}}},
  organ_chord:{w:.85,dur:1.35,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.35))for(let i=0;i<3;i++)shoot(e.x,e.y,a.a+(i-1)*.47+(a.n%2?.16:-.16),3.25,{dmg:9,l:4});}},
  sphere_orbit:{w:.75,dur:1.4,tick(e,a){if(every(a,.25)){const t=a.n*.75;for(let i=0;i<2;i++)shoot(e.x,e.y,t+i*Math.PI,2.9,{wv:.2,dmg:8,l:4.5});}}},
  exile_combo:exileChain(),
  exile_evade:{w:.18,dur:.55,wind(e,a){exileTargetLock(e,a);a.pose='rare_exile_motion_crouch';se('warn');},go(e,a){exileDashBegin(e,a,{roll:true});a.pose=a.dash.roll?'rare_exile_roll':'rare_exile_motion_guard';},tick(e,a,dt){if(a.dash.used<a.dash.duration)exileDashStep(e,a,dt);else a.pose='rare_exile_motion_guard';},end(e){e.gone=Math.min(e.gone||0,B.t);e.exileRollUntil=0;e.exileCounter=true;se('opening');}},
  exile_shed:exileMelee({w:.52,r:2.8,dmg:11}),
  exile_cursed:exileMelee({w:.48,r:2.8,dmg:12,dash:.35,speed:11.5,repeat:2}),
  exile_roll:exileMelee({w:.42,r:2.8,dmg:10,dash:.36,speed:10.2,roll:true}),
  exile_pan:exileMelee({w:.48,r:2.6,dmg:8,repeat:3,kind:'pan'}),
  exile_dashrush:exileMelee({w:.52,r:3.2,dmg:11,dash:.52,speed:11.6,repeat:2}),
  exile_lance:exileMelee({w:.56,r:4.4,dmg:13,reach:1.75,kind:'lance'}),
  exile_club:exileMelee({w:.48,r:2.8,dmg:8,repeat:3,kind:'club'}),
  exile_greatsword:exileMelee({w:.68,r:3.9,dmg:18,kind:'great'}),
  exile_scythe:exileMelee({w:.55,r:4.8,dmg:13,dash:.37,speed:12,repeat:2,kind:'scythe'}),
  exile_flint:exileMelee({w:.7,r:3.6,dmg:16,fire:true,kind:'flint'}),
  exile_turret:{w:.65,go(e){if(B.en.some(q=>q.exileBow&&!q.dead))return;const [x,y]=freeSpot(2.8,0,.4);const q=addEnemy('shot',x,y,true);q.exileBow=true;q.spd=0;q.h=1.25;q.img='rare_exile_turret';q.hp=q.max=55*B.sc;q.cd=.9;q.touch=0;q.born=.2;fx('fx_smoke',x,y-.28,.9,.4);}},
  tower_slash:{w:.85,dur:.60,wind(e,a){towerCard(e,a,'強打','rare_iron_card_bash');a.a=toP(e);},go(e,a){towerDashBegin(e,a);},tick(e,a,dt){const t=a.t-a.w;if(t<TOWER_DASH+dt)towerDashStep(e,a,t,dt);else if(!a.struck&&t>=TOWER_STRIKE){a.struck=true;towerImpact(e,2.2,'slash',a.a);towerMeleeHit(e,2.2,15,a.a,true);}}},
  night_whip:{w:.75,dur:1.2,wind(e,a){a.a=toP(e)},go(e,a){for(let i=-2;i<=2;i++){const an=a.a+i*.42,x=e.x+Math.cos(an)*1.9,y=e.y+Math.sin(an)*1.9;if(!solid(x,y))nightZone(e,x,y,.58,.69+Math.abs(i)*.11,.25,9,'smoke');}},tick(e,a){if(every(a,.34)){const d=(a.n-2)*.38;for(const q of [-.28,.28])nightShot(e,e.x,e.y,a.a+d+q,3.0,{wv:.2,dmg:8,l:4,ex:{weaponSprite:'rare_night_weapon_whip'}});}}},
  night_scythe:{w:.70,dur:2.2,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.42))for(let i=0;i<6;i++)nightShot(e,e.x,e.y,a.a+i*TAU/6+a.n*.4,2.9+a.n*.10,{r:.2,dmg:11,l:5,ex:{weaponSprite:'rare_night_weapon_scythe',weaponSpin:true}});}},
  night_axe:{w:.72,dur:1.6,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.40))for(const q of [-.65,0,.65])nightShot(e,e.x,e.y,a.a+q,3.5,{r:.18,wv:q*.35,dmg:10,l:5,ex:{weaponSprite:'rare_night_weapon_axe',weaponSpin:true}});}},
  night_wand:{w:.65,dur:1.3,tick(e,a){if(every(a,.30))for(const q of [-.28,.28])nightShot(e,e.x,e.y,toP(e)+q,3.4,{home:.62,dmg:8,l:4,ex:{weaponSprite:'rare_night_weapon_wand'}});}},
  cabin_capture:{w:.8,dur:.35,wind(e,a){a.x=B.p.x;a.y=B.p.y;},go(e,a){zone(a.x,a.y,.85,.85,.3,9,'smoke');}},
  cabin_prospector:{w:1.0,dur:.65,wind(e,a){storyMask(e,a,'prospector');},go(e,a){storyGold(e,a);}},
  cabin_angler:{w:1.3,dur:1.05,wind(e,a){storyMask(e,a,'angler');},go(e,a){fx('rare_story_hook',a.x,a.y-.6,.75,.5);},tick:storyHook},
  cabin_trapper:{w:1.15,dur:.65,wind(e,a){storyMask(e,a,'trapper');},go(e,a){for(const off of [-.9,.9]){const x=a.x+Math.cos(a.a+Math.PI/2)*off,y=a.y+Math.sin(a.a+Math.PI/2)*off;if(bodyClear(x,y,.38))zone(x,y,.72,.85,1.25,13,'smoke',{kind:'storyTrap',img:'rare_story_trap',physical:true});}}},
  exile_parry:{...exileMelee({w:.64,r:3.2,dmg:13,dash:.36,speed:11.5}),
    wind(e,a){exileTargetLock(e,a);e.bar=B.t+.56;se('shield');},
    end(e){e.bar=B.t;e.exileRollUntil=0;e.gone=B.t;se('opening');}},
  tower_whirl:{w:1.0,dur:2.75,wind(e,a){towerCard(e,a,'旋風','rare_iron_card_whirl');a.a=toP(e);},go(e,a){towerDashBegin(e,a);},tick(e,a,dt){const t=a.t-a.w;if(t<TOWER_DASH+dt)towerDashStep(e,a,t,dt);if(t>=.42+(.65*(a.n||0))){a.n=(a.n||0)+1;towerImpact(e,2.0,'whirl');towerMeleeHit(e,2.0,8);}}},
  tower_block:{w:.65,dur:.65,wind(e,a){towerCard(e,a,'防御','rare_iron_card_block');},go(e){e.towerBlock=Math.ceil(e.max*.08);fx('fx_barrier_active',e.x,e.y-.7,2.2,.7);se('shield');}},
  tower_slam:{w:1.05,dur:.60,wind(e,a){towerCard(e,a,'体当たり','rare_iron_card_block');a.a=toP(e);},go(e,a){towerDashBegin(e,a);},tick(e,a,dt){const t=a.t-a.w;if(t<TOWER_DASH+dt)towerDashStep(e,a,t,dt);if(t>=TOWER_STRIKE&&!a.struck){a.struck=true;const b=e.towerBlock||0;towerImpact(e,2.2,'slam',a.a);towerMeleeHit(e,2.2,7+Math.round(13*b/Math.max(1,e.max*.08)),a.a);e.towerBlock=0;}}},
  tower_offering:{w:.8,dur:2.7,wind(e,a){towerCard(e,a,'供物','rare_iron_card_offering');},go(e,a){const cost=Math.min(Math.max(0,e.hp-1),Math.ceil(e.max*.035));e.hp-=cost;fx('fx_dark',e.x,e.y-.4,1.5,.5);},tick(e,a,dt){const t=a.t-a.w,n=a.n||0;if(n>=3)return;const at=.32+.78*n;if(t>=at&&a.dash?.at!==at)towerDashBegin(e,a,at);if(a.dash?.at===at&&t<at+TOWER_DASH+dt)towerDashStep(e,a,t,dt);if(t>=at+TOWER_STRIKE){a.n=n+1;towerImpact(e,1.9,'offering',a.a);towerMeleeHit(e,1.9,9,a.a);}}},
  night_cross:{w:.7,dur:1.25,wind(e,a){a.a=toP(e)},tick(e,a){if(every(a,.44))for(let i=0;i<4;i++)nightShot(e,e.x,e.y,a.a+(i+(a.n%2)*.5)*Math.PI/2,3.7,{bn:2,dmg:10,r:.17,l:5,ex:{ret:.95,weaponSprite:'rare_night_weapon_cross',weaponSpin:true}});}},
  night_rain:{w:.65,dur:1.15,wind(e,a){a.x=B.p.x;a.y=B.p.y;a.a=toP(e)},tick(e,a){if(every(a,.38)){for(const d of [-1,1]){const q=a.a+Math.PI/2,x=clamp(a.x+Math.cos(q)*d*(1.1+a.n*.35),1.5,CO-1.5),y=clamp(a.y+Math.sin(q)*d*(1.1+a.n*.35),1.5,RO-1.5);if(!solid(x,y)){if(IMG.rare_night_weapon_water)fx('rare_night_weapon_water',x,y-.6,.6,.7);nightZone(e,x,y,.85,.95,1.2,9,'ice');}}}}},
  cabin_beasts:{w:.95,go(e){if(storyBlocked(e))return;const n=e.cardRound=(e.cardRound||0)+1;storySummon(e,n%2?['mole','mantis']:['bear','wolf']);}},
  cabin_scale:{w:.85,go(e){const p=B.p,a=toP(e);for(let i=-2;i<=2;i++){const x=clamp(p.x+Math.cos(a+Math.PI/2)*i*1.12,1.5,CO-1.5),y=clamp(p.y+Math.sin(a+Math.PI/2)*i*1.12,1.5,RO-1.5);if(!solid(x,y))zone(x,y,.64,1.0+Math.abs(i)*.15,.42,storyBlocked(e)?14:10,'dark');}}},
  // Four rare-boss ultimates. HP thresholds use the same engine as ordinary bosses.
  sp_rebirth:exileChain({w:1.5,ultimate:true}),
  sp_demon:{w:1.5,dur:2.0,wind(e,a){towerCard(e,a,'悪魔形態','rare_iron_card_offering');},go(e){e.demon=(e.demon||0)+1;e.towerPowerAt=B.t+4;fx('fx_dark',e.x,e.y-.6,2.8,.6);zone(e.x,e.y,1.9,1.15,.3,10,'dark',{physical:true});},},
  sp_endless:{w:1.5,dur:4.2,wind(e,a){a.a=toP(e)},tick(e,a){if(!every(a,.36))return;const k=a.n,lv=e.spN||1;if(k<=4){const d=(k-2)*.25;fx('fx_blade',e.x,e.y-.4,3.1,.35);for(let i=-2;i<=2;i++)nightShot(e,e.x,e.y,a.a+d+i*.28,3.6,{dmg:10,l:4});}else if(k<=8){for(const q of [-1,1]){const an=a.a+Math.PI/2,x=clamp(B.p.x+Math.cos(an)*q*1.6,1.5,CO-1.5),y=clamp(B.p.y+Math.sin(an)*q*1.6,1.5,RO-1.5);if(!solid(x,y))nightZone(e,x,y,.92,1.0,1.3,11,'ice');}for(let i=0;i<4;i++)nightShot(e,e.x,e.y,k*.33+i*Math.PI/2,3.3,{bn:2,dmg:10,l:4});}else{const n=14+lv*2,o=a.a+k*.27;fx('fx_sat',e.x,e.y-.4,2.9,.3);for(let i=2;i<n-1;i++)nightShot(e,e.x,e.y,o+i*TAU/n,3.3,{dmg:10+lv,l:4.1});}}},
  sp_moontrial:{w:1.5,dur:2.4,wind(e,a){a.x=B.p.x;a.y=B.p.y;},go(e,a){if(e.spN>=2&&!e.moonCalled){e.moonCalled=true;storySummon(e,['moon'],true);}zone(a.x,a.y,1.3,1.15,.4,13,'dark',{kind:'storyMoon',img:'rare_story_moon'});}},
  // ---- ボスの必殺技（名前を出してから、長めにためて撃つ）
  sp_meteor:{w:1.5, dur:3.2, tick(e, a){ if (every(a, .16)) { const x = clamp(B.p.x + rnd(-3.2, 3.2), 1.5, CO - 1.5), y = clamp(B.p.y + rnd(-3.2, 3.2), 1.5, RO - 1.5); zone(x, y, 1.05, 1, .3, 13, hzK()); } }},
  sp_cross:{w:1.5, dur:3.4, tick(e, a){ if (every(a, .09)) { const t = (a.t - a.w) * 1.3; for (let k = 0; k < 4; k++) shoot(e.x, e.y, t + k * Math.PI / 2, 3.1, {dmg: 9}); } }},
  sp_nova:{w:1.5, dur:1.6, tick(e, a){ if (every(a, .5)) { const n = 26, gap = Math.floor(rnd(n)); for (let i = 0; i < n; i++) { const g2 = Math.min(Math.abs(i - gap), n - Math.abs(i - gap)); if (g2 > 2) shoot(e.x, e.y, i / n * TAU + a.n * .12, 2.6, {dmg: 10}); } } }},
  sp_cage:{w:1.5, dur:1.6, go(e){ const cx = B.p.x, cy = B.p.y, n = 14, gap = Math.floor(rnd(n)); for (let i = 0; i < n; i++){ if (i === gap || i === (gap + 1) % n) continue; const q = i / n * TAU; zone(clamp(cx + Math.cos(q) * 2.6, 1.2, CO - 1.2), clamp(cy + Math.sin(q) * 2.6, 1.2, RO - 1.2), .85, 1.15, 1.4, 14, hzK()); } }, tick(e, a){ if (a.t > a.w + .9 && every(a, .35)) for (const q of [-.3, 0, .3]) shoot(e.x, e.y, toP(e) + q, 3.2); }},
  sp_vortex:{w:1.5, dur:3, tick(e, a, dt){ const d = hyp(e.x - B.p.x, e.y - B.p.y); if (d > 1) move(B.p, (e.x - B.p.x) / d * 1.8 * dt, (e.y - B.p.y) / d * 1.8 * dt, .27); if (every(a, .1)) { const t = (a.t - a.w) * 3.2; for (let k = 0; k < 3; k++) shoot(e.x, e.y, t + k * TAU / 3, 2.6, {dmg: 8}); } }},
  // 事象圏の必殺技：広い予告と、順番に変わる避難方向。HPのフェーズ固定や無敵時間は足さない。
  sp_ow_nova:{w:1.5,dur:2.45,wind(e,a){a.gap=toP(e);},tick(e,a){if(every(a,.60)){const n=32,gap=a.gap+(a.n-1)*.28;for(let i=0;i<n;i++){const off=Math.atan2(Math.sin(i*TAU/n),Math.cos(i*TAU/n));if(Math.abs(off)>.55)shoot(e.x,e.y,gap+off,3.7,{dmg:12,r:.17,l:5});}if(a.n<4)zone(B.p.x,B.p.y,1.45,1.15,.40,12,hzK());}}},
  sp_ow_vortex:{w:1.5,dur:3.4,wind(e,a){a.a=toP(e);},tick(e,a,dt){const d=hyp(e.x-B.p.x,e.y-B.p.y);if(d>1.25)move(B.p,(e.x-B.p.x)/d*2.15*dt,(e.y-B.p.y)/d*2.15*dt,.27);if(every(a,.13)){const t=(a.t-a.w)*2.9;for(let k=0;k<4;k++)shoot(e.x,e.y,t+k*TAU/4,3.25,{dmg:10,r:.16,l:4.5});}}},
  sp_stampede:{w:1.5, dur:2.7, line: 1, wind(e, a){ a.a = toP(e); }, tick(e, a, dt){ const k = Math.floor((a.t - a.w) / .9); if (k !== a.k2) { a.k2 = k; a.a = toP(e); B.shake = Math.max(B.shake, .2); } if ((a.t - a.w) % .9 < .6) move(e, Math.cos(a.a) * 11 * dt, Math.sin(a.a) * 11 * dt, e.br); }},
  sp_flood:{w:1.5, go(e){ let near = null; for (let i = 0; i < 16 && !near; i++){ const q = rnd(TAU), x = B.p.x + Math.cos(q) * 2.2, y = B.p.y + Math.sin(q) * 2.2; if (!solid(x, y) && x > 1.2 && x < CO - 1.2 && y > 1.2 && y < RO - 1.2) near = [x, y]; }
    const safe = [near || freeSpot(2), freeSpot(3), freeSpot(0)]; for (let x = 1.3; x < CO - 1; x += 1.5) for (let y = 1.3; y < RO - 1; y += 1.5) if (!solid(x, y) && safe.every(q => hyp(q[0] - x, q[1] - y) > 1.7)) zone(x, y, .95, 1.4, .5, 15, hzK()); for (const q of safe) B.fx.push({k: 'ring', tell:true,x: q[0], y: q[1], t: 0, l: 1.6, col: '#9dffb0', r: 1.3}); }},
  sp_army:{w:1.5, dur:.4, go(e){ const n = Math.min(4, 8 - B.en.length); fx('fx_dark', e.x, e.y, 2, .5); for (let i = 0; i < n; i++){ const q = freeSpot(3), m = addEnemy('shot', q[0], q[1], true); m.img = e.img; m.h = 2.1; m.r = .55; m.ghost = true; } }},
  pull:{w:.3, dur:2.2, tick(e, a, dt){ const d = hyp(e.x - B.p.x, e.y - B.p.y); if (d > .8) move(B.p, (e.x - B.p.x) / d * 1.5 * dt, (e.y - B.p.y) / d * 1.5 * dt, .27); if (every(a, .34)) shoot(e.x, e.y, toP(e) + rnd(-1.2, 1.2), 2.8); }},
};
// 異界の裂け目・深淵の専用8体。固定起点・時間差・壁までの実射程を予告する。
// 複数の射線や床を使う場合、少なくとも1つの身体幅の退避地点を残してから発動。
const RIFT_COL={rift_molt:'#ffb08e',rift_tide:'#8de8ed',rift_dune:'#f5c580',rift_frost:'#d5f5ff',rift_cinder:'#ffa675',rift_lens:'#f5b0ff',rift_stitch:'#e5b0ff',rift_choir:'#e5e5fa',rift_root:'#d7f7a5',rift_vault:'#f6d3ab',rift_wrap:'#e8c6a7',rift_wolf:'#bae6ff',rift_tail:'#ffb188',rift_furnace:'#ff785c',rift_orbit:'#e0cbff',rift_mass:'#dcadeb',rift_jester:'#f8d78e',rift_reverse:'#a2f8d6',rift_knot:'#ffb5de'};
function riftRay(x,y,angle,range,speed,at=0,kind='shot',width=.15){
  const len=Math.min(range,quakeWall(x,y,angle,range));if(len<.35)return null;
  return {x,y,angle,len,speed,at,kind,width,x2:x+Math.cos(angle)*len,y2:y+Math.sin(angle)*len};
}
function riftPlans(e,a,rays=[],marks=[]){
  const p=B.p,spd=B.P.spd*(p.slow>0?.6:1),reach=flow(p.x,p.y),limit=a.w*spd*.8;
  a.riftRays=rays.filter(Boolean);a.riftMarks=marks.filter(q=>bodyClear(q.x,q.y,.20));
  const pending=B.en.filter(z=>z!==e&&!z.dead&&z.act).flatMap(z=>(z.act.riftRays||[]).filter(q=>!q.done));
  const extra=B.en.filter(z=>z!==e&&!z.dead&&z.act?.abyssVolley).flatMap(z=>{const q=z.act.abyssVolley;return q.rays.map(r=>({x:q.x,y:q.y,x2:r.x2,y2:r.y2,width:.15}));});
  const bullets=B.eb.filter(b=>!b.dead);
  const valid=()=>floorSpots(.30).some(([x,y])=>{
    const d=hyp(x-p.x,y-p.y),steps=reach[Math.floor(y)*CO+Math.floor(x)];
    if(steps<0||steps>3||d>limit||B.en.some(z=>!z.dead&&hyp(x-z.x,y-z.y)<z.r+.46)||B.hz.some(h=>!h.mine&&!h.dead&&hyp(x-h.x,y-h.y)<h.r+.36))return false;
    if([...a.riftRays,...pending,...extra].some(q=>segD(x,y,q.x,q.y,q.x2,q.y2)<q.width+.33)||a.riftMarks.some(q=>hyp(x-q.x,y-q.y)<q.r+.36)||bullets.some(b=>segD(x,y,b.x,b.y,b.x+b.vx*a.w,b.y+b.vy*a.w)<b.r+.34))return false;
    for(let j=1,n=Math.ceil(d/.16);j<n;j++)if(!bodyClear(p.x+(x-p.x)*j/n,p.y+(y-p.y)*j/n,.28))return false;
    return true;
  });
  // A cramped corner may suppress a cast rather than fill the last safe lane.
  while((a.riftRays.length||a.riftMarks.length)&&!valid()){
    if(a.riftMarks.length>1)a.riftMarks.pop();else if(a.riftRays.length>1)a.riftRays.pop();else{a.riftRays=[];a.riftMarks=[];break;}
  }
  se('warn');
}
function riftFan(e,a,offs,speed,at=0,range=7){return offs.map(d=>riftRay(e.x,e.y,a.a+d,range,speed,at));}
function riftDash(e,a){
  const r=a.riftRays.find(q=>q.kind==='dash');if(!r)return;
  if(hyp(e.x-r.x,e.y-r.y)>.42){r.done=true;return;}
  r.done=true;a.riftDash={x:e.x,y:e.y,angle:r.angle,len:r.len,progress:0};
}
function riftDashTick(e,a,dt){
  const q=a.riftDash;if(!q)return;
  const x=q.x+Math.cos(q.angle)*q.progress,y=q.y+Math.sin(q.angle)*q.progress;
  if(hyp(x-e.x,y-e.y)>.40){a.riftDash=null;return;}
  const n=Math.min(q.len,q.progress+dt*8.2),nx=q.x+Math.cos(q.angle)*n,ny=q.y+Math.sin(q.angle)*n;
  if(!bodyClear(nx,ny,e.br)){a.riftDash=null;return;}
  e.x=nx;e.y=ny;q.progress=n;
  if(hyp(B.p.x-e.x,B.p.y-e.y)<e.r+.25)damage(e.touch,e,true);
}
function riftGo(e,a){
  const t=a.t-a.w;
  for(const q of a.riftRays||[]){
    if(q.done||t+1e-6<q.at)continue;
    if(q.kind==='dash')continue;
    if(q.kind==='beam'){
      const len=Math.min(q.len,quakeWall(q.x,q.y,q.angle,q.len));
      if(len>.2&&segD(B.p.x,B.p.y,q.x,q.y,q.x+Math.cos(q.angle)*len,q.y+Math.sin(q.angle)*len)<q.width)damage(12,e);
      if(t>=q.at+.32)q.done=true;
      continue;
    }
    q.done=true;if(solid(q.x,q.y))continue;
    const len=Math.min(q.len,quakeWall(q.x,q.y,q.angle,q.len)),v=q.speed*B.P.ebul*B.asc.bullet*(B.T?.ebs||1);
    if(len<.3||v<=0)continue;
    const before=B.eb.length;
    shoot(q.x,q.y,q.angle,q.speed,{dmg:9,r:q.width,l:len/v,ex:{bn:0,riftSignature:a.k,riftReturn:q.kind==='return',ret:q.kind==='return'?len/v*.52:0}});
    if(B.eb.length>before){B.riftSignatureShots=(B.riftSignatureShots||0)+1;const b=B.eb.at(-1);if(q.kind==='return')b.l=Math.min(b.l*1.18,5);}
  }
  for(const q of a.riftMarks||[]){if(q.done||t<q.at)continue;q.done=true;zone(q.x,q.y,q.r,.04,.34,11,q.kind||'dark',{kind:'riftEliteFloor'});B.hz.at(-1).warn=.04;}
}
// Fixed ports are floor-checked and kept away from the player at wind-up.
function riftPort(x,y,p,min=2.5){return bodyClear(x,y,.20)&&hyp(x-p.x,y-p.y)>min?[x,y]:null;}
function riftPorts(e,side=2.5){const p=B.p,ang=toP(e)+Math.PI/2;return [-1,1].map(k=>riftPort(e.x+Math.cos(ang)*side*k,e.y+Math.sin(ang)*side*k,p));}
function riftAimPort(port,p,off,range,speed,at=0,kind='shot',width=.15){
 if(!port)return null;return riftRay(port[0],port[1],Math.atan2(p.y-port[1],p.x-port[0])+off,range,speed,at,kind,width);
}
Object.assign(PAT,{
  rift_molt:{w:1.25,dur:1.2,wind(e,a){
    const ang=toP(e),len=Math.min(5.6,quakeWall(e.x,e.y,ang,5.6))-.5;
    a.a=ang;const dash=riftRay(e.x,e.y,ang,Math.max(0,len),8.2,0,'dash',e.r+.25);
    const shell=riftRay(e.x,e.y,ang,Math.max(0,len),5.5,.78,'shell',.32);riftPlans(e,a,[dash,shell]);
  },go:riftDash,tick(e,a,dt){riftDashTick(e,a,dt);riftGo(e,a);}},
  rift_tide:{w:1.10,dur:1.05,wind(e,a){
    a.a=toP(e);const side=a.a+Math.PI/2,lanes=(n,shift,at,speed)=>Array.from({length:n},(_,i)=>{const k=(i-(n-1)/2)*.82+shift,x=e.x+Math.cos(side)*k,y=e.y+Math.sin(side)*k;return bodyClear(x,y,.18)?riftRay(x,y,a.a,6.7,speed,at):null;});riftPlans(e,a,[...lanes(5,0,0,2.45),...lanes(4,0,.62,3.4)]);
  },tick:riftGo},
  rift_dune:{w:1.5,dur:.85,wind(e,a){
    const p=B.p,ang=toP(e)+Math.PI/2;
    riftPlans(e,a,[],[0,-1,1].map((k,i)=>({x:p.x+Math.cos(ang)*k*1.65,y:p.y+Math.sin(ang)*k*1.65,r:.84,at:i*.22})));
  },tick:riftGo},
  rift_frost:{w:1.15,dur:1.0,wind(e,a){
    a.a=toP(e);riftPlans(e,a,[...riftFan(e,a,[-.76,-.38],2.15,0),...riftFan(e,a,[.28,.64],4.3,.0),...riftFan(e,a,[-.17,.17],3.5,.65)]);
  },tick:riftGo},
  rift_cinder:{w:1.35,dur:1.3,wind(e,a){
    const ang=toP(e);riftPlans(e,a,[-1.05,-.53,0,.53,1.05].map((d,i)=>riftRay(e.x,e.y,ang+d,6.6,0,i*.22,'beam',.29)));
  },tick:riftGo},
  rift_lens:{w:1.4,dur:.9,wind(e,a){
    const p=B.p,ang=toP(e)+Math.PI/2,spots=[-1,1].map(k=>[e.x+Math.cos(ang)*k*2.2,e.y+Math.sin(ang)*k*2.2]).filter(([x,y])=>bodyClear(x,y,.35)&&hyp(x-p.x,y-p.y)>2.8);
    const rays=spots.flatMap(([x,y],i)=>{const d=Math.atan2(p.y-y,p.x-x);return [-.45,0,.45].map(k=>riftRay(x,y,d+k,6.3,3.6,i*.5));});
    riftPlans(e,a,rays.length?rays:riftFan(e,{a:toP(e)},[-.5,0,.5],3.5,0));
  },tick:riftGo},
  rift_stitch:{w:1.2,dur:.8,wind(e,a){
    const ang=toP(e);riftPlans(e,a,[-.85,-.35,.35,.85].map((d,i)=>riftRay(e.x,e.y,ang+d,6.4,3.5,i%2*.35,'return')));
  },tick:riftGo},
  rift_choir:{w:1.15,dur:1.2,wind(e,a){
    const ang=toP(e),side=ang+Math.PI/2;
    const rays=[-1,0,1].flatMap((k,i)=>{const x=e.x+Math.cos(side)*k*.65,y=e.y+Math.sin(side)*k*.65;if(!bodyClear(x,y,.17))return [];return [-.34,.0,.34].map(d=>riftRay(x,y,ang+d+k*.15,6.6,3.2,i*.42));});riftPlans(e,a,rays);
  },tick:riftGo},
  // 森: 足元へ向かう三つの根柱。初点は手前、後点は進行先へ時間差で伸びる。
  rift_root:{w:1.45,dur:1.05,wind(e,a){
    const p=B.p,ang=toP(e),d=[-1.45,0,1.45];riftPlans(e,a,[],d.map((k,i)=>({x:p.x+Math.cos(ang)*k,y:p.y+Math.sin(ang)*k,r:.80,at:i*.29,kind:'smoke'})));
  },tick:riftGo},
  // 洞窟: 宝箱の離れた左右の開口から、交差する2組の弾。
  rift_vault:{w:1.35,dur:1.1,wind(e,a){
    const p=B.p,ports=riftPorts(e,2.65),ang=toP(e),rays=ports.flatMap((q,i)=>[-.27,.27].map(d=>riftAimPort(q,p,d+(i?-.19:.19),7.0,3.5,i*.57)));
    riftPlans(e,a,rays.some(Boolean)?rays:riftFan(e,{a:ang},[-.52,.52],3.4));
  },tick:riftGo},
  // 砂漠: 幅のある二本の布帯。右の帯が遅れて開くため中央か外側へ抜ける。
  rift_wrap:{w:1.22,dur:1.18,wind(e,a){
    a.a=toP(e);const side=a.a+Math.PI/2,rays=[-1,1].flatMap((k,i)=>[-.22,0,.22].map(d=>{
      const x=e.x+Math.cos(side)*(k*.65+d),y=e.y+Math.sin(side)*(k*.65+d);return bodyClear(x,y,.17)?riftRay(x,y,a.a+k*.30,7.1,3.0,i*.60,'shot',.17):null;}));
    riftPlans(e,a,rays);
  },tick:riftGo},
  // 氷河: すれ違う二つの低い氷弾列。発射源は固定され、発射方向は互いに向く。
  rift_wolf:{w:1.28,dur:1.0,wind(e,a){
    const p=B.p,ang=toP(e),side=ang+Math.PI/2,ports=riftPorts(e,1.7);
    const rays=ports.flatMap((q,i)=>{const k=i?1:-1;return [-.15,.15].map(d=>riftAimPort(q,p,-k*.18+d,7.5,i?3.8:4.35,i*.38,'shot',.17));});
    riftPlans(e,a,rays.some(Boolean)?rays:riftFan(e,{a:ang},[-.38,.38],3.8));
  },tick:riftGo},
  // 火山の尾: 敵の後方から現在のプレイヤー方向へ曲がる軌跡上に、爆発が順に走る。
  rift_tail:{w:1.50,dur:1.2,wind(e,a){
    const ang=toP(e),side=ang+Math.PI/2,turn=(e.pi%2?1:-1),p=B.p;
    const marks=[0,1,2].map(i=>{const d=(i-1)*1.40,off=i===1?0:turn*.86;return {x:p.x+Math.cos(ang)*d+Math.cos(side)*off,y:p.y+Math.sin(ang)*d+Math.sin(side)*off,r:.78,at:i*.33,kind:'fire'};});
    riftPlans(e,a,[],marks);
  },tick:riftGo},
  // 炉: 同じ開口を通れる二重放射輪。第二輪だけ位相をずらすが連続する広い切れ目を残す。
  rift_furnace:{w:1.30,dur:1.25,wind(e,a){
    const ang=toP(e),rays=[];for(let wave=0;wave<2;wave++)for(let i=2;i<10;i++){
      const d=ang+i*TAU/11+(wave?.16:0);rays.push(riftRay(e.x,e.y,d,6.4,wave?3.4:2.65,wave*.68));
    }riftPlans(e,a,rays);
  },tick:riftGo},
  // 宇宙の軌道器官: 三つの固定器官が接線方向へ離れていく弾を射出する。
  rift_orbit:{w:1.30,dur:1.20,wind(e,a){
    const ang=toP(e)-Math.PI/2,rays=[];for(let i=0;i<3;i++){
      const t=ang+i*TAU/3,x=e.x+Math.cos(t)*1.05,y=e.y+Math.sin(t)*1.05;if(!bodyClear(x,y,.18))continue;
      const v=t+Math.PI/2;for(const d of [-.16,.16])rays.push(riftRay(x,y,v+d,6.8,3.5,i*.44));
    }riftPlans(e,a,rays);
  },tick:riftGo},
  // 宇宙の質量: プレイヤーを動かさず、周囲の三つの重い発射点から緩い圧弾が集まる。
  rift_mass:{w:1.45,dur:1.10,wind(e,a){
    const p=B.p,ang=toP(e),rays=[];for(let i=0;i<3;i++){
      const t=ang+(i-1)*1.18,x=p.x-Math.cos(t)*3.5,y=p.y-Math.sin(t)*3.5,q=riftPort(x,y,p,2.8);
      if(q)rays.push(riftAimPort(q,p,0,5.0,2.75,i*.31,'shot',.28));
    }riftPlans(e,a,rays.length?rays:[riftRay(e.x,e.y,ang,6.4,2.8,0,'shot',.28)]);
  },tick:riftGo},
  // 鏡の道化: 片側へ開く扇を逆側へ振る。三段の照準は予告開始で固定。
  rift_jester:{w:1.20,dur:1.30,wind(e,a){
    a.a=toP(e);riftPlans(e,a,[-1,1,-1].flatMap((k,i)=>riftFan(e,{a:a.a+k*.48},[-.30,0,.30],i===1?3.7:3.1,i*.43,6.0)));
  },tick:riftGo},
  // 外界の膜: 幅のある弧を中心から外へほどく。全方向ではなく正面の弧だけ。
  rift_reverse:{w:1.32,dur:1.24,wind(e,a){
    const ang=toP(e),rays=[];for(let i=0;i<3;i++)for(const k of [-1,1]){
      const d=k*(.17+i*.40);rays.push(riftRay(e.x,e.y,ang+d,7.0,3.1+i*.28,i*.35,'shot',.18));
    }riftPlans(e,a,rays);
  },tick:riftGo},
  // 外界の結び目: 二つの固定射線を交差させ、熱線・弾を順次通す。危険技扱いで同時に重ねない。
  rift_knot:{w:1.55,dur:1.45,wind(e,a){
    const p=B.p,ports=riftPorts(e,2.2),rays=ports.flatMap((q,i)=>[riftAimPort(q,p,0,7.0,0,i*.44,'beam',.27),riftAimPort(q,p,0,7.0,3.5,.88+i*.33)]);
    riftPlans(e,a,rays.some(Boolean)?rays:[riftRay(e.x,e.y,toP(e),7.0,0,0,'beam',.27)]);
  },tick:riftGo}
});
function riftAttackDraw(e){
 const a=e.act;if(!a||!RIFT_COL[a.k])return;const col=RIFT_COL[a.k],t=a.t-a.w;
 for(const q of a.riftRays||[]){
   if(q.done||t>=q.at+(q.kind==='beam'?.32:0))continue;
   const len=Math.min(q.len,quakeWall(q.x,q.y,q.angle,q.len));if(len<=.25)continue;
   const active=q.kind==='beam'&&t>=q.at,xx=q.x+Math.cos(q.angle)*len,yy=q.y+Math.sin(q.angle)*len;
   if(active)shLine('fx_ebeam_sheet',3+Math.floor(B.t*12)%4,'#fffdf1',q.x,q.y,xx,yy,q.width*2,.91,.88);
   else warningRay(q.x,q.y,xx,yy,col,q.kind==='beam'||q.kind==='dash'||q.kind==='shell'?q.width*2:.23,.90,q.at);
   warningMistPx(X(q.x),Y(q.y),T*.22,T*.19,col,active?.68:.50);
 }
 for(const q of a.riftMarks||[]){if(!q.done)warningPatch(q.x,q.y,q.r,col,q.at>0&&t<q.at-.25?.76:.88,false,'crack');}
}
const every = (a, s) => { a.n = a.n || 0; if (a.t - a.w >= a.n * s) { a.n++; return true; } return false; };
/* ギミックは1つか2つ（3層目のエリートは2つ） */
const gimActive=e=>!(e.gOff>B.t)&&!(e.orbSealUntil>B.t);
const gh = (e, k) => !(e.big?.id==='l3_exile'&&k==='phase')&&!(e.big?.id==='l3_towerknight'&&['armor','thorns'].includes(k))&&gimActive(e)&&!!e.gims&&e.gims.includes(k);
function gimStep(e, dt){ // ギミックの時間の動き
  if (!e.gims || !gimActive(e)) return;
  if (!e.chIn && e.born > 1 && ['armor', 'guard', 'regen', 'thorns', 'trail', 'front'].includes(e.gims[0])) { e.chIn = true; chant(e, 'g'); } /* いつも効いているギミックは、出てきたときに一度だけ */
  if (gh(e, 'regen') && !e.under && B.t - (e.lastHit || 0) > 2.5 && e.hp < e.max) { if (e.rgS !== e.lastHit) { e.rgS = e.lastHit; se('regen'); } e.hp = Math.min(e.max, e.hp + e.max * .022 * dt / (LK ? LK.hp[B.li] : 1)); if (battleRandom() < dt * 5) spark(e.x, e.y - e.h * .5, 2, '#7dff9a', 3); bossHud(); }
  if (gh(e, 'reflect')) { e.barC = (e.barC ?? 3.5) - dt; if (e.barC <= 0) { e.bar = B.t + 1.6; e.barC = 6.5; chant(e, 'g'); se('shield'); later(1.6, () => { if (B && !e.dead) se('opening'); }); } }
  if (gh(e, 'phase')) { e.phC = (e.phC ?? 4.5) - dt; if (e.phC <= 0 && !e.act) { e.gone = B.t + 1.1; e.phC = 7.5; chant(e, 'g'); se('vanish'); fx('fx_dark', e.x, e.y - .5, 1.6, .4); later(.75, () => { if (B && !e.dead) se('appear'); }); later(1.1, () => { if (!B || e.dead || !gh(e,'phase')) return; if(!e.whiteCore){const q = freeSpot(3, 0, e.br); landEnemy(e, q[0], q[1]);} fx('fx_dark', e.x, e.y - .5, 1.6, .4); }); } }
  if (gh(e, 'enrage') && !e.rage && !e.rgW && e.hp < e.max * .62) { e.rgW = true; chant(e, 'g'); se('growl'); } /* 怒りの予告: 半分に近づくと、うなる */
  if (gh(e, 'split') && !e.split && !e.spW && e.hp < e.max * .62) { e.spW = true; chant(e, 'g'); se('wobble'); } /* 分裂の予告: 体がふるえる */
  if (gh(e, 'enrage') && !e.rage && e.hp < e.max / 2) { e.rage = true;e.gimRage=true; e.spd *= 1.45; B.shake = .35; se('roar'); }
  if (e.rage && e.cd > 0) e.cd -= dt * .6;
  if (gh(e, 'trail')) { e.trT = (e.trT || 0) - dt; const quiet=B.riftElite?(!B.hz.some(h=>h.trial&&!h.dead)&&!e.act):!B.abyss||(!B.hz.some(h=>h.art?.kind==='abyssRift')&&!B.abyssEnemies.some(q=>q&&!q.dead&&q.act)); if (quiet&&e.trT <= 0 && hyp(e.x - (e.trX ?? 0), e.y - (e.trY ?? 0)) > .6) { e.trT = B.abyss||B.riftElite?.9:.45; e.trX = e.x; e.trY = e.y; zone(e.x,e.y,.72,B.abyss||B.riftElite?.85:.35,1.8,8,hzK(),B.abyss?{kind:'abyssTrail'}:B.riftElite?{kind:'riftEliteTrail'}:undefined); if(B.abyss||B.riftElite)B.hz.at(-1).warn=Math.max(.85,B.hz.at(-1).warn); } }
  if (gh(e, 'guard')) { e.gd = e.gd || [0, 1].map(i => ({a: i * Math.PI, ok: true, t: 0})); for (const q of e.gd) { q.a += dt * 2.1; q.x = e.x + Math.cos(q.a) * 1.3; q.y = e.y - .3 + Math.sin(q.a) * .9; if (!q.ok && B.t > q.t) { q.ok = true; se('shield'); } } }
}
function spWant(e){ // ボスの必殺技: HPが3分の2・3分の1を切ったら
  if (!e.sp) return null; const th = specialThresholds()[e.spN]; /* 白い仮面で3回 */ if (!th || e.hp >= e.max * th) return null;
  e.spN++; B.spc = {t: B.t, name: e.sp.name, ch: chant(e, 'sp')}; if (window.ADAPT && ADAPT.ready) ADAPT.se('ultimate', {duck: 1.2}); e.spH = B.hurtN || 0; se('sp_warn'); later(1.15, () => { if (B && !e.dead) { se('sp_go'); B.shake = Math.max(B.shake, .4); } }); B.shake = .5; return 'sp_' + e.sp.t;
}
/* ---------- 全コース共通の低確率の強敵（仮面の魔導書・四つ眼の術師・禁呪の放浪者。2026-12-27 春さん。数字は仮） ----------
   どれも大技の前に色と音の予告がある。弾は上限（全体180・放浪者110）の中で撃つ。 */
const RW = () => B.rareE && !B.rareE.dead ? B.rareE : null;
function rPt(e, p){ const h = e.h, w = h * (e.rw || 1); return [e.x + (p[0] - .5) * w * (e.face < 0 ? -1 : 1), e.y - (1 - p[1]) * h]; } // 絵の中の点（0〜1）→ 床の上の位置
const RARE_PT = {maskbook: [[.14, .47], [.82, .4], [.76, .73]], eyemage: [[.27, .33], [.73, .33], [.36, .46], [.64, .46]]};
function rShoot(x, y, a, v, o){ if (B.rare === 'wanderer' && B.eb.length >= 110) return; shoot(x, y, a, v, o); }
const RPAT = {
  /* 放浪者: 闇の渦（3重の回る輪） */
  w_vortex: {w: .8, dur: 1.8, glow: '#b45cff', go(e){ const hs = e.big.hands; for (let k = 0; k < 4; k++) later(k * .3, () => { if (!B || e.dead) return; const [x, y] = rPt(e, hs[1 + k % 3]), o = rnd(TAU); se('shoot'); for (let i = 0; i < 16; i++) rShoot(x, y, o + i / 16 * TAU, 2.4 + k * .22, {dmg: 5, wv: .25}); }); }, tick(e, a){ if (every(a, .12)) { const t = a.t * 3.1; for (const h of [0, 4]) { const [x, y] = rPt(e, e.big.hands[h]); rShoot(x, y, t + h, 2.9, {dmg: 5}); rShoot(x, y, t + h + Math.PI, 2.9, {dmg: 5}); } } }},
  /* 放浪者: 分かれる呪い（大きな球が1.2秒後に6つに） */
  w_split: {w: .9, glow: '#ff4a6a', go(e){ const a = toP(e); [-.8, -.4, 0, .4, .8].forEach((d, i) => { const [x, y] = rPt(e, e.big.hands[[0, 1, 5, 2, 3][i]]); rShoot(x, y, a + d, 1.5, {r: .3, dmg: 8, l: 3, ex: {orb: true, sp: 1.2}}); }); }},
  /* 放浪者: 影の呼び出し（門から雑魚と使い魔。敵は全部で6体まで） */
  w_summon: {w: 1.0, glow: '#7a5cff', wind(e, a){ a.spots = []; const n = Math.min(4, 6 - B.en.filter(q => !q.dead).length); for (let i = 0; i < n; i++) a.spots.push(freeSpot(2.5, 0, .5, a.spots)); B.gates = (B.gates || []).concat(a.spots.map(([x, y]) => ({x, y, t: 0, l: 2.2}))); }, go(e, a){ (a.spots || []).forEach(([x, y], i) => B.warn.push({x, y, t: .45, s: i < 2 ? (i ? 'shot' : 'rush') : 'mini', mi: true})); }},
  /* 放浪者: 床の呪い（足もとへ次々に。予告の床は0.9秒） */
  w_curse: {w: .7, dur: 2.0, glow: '#ff7a3a', tick(e, a){ if (every(a, .16)) { const x = clamp(B.p.x + rnd(-2.2, 2.2), 1.4, CO - 1.4), y = clamp(B.p.y + rnd(-2.2, 2.2), 1.6, RO - 1.6); if (!solid(x, y)) zone(x, y, .9, .9, .3, 9, 'dark'); } }},
  /* 放浪者: 追う呪い（4本の手から） */
  w_home: {w: .6, glow: '#ff3a3a', go(e){ for (let k = 0; k < 2; k++) later(k * .35, () => { if (!B || e.dead) return; for (const i of [0, 1, 2, 3, 4, 5]) { const [x, y] = rPt(e, e.big.hands[i]); rShoot(x, y, toP(e) + rnd(-.7, .7), 2.2, {home: 1.05, r: .17, l: 5, dmg: 6}); } }); }},
  /* 放浪者: 禁呪（広い円・安全な場所が2つ。あとで2.5秒へたりこむ） */
  w_forbid: {w: 1.6, dur: .3, glow: '#ff2a2a', big: true, wind(e, a){ const R = 4.6, cx = CO / 2, cy = clamp(B.p.y, 5, RO - 5), sf = []; for (let i = 0; i < 40 && sf.length < 2; i++) { const q = rnd(TAU), l = rnd(1.6, R - .9), x = cx + Math.cos(q) * l, y = cy + Math.sin(q) * l; if (!solid(x, y) && sf.every(s => hyp(s[0] - x, s[1] - y) > 3)) sf.push([x, y]); } B.forbid = {x: cx, y: cy, R, safe: sf.map(([x, y]) => [x, y, 1.05]), t: 0, w: a.w, e}; se('sp_warn'); B.shake = Math.max(B.shake, .3); if (window.CHANT && B.chants) B.spc = {t: B.t, name: '禁呪', ch: null}; },
    go(e){ const f = B.forbid; if (!f) return; se('sp_go'); B.shake = Math.max(B.shake, .6); glare('#ff2a2a', .5, .4); const p = B.p, inR = hyp(p.x - f.x, p.y - f.y) < f.R, safe = f.safe.some(s => hyp(p.x - s[0], p.y - s[1]) < s[2]); if (inR && !safe) damage(15, e); else { B.mikN = (B.mikN || 0) + 1; } f.boom = B.t; },
    end(e){ e.downT = B.t + 2.5; e.open2 = B.t + 2.5; se('opening'); setTimeout(() => { if (B) B.forbid = null; }, 300); }},
  /* 仮面の魔導書: 頁の刃（3冊から5枚ずつ。一度だけ戻ってくる） */
  r_pages: {w: 1.0, glow: '#ffd27a', go(e){ for (const p of RARE_PT.maskbook) { const [x, y] = rPt(e, p), a = Math.atan2(B.p.y - y, B.p.x - x); for (let i = -3; i <= 3; i++) shoot(x, y, a + i * .19, 2.7, {dmg: 6, l: 4.5, ex: {ret: 1.05, art: 'page'}}); } se('shoot'); }},
  /* 仮面の魔導書: 書き取り（床の文字の帯が1.2秒後に燃える） */
  r_letters: {w: .5, glow: '#ffb050', go(e){ const n = e.hp < e.max / 2 ? 3 : 2; for (let k = 0; k < n; k++) { const vert = (k + (e.pi || 0)) % 2, c = vert ? clamp(B.p.x + (k - 1) * 2.4, 1.5, CO - 1.5) : clamp(B.p.y + (k - 1) * 2.6, 2, RO - 2); for (let j = 0; j < 9; j++) { const x = vert ? c : 1.2 + j * (CO - 2.4) / 8, y = vert ? 1.8 + j * (RO - 3.6) / 8 : c; if (!solid(x, y)) zone(x, y, .62, 1.2, .35, 8, 'fire', {kind:'letters',rot:vert?Math.PI/2:0}); } } }},
  /* 四つ眼の術師: 視線の光線（生きている眼から1本ずつ） */
  r_eyebeam: {w: 1.0, dur: .4, glow: '#ff3030', wind(e, a){ a.rays = rEyes(e).filter(q => !q.under).map(q => [q.x, q.y, Math.atan2(B.p.y - q.y, B.p.x - q.x)]); se('warn'); }, tick(e, a){ for (const [x, y, an] of a.rays || []) { const dx = B.p.x - x, dy = B.p.y - y, f = dx * Math.cos(an) + dy * Math.sin(an), s = Math.abs(-dx * Math.sin(an) + dy * Math.cos(an)); if (f > 0 && s < .42) damage(9, e); } }},
  /* 四つ眼の術師: 眼の檻（4つの光が四隅でつながって回る。すき間が1つ） */
  r_cage: {w: 1.2, dur: 4.2, glow: '#ff6a6a', wind(e, a){ a.cx = clamp(B.p.x, 3, CO - 3); a.cy = clamp(B.p.y, 4, RO - 4); a.gap = Math.floor(rnd(4)); a.o = rnd(TAU); se('warn'); }, tick(e, a, dt){ a.o += dt * .55; const P = rCage(a); for (let i = 0; i < 4; i++) { if (i === a.gap) continue; const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 4]; if (segD(B.p.x, B.p.y, x1, y1, x2, y2) < .3) damage(9, e); } }},
  /* 四つ眼の術師: 凝視（扇の中は遅くなり、最後に弾がはじける） */
  r_gaze: {w: 1.2, dur: 2.0, glow: '#ff9a3a', wind(e, a){ a.a0 = toP(e); a.sw = rnd() < .5 ? 1 : -1; }, tick(e, a){ const k = (a.t - a.w) / 2, an = a.a0 + a.sw * Math.sin(k * Math.PI) * .7; a.an = an; const dx = B.p.x - e.x, dy = B.p.y - e.y, l = hyp(dx, dy), d = Math.abs(((Math.atan2(dy, dx) - an + Math.PI * 3) % TAU) - Math.PI); if (l < 6.5 && d < .42) B.p.slow = Math.max(B.p.slow || 0, .25); }, end(e){ for (let i = 0; i < 16; i++) shoot(e.x, e.y - .6, i / 16 * TAU, 2.6, {dmg: 6}); se('shoot'); }},
};
for (const [k, v] of Object.entries(RPAT)) PAT[k] = v;
const rCage = a => [0, 1, 2, 3].map(i => [a.cx + Math.cos(a.o + i * Math.PI / 2) * 3.1, a.cy + Math.sin(a.o + i * Math.PI / 2) * 3.1]);
const rEyes = e => B.en.filter(q => q.eyeOf === e);
/* 低確率の強敵を出す（addEnemy のあと） */
function rareInit(e){
  const q = e.big; e.rare = q.id; B.rareE = e; e.slots = [{act: null, cd: 1.4}, {act: null, cd: 2.6}, {act: null, cd: 4}];
  if (q.id === 'wanderer') { e.rw = 600 / 480; e.h = 2.9; e.r = .7; e.br = .5; e.spd = .55; e.touch = 9; e.hp = 780 * B.sc * 1.78 * q.hpE * (B.T && B.T.bigHp || 1); e.peace = true; e.app = B.t; { let gy = RO - 2.5; while (gy > RO - 6 && (solid(CO / 2, gy) || solid(CO / 2, gy - .8))) gy -= .5; B.gate = {x: CO / 2, y: gy, t: 0, open: true}; } /* 逃げ門: 下の壁にかからない、床の上 */ B.title = q.name; e.fT = 0; }
  else { e.rw = 420 / 480; e.h = 2.55; e.hp *= q.hp; if (q.id === 'eyemage') for (const p of RARE_PT.eyemage) { const s = addEnemy('mini', e.x, e.y, true); Object.assign(s, {eyeOf: e, ep: p, img: null, r: .3, br: .2, h: .5, hp: e.hp * .08, spd: 0, touch: 0, k: 'eye', d: null}); s.max = s.hp; } }
  e.max = e.hp;
}
function stepRare(e, dt, k, d){
  const q = e.big, half = e.hp < e.max * (q.dual || 0);
  if (e.rare === 'wanderer') {
    if (e.peace) { // 登場から10秒（またはこちらの最初の攻撃まで）は何もしない。逃げ門が開いている
      const left = q.peace - (B.t - e.app); look(e, 0, dt); e.img = q.img;
      if (B.gate && B.gate.open && hyp(B.p.x - B.gate.x, B.p.y - B.gate.y) < .75) { B.rareFled = true; B.gate.open = false; e.leaving = B.t; se('vanish'); B.txt.push({x: B.p.x, y: B.p.y - 1.4, t: 0, v: '離脱成功', w: 1}); }
      if (left <= 0 && !e.leaving) rareFight(e, '');
      if (e.leaving) rareLeave(e); return; }
    e.fT += dt; if (e.fT > q.flee && !e.leaving) { e.leaving = B.t; B.txt.push({x: e.x, y: e.y - e.h - .3, t: 0, v: '……ふふ', w: 1}); se('vanish'); }
    if (e.leaving) { rareLeave(e); return; }
    if (e.downT > B.t) { e.img = q.poses.down; return; }
  }
  if (e.rare === 'eyemage') for (const s of rEyes(e)) { const p = rPt(e, s.ep); s.x = p[0]; s.y = p[1] + .25; if (s.under && B.t > s.reT) { s.under = false; s.hp = s.max; se('appear'); } if (!s.under && e.born > 1.5) { s.sT = (s.sT ?? rnd(2.2)) - dt; if (s.sT < .4 && !s.wn) s.wn = 1; if (s.sT <= 0) { s.sT = 2.2; s.wn = 0; const a = Math.atan2(B.p.y - s.y, B.p.x - s.x); for (const d of [-.18, 0, .18]) shoot(s.x, s.y, a + d, 3, {dmg: 6}); } } } /* 眼の小さな弾（予告は瞳の赤い光 0.4秒） */
  const n = e.rare === 'maskbook' ? (e.hp < e.max * .5 ? 2 : 1) : e.rare === 'wanderer' ? (e.hp < e.max * .5 ? 3 : 2) : half ? 3 : 2; let busy = false;
  for (let i = 0; i < e.slots.length; i++) { const sl = e.slots[i], a = sl.act;
    if (a) { busy = true; const P = PAT[a.k]; a.t += dt; if (a.t >= a.w) { if (!a.went) { a.went = true; if (P.go) P.go(e, a); } if (P.tick && a.t < a.w + (P.dur || 0)) P.tick(e, a, dt); if (a.t >= a.w + (P.dur || .1)) { if (P.end) P.end(e, a); sl.act = null; sl.cd = (e.rare === 'maskbook' ? .95 : e.rare === 'wanderer' ? .6 : .75) * rnd(.85, 1.15); /* 2026-12-28 測定で弱かったので間を短く */ if (e.rare === 'maskbook') { e.open2 = B.t + 2; se('opening'); } } } continue; }
    if (i >= n) continue; sl.cd -= dt * B.asc.rate * (B.T && B.T.cdBig || 1) ** .5; if (sl.cd > 0 || e.born < 1.2 || e.orbSealUntil > B.t) continue;
    if (i >= 1 && e.slots[i - 1].act && e.slots[i - 1].act.t < e.slots[i - 1].act.w * .5) { sl.cd = .3; continue; } // 2つ目からは、前の予告のあとから重ねる
    let key = q.pats[(e.pi = (e.pi || 0) + 1) % q.pats.length];
    if (e.rare === 'wanderer' && e.hp < e.max * .6 && i === 0 && B.t > (e.fbT || 0)) { key = 'w_forbid'; e.fbT = B.t + 9; if (e.slots.slice(1).some(s => s.act)) continue; } /* 禁呪: HP6割から9秒ごと（ほかの技が終わってから） */
    if (key === 'w_summon' && B.en.filter(o => !o.dead).length >= 6) key = 'w_home';
    const P = PAT[key]; sl.act = {k: key, t: 0, w: P.w * (half && !P.big ? .92 : 1)}; if (P.wind) P.wind(e, sl.act); if (P.big) for (const o of e.slots.slice(1)) o.cd = Math.max(o.cd, P.w + 3.2); /* 禁呪の間と、へたりこみの間は、ほかの技を止める（回避窓） */ se(P.big ? 'sp_warn' : 'charge'); chant(e, P.big ? 'sp' : 'g');
  }
  if (q.poses) e.img = e.slots.some(s => s.act && PAT[s.act.k].big) ? q.poses.big : busy ? q.poses.cast : q.img;
  let mx = 0, my = 0; if (!e.slots.some(s => s.act && s.act.t < s.act.w)) { e.gT -= dt; if (!e.goal || e.gT <= 0) newGoal(e); if (e.gf && hyp(e.goal[0] - e.x, e.goal[1] - e.y) > .3) { const s = step(e.gf, e.x, e.y); if (s) [mx, my] = s; } move(e, mx * e.spd * k * dt, my * e.spd * k * dt, e.br); }
  look(e, mx, dt); if (d < e.r + .25 && e.touch) damage(e.touch, e,true);
}
function rareFight(e, why){ if (!e.peace) return; e.peace = false; e.fT = 0; if (B.gate) B.gate.open = false; e.slots[0].cd = 1.0; e.slots[1].cd = 2.2; e.slots[2].cd = 4; B.txt.push({x: e.x, y: e.y - e.h - .3, t: 0, v: why || '禁呪の詠唱がはじまる', w: 1}); se('roar'); B.shake = Math.max(B.shake, .3); }
function rareLeave(e){ e.img = e.big.poses.leave; if (B.t - e.leaving > 1.1 && !e.dead) { e.dead = true; e.left = true; fx('fx_dark', e.x, e.y - 1, 2.4, .6); B.en = B.en.filter(o => o !== e); } }
/* 予告の光と、禁呪の円・逃げ門・召喚の門・檻の光線などを描く（敵の絵より下・上の2回） */
function rareDrawUnder(){
  const f=B.forbid;if(f){warningPatch(f.x,f.y,f.R,'#ff3048',.93,!!f.boom,'crack',f.safe);for(const [x,y,r] of f.safe)warningPatch(x,y,r,'#9cffb0',.86,false,'mist');}
  if (B.gate) { const G = B.gate; G.t += 1 / 60; const i = G.open ? (G.t < .25 ? Math.floor(G.t / .25 * 3) : 3 + Math.floor(G.t * 12) % 6) : 9 + Math.min(2, Math.floor((G.ct = (G.ct || 0) + 1 / 60) * 12)); if (G.open || (G.ct || 0) < .3) { glow('#cfefff', G.x, G.y - .6, 1.3, .55 + .2 * Math.sin(B.t * 5)); shDraw('fx_escape_gate_sheet', i, '#e6f6ff', X(G.x), Y(G.y + .35), 1.9 * T, .5, 1, 0, 1); } }
  if (B.gates) { for (const G of B.gates) { G.t += 1 / 60; warningLog('warning_portal');warningPatch(G.x,G.y,.75,'#9a6aff',.95*Math.min(1,G.t/.25,(G.l-G.t)/.25),false,'portal'); } B.gates = B.gates.filter(G => G.t < G.l); }
}
function rareDrawOver(){
  const e = RW(); if (!e) return; const q = e.big;
  if (e.peace && B.gate && B.gate.open) { const left = Math.max(0, Math.ceil(q.peace - (B.t - e.app))); g.save(); g.font = `700 ${Math.round(T * .42)}px "LittleHexesClay",sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#1a0a20'; g.fillStyle = '#fff4d8'; const t = `逃げ門 残り${left}秒`; g.strokeText(t, X(B.gate.x), Y(B.gate.y - 2.75)); g.fillText(t, X(B.gate.x), Y(B.gate.y - 2.75)); g.restore(); }
  for (const s of e.slots || []) { const a = s.act; if (!a) continue; const P = PAT[a.k], w = a.t < a.w, pul = .55 + .35 * Math.sin(B.t * 22);
    if (w && P.glow) { const pts = q.hands ? (a.k === 'w_home' ? [0, 1, 2, 3, 4, 5] : a.k === 'w_split' ? [0, 1, 2, 3, 5] : a.k === 'w_curse' ? [4, 5] : [1, 2, 3]).map(i => q.hands[i]) : RARE_PT[e.rare]; for (const p of pts) { const [x, y] = rPt(e, p); glow(P.glow, x, y, .55 + .25 * (a.t / a.w), pul); } }
    if(a.k==='r_eyebeam'&&a.rays)for(const [x,y,an] of a.rays)shLine('fx_eyebeam_sheet',w?1:2+Math.floor(B.t*12)%3,null,x,y-LIFT,x+Math.cos(an)*16,y-LIFT+Math.sin(an)*16,.84,w?.48:.92,.65);
    if(a.k==='r_cage'&&a.cx!==undefined){const P4=rCage(a);for(let i=0;i<4;i++){if(i===a.gap)continue;const [x1,y1]=P4[i],[x2,y2]=P4[(i+1)%4];shLine('fx_eyebeam_sheet',w?1:3,null,x1,y1-LIFT,x2,y2-LIFT,.6,w?.48:.9,.65);}for(const [x,y]of P4)shDraw('fx_forbid_orb_sheet',Math.floor(B.t*12)%4,'#ff4a4a',X(x),Y(y-LIFT),T*.9);const [g1,g2]=[P4[a.gap],P4[(a.gap+1)%4]];glow('#9cffb0',(g1[0]+g2[0])/2,(g1[1]+g2[1])/2,.8,.7);}
    if(a.k==='r_gaze'&&(w||a.an!==undefined)){const an=w?a.a0:a.an;if(an!==undefined){g.save();g.beginPath();g.moveTo(X(e.x),Y(e.y-.6));g.arc(X(e.x),Y(e.y-.6),6.5*T,an-.42,an+.42);g.closePath();g.clip();if(w){for(const d of [-.32,-.12,.12,.32])warningRay(e.x,e.y-.6,e.x+Math.cos(an+d)*6.5,e.y-.6+Math.sin(an+d)*6.5,'#ff9a3a',.54,.64);}else shDraw('fx_gaze_sheet',3+Math.floor(B.t*12)%4,null,X(e.x),Y(e.y-.6),6.5*T,0,.5,an,.82,1.8);g.restore();}}
    // 凝視は専用の扇形の絵（当たる角度はそのまま）
  }
  if(e.rare==='maskbook')for(const p of RARE_PT.maskbook){const [x,y]=rPt(e,p),active=(e.slots||[]).some(s=>s.act),i=e.open2>B.t?0:active?4+Math.floor(B.t*10)%2:2+Math.floor(B.t*6)%2;shDraw('el_rare_maskbook_book_sheet',i,null,X(x),Y(y),e.h*.32*T);}
  if(e.rare==='eyemage')for(const s of rEyes(e)){const age=B.t-(s.reT-8);if(s.under&&age>.4)continue;const i=s.under?4+Math.floor(age/.2):s.wn?2+Math.floor(B.t*12)%2:Math.floor(B.t*6)%2;shDraw('el_rare_eyemage_eye_sheet',i,null,X(s.x),Y(s.y-LIFT),.75*T);}
}
function rarePose(e){if(!['maskbook','eyemage'].includes(e.rare))return e.img;const slots=(e.slots||[]).filter(s=>s.act),pose=e.open2>B.t||e.eyeDn>B.t?'down':slots.length>1||slots.some(s=>['r_gaze','r_letters','r_cage'].includes(s.act.k))?'big':slots.length?'cast':'body';const key=e.img+'_'+pose;return IMG[key]?key:e.img;
}
/* ピンチ: 画面のふちが赤く、ゆっくり明滅する（心音に合わせて少し強く）。動きを減らす設定では、明滅させずに薄く赤くするだけ */
let pinchCv = null;
function pinchDraw(){ const r = B.hp / B.P.maxHp; if (B.state !== 'play' || r >= PINCH || B.hp <= 0) return; const k = clamp((PINCH - r) / PINCH, 0, 1), W2 = cv.width, H2 = cv.height;
  if (!pinchCv || pinchCv.width !== W2 || pinchCv.height !== H2) { pinchCv = document.createElement('canvas'); pinchCv.width = W2; pinchCv.height = H2; const q = pinchCv.getContext('2d'), gr = q.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * .3, W2 / 2, H2 / 2, Math.hypot(W2, H2) * .56); gr.addColorStop(0, 'rgba(200,0,20,0)'); gr.addColorStop(.6, 'rgba(200,0,20,.35)'); gr.addColorStop(1, 'rgba(150,0,10,.95)'); q.fillStyle = gr; q.fillRect(0, 0, W2, H2); }
  const slow = .55 + .45 * Math.sin(B.t * TAU / 1.7), beat = Math.exp(-Math.max(0, B.t - (B.hbAt || -9)) * 5) * .35, a = set.soft ? .18 + .22 * k : (.14 + .3 * k) * (slow + beat);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(.85, a); g.drawImage(pinchCv, 0, 0); g.restore(); }
/* 特別アーティファクト「禁呪の眼の手」: 8秒ごとに、近くの敵3体へ呪いの光 */
function forbidArt(dt){ if (!B.run.arts.includes('forbid') || B.state !== 'play') return; if ((B.fbA = (B.fbA || 0) + dt) < 8) return; B.fbA = 0; const p = B.p, s = B.slots[0] ? B.slots[0].s : null, l = B.en.filter(e => !e.dead && !e.under && !e.peace).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y)).slice(0, 3); if (!l.length) return; se('dark'); for (const e of l) { B.fx.push({k: 'bolt', x: p.x, y: p.y - .4, x2: e.x, y2: e.y - .5, t: 0, l: .3, sd: rnd(99), col: '#ff4a6a'}); hurt(e, (s ? s.dmg : 10) * 3, {sub: true, src: C.otherStat('forbid', '禁呪の眼の手', 'ar_forbid')}); } glow('#ff3a5a', p.x, p.y - .5, 1.2, .8); }
// Only recognizable ordinary barrages may overlap after staggered starts.
// Any unfamiliar attack is treated as a major threat, not guessed safe.
const ABYSS_BARRAGES=new Set(['ring','fan3','fan5','home3','spiral','bouncers','bell_echo','compass_rose','door_hunger','eye_lights','organ_chord','rift_tide','rift_frost','rift_lens','rift_stitch','rift_choir','rift_vault','rift_wrap','rift_wolf','rift_furnace','rift_orbit','rift_mass','rift_jester','rift_reverse']);
const abyssBarrage=a=>!!a&&ABYSS_BARRAGES.has(a.k);
const abyssLong=()=>!!B.abyss&&B.t>=(B.hard?15:20);
const riftLong=()=>!!B.riftElite&&B.t>=(B.hard?15:20);
const alteredPressure=()=>abyssLong()||riftLong();
const volleyOwners=()=>B.abyss?B.abyssEnemies:B.riftElite?B.en.filter(e=>e.big?.riftElite):[];
const volleyPending=a=>a?.abyssVolley&&(a.abyssVolley.delay!==undefined?!a.abyssVolley.done:!a.went);

function abyssVolleySafe(x,y,rays,warn){
  const p=B.p,reach=flow(p.x,p.y),spd=B.P.spd*(p.slow>0?.6:1),limit=warn*spd*.80,bullets=B.eb.filter(b=>!b.dead&&[b.x,b.y,b.vx,b.vy].every(Number.isFinite)),pending=volleyOwners().map(e=>e?.act&&volleyPending(e.act)?e.act.abyssVolley:null).filter(Boolean);
  return floorSpots(.30).some(([sx,sy])=>{
    const d=hyp(sx-p.x,sy-p.y),steps=reach[Math.floor(sy)*CO+Math.floor(sx)];
    if(steps<0||steps>3||d>limit||B.hz.some(h=>!h.mine&&!h.dead&&hyp(sx-h.x,sy-h.y)<=h.r+.36)||(B.riftSwarm?B.en:volleyOwners()).some(e=>e&&!e.dead&&hyp(sx-e.x,sy-e.y)<=e.r+.45))return false;
    if(rays.some(q=>segD(sx,sy,x,y,q.x2,q.y2)<=.40)||pending.some(q=>q.rays.some(z=>segD(sx,sy,q.x,q.y,z.x2,z.y2)<=.40))||volleyOwners().some(e=>e?.act?.riftRays?.some(z=>!z.done&&segD(sx,sy,z.x,z.y,z.x2,z.y2)<=z.width+.33))||bullets.some(b=>segD(sx,sy,b.x,b.y,b.x+b.vx*warn,b.y+b.vy*warn)<=b.r+.34))return false;
    const n=Math.ceil(d/.16);for(let i=1;i<n;i++){const xx=p.x+(sx-p.x)*i/n,yy=p.y+(sy-p.y)*i/n,t=d*i/n/Math.max(.1,spd);if(!bodyClear(xx,yy,.28)||bullets.some(b=>hyp(xx-b.x-b.vx*t,yy-b.y-b.vy*t)<=b.r+.34))return false;}
    return true;
  });
}
function abyssVolleyWind(e,a){
  if(!alteredPressure()||!abyssBarrage(a)||B.eb.length>150||e.abyssVolleyAt>B.t)return;
  const altered=!!e.big?.riftElite,signature=altered&&!!RIFT_COL[a.k];
  // An already dense signature needs room for its own delayed lanes; add an offset echo, never another full broad fan.
  if(signature&&(a.riftRays?.length||0)>7)return;
  const x=e.x,y=e.y,angle=toP(e),warn=Math.max(a.w,altered?1.05:.95),speed=B.hard?3.7:3.4,range=B.hard?7:6.5;
  const offsets=signature?[-.47,.47]:altered?[-.44,0,.44]:[-.235,0,.235];
  const rays=offsets.map(d=>{const z=angle+d,L=Math.min(range,quakeWall(x,y,z,range));return {angle:z,x2:x+Math.cos(z)*L,y2:y+Math.sin(z)*L,len:L};}).filter(q=>q.len>.30);
  if(!rays.length||!abyssVolleySafe(x,y,rays,warn))return;
  a.w=warn;a.abyssVolley={x,y,rays,speed,range,...(altered?{delay:signature?.44:0,done:false}: {})};e.abyssVolleyAt=B.t+(altered?(B.hard?2.9:3.4):(B.hard?3.2:3.8));
}
function abyssVolleyGo(e,a){
  const q=a.abyssVolley;if(!q||q.done||a.t<a.w+(q.delay||0))return;
  if(q.delay!==undefined)q.done=true;
  if(e.dead||solid(q.x,q.y)||hyp(e.x-q.x,e.y-q.y)>.42)return;
  // When displaced by the player or a wall, the tell cancels; never move its fixed origin or ricochet beyond the advertised rays.
  const v=q.speed*B.P.ebul*B.asc.bullet*(B.T?.ebs||1);if(!(v>0))return;
  for(const ray of q.rays){const reach=Math.min(ray.len,quakeWall(q.x,q.y,ray.angle,ray.len));if(reach<=.30)continue;const before=B.eb.length;shoot(q.x,q.y,ray.angle,q.speed,{r:.14,dmg:B.hard?8:7,l:reach/v,ex:{bn:0,abyssVolley:true}});if(B.eb.length>before){B.abyssVolleyShots=(B.abyssVolleyShots||0)+1;if(B.riftElite)B.riftVolleyShots=(B.riftVolleyShots||0)+1;}}
}
function abyssVolleyDraw(){
  if(!B.abyss&&!B.riftElite)return;
  for(const e of volleyOwners()){const a=e?.act,q=a?.abyssVolley;if(!q||(q.delay!==undefined?q.done:a.went)||e.dead||solid(q.x,q.y)||hyp(e.x-q.x,e.y-q.y)>.42)continue;
    for(const ray of q.rays){const reach=Math.min(ray.len,quakeWall(q.x,q.y,ray.angle,ray.len));if(reach<=.30)continue;warningRay(q.x,q.y,q.x+Math.cos(ray.angle)*reach,q.y+Math.sin(ray.angle)*reach,'#ffe0f4',.24,.91,q.delay||0);}
  }
}
function abyssMayAct(e){
  if(!B.abyss||!Number.isInteger(e.abyssIndex))return true;
  const soft=ABYSS_BARRAGES.has(e.big.pats[e.pi%e.big.pats.length]),other=B.abyssEnemies.find(q=>q&&q!==e&&!q.dead&&q.act),fracture=B.hz.filter(h=>h.art?.kind==='abyssRift'&&!h.dead);
  if(e.gone>B.t||B.t<(B.abyssAttackAt||0)||B.t-B.abyssStartAt<.70||other&&(!soft||!abyssBarrage(other.act))||fracture.some(h=>!soft||h.t<.70))return false;
  const designated=B.abyssEnemies[B.abyssTurn];
  if(designated&&designated!==e&&!designated.dead&&!(designated.down>B.t)&&!(designated.gone>B.t)&&!(designated.orbSealUntil>B.t)&&!(designated.stun>0)&&!(designated.frz>0)&&!(abyssLong()&&soft&&designated.cd>.40&&B.t-B.abyssStartAt>=1.1))return false;
  // Let fixed enemy floor tells finish in the immediate vicinity before another large attack.
  return !B.hz.some(h=>!h.mine&&!h.dead&&h.art?.kind!=='abyssTrail'&&(!soft||h.art?.kind!=='abyssRift')&&hyp(B.p.x-h.x,B.p.y-h.y)<h.r+1.1);
}
function stepBig(e, dt, k, d){
  if(e.big?.id==='l3_storykeeper'&&B.en.some(q=>q.cardBeast==='moon'&&!q.dead)){e.act=null;e.lastHit=B.t;return;}
  if(e.big?.id==='l3_towerknight'&&e.demon&&e.towerPowerAt<=B.t){e.towerStrength=Math.min(10,(e.towerStrength||0)+e.demon);e.towerPowerAt=B.t+4;}
  gimStep(e, dt);
  if(e.big?.id==='l3_exile'&&!e.act&&e.cd<=.45){const threat=exileThreat(e);if(threat){const stage=e.exileStage||0,spot=exileEscapeSpot(e,Math.atan2(threat.vy,threat.vx)+Math.PI/2,[2.5,2.8,3.0][stage],threat);if(spot){const P=PAT.exile_evade;e.act={k:'exile_evade',t:0,w:P.w,evadeSpot:spot,evadeFrom:{x:threat.x,y:threat.y,vx:threat.vx,vy:threat.vy}};P.wind(e,e.act);}}}
  const a = e.act, half = e.hp < e.max / 2; let mx = 0, my = 0;
  if (a){ const P = PAT[a.k]; a.t += dt; if(P.updateTell)P.updateTell(e,a); if (a.t >= a.w) { if (!a.went) { a.went = true; if (P.go) P.go(e, a); if(B.abyss||B.riftElite)abyssVolleyGo(e,a); } if(a.abyssVolley?.delay>0&&!a.abyssVolley.done)abyssVolleyGo(e,a); if (P.tick && a.t < a.w + (P.dur || 0)) P.tick(e, a, dt); if (a.t >= a.w + (P.dur || .1)) { if (P.end) P.end(e, a); if(e.apexGate?.elite&&a.apexTrial){e.apexCompleted=(e.apexCompleted||0)+1;releaseApexGate(e);} if (a.k.startsWith('sp_')) { if(e.apexGate&&e.spN>e.apexGate.phase){e.apexCompleted=(e.apexCompleted||0)+1;releaseApexGate(e);} se('sp_hit'); if ((B.hurtN || 0) === e.spH && B.state === 'play') { later(.25, () => { if (!B) return; se('mikiri'); B.txt.push({x: B.p.x, y: B.p.y - 1.4, t: 0, v: '見切った！', w: 1}); glare('#fff2c0', .25, .3); }); B.mikN = (B.mikN || 0) + 1; } } e.act = null; if(B.abyss&&Number.isInteger(e.abyssIndex))B.abyssAttackAt=Math.max(B.abyssAttackAt||0,B.t+(abyssLong()&&abyssBarrage(a)?.35:.6)); if (gh(e, 'armor')) { e.open = B.t + 1.6; se('opening'); } /* 鎧: 技のあとだけすきができる */ e.cd = (e.boss ? (half ? .75 : 1.25) : (half ? 1.1 : 1.6)) * (B.hard ? B.hard.cd : 1) * (B.co.id==='overworld'&&B.depth===3?(B.hard?.44:.56):1) * rnd(.85, 1.2);if(e.exileStage!=null)e.cd*=[.82,.64,.48][e.exileStage];if(e.nightStage)e.cd*=1-e.nightStage*.04;if(abyssLong()&&abyssBarrage(a))e.cd*=B.hard?.62:.72;else if(riftLong()&&abyssBarrage(a))e.cd*=B.hard?.66:.74; } } }
  else {
    // 高難度・外界では回避が必要な衝撃波と大技の予告を重ねない。
    // 攻撃間隔や威力は基本値のまま、発生順だけ調停する。
    const avoidWave=(spacePulseFight(e)||desertWave(e)||hardPulse(e)||entryWave(e)||((B.hard||B.co.strictDepth)&&e.boss))&&(e.wvW||e.waveClear>B.t);
    if (!avoidWave && !(B.riftElite&&B.hz.some(h=>h.trial&&!h.dead&&hyp(B.p.x-h.x,B.p.y-h.y)<h.r+1.2&&(!riftLong()||!ABYSS_BARRAGES.has(e.big.pats[e.pi%e.big.pats.length])||h.t<.70))) && abyssMayAct(e) && (e.cd <= 0 || e.apexGate) && e.born > 1.2 && (!(e.orbSealUntil > B.t)||(e.apexGate&&B.t-e.apexGate.at>2.5))) { const key = spWant(e) || (e.big?.id==='l3_exile'&&e.exileCounter?(e.exileCounter=false,'exile_combo'):e.big.pats[e.pi++ % e.big.pats.length]), P = PAT[key]; e.act = {k: key, t: 0, w: P.w * (half && !RIFT_COL[key] ? .88 : 1), ...(e.apexGate?.elite?{apexTrial:true}:{})}; if (P.wind) P.wind(e, e.act);if(B.abyss&&Number.isInteger(e.abyssIndex)){B.abyssTurn=1-e.abyssIndex;B.abyssStartAt=B.t;e.act.abyssBorn=B.t;B.abyssActN=(B.abyssActN||0)+1;if(!RIFT_COL[key]||e.big?.riftElite)abyssVolleyWind(e,e.act);} else if(B.riftElite)abyssVolleyWind(e,e.act); if(RIFT_COL[key])return; }
    if(e.big?.id==='l3_exile'){if(e.act)e.exileTactical={phase:'charge',at:B.t};else if(e.exileTactical?.phase!=='ready')e.exileTactical={phase:'ready',at:B.t};look(e,0,dt);if(!e.act&&d<e.r+.25&&!(e.gone>B.t))damage(e.touch,e,true);return;}
    e.gT -= dt; if (!e.goal || e.gT <= 0) newGoal(e); if (e.gf && hyp(e.goal[0] - e.x, e.goal[1] - e.y) > .3) { const s = step(e.gf, e.x, e.y); if (s) [mx, my] = s; }
    move(e, mx * e.spd * k * dt, my * e.spd * k * dt, e.br);
  }
  if(e.big?.id==='l3_exile'&&a){e.face=Math.cos(a.a||0)<0?-1:1;return;} look(e, mx, dt); if (!e.whiteCore&&d < e.r + .25 && !(a && PAT[a.k].air && a.t < a.w) && !(e.gone > B.t)) damage(e.touch, e,true);
}
/* 心音を曲の拍に合わせる。いま鳴っている曲（ふつうの曲・専用曲）の16分音符の時計から、HPが少ないほど細かい拍で鳴らす。曲がないときは時間で */
function musClock(){ if (window.RAREBGM && RAREBGM.current && RAREBGM.clock) { const c = RAREBGM.clock(); if (c) return c; } if (window.MUS && MUS.on && MUS.pos && MUS.step) { const p = MUS.pos(), s = MUS.step(); if (p != null && s) return {pos: p, step: s}; } return null; }
function heartStep(r, dt){ const want = r < .1 ? .45 : r < .2 ? .56 : .7, c = musClock();
  if (c) { let k = 2, best = 1e9; for (const q of [2, 4, 8, 16, 32]) { const d = q * c.step; if (d >= .4 && Math.abs(d - want) < best) { best = Math.abs(d - want); k = q; } } const i = Math.floor(c.pos / k); if (i !== B.hbIdx) { if (B.hbIdx !== undefined) { B.hbAt = B.t; se('beat'); } B.hbIdx = i; } B.hbSync = k * c.step; return; } /* 拍の細かさは、ねらいの間隔にいちばん近いもの。最初は次の拍まで待つ */
  B.hbSync = 0; if ((B.hbT = (B.hbT ?? 0) - dt) <= 0) { B.hbT = want; B.hbAt = B.t; se('beat'); } }
const PINCH = .3; /* ピンチの境目（最大HPの3割）。2026-12-28 春さん */
const bigHit = () => !!(B.forbid || (B.boss && B.boss.act && /^sp_/.test(B.boss.act.k))); /* 大技（ボスの必殺技・禁呪）は重いまま */
// 防御・吸収が成功した実イベントだけで3発分を溜める。敵がいなければ
// 満充電のまま保持し、次の成功時に発動。防いだ弾は二度数えない。
function reversalCharge(s,x,y){
  if(!s?.reversalShield||B.state!=='play')return;
  const store=B.reversalCharges||(B.reversalCharges=new Map()),key=s.stat?.key||s.img,q=store.get(key)||{n:0,dmg:0};
  q.n=Math.min(3,q.n+1);q.dmg=Math.max(q.dmg,s.dmg);store.set(key,q);B.reversalChargeN=(B.reversalChargeN||0)+1;
  if(q.n<3)return;
  const targets=nearEn(x,y,5.5*orbRange(s)).filter(e=>!e.peace&&!(e.gone>B.t)&&los(x,y,e.x,e.y)).slice(0,3);
  if(!targets.length)return;
  q.n=0;const dmg=q.dmg;q.dmg=0;B.reversalBurstN=(B.reversalBurstN||0)+1;signatureFx(24,x,y,1.55*orbRange(s),.36);
  if(B.fx.length<240)B.fx.push({k:'boom',x,y,t:0,l:.32,r:.65,col:s.col});
  for(const e of targets){B.fx.push({k:'bolt',x,y,x2:e.x,y2:e.y,t:0,l:.28,sd:rnd(99),col:s.col});hurt(e,dmg*.95,{sub:true,noChain:true,src:s.stat});}
  se('chain');
}
function physicalBarrierGuard(src){
  const p=B.p;
  if(!p.orbBarrier||(p.orbBarrierRank||1)<2||p.inv>0||B.god||B.state!=='play')return false;
  if(!(p.physicalGuardAt>B.t)){
    p.physicalGuardAt=B.t+.35;B.orbBlocks=(B.orbBlocks||0)+1;B.hurtN=(B.hurtN||0)+1;
    fx('fx_barrier_active',p.x,p.y-.55,1.55,.23);
    if(B.txt.length<40)B.txt.push({x:p.x,y:p.y-1.4,t:0,v:'物理無効',w:1,col:'#8de2cf'});
    se('shield');hud();
  }
  return true;
}
function orbBarrierGuard(b){
  const p = B.p;
  if (!p.orbBarrier || p.inv > 0 || B.god || B.state !== 'play' || b?.dead) return false;
  if(b?.physical===true&&physicalBarrierGuard(b)){b.dead=true;return true;}
  const charges=Math.max(0,(p.orbBarrierCharges||1)-1);
  p.orbBarrierCharges=charges;p.orbBarrier=charges>0;
  if(b){b.dead=true;g4Emit('block',p.g4BarrierSource||null,null,{q:b,x:b.x,y:b.y});reversalCharge(p.reversalSource,b.x,b.y);}
  if(!p.orbBarrier){p.orbBarrierRank=0;p.reversalSource=null;p.g4BarrierSource=null;if(B.P.ionPower){p.ionBarrierAt=B.t+1.5;p.inv=Math.max(p.inv,.55);}}
  B.orbBlocks = (B.orbBlocks || 0) + 1;
  B.hurtN = (B.hurtN || 0) + 1; /* 盾と同じく「見切った」の判定では被弾として数える。HPや無敵時間は変えない。 */
  if (p.jpWard && !(B.jpHealT > B.t)) {
    B.jpHealT = B.t + 1.5; B.jpN = B.jpN || {}; B.jpN.sanctuary = (B.jpN.sanctuary || 0) + 1;
    const n = Math.min(2, Math.max(0, B.P.maxHp - B.hp)); B.hp += n;
    if (n) {fx('fx_heal',p.x,p.y-.6,.8,.4); hud(); se('heal');}
  }
  p.jpWard = false;
  if(p.orbBarrier)fx('fx_barrier_active',p.x,p.y-.55,1.55,.25);else B.fx.push({k: 'barrierBreak', x: p.x, y: p.y - .55, t: 0, l: .3});
  se('shield'); if(B.P.ionPower)hud();return true;
}
function damage(n, src, physical=false){
  const p = B.p; if (p.inv > 0 || B.state !== 'play' || B.god || (B.boss?.big?.id==='l3_towerknight'&&B.boss.towerTurn?.side==='player'&&!B.forcedRecord)) return;
  if((physical||src?.physical===true)&&physicalBarrierGuard(src))return;
  if(B.P.ionPower&&orbBarrierGuard(null))return;
  B.hurtN = (B.hurtN || 0) + 1; /* ガードで防いでも「当たった」に数える（見切ったの判定） */
  if (p.shield) { se('shield'); p.shield = false; p.inv = 1; B.fx.push({k: 'ring', x: p.x, y: p.y, t: 0, l: .4, col: '#8ac4ff', r: 1.2}); B.txt.push({x: p.x, y: p.y - 1.4, t: 0, v: 'ガード', w: 1}); hud(); return; }
  if (p.ward > 0) { p.ward--; p.inv = .7; se('shield'); B.fx.push({k: 'ring', x: p.x, y: p.y, t: 0, l: .4, col: '#8ac4ff', r: 1.2}); B.txt.push({x: p.x, y: p.y - 1.4, t: 0, v: '防御', w: 1}); hud(); return; }
  // 盾・障壁を先に使った後、プリズムは当たるはずだった敵弾だけを無効化する。
  if(B.prismRank>=1&&src&&!src.hc&&Number.isFinite(src.vx)&&Number.isFinite(src.vy)&&!(B.prismGuardAt>B.t)){
    B.prismGuardAt=B.t+D.PRISM_EFFECTS[0].cooldown;B.prismGuardN=(B.prismGuardN||0)+1;se('shield');
    B.fx.push({k:'ring',x:p.x,y:p.y,t:0,l:.4,col:'#b8e8ff',r:1.2});B.txt.push({x:p.x,y:p.y-1.4,t:0,v:'屈折',w:1});return;
  }
  // Shields/wards have already returned. Reset before reactive armor damage so its kills begin the next streak.
  if(B.hp>0)B.recordStreak=0;
  if (src && src.hc && B.P.spike && !src.dead) hurt(src, B.P.spike * B.P.atk, {sub: true, src: C.otherStat('spike', 'とげの鎧', 'ar_spike')}); /* とげの鎧 */
  // 終極3層の続けざまの被弾だけが重くなる。5秒無被弾かジャスト回避で解除。
  // 盾が防いだヒットでは増えず、元の防御・無敵時間も有効。
  let chainFactor=1;if(B.apex&&B.li===2){B.apexChain=B.t-(B.apexLastHit??-99)<5?Math.min(2,(B.apexChain||0)+1):0;B.apexLastHit=B.t;chainFactor=1+B.apexChain*.15;if(B.apexChain&&B.txt.length<40)B.txt.push({x:p.x,y:p.y-2,t:0,v:'裂傷 '+(B.apexChain+1),w:1,col:'#ff917e'});}
  if(src?.big?.id==='l3_towerknight'&&p.towerVulnerableUntil>B.t)n*=1.25;
  n = Math.max(1, Math.round(n * chainFactor * (B.apex&&B.li===2&&bigHit()?1.30:1) * (LK ? (bigHit() ? LK.big : LK.hit)[B.li] : 1) * B.dmg * (1 - B.P.def) * (bon('def') ? .5 : 1) * (B.guard1 ? .5 : 1))); if(B.apex)B.apexMaxHit=Math.max(B.apexMaxHit||0,n); const actualTaken=Math.max(0,Math.min(n,B.hp));B.statTaken=(B.statTaken||0)+actualTaken;B.hp -= n; if (B.meter) B.meter(n, src); /* 開発用: 難易度の測定（tools/difficulty.py） */ if (B.hp > 0 && B.hp < B.P.maxHp * .25) se('danger'); if (B.P.thornC) { const t = near1(p.x, p.y); if (t) { hurt(t, n * 1.5, {sub: true, src: C.otherStat('thornC', '茨の契約', 'ar_spike')}); B.fx.push({k: 'bolt', x: p.x, y: p.y, x2: t.x, y2: t.y, t: 0, l: .2, sd: rnd(99)}); } } /* 茨の契約 */ B.hit = true; se('hurt'); p.inv = .95; p.hurt = .45; B.shake = Math.max(B.shake, .3); B.ouch = B.t; if (!set.soft) B.stop = Math.max(B.stop || 0, .06); B.txt.push({x: p.x, y: p.y - 1.4, t: 0, v: '-' + n, me: 1});
  if(B.prismRank>=3&&!B.prismRescue&&B.hp>0&&B.hp<=B.P.maxHp*D.PRISM_EFFECTS[2].threshold){
    const q=D.PRISM_EFFECTS[2],old=B.hp;B.prismRescue=true;B.hp=Math.min(B.P.maxHp,B.hp+Math.round(q.heal*B.P.heal));p.inv=Math.max(p.inv,q.inv);
    let reloaded=0;for(const slot of B.slots){if(!slot.ready||slot.cd>0)reloaded++;slot.ready=true;slot.cd=0;slot.reT=0;}B.prismReloadN=reloaded;B.qT=0;
    fx('fx_heal',p.x,p.y-.5,1.4,.9);se('heal');B.txt.push({x:p.x,y:p.y-1.7,t:0,v:'虹の反撃 +'+(B.hp-old)+'／再装填',w:1,col:'#ffe2a1'});
  }
  if (B.hp <= 0){ const fi = (B.run.items || []).findIndex(q => q.p === 'feather'); if (fi >= 0) { B.run.items.splice(fi, 1); B.hp = Math.round(B.P.maxHp * .3); p.inv = 2.5; fx('fx_heal', p.x, p.y - .5, 1.8, .9); B.eb = []; B.txt.push({x: p.x, y: p.y - 1.7, t: 0, v: 'よみがえりの羽！', w: 1}); if (B.o.onSeen) B.o.onSeen('it_feather'); itemsHud(); } else if (B.run.arts.includes('charm') && !B.run.revived) { B.run.revived = true; B.hp = Math.round(B.P.maxHp * .6); p.inv = 2.5; fx('fx_heal', p.x, p.y - .5, 1.8, .9); B.eb = []; B.txt.push({x: p.x, y: p.y - 1.7, t: 0, v: '復活！', w: 1}); } else { B.hp = 0; B.state = 'lose'; B.st = 0; } } if(actualTaken>0&&B.hp>0&&p.inv<=.95)applyEnemyAttr(src); hud();
}

// ---------- 毎フレーム ----------
let paused = false;
const rareIntroId=()=>B.rareEntry?.id||B.rareBoss||(B.rare&&D.RARE[B.rare]?.at==='elite'?B.rare:null);
const rareEntryAnimT=()=>set.soft?.6:(rareIntroId()==='l3_nighthunter'?7.6:rareIntroId()==='l3_towerknight'?6.8:rareIntroId()==='l3_storykeeper'?6.6:rareIntroId()==='l3_exile'?6.3:4.8);
const introT = () => !B.title ? .45 : rareIntroId() ? rareEntryAnimT()+3 : set.soft ? .6 : B.kind === 'boss' ? 1.25 : .85;
function rareEntryCanFinish(){
  const q=B.rareEntry;if(!q)return B.st>introT();
  const start=rareEntryAnimT();if(B.st<start)return false;
  if(!q.musicRequested){
    q.musicRequested=true;q.requestAt=B.st;const fight=B;B.aim=Math.atan2(q.y-B.p.y,q.x-B.p.x);if(Math.abs(q.x-B.p.x)>.1)B.p.face=q.x<B.p.x?-1:1;
    if(window.MUS?.on&&window.RAREBGM&&B.rareBgm){
      const promise=RAREBGM.start(B.rareBgm,{fade:RAREBGM.info?.[B.rareBgm]?.loopStart>0?.2:2.1});
      // The real Web Audio player confirms its decoded source; isolated game
      // tests without a transport clock still exercise the exact 3 sec hold.
      if(!RAREBGM.clock)q.musicAt=B.st;
      Promise.resolve(promise).then(ok=>{
        if(B!==fight||B.rareEntry!==q||q.musicTimedOut)return;
        if(!ok)MUS.playBattle?.(B.co.id,B.depth||1,B.kind);
        q.musicAt??=B.st;
      }).catch(()=>{if(B===fight&&B.rareEntry===q&&!q.musicTimedOut)q.musicAt??=B.st;});
    }else q.musicAt=B.st;
  }
  if(q.musicAt==null&&B.st-q.requestAt>=4){
    q.musicTimedOut=true;window.RAREBGM?.stop?.({fade:0});window.MUS?.playBattle?.(B.co.id,B.depth||1,B.kind);q.musicAt=B.st;
  }
  return q.musicAt!=null&&B.st-q.musicAt>=3;
}
// 最終層の裂け目。追い込む2つの円は、逃げ先を床の経路探索で必ず残す。
function apexFracture(){
  if(!B.apex||B.li!==2||B.t<(B.apexFractureAt||5)||!B.en.some(e=>!e.dead&&e.big))return;
  const e=B.boss,p=B.p;
  if(e&&(e.wvW||e.waveClear>B.t||(e.act&&e.act.t<e.act.w)))return;
  B.apexFractureAt=B.t+(e?.apexRage?3.5:4.5);
  const r=1.65,dir=hyp(p.ldx||0,p.ldy||0)>.3?[p.ldx,p.ldy]:[0,-1],a=[p.x,p.y],b=[clamp(p.x+dir[0]*2.1,1.5,CO-1.5),clamp(p.y+dir[1]*2.1,1.5,RO-1.5)],f=flow(p.x,p.y);
  let marks=[a,b];
  const escapes=()=>floorSpots(.30).filter(([x,y])=>{const dist=f[Math.floor(y)*CO+Math.floor(x)];return dist>=0&&dist<=3&&marks.every(q=>hyp(x-q[0],y-q[1])>r+.45);});
  if(!escapes().length)marks=[a];if(!escapes().length)return;
  for(const [x,y] of marks){zone(x,y,r,1.25,.35,26,'dark');const h=B.hz.at(-1);h.apex=true;h.warn=Math.max(1.25,h.warn);}
  stageSeen('sg_ow_apex');B.apexFractures=(B.apexFractures||0)+1;
}
// 裂け目の試練だけの危険床。予告時間を確保し、3歩以内の逃げ先が1つは残る組み合わせだけを選ぶ。
// 事象圏: 敵が生きている間だけ、現在地と進行先に実体化の予告。必ず近くに逃げ先を残す。
// 事象圏・終域の法則そのものが周期的に脈動。敵の被弾・ブレイクでは止まらない
// 地形の攻撃なので、1秒の無害な光の予告の後、同じ中心・速度の輪だけが当たる。
function owTerrainPulse(){
  if(B.co.id!=='overworld'||B.depth<3||B.apex||B.lab||B.rift||B.state!=='play'||!B.en.some(e=>!e.dead&&!e.under&&!e.peace))return;
  const final=B.depth===4,cfg=final?(B.hard?{at:1.65,cd:4.6,v:7.1,dmg:25}:{at:1.85,cd:4.9,v:6.8,dmg:23}):(B.hard?{at:3.1,cd:6.1,v:6.8,dmg:23}:{at:2.9,cd:6.0,v:6.5,dmg:21});
  if(B.t<(B.owTerrainAt||cfg.at))return;
  if(B.rw?.some(w=>!w.cancel&&w.r<(w.maxR||WAVE_MAX)))return;
  // A visible floor attack already underfoot takes precedence; do not force
  // incompatible simultaneous evade directions.
  const p=B.p,e=B.boss;
  if(B.hz.some(h=>!h.mine&&h.t<h.warn+h.dur&&hyp(h.x-p.x,h.y-p.y)<h.r+1.1))return;
  if(e?.act&&PAT[e.act.k]?.line&&e.act.t<e.act.w+.45)return;
  let x,y;
  if(final&&e&&!e.dead){x=e.x;y=e.y;}else{
    const q=B.en.filter(e=>!e.dead&&!e.under&&!e.peace).sort((a,b)=>hyp(b.x-p.x,b.y-p.y)-hyp(a.x-p.x,a.y-p.y))[0];if(!q)return;[x,y]=[q.x,q.y];
  }
  const d=hyp(x-p.x,y-p.y);if(d<2.2){[x,y]=nearestFloor(p.x<CO/2?CO-2:2,p.y<RO/2?RO-2:2,.2);}
  if(solid(x,y)||hyp(x-p.x,y-p.y)<1.5)return;
  B.owTerrainAt=B.t+cfg.cd;
  const owner={dead:false,down:0};
  (B.rw||=[]).push({owner,x,y,age:0,r:WAVE_START,previewR:WAVE_START,v:cfg.v,dmg:cfg.dmg,owTerrain:true,th:.55,maxR:WAVE_MAX,hit:false,live:false});
  stageSeen('sg_ow_pulse');B.owTerrainPulses=(B.owTerrainPulses||0)+1;se('tel');
}
function owCausalWake(){
  const final=B.depth===4,early=B.co.id==='overworld'&&!B.hard&&B.depth===2&&!B.lab&&!B.rift,normal=B.co.id==='overworld'&&!B.hard;
  if(B.apex||B.co.id!=='overworld'||!(early||final||B.depth===3||(B.hard&&B.depth===2))||B.t<(B.owWakeAt||(early?4.2:final?3.6:4.5))||!B.en.some(e=>!e.dead&&!e.peace))return;
  if(B.depth>=3&&B.rw?.some(w=>w.owTerrain&&!w.cancel&&!w.hit&&w.r<w.maxR&&(B.hard||!w.live||(hyp(w.x-B.p.x,w.y-B.p.y)-w.r)/w.v>.40)))return;
  B.owWakeAt=B.t+(early?5.1:final?(B.hard?3.6:4.1):(B.hard?3.6:4.2));
  if(!final&&B.en.some(e=>!e.dead&&e.big?.id==='ow_final_threat'))return;
  const p=B.p,r=early?1.25:final?(B.hard?1.60:1.45):1.45,f=flow(p.x,p.y),safe=floorSpots(.30).filter(([x,y])=>{const d=f[Math.floor(y)*CO+Math.floor(x)];return d>=0&&d<=3;});
  let marks=[[p.x,p.y]];
  const canEscape=()=>safe.some(([x,y])=>marks.every(m=>hyp(x-m[0],y-m[1])>r+.45)&&B.hz.every(h=>h.mine||h.t>=h.warn+h.dur||hyp(x-h.x,y-h.y)>h.r+.30));
  if(!canEscape())return;
  const a=Math.atan2(p.ldy||0,p.ldx||0),dir=[Math.cos(a),Math.sin(a)];
  for(const sign of (early?[1]:[1,-1])){const x=p.x+dir[0]*2.4*sign,y=p.y+dir[1]*2.4*sign;if(!bodyClear(x,y,.2))continue;marks.push([x,y]);if(!canEscape())marks.pop();}
  // 通常の異相圏は短い持続床、事象圏・終域は八方向の破片を伴う
  // 割れ目。中心だけが発射元で、床予告と同時に実際の射線を固定表示する。
  let rayArt=null;
  if(normal&&!early){
    const [cx,cy]=marks[0],angles=Array.from({length:8},(_,i)=>a+Math.PI/8+i*TAU/8);
    const viable=safe.some(([x,y])=>marks.every(m=>hyp(x-m[0],y-m[1])>r+.45)&&B.hz.every(h=>h.mine||h.t>=h.warn+h.dur||hyp(x-h.x,y-h.y)>h.r+.30)&&angles.every(t=>{const len=Math.min(5,quakeWall(cx,cy,t,5));return len<.15||segD(x,y,cx,cy,cx+Math.cos(t)*len,cy+Math.sin(t)*len)>.42;}));
    if(viable)rayArt={kind:'owWakeShards',angles};
    // 一回目の実体化が始まった時だけ、時間差の残響床を予約する。
    rayArt={...(rayArt||{kind:'owWakeRoot'}),owEcho:true};
  }
  for(let i=0;i<marks.length;i++){const [x,y]=marks[i];zone(x,y,r,1.35,normal?(early?.76:final?1.00:.90):final?.52:.44,early?17:B.hard?25:21,'dark',i===0?rayArt:undefined);const h=B.hz.at(-1);h.warn=Math.max(1.2,h.warn);}
  stageSeen('sg_ow_wake');if(rayArt?.kind==='owWakeShards')stageSeen('sg_ow_shards');

}
// 因果の残響: 一度目の床が実体化した後の現在地に、別の完全な予告。
// 以前の床の時刻とずらすのでダメージが同時に発生せず、追尾もしない。
function owWakeEcho(){
  if(B.co.id!=='overworld'||B.hard||B.depth<3||B.apex||B.lab||B.rift||!B.owWakeEchoAt)return;
  if(B.owWakeEchoPhase!==B.phaseIndex||B.t>B.owWakeEchoEnd||!B.en.some(e=>!e.dead&&!e.peace)){
    B.owWakeEchoAt=0;return;
  }
  if(B.t<B.owWakeEchoAt)return;
  if(B.rw?.some(w=>!w.cancel&&!w.hit&&w.r<(w.maxR||WAVE_MAX)))return;
  const p=B.p,r=B.depth===4?1.35:1.25,warn=1.35,reach=flow(p.x,p.y);
  const safe=floorSpots(.30).filter(([x,y])=>{const d=reach[Math.floor(y)*CO+Math.floor(x)];return d>=0&&d<=3&&d+.65<warn*B.P.spd*(p.slow>0?.6:1)*.90;});
  let marks=[[p.x,p.y]],escapes=()=>safe.some(([x,y])=>marks.every(m=>hyp(x-m[0],y-m[1])>r+.45)&&B.hz.every(h=>h.mine||h.t>=h.warn+h.dur||hyp(x-h.x,y-h.y)>h.r+.30));
  B.owWakeEchoAt=0;
  if(!escapes())return;
  const a=Math.atan2(p.ldy||0,p.ldx||0),x=p.x+Math.cos(a)*2.15,y=p.y+Math.sin(a)*2.15;
  if(bodyClear(x,y,.2)){marks.push([x,y]);if(!escapes())marks.pop();}
  for(const [x,y] of marks){zone(x,y,r,warn,.65,B.depth===4?19:17,'dark',{kind:'owWakeEcho'});const h=B.hz.at(-1);h.warn=Math.max(1.25,h.warn);}
  stageSeen('sg_ow_echo');B.owWakeEchoN=(B.owWakeEchoN||0)+1;se('tel');
}
function abyssFracture(){
  const q=D.ABYSS_RULES,p=B.p,live=B.abyssEnemies.filter(e=>e&&!e.dead);
  if(!q||!live.length||B.t<(B.abyssFissureAt??4.0)||B.t-B.abyssStartAt<.70||live.some(e=>e.act&&!abyssBarrage(e.act))||B.hz.some(h=>!h.mine&&!h.dead&&(h.art?.kind==='abyssRift'||hyp(h.x-p.x,h.y-p.y)<h.r+1.15)))return;
  const released=B.abyssDefeated>0,hardSwarm=!!(B.hard&&B.riftSwarm),warn=hardSwarm?1.05:q.warning,r=hardSwarm?1.52:q.width,interval=q.interval*(hardSwarm?.66:1)*(B.li===2?.72:.85)*(B.hard?.90:1)*(released?.73:1)*(abyssLong()?(B.hard?.72:.78):1),reach=flow(p.x,p.y),speed=warn*B.P.spd*(p.slow>0?.6:1)*.80;
  B.abyssFissureAt=B.t+interval;
  const pending=[...live.map(e=>e.act?.abyssVolley).filter(Boolean),...B.en.filter(e=>e.riftTell&&!e.dead).map(e=>e.riftTell)];
  const safe=floorSpots(.30).filter(([x,y])=>{
    if(pending.some(q=>q.rays.some(z=>segD(x,y,q.x,q.y,z.x2,z.y2)<=.40))||live.some(e=>e.act?.riftRays?.some(z=>!z.done&&segD(x,y,z.x,z.y,z.x2,z.y2)<=z.width+.33)))return false;
    const steps=reach[Math.floor(y)*CO+Math.floor(x)],dist=hyp(x-p.x,y-p.y);if(steps<0||steps>3||dist>speed||dist<=r+.36||!B.en.every(e=>e.dead||hyp(x-e.x,y-e.y)>e.r+.45)||B.hz.some(h=>!h.mine&&!h.dead&&hyp(x-h.x,y-h.y)<=h.r+.36))return false;
    // Reject endpoints in current projectile paths, and a body-width walking segment obstructed by existing shots.
    // This is conservative for bouncing/homing bullets; future throws are still separately telegraphed.
    const bullets=B.eb.filter(b=>!b.dead&&[b.x,b.y,b.vx,b.vy].every(Number.isFinite));
    if(bullets.some(b=>segD(x,y,b.x,b.y,b.x+b.vx*warn,b.y+b.vy*warn)<=b.r+.34))return false;
    const n=Math.ceil(dist/.16);for(let i=1;i<n;i++){const sx=p.x+(x-p.x)*i/n,sy=p.y+(y-p.y)*i/n,t=dist*i/n/Math.max(.1,speed/warn);if(!bodyClear(sx,sy,.28)||bullets.some(b=>hyp(sx-b.x-b.vx*t,sy-b.y-b.vy*t)<=b.r+.34))return false;}
    return true;
  });
  const marks=[[p.x,p.y]],escape=()=>safe.some(([x,y])=>marks.every(([a,b])=>hyp(a-x,b-y)>r+.36));
  if(!escape())return;
  const a=hyp(p.svx||0,p.svy||0)>.15?Math.atan2(p.svy,p.svx):((B.abyssFissureN||0)%4)*Math.PI/2;
  const max=Math.min(3,2+(B.li===2?1:0)+(released?1:0));
  for(const sign of [0,1,-1]){if(marks.length>=max)break;const dir=a+sign*Math.PI*.5,x=p.x+Math.cos(dir)*2.0,y=p.y+Math.sin(dir)*2.0;if(!bodyClear(x,y,.30))continue;marks.push([x,y]);if(!escape())marks.pop();}
  for(const [x,y] of marks){zone(x,y,r,warn,q.duration,B.hard?q.damageHard:q.damageNormal,'dark',{kind:'abyssRift'});const h=B.hz.at(-1);h.warn=Math.max(warn,h.warn);}
  B.abyssFissureN=(B.abyssFissureN||0)+1;se('tel');
}
function riftFloorSafe(x,y,warn){
 const p=B.p,bullets=B.eb.filter(b=>!b.dead),spd=B.P.spd*(p.slow>0?.6:1);
 if(volleyOwners().some(e=>e.act?.riftRays?.some(q=>!q.done&&segD(x,y,q.x,q.y,q.x2,q.y2)<q.width+.33)||volleyPending(e.act)&&e.act.abyssVolley.rays.some(q=>segD(x,y,e.act.abyssVolley.x,e.act.abyssVolley.y,q.x2,q.y2)<.4)))return false;
 if(bullets.some(b=>segD(x,y,b.x,b.y,b.x+b.vx*warn,b.y+b.vy*warn)<b.r+.34))return false;
 const d=hyp(x-p.x,y-p.y),n=Math.ceil(d/.16);for(let i=1;i<n;i++){const xx=p.x+(x-p.x)*i/n,yy=p.y+(y-p.y)*i/n,t=d*i/n/Math.max(.1,spd);if(!bodyClear(xx,yy,.28)||bullets.some(b=>hyp(xx-b.x-b.vx*t,yy-b.y-b.vy*t)<=b.r+.34))return false;}
 return true;
}
function trialFracture(){
  const q=B.riftTrial,p=B.p,hardSwarm=!!(B.hard&&B.riftSwarm);if(!q||B.t<(B.trialFractureAt||q.interval*(hardSwarm?.7:1))||!B.en.some(e=>!e.dead)||B.riftElite&&(B.en.some(e=>!e.dead&&e.act&&(!riftLong()||!abyssBarrage(e.act)||e.act.t<.70))||B.hz.some(h=>!h.mine&&!h.dead&&(h.trial||hyp(p.x-h.x,p.y-h.y)<h.r+1.15))))return;
  B.trialFractureAt=B.t+q.interval*(hardSwarm?.77:1)*(riftLong()?(B.hard?.67:.75):1);
  const f=flow(p.x,p.y), reachable=floorSpots(.30).filter(([x,y])=>{const d=f[Math.floor(y)*CO+Math.floor(x)];return d>=0&&d<=3;});
  const marks=[[p.x,p.y]],r=q.radius;
  const safe=()=>reachable.some(([x,y])=>marks.every(m=>hyp(x-m[0],y-m[1])>r+.45)&&(!B.riftElite||(!B.en.some(e=>!e.dead&&hyp(x-e.x,y-e.y)<e.r+.45)&&!B.hz.some(h=>!h.mine&&!h.dead&&hyp(x-h.x,y-h.y)<h.r+.35)&&hyp(x-p.x,y-p.y)<=q.warning*B.P.spd*(p.slow>0?.6:1)*.8&&los(p.x,p.y,x,y)&&(!riftLong()||riftFloorSafe(x,y,q.warning)))));
  if(!safe())return;
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]],start=(B.trialFractureN||0)%4;
  for(let i=0;i<4&&marks.length<q.marks;i++){
    const d=dirs[(i+start)%4],x=p.x+d[0]*2.1,y=p.y+d[1]*2.1;
    if(!bodyClear(x,y,.2))continue;marks.push([x,y]);if(!safe())marks.pop();
  }
  for(const [x,y] of marks){zone(x,y,r,q.warning,.3,q.damage,'dark');const h=B.hz.at(-1);h.trial=true;h.warn=Math.max(q.warning,h.warn);}
  B.trialFractureN=(B.trialFractureN||0)+1;
}

// 氷河の第1〜2層。足下に割れる氷の予告を置く。早く予告を読めば歩いて抜けられる。
// 既存のボス技や特殊部屋と重ねず、足下の安全な退出経路を必ず残す。
const FROST_FISSURES=[
  {at:3.45,cd:4.25,warn:1.25,r:1.87,dur:1.20,dmg:10},
  {at:4.10,cd:4.85,warn:1.30,r:1.92,dur:1.40,dmg:11}
];
function earlyTerrain(){
  const q=B.co.id==='glacier'&&FROST_FISSURES[B.li],p=B.p;
  if(!q||B.run.hard||B.lab||B.rift||B.rare||B.t<(B.earlyTerrainAt??q.at)||!B.en.some(e=>!e.dead&&!e.under))return;
  if(B.hz.some(h=>!h.mine&&h.art?.kind==='earlyTerrain')||B.en.some(e=>!e.dead&&e.big&&e.act&&e.act.t<e.act.w))return;
  B.earlyTerrainAt=B.t+q.cd;
  if(![p.x,p.y].every(Number.isFinite))return;
  const reach=flow(p.x,p.y),safe=floorSpots(.28).filter(([x,y])=>{
    const d=reach[Math.floor(y)*CO+Math.floor(x)];
    return d>=0&&d<=3&&d+.65<q.warn*B.P.spd*(p.slow>0?.6:1)*.90
      &&hyp(x-p.x,y-p.y)<q.warn*B.P.spd*(p.slow>0?.6:1)*.76
      &&hyp(x-p.x,y-p.y)>q.r+.30
      &&B.hz.every(h=>h.mine||h.dead||hyp(x-h.x,y-h.y)>h.r+.35);
  });
  if(!safe.length)return;
  const marks=[[p.x,p.y]];
  const v=Math.hypot(p.svx||0,p.svy||0),a=v>.15?Math.atan2(p.svy,p.svx):(B.earlyTerrainN||0)*Math.PI/2;
  // 進路の先にも割れ目。予告後は固定され、横に歩いて抜けられる経路がある時だけ追加。
  const x=p.x+Math.cos(a)*2.55,y=p.y+Math.sin(a)*2.55;
  if(bodyClear(x,y,.28)&&safe.some(([sx,sy])=>hyp(sx-x,sy-y)>q.r+.30))marks.push([x,y]);
  for(const [mx,my] of marks){
    zone(mx,my,q.r,q.warn,q.dur,q.dmg,'ice',{kind:'earlyTerrain',variant:'frost'});
    const h=B.hz.at(-1);h.warn=Math.max(h.warn,q.warn);
  }
  if(!B.earlyTerrainN&&B.txt.length<40)B.txt.push({x:p.x,y:p.y-1.8,t:0,v:'氷脈の割れ目',w:1,col:'#c0f3ff'});
  stageSeen('sg_glacier_fissure');B.earlyTerrainN=(B.earlyTerrainN||0)+1;
}
// 火山の初期層: 地熱噴出口の予告。マークは固定で、既存の大技や衝撃波と重ねない。
// 熱い床を横へ抜ける到達可能な経路が存在する場合のみ追加の噴出口を置く。
const MAGMA_VENTS=[{at:3.3,cd:4.0,warn:1.35,r:1.85,dur:1.65,dmg:14},{at:3.5,cd:3.8,warn:1.4,r:2.0,dur:1.75,dmg:16}];
function magmaVents(){
  const q=B.co.id==='volcano'&&!B.apex&&MAGMA_VENTS[B.li],p=B.p,hard=!!B.run.hard;
  if(!q||B.lab||B.rift||B.rare||B.t<(B.magmaVentAt??q.at)||!B.en.some(e=>!e.dead&&!e.under&&!e.peace))return;
  if(B.hz.some(h=>!h.mine&&h.art?.kind==='magmaVent')||B.rw?.some(w=>!w.cancel&&w.r<(w.maxR||WAVE_MAX))||B.en.some(e=>!e.dead&&e.big&&e.act&&e.act.t<e.act.w))return;
  // 高難度は既存の敵波・火の床を優先し、同じ地熱を余裕のある時間帯だけ出す。
  if(hard&&(B.hz.some(h=>!h.mine&&!h.dead)||B.en.some(e=>!e.dead&&(e.wvW||e.waveClear>B.t||e.wind>0||e.rs||e.big&&e.act))))return;
  B.magmaVentAt=B.t+(hard?6.5:q.cd);
  const reach=flow(p.x,p.y),spd=B.P.spd*(p.slow>0?.6:1),safe=floorSpots(.30).filter(([x,y])=>{
    const d=reach[Math.floor(y)*CO+Math.floor(x)];return d>=0&&d<=3&&d+.65<q.warn*spd*.90&&hyp(x-p.x,y-p.y)<q.warn*spd*.78&&hyp(x-p.x,y-p.y)>q.r+.35&&B.hz.every(h=>h.mine||h.dead||hyp(x-h.x,y-h.y)>h.r+.35);
  });
  if(!safe.length)return;
  const marks=[[p.x,p.y]],a=Math.hypot(p.svx||0,p.svy||0)>.15?Math.atan2(p.svy,p.svx):(B.magmaVentN||0)*Math.PI/2;
  const [x,y]=[p.x+Math.cos(a)*2.55,p.y+Math.sin(a)*2.55];
  if((!hard||B.li===1)&&bodyClear(x,y,.3)&&safe.some(([sx,sy])=>hyp(sx-x,sy-y)>q.r+.35))marks.push([x,y]);
  if(!hard&&B.li===1){const b=a+((B.magmaVentN||0)%2?1:-1)*Math.PI*.5,m=[p.x+Math.cos(b)*2.55,p.y+Math.sin(b)*2.55];if(bodyClear(...m,.3)&&safe.some(([sx,sy])=>[...marks,m].every(z=>hyp(sx-z[0],sy-z[1])>q.r+.35)))marks.push(m);}
  for(const [mx,my] of marks){zone(mx,my,q.r,q.warn,q.dur,q.dmg,'fire',{kind:'magmaVent'});const h=B.hz.at(-1);h.warn=Math.max(h.warn,q.warn);}
  stageSeen('sg_volcano_vent');B.magmaVentN=(B.magmaVentN||0)+1;
}
// Course-specific ground states, not hostile attacks. A three-cell band is
// selected only when the full band and BOTH lateral exits are reachable.
// No combat RNG, enemy changes, HP loss, knockdown or blocking tiles.
function dgGroundAt(p){
  const q=B.dgGround;if(!q||B.state!=='play'||B.t<q.start||B.t>=q.end||p.roll)return null;
  return Math.abs(p.x-q.x)<q.hx&&Math.abs(p.y-q.y)<q.hy?q:null;
}
function dgGroundTick(){
  if(!['desert','glacier'].includes(B.co.id)||B.lab||B.rift||B.rare||B.kind!=='battle'&&!B.o.node.trialElite||B.li===0&&B.row===0)return;
  if(B.dgGround&&B.t>=B.dgGround.end)B.dgGround=null;
  if(B.dgGround||B.t<(B.dgGroundAt??(B.li===0?6.1:5.2))||!B.en.some(e=>!e.dead&&!e.under&&!e.peace))return;
  B.dgGroundAt=B.t+(B.hard?9.6:11.8);
  const p=B.p,F=flow(p.x,p.y),cand=[];
  const reachable=(x,y)=>{const i=Math.floor(y)*CO+Math.floor(x);return bodyClear(x,y,.31)&&F[i]>=0;};
  for(let y=2;y<RO-2;y++)for(let x=2;x<CO-2;x++)for(const horiz of [true,false]){
    const cx=x+.5,cy=y+.5,hx=horiz?1.45:.48,hy=horiz?.48:1.45;
    const d=hyp(cx-p.x,cy-p.y);if(d<1.6||d>5.8||!reachable(cx,cy))continue;
    // Exact footprint corners and center-line tiles, plus both exits from
    // each of the three tiles. This also excludes one-cell dead ends.
    if(![-1,0,1].every(i=>[-1,1].every(side=>reachable(cx+(horiz?i:side*.92),cy+(horiz?side*.92:i)))))continue;
    if(![-1,1].every(i=>[-1,1].every(j=>bodyClear(cx+i*hx,cy+j*hy,.04))))continue;
    if(B.hz.some(h=>!h.mine&&!h.dead&&hyp(Math.max(0,Math.abs(cx-h.x)-hx),Math.max(0,Math.abs(cy-h.y)-hy))<h.r+.20))continue;
    const key=C.hash(B.o.seed,B.row,B.dgGroundN||0,x,y,horiz?'x':'y');
    cand.push({x:cx,y:cy,hx,hy,horiz,key});
  }
  if(!cand.length){B.dgGroundAt=B.t+2;return;}
  cand.sort((a,b)=>a.key-b.key);
  const q=cand[0],dir=(C.hash(q.key,'direction')&1)?1:-1;
  q.kind=B.co.id==='desert'?'sand':'ice';q.dir=dir;q.start=B.t+1.25;q.end=q.start+(B.hard?4.8:4.0);
  B.dgGround=q;stageSeen(q.kind==='sand'?'sg_desert_current':'sg_glacier_slide');B.dgGroundN=(B.dgGroundN||0)+1;
  if(B.dgGroundN===1&&B.txt.length<40)B.txt.push({x:q.x,y:q.y-1.1,t:0,v:q.kind==='sand'?'流砂の流路':'薄氷の滑走面',w:1,col:q.kind==='sand'?'#ffe1a3':'#c5f8ff'});
  se('tel');
}
function dgGroundDraw(){
 const q=B.dgGround;if(!q||B.state!=='play'||B.t>=q.end)return;
 const live=B.t>=q.start,hx=q.hx*T,hy=q.hy*T,angle=q.horiz?0:Math.PI/2,col=q.kind==='sand'?'#ffe2a3':'#d9fbff';
 g.save();g.translate(X(q.x),Y(q.y));g.rotate(angle);
 const l=q.horiz?hx:hy,w=q.horiz?hy:hx,n=Math.min(18,Math.max(3,Math.ceil(l/T*3)));
 g.beginPath();g.rect(-l,-w,l*2,w*2);g.clip();
 warningLog('warning_ground');
 for(let i=0;i<n;i++){
   const u=(i+.5)/n,dx=-l+u*l*2,dy=(warningMix(q.x+q.y,i)-.5)*w*.96;
   warningMistPx(dx,dy,Math.min(l,w*.87),w*.65,col,live?.38:.24);
   if(q.kind!=='sand')shDraw('fx_quake_sheet',4,col,dx,dy,Math.min(w*1.8,T*.78),.5,.5,i*.6,live?.55:.42);
   else{
     const direction=q.dir||1,soft=!!set?.soft,shift=live&&!soft?((B.t-q.start)*.65%1)*T*.15*direction:0;
     for(let j=0;j<3;j++)warningSparkPx(dx+direction*j*T*.10+shift,dy+j*.03*T,T*(.08+j*.047),col,live?.82:.58,.4+i*.9);
   }
 }
 g.restore();
}
// Stage-only phenomena. Neither enemy casting state, count, damage nor RNG is
// changed. Long warnings and a nearby walkable escape lane keep these mild.
const SM_TERRAIN={
  space:{normal:{at:5.8,cd:11.0,warn:1.45,life:1.65,r:1.90,pull:.18,max:.75},hard:{at:5.1,cd:10.0,warn:1.45,life:1.85,r:2.02,pull:.21,max:.90}},
  mirror:{normal:{at:7.0,cd:13.0,warn:1.85,life:.24,r:1.12,dmg:4},hard:{at:6.4,cd:12.2,warn:1.85,life:.26,r:1.20,dmg:5}}
};
function smTerrainBusy(x,y,r=0){
  if((B.rw||[]).some(w=>!w.cancel&&!w.hit&&w.r<(w.maxR||WAVE_MAX)))return true;
  if(B.en.some(e=>!e.dead&&e.big&&((e.wvW||e.waveClear>B.t)||(e.act&&e.act.t<e.act.w+.22))))return true;
  return B.hz.some(h=>!h.mine&&!h.dead&&h.t<h.warn+h.dur&&(hyp(h.x-x,h.y-y)<h.r+r+.40||hyp(h.x-B.p.x,h.y-B.p.y)<h.r+1.05));
}
function smTerrainSafe(x,y,r,warn){
  const p=B.p,sp=B.P.spd*(p.slow>0?.6:1),reach=flow(p.x,p.y),speed=warn*sp*.78;
  const safe=(sx,sy)=>hyp(sx-x,sy-y)>r+.33&&bodyClear(sx,sy,.29)
    &&B.hz.every(h=>h.mine||h.dead||hyp(sx-h.x,sy-h.y)>h.r+.36)
    &&B.en.every(e=>e.dead||e.under||e.peace||hyp(sx-e.x,sy-e.y)>e.r+.36);
  if(safe(p.x,p.y))return true;
  return floorSpots(.30).some(([sx,sy])=>{
    const d=reach[Math.floor(sy)*CO+Math.floor(sx)],dist=hyp(sx-p.x,sy-p.y);
    if(d<0||d>3||dist>speed||!safe(sx,sy))return false;
    // Require a genuinely body-width clear walking segment, not a center-only ray.
    const n=Math.ceil(dist/.16);for(let i=1;i<n;i++)if(!bodyClear(p.x+(sx-p.x)*i/n,p.y+(sy-p.y)*i/n,.28))return false;
    return true;
  });
}
// A cosmic maze intersperses clay fragments locally, not in separate world sectors.
// The floor plate is specifically authored for the mixed cosmos; these sprites
// are the actual prior terrain fragments and retain their original collision.
const CHAOS_SOURCES=['forest','cave','desert','glacier','volcano','ruins'];
const chaosSources=()=>B.chaosSources||(B.chaosSources=CHAOS_SOURCES.filter(c=>c!=='ruins'||['wall','wall2','brk','brk2'].every(k=>D.ASSET_REVISIONS?.['terrain_ruins_'+k])));
function chaosWallSource(x,y){
 const seed=B.o.seed,base=C.hash(seed,B.row,'chaos-material',Math.floor(x/2),Math.floor(y/2));
 const mix=C.hash(seed,x,y,'chaos-edge');
 return (mix%100)<[42,50,58][B.li]?chaosSources()[base%chaosSources().length]:'space';
}
const RUINS_CURRENTS={at:3.5,cd:7.5,warn:1.2,life:3.6,r:2.25,turn:.75};
function ruinsCurrentBall(b,dt){
 const q=B.crossStage;if(!q||q.kind!=='current'||B.t<q.start||B.t>=q.end||b.ret||b.s?.laser||b.s?.form==='laser')return;
 if(hyp(b.x-q.x,b.y-q.y)>=q.r||!los(q.x,q.y,b.x,b.y))return;
 const v=hyp(b.vx,b.vy);if(!v)return;const a=Math.atan2(b.vy,b.vx);
 // Velocity magnitude remains unchanged; aim bends gradually, no teleport.
 const target=q.angle,da=Math.atan2(Math.sin(target-a),Math.cos(target-a)),n=a+clamp(da,-q.turn*dt,q.turn*dt);
 b.vx=Math.cos(n)*v;b.vy=Math.sin(n)*v;B.crossBent=(B.crossBent||0)+1;
}
function crossStageTick(){
 const co=B.co.id,p=B.p,li=B.li,space=co==='space';
 if(!['ruins','space'].includes(co)||B.state!=='play'||B.lab||B.abyss||B.rift||B.rare||B.rareBoss||mirrorActive())return;
 const foes=B.en.some(e=>!e.dead&&!e.under&&!e.peace&&!e.pin&&!(e.gone>B.t));
 let q=B.crossStage;
 if(q&&(!foes||q.phase!==B.phaseIndex)){
   if(q.h)B.hz=B.hz.filter(h=>h!==q.h);B.crossStage=null;return;
 }
 if(q){
   if(q.kind==='collapse'&&B.t>=q.start){
     // Only pre-existing fragile walls fall, never grow solid tiles into
     // actors. No loot, no damage from the wall itself, no topology loss.
     if(B.m[q.wy]?.[q.wx]===BRK){B.m[q.wy][q.wx]=FLOOR;delete B.hpB[q.wx+','+q.wy];B.flowT=0;fx('fx_smoke',q.wx+.5,q.wy+.3,1,.4);se('crumble');B.crossCollapsed=(B.crossCollapsed||0)+1;}
     B.crossStage=null;return;
   }
   if(B.t>=q.end||q.h&&!B.hz.includes(q.h)){B.crossStage=null;}
   return;
 }
 if(!foes||B.t<(B.crossNext??(space?3.2:RUINS_CURRENTS.at))||B.smStage||smTerrainBusy(p.x,p.y))return;
 B.crossNext=B.t+.8;
 const n=B.crossN||0,phase=B.phaseIndex,key=C.hash(B.o.seed,B.row,n,'cross-stage');
 // Interleave the six worlds with the existing gravitational anomaly.
 const kinds=space?['roots','crystal','sand','ice','fire','current','pressure','collapse']:li===0?['current']:li===1?['pressure','current']:['collapse','current','pressure'];
 const kind=kinds[(n+(space?C.hash(B.o.seed,B.row,'chaos-sequence')%kinds.length:0))%kinds.length];
 if(kind==='collapse'){
   const cells=[];for(let y=2;y<RO-2;y++)for(let x=1;x<CO-1;x++)if(B.m[y][x]===BRK&&hyp(x+.5-p.x,y+.5-p.y)<6)cells.push([x,y]);
   if(!cells.length){B.crossN=n+1;return;}
   const [wx,wy]=cells[key%cells.length];
   q={kind,wx,wy,x:wx+.5,y:wy+.5,r:.85,start:B.t+1.5,end:B.t+1.8,phase};
 }else{
   const r=kind==='current'||kind==='sand'?RUINS_CURRENTS.r:kind==='roots'?1.30:1.45+.10*li;
   const warn=kind==='current'||kind==='sand'?RUINS_CURRENTS.warn:1.55;
   const off=kind==='current'||kind==='sand'?[[1.2,0],[-1.2,0],[0,-1.2],[0,1.2]]:[[0,0],[1.1,0],[-1.1,0],[0,-1.1]];
   const pos=off.map(([x,y])=>[p.x+x,p.y+y]).find(([x,y])=>bodyClear(x,y,.27)&&los(p.x,p.y,x,y)&&!smTerrainBusy(x,y,r)&&smTerrainSafe(x,y,r,warn));
   if(!pos)return;
   const [x,y]=pos;
   q={kind,x,y,r,phase,start:B.t+warn,end:B.t+warn+RUINS_CURRENTS.life,turn:RUINS_CURRENTS.turn,angle:(key%8)*TAU/8};
   if(!['current','sand'].includes(kind)){
     const color=kind==='fire'?'fire':kind==='ice'?'ice':kind==='roots'?'poison':'dark';
     const damage=kind==='pressure'?10+2*li:8+2*li;
     zone(x,y,r,warn,.36,damage,color,{kind:'ruinsPressure',variant:kind==='ice'?'frost':kind});
     q.h=B.hz.at(-1);q.h.warn=Math.max(q.h.warn,warn);q.end=B.t+warn+.36;
   }else q.kind='current';
 }
 B.crossStage=q;B.crossN=n+1;B.crossNext=B.t+(space?6.4:RUINS_CURRENTS.cd);
 stageSeen(space?'sg_space_mix':kind==='collapse'?'sg_ruins_collapse':kind==='pressure'?'sg_ruins_pressure':'sg_ruins_current');se('tel');
}
function crossStageDraw(){
 const q=B.crossStage;if(!q||B.state!=='play'||q.h)return;
 const live=B.t>=q.start,t=B.t-q.start,col=q.kind==='collapse'?'#d4b294':'#97dfd9';
 if(q.kind==='collapse'){warningPatch(q.x,q.y,q.r,col,.82,false,'mist');return;}
 // Real clay spark/smoke sprite strips, no crisp geometric line or ring.
 warningPatch(q.x,q.y,q.r,col,live?.63:.36,false,'mist');
 const dx=Math.cos(q.angle),dy=Math.sin(q.angle);
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
   const u=i*.55+(live&&!set.soft?((t*.45)%1)*.38:0),v=j*.53;
   warningSparkPx(X(q.x+dx*u-dy*v),Y(q.y+dy*u+dx*v),T*(.08+.03*(i+2)),col,live?.82:.48,q.angle);
 }
}
function smStageStep(dt){
  const co=B.co.id,cfg=SM_TERRAIN[co]?.[B.hard?'hard':'normal'],p=B.p;
  if(!cfg||B.state!=='play'||mirrorActive()||B.abyss||B.lab||B.rift||B.rare||B.rareBoss||(co==='mirror'&&B.morph))return;
  let f=B.smStage;
  // No end-of-wave pull or carried warning from a boss phase transition.
  const foes=B.en.some(e=>!e.dead&&!e.under&&!e.peace&&!e.pin&&!(e.gone>B.t));
  if(f&&(!foes||f.phase!==B.phaseIndex)){
    if(f.h)B.hz=B.hz.filter(h=>h!==f.h);B.smStage=f=null;B.smStageNext=B.t+cfg.cd;
  }
  if(f){
    if(f.h){
      if(!B.hz.includes(f.h)||f.h.dead||solid(f.x,f.y)){
        B.hz=B.hz.filter(h=>h!==f.h);B.smStage=null;return;
      }
      // A wall may grow after warning. If it blocks the pulse to the player,
      // discard the pulse, rather than inflicting hidden cross-wall damage.
      if(f.h.t+dt>f.h.warn&&hyp(p.x-f.x,p.y-f.y)<f.r+.05&&!los(f.x,f.y,p.x,p.y)){
        B.hz=B.hz.filter(h=>h!==f.h);B.smStage=null;
      }
      return;
    }
    if(B.t>=f.born+cfg.warn+cfg.life){B.smStage=null;return;}
    if(B.t<f.born+cfg.warn||p.roll||p.inv>0)return;
    const dx=f.x-p.x,dy=f.y-p.y,d=hyp(dx,dy);
    if(d<.08||d>=f.r||!los(f.x,f.y,p.x,p.y))return;
    const speed=Math.min(cfg.max,B.P.spd*cfg.pull)*(.60+.40*(1-d/f.r)),vx=dx/d*speed*dt*f.sign,vy=dy/d*speed*dt*f.sign;
    const nx=p.x+vx,ny=p.y+vy;
    // Avoid pulling a player into a wall, enemy, or already active hazard.
    if(!bodyClear(nx,ny,.27)||B.hz.some(h=>!h.mine&&!h.dead&&h.t>=h.warn&&hyp(nx-h.x,ny-h.y)<h.r+.12)
      ||B.en.some(e=>!e.dead&&!e.under&&!e.peace&&hyp(nx-e.x,ny-e.y)<e.r+.29))return;
    const ox=p.x,oy=p.y;move(p,vx,vy,.27);
    if(!bodyClear(p.x,p.y,.27)){p.x=ox;p.y=oy;return;}
    B.smGravityMoved=(B.smGravityMoved||0)+hyp(p.x-ox,p.y-oy);
    return;
  }
  if(!foes||B.crossStage||B.t<(B.smStageNext??cfg.at))return;
  // Test again after a brief delay if a more important enemy warning exists.
  B.smStageNext=B.t+.75;
  if(smTerrainBusy(p.x,p.y))return;
  const count=B.smStageCount||0,phase=B.phaseIndex;
  if(co==='space'){
    const a=hyp(p.svx||0,p.svy||0)>.15?Math.atan2(p.svy,p.svx):count*Math.PI/2;
    // HARD anchors the field to the player's position at the warning.
    // No forward offset or repulsive acceleration can grant a free dodge.
    // The field still allows walking out in any direction during preview.
    const offsets=B.hard?[[p.x,p.y]]:[0,Math.PI/2,-Math.PI/2,Math.PI].map(t=>[p.x+Math.cos(a+t)*.92,p.y+Math.sin(a+t)*.92]);
    const pos=offsets.find(([x,y])=>bodyClear(x,y,.22)&&los(p.x,p.y,x,y)&&!smTerrainBusy(x,y,cfg.r)&&smTerrainSafe(x,y,cfg.r,cfg.warn));
    if(!pos)return;
    B.smStage={kind:'gravity',x:pos[0],y:pos[1],r:cfg.r,born:B.t,phase,sign:B.hard?1:count%2?-1:1};
    if(B.txt.length<40)B.txt.push({x:p.x,y:p.y-1.75,t:0,v:B.hard?'強重力：中心へ':count%2?'反重力：外へ':'重力異常：中心へ',w:1,col:'#b8ebf4'});
  }else{
    // The dangerous mark is the exact reflected coordinate. Do not move it
    // to an unrelated tile if a wall blocks it; try the other mirror axis.
    const positions=[[CO-p.x,p.y,'vertical'],[p.x,RO-p.y,'horizontal']].sort((a,b)=>hyp(a[0]-p.x,a[1]-p.y)-hyp(b[0]-p.x,b[1]-p.y));
    const pos=positions.find(([x,y])=>{const d=hyp(x-p.x,y-p.y);return d>cfg.r+.64&&d<7.8&&bodyClear(x,y,.26)&&!smTerrainBusy(x,y,cfg.r)&&smTerrainSafe(x,y,cfg.r,cfg.warn);});
    if(!pos)return;
    zone(pos[0],pos[1],cfg.r,cfg.warn,cfg.life,cfg.dmg,'dark',{kind:'stageMirror'});
    const h=B.hz.at(-1);h.warn=Math.max(h.warn,cfg.warn); // curses cannot remove this stage's full preview
    B.smStage={kind:'mirror',x:pos[0],y:pos[1],sx:p.x,sy:p.y,r:cfg.r,axis:pos[2],born:B.t,phase,h};
    if(B.txt.length<40)B.txt.push({x:p.x,y:p.y-1.75,t:0,v:'鏡写し：青は安全',w:1,col:'#bdeafa'});
  }
  stageSeen(co==='space'?(B.smStage.sign>0?'sg_space_pull':'sg_space_repel'):'sg_mirror_reflect');B.smStageCount=count+1;B.smStageNext=B.t+cfg.cd;se('tel');
}
// The last enemy can die after player movement in the same tick. Do not
// let a newly cleared fight's reflected floor hit during that transition.
function smStageResolve(){
 const f=B.smStage;if(!f?.h)return;
 if(!B.en.some(e=>!e.dead&&!e.under&&!e.peace&&!e.pin&&!(e.gone>B.t))){B.hz=B.hz.filter(h=>h!==f.h);B.smStage=null;}
}
function smStageDraw(){
 const f=B.smStage;if(!f||B.state!=='play')return;
 if(f.kind==='mirror'){
   if(!B.hz.includes(f.h)||f.h.dead)return;
   warningPatch(f.sx,f.sy,f.r*.86,'#8cdbf2',.80,false,'mist');
   const im=IMG.mirror_shard;if(im?.width)for(const [x,y,copy] of [[f.sx,f.sy,false],[f.x,f.y,true]]){g.save();g.globalAlpha=copy?.82:.62;const w=.76*T,h=w*im.height/im.width;g.translate(X(x),Y(y));if(copy)g.scale(f.axis==='vertical'?-1:1,f.axis==='horizontal'?-1:1);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}
   return;
 }
 const cfg=SM_TERRAIN.space[B.hard?'hard':'normal'],t=B.t-f.born,on=t>=cfg.warn,col=f.sign>0?'#a4e4ff':'#cfb2fb';
 warningPatch(f.x,f.y,f.r,col,on?.91:.78,on,'mist');
 warningLog('warning_gravity');
 // Static inward/outward trails remain readable in reduced-motion mode.
 for(let i=0;i<4;i++){
   const a=i*TAU/4+Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
   for(let j=0;j<4;j++){
     const phase=!set.soft&&on?(.10*Math.sin(t*3-i)):0,
       d=f.r*(.37+.14*(f.sign>0?3-j:j)+phase);
     warningSparkPx(X(f.x+dx*d),Y(f.y+dy*d),T*(.11+.045*j),col,on?.96:.83,a+j*.6);
   }
 }
}
function dodgeBullet(q,p,mx,my,v){
  // Retain the existing generous near range, but require actual proximity
  // to the hit radius or an incoming path (to the current or moving player).
  // A wall-blocked or time-stopped projectile cannot grant a free counter.
  if(q.dead||B.stopT>0||solid(q.x,q.y)||!los(q.x,q.y,p.x,p.y))return false;
  const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy);
  if(d>=.75)return false;
  const contact=(q.r||.13)+.2;
  if(d<=contact+.10)return true;
  const incoming=(vx,vy)=>{
    const ss=vx*vx+vy*vy;
    if(ss<1e-5)return false;
    const t=-(dx*vx+dy*vy)/ss;
    if(t<=0||t>.25)return false;
    const near=hyp(dx+vx*t,dy+vy*t);
    // Contact margin allows near misses and evasive movement, but not a
    // projectile already flying away from the player at the roll start.
    return near<=contact+.20;
  };
  return incoming(q.vx,q.vy)||incoming(q.vx-mx*v,q.vy-my*v);
}
function tick(dt){
  // The cut-in has its own visual clock. All settings enter play with the same
  // unopened spawn warnings, invulnerability, shot queue and combat RNG.
  if(B.state==='intro'){
    B.st+=dt;rareEntrySounds();
    if(rareEntryCanFinish()){
      // Keep intro state (and all combat clocks) frozen through the visible
      // original boss summoning shot. It never enters the enemy roster.
      if(B.mirrorTrial&&!B.mirrorTrial.history.length){
        if(!B.mirrorTrial.opening){mirrorOpeningBegin();return;}
        if(!mirrorOpeningStep(dt))return;
      }
      B.state='play';B.st=B.mirrorTrial?.opening?.done ? .3 : 0;clearInput();if(B.mirrorTrial&&!B.mirrorTrial.history.length)mirrorStartWave(0);
      const ks=C.takePreDrinks(B.run),items=C.takePreItems(B.run);
      if(ks.length||items.length){if(B.o.onPreparedDrinks)B.o.onPreparedDrinks();for(const k of ks)DRINK[k]();for(const k of items){USE[k]();B.used=(B.used||[]).concat('use:'+k);if(B.o.onSeen)B.o.onSeen('it_'+k);}B.txt.push({x:B.p.x,y:B.p.y-1.6,t:0,v:ks.length&&items.length?'薬・アイテム発動！':items.length?'アイテム発動！':'薬発動！',w:1,col:'#ffe27a'});hud();}
      rareEntryFinish();
    }
    return;
  }
  if(B.state==='rareIntro'){
    B.st+=dt;rareEntrySounds();
    if(rareEntryCanFinish()){B.state='play';B.st=.3;rareEntryFinish();clearInput();}
    return;
  }
  if(B.state==='phaseChange'){phaseChangeStep(dt);return;}
  if(B.state==='mirrorFold'){mirrorFoldStep(dt);return;}
  B.t += dt; B.st += dt;comebackHud();if(B.state==='play'&&B.limitUntil&&B.t>=B.limitUntil&&B.t-dt<B.limitUntil)payFeedback('limit_end',{x:B.p.x,y:B.p.y}); if (B.stopT > 0) B.stopT -= dt; if (B.P.sandI && B.state === 'play' && B.t > 90 && (B.siN || 0) < 10 && (B.siT = (B.siT || 0) + dt) >= 3) { B.siT -= 3; B.siN = (B.siN || 0) + 1; if (B.hp < B.P.maxHp) { B.hp++; hud(); } } /* 呪いの子: 砕けた砂時計の反転 */ if (B.P.sandc && B.state === 'play' && B.t > 45 && (B.sdT = (B.sdT || 0) + dt) >= .5) { B.sdT -= .5; if (B.hp > 1) { B.hp--; hud(); } } /* 砕けた砂時計 */ if (B.barT > 0) B.barT -= dt; if (B.P.mshield && (B.msT = (B.msT || 0) + dt) >= 3) {mirrorShield();mirrorShield();} if (B.wells) { for (const w of B.wells) { w.t += dt; if (hyp(B.p.x - w.x, B.p.y - w.y) < 1.6 && B.hp < B.P.maxHp && (w.acc = (w.acc || 0) + dt * 6) >= 1) { w.acc -= 1; B.hp++; hud(); } } B.wells = B.wells.filter(w => w.t < 5); } /* 鏡の盾 */ B.shake = Math.max(0, B.shake - dt); for (const f of B.fx) f.t += dt; B.fx = B.fx.filter(f => f.t < f.l); for (const f of B.txt) f.t += dt; B.txt = B.txt.filter(f => f.t < .75); if (B.chants) { for (const q of B.chants) q.t += dt; B.chants = B.chants.filter(q => q.t < q.l && !(q.e.dead && q.kind === 'g')); } if (B.glare && (B.glare.t += dt) > B.glare.l) B.glare = null; for (const q of B.later) if (B.t >= q.t) { q.done = true; q.f(); } B.later = B.later.filter(q => !q.done);if(B.state==='phaseChange')return;
  if (B.stop > 0) { B.stop -= dt; return; }
  if (B.state === 'play') {grow(dt);if(B.state==='mirrorFold')return;if(B.abyss)abyssFracture();else{apexFracture();trialFracture();earlyTerrain();magmaVents();dgGroundTick();crossStageTick();owTerrainPulse();owWakeEcho();owCausalWake();}if(B.P.hexTrial&&B.rareBoss!=='l3_towerknight'&&['elite','boss'].includes(B.kind)&&B.boss&&!B.boss.dead&&B.t>=(B.hexTrialAt||7)){B.hexTrialAt=B.t+7;zone(B.p.x,B.p.y,1.12,1.35,.25,11,'dark');}}
  for (const a of B.amb) ambStep(a, dt);
  { const r = B.hp / B.P.maxHp, pc = B.state !== 'play' ? 1 : r < .15 ? 1.12 : r < .35 ? 1.06 : 1; if (pc !== B.paceV && window.MUS && MUS.pace) { B.paceV = pc; MUS.pace(pc); } if (B.state === 'play' && r < PINCH && B.hp > 0) heartStep(r, dt); } /* ピンチ（HP3割より下）: 曲が少し速くなり、心臓がバクバクする音。少ないほど速い */
  if (B.cb && B.t - B.cbT > 2.2 + (B.P.ribbon || 0)) { B.cbEnd = {t: B.t, n: B.cb, d: Math.round(B.recordCombo?.damage || 0)}; finishRecordCombo(); B.cbD = 0; B.cb = 0; if (window.MUS) MUS.heat(0); }
  const p = B.p;

  if (B.state === 'lose' || B.state === 'win'){ for (const b of B.balls) { b.ret = true; if (b.slot) stepBall(b, dt); else b.dead = true; } B.balls = B.balls.filter(b => !b.dead); if (B.st > (B.state === 'win' ? B.title ? 1.7 : .95 : 1.35) && !B.done) { B.done = true; finish(B.state === 'win'); } return; }
  if(B.P.ionPower&&B.state==='play'&&!p.orbBarrier&&p.ionBarrierAt!=null&&B.t>=p.ionBarrierAt){p.orbBarrier=true;p.orbBarrierRank=1;p.orbBarrierCharges=1;p.ionBarrierAt=null;B.fx.push({k:'ring',x:p.x,y:p.y,t:0,l:.38,r:1.0,col:'#8fe1c9'});se('shield');hud();}
  p.inv = Math.max(0, p.inv - dt); p.hurt = Math.max(0, p.hurt - dt); p.cast = Math.max(0, p.cast - dt); p.slow = Math.max(0, (p.slow || 0) - dt); if(p.enemyAttr&&B.t>=p.enemyAttrUntil){p.enemyAttr=null;p.enemyAttrUntil=0;}
  let mx = 0, my = 0; if (keys.KeyW || keys.ArrowUp) my--; if (keys.KeyS || keys.ArrowDown) my++; if (keys.KeyA || keys.ArrowLeft) mx--; if (keys.KeyD || keys.ArrowRight) mx++;
  if (mv && mv.drag) { const dx = mv.x - mv.sx, dy = mv.y - mv.sy, d = hyp(dx, dy), q = clamp((d - 4) / 34, 0, 1); if (d) { mx = dx / d * q; my = dy / d * q; } if (d > 62) { mv.sx += dx / d * (d - 62); mv.sy += dy / d * (d - 62); } }
  if (B.bot) B.bot(B, o => { mx = o[0]; my = o[1]; });
  if (keys.ShiftLeft || keys.ShiftRight) { if (!p.shK) { p.shK = true; roll(mx, my); } } else p.shK = false;
  { const tl = hyp(mx, my); if (tl > 1) { mx /= tl; my /= tl; } const patch=dgGroundAt(p),ice=patch?.kind==='ice',opposed=mx*(p.svx||0)+my*(p.svy||0)<0;
    if(patch){B.dgGroundSeconds=(B.dgGroundSeconds||0)+dt;if(!patch.touched){patch.touched=true;B.dgGroundTouched=(B.dgGroundTouched||0)+1;}}
    // Slippery floor delays a stop or a gentle turn, but deliberate reversal
    // and evasive roll keep normal responsiveness.
    const tau=ice&&!opposed?(tl>.05?(B.hard?.15:.12):(B.hard?.27:.21)):(tl>.05?MV_ACC:MV_DEC);
    const k = 1 - Math.exp(-dt / tau); p.svx = (p.svx || 0) + (mx - (p.svx || 0)) * k; p.svy = (p.svy || 0) + (my - (p.svy || 0)) * k; if (tl < .05 && hyp(p.svx, p.svy) < .02) p.svx = p.svy = 0; mx = p.svx; my = p.svy; } /* 動きをなめらかに: 入力にすっと追いつき、すっと止まる（仮） */
  const l = hyp(mx, my); if (l > 1) { mx /= l; my /= l; } p.mvA = Math.min(1, l); if (B.mv && B.mv.run && l > .15) { const f = B.mv.fps; B.anT = (B.anT || 0) + dt * (f[0] + (f[1] - f[0]) * Math.min(1, l)); } /* 移動アニメ: 速いほど早く回す */ mvFx(p, l, dt); if (l > .2) { p.ldx = mx; p.ldy = my; } p.rollCd = Math.max(0, (p.rollCd || 0) - dt); { const cdN = !!(p.roll || p.rollCd > 0); if (cdN !== B.rbCd) { B.rbCd = cdN; const rb = document.getElementById('btnRoll'); if (rb) rb.classList.toggle('cd', cdN); } } /* 回避ボタン: 回れないあいだは暗く */ const v = B.P.spd * Math.min(p.slow > 0 ? .6 : 1,enemyAttrFactor('move')) * (bon('spd') ? 1.35 : 1) * (pw('spd') ? 1.4 : 1) * (pw('star') ? 1.3 : 1);
  if (B.pk && B.pk.length) { for (const h of B.pk) { h.t += dt; if (!h.got && hyp(h.x - p.x, h.y - p.y) < .7) { h.got = true; B.pkN = (B.pkN || 0) + 1; pkUse(h.k || 'heal'); } } B.pk = B.pk.filter(h => !h.got && h.t < 12); } /* ハートを拾う */
  pwStep(dt); lnStep(dt); if (window.ADAPT && ADAPT.ready) ADAPT.feed({en: B.en.filter(e => !e.dead).length, combo: B.cb, boss: B.kind === 'boss' || B.kind === 'elite', hp: B.hp / B.P.maxHp}); if (B.state === 'play' && (B.bgT = (B.bgT || 0) + dt) >= (B.P.trait === 'goggle' ? 30 : 45)) { B.bgT = 0; bombGain('time'); }
  if (p.roll && !p.roll.dg) for (const q of B.eb) if (dodgeBullet(q,p,mx,my,v)) { p.roll.dg = 1; se('dodge'); B.txt.push({x: p.x, y: p.y - 1.3, t: 0, v: '回避！', w: 1}); justBurst(q); nkShadow(); break; } /* 弾をくぐった手ごたえ */
  if (p.roll) { const r = p.roll; r.t += dt; move(p, mx * v * 1.12 * dt, my * v * 1.12 * dt, .27); /* その場でくるっと回る。動きはそのまま続けられる */ if ((r.g = (r.g || 0) - dt) <= 0 && B.fx.length < 240) { r.g = .05; B.fx.push({k: 'ring', x: p.x, y: p.y + .2, t: 0, l: .25, col: 'rgba(255,240,210,.7)', r: .35}); } if (r.t >= r.dur) p.roll = null; } else {
    const patch=dgGroundAt(p);move(p,mx*v*dt,my*v*dt,.27);
    if(patch?.kind==='sand'&&dgGroundAt(p)===patch){const drift=(B.hard?.75:.52)*patch.dir*dt;move(p,patch.horiz?drift:0,patch.horiz?0:drift,.27);}
  } smStageStep(dt); p.lean += (mx * .16 - p.lean) * Math.min(1, dt * 8); if (Math.abs(mx) > .2 && p.cast <= 0) p.face = mx > 0 ? 1 : -1;
  if (mouse.on) setAim(mouse.x, mouse.y); else if (aimPt && aimPt.hold) setAim(aimPt.x, aimPt.y);
  if (set.auto || mouse.down || (aimPt && aimPt.hold)) volley();
  for (const s of [...B.slots, ...B.small]) if (s.cd > 0) s.cd -= dt; for (const s of B.slots) if (!s.ready && s.reT > 0 && (s.reT -= dt * (limitOn()?1.75:1) * enemyAttrFactor('reload')) <= 0) { s.ready = true; s.cd = .12; } /* 時間でも撃てる */ B.qT -= dt; if (B.q.length && B.qT <= 0) { const s = B.q.shift(); if (s.ready) { if (s.cd > 0) B.q.push(s); else { launch(s); B.qT = limitOn() ? .05 : .085; } } }
  if (!(B.flowT > B.t)) { B.flow = flow(p.x, p.y); B.flowT = B.t + .2; }
  riftSwarmStep();
  for (const w of B.warn) { w.t += dt; if (w.t > .85) { w.dead = true; const e = addEnemy(w.s, w.x, w.y, w.mi); fx('fx_smoke', e.x, e.y, 1, .35); } } B.warn = B.warn.filter(w => !w.dead);
  for (const e of B.en){if(B.state==='phaseChange')break;stepEnemy(e,dt);}if(B.state==='phaseChange')return; bossFun(dt); for (const b of B.balls){stepBall(b,dt);if(b.dead)g4Emit('expire',b.s,b);} B.balls = B.balls.filter(b => !b.dead);if(B.state==='phaseChange')return; B.satNodes=[]; const mirrorBefore=mirrorFormBefore();formStep(dt); eggStep(dt); mirrorFormAfter(mirrorBefore);satColorStep(dt);virusStep(dt);cometStep();fiveStep(dt);shapeReturnStep(dt);g4Update(dt); if (B.tur) { for (const t of B.tur) { t.t += dt; if ((t.cd -= dt) <= 0) { let q = null, qd = 3.6*(t.range||1); for (const e of B.en) if (!e.dead && !(e.gone > B.t)) { const l = hyp(e.x - t.x, e.y - t.y); if (l < qd) { qd = l; q = e; } } t.cd = q ? (t.zap ? .8 : 1) : .3; if (q) { const ts = t.zap ? B.en.filter(e => !e.dead && hyp(e.x - t.x, e.y - t.y) < 3.6).slice(0, t.zap) : [q]; for (const z of ts) { B.fx.push({k: 'bolt', x: t.x, y: t.y - .3, x2: z.x, y2: z.y, t: 0, l: .18, sd: rnd(99)}); hurt(z, t.dmg, {sub: true, src: t.src}); } B.turK = (B.turK || 0) + 1; } } } B.tur = B.tur.filter(t => t.t < t.l); }
  for (const b of B.bombs) { b.t += dt; if (b.t > 1+(b.holeDelay||0)) explode(b); } B.bombs = B.bombs.filter(b => !b.dead);if(B.state==='phaseChange')return; rainbowFlashStep(dt);if(B.state==='phaseChange')return;
  for (const b of B.eb) { if (B.stopT > 0 || b.dead) continue; if(ionHolePull(b,dt))continue; const bx0=b.x,by0=b.y; if (b.wv) { const v = hyp(b.vx, b.vy) || 1, w = b.wv * Math.cos(b.t * 5) * dt * 5 * (b.clockUntil > B.t ? .45 : 1); b.x += -b.vy / v * w; b.y += b.vx / v * w; } /* うねる弾 */ if (B.barT > 0 && !b.rf && hyp(b.x - p.x, b.y - p.y) < 1.8) { b.rf = true; b.vx *= -1; b.vy *= -1; } /* 鏡の結界 */ b.t += dt; if (b.ret && !b.rd && b.t >= b.ret) { b.rd = 1; b.vx *= -.8; b.vy *= -.8; } /* 頁: 一度だけ戻る */ if (b.sp && b.t >= b.sp && !b.dead) { b.dead = true; se('pop'); const o = rnd(TAU); for (let i = 0; i < 8; i++) rShoot(b.x, b.y, o + i / 8 * TAU, 2.6, {dmg: 5}); continue; } /* 分かれる呪い */ if (b.home && b.t < 3) { const a = Math.atan2(b.vy, b.vx); let da = Math.atan2(p.y - b.y, p.x - b.x) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); const n = a + clamp(da, -b.home * dt, b.home * dt), s = hyp(b.vx, b.vy); b.vx = Math.cos(n) * s; b.vy = Math.sin(n) * s; }
    const moveDt = dt * (b.clockUntil > B.t ? .45 : 1), nx = b.x + b.vx * moveDt, ny = b.y + b.vy * moveDt; if (solid(nx, ny)) { if (b.bn-- > 0) { const a = solid(nx, b.y), c = solid(b.x, ny); if (a || !c) b.vx = -b.vx; if (c || !a) b.vy = -b.vy; } else b.dead = true; } else { b.x = nx; b.y = ny; }
    if (b.t > b.l) b.dead = true; if(satelliteGuard(b,bx0,by0)||mirrorFormGuard(b,bx0,by0)||virusAllyBullet(b,bx0,by0))continue; if (!b.dead && hyp(b.x - p.x, b.y - p.y) < b.r + .2) { if (orbBarrierGuard(b)) continue; if (p.inv <= 0 && b.slow) p.slow = 1.2; if (p.inv <= 0) b.dead = true; damage(b.dmg, b); } } B.eb = B.eb.filter(b => !b.dead);
  waveAdvance(dt); /* ボスの波。予告・本波を同じ時計で進める */
  if (B.forbid) B.forbid.t += dt; forbidArt(dt);
  smStageResolve();if(B.crossStage&&!B.en.some(e=>!e.dead&&!e.under&&!e.peace&&!e.pin)){if(B.crossStage.h)B.hz=B.hz.filter(h=>h!==B.crossStage.h);B.crossStage=null;}
  for (const h of B.hz) { h.t += dt; if (h.t > h.warn) { if (!h.on) { h.on = true; if(h.art?.owEcho&&!h.mine&&!B.owWakeEchoAt){B.owWakeEchoAt=B.t+.30;B.owWakeEchoEnd=B.t+1.10;B.owWakeEchoPhase=B.phaseIndex;} if(h.art?.kind==='owWakeShards'&&!h.mine&&!solid(h.x,h.y)){for(const a of h.art.angles){if(quakeWall(h.x,h.y,a,.20)===Infinity)shoot(h.x,h.y,a,3.3,{dmg:8,r:.15,l:3.5});}B.owWakeShardN=(B.owWakeShardN||0)+1;} if (!h.mine) fx({fire: 'fx_fire', ice: 'fx_ice', dark: 'fx_dark', poison: 'fx_poison', bomb: 'fx_smoke', smoke: 'fx_smoke'}[h.k], h.x, h.y - .2, h.r * 1.9, Math.max(.4, h.dur)); } if (h.mine) { h.tick -= dt; if (h.tick <= 0) { h.tick = .4; for (const e of B.en) if (hyp(e.x - h.x, e.y - h.y) < h.r + e.r * .5) { hurt(e, h.dmg, {sub: true, src: h.src}); if (h.cal) { e.slow = .6; e.slowK = e.big ? .7 : .4; } } } } else if (hyp(p.x - h.x, p.y - h.y) < h.r + .05&&((!h.mirrorCloneHit&&h.art?.kind!=='ruinsPressure')||los(h.x,h.y,p.x,p.y))) {const oldHp=B.hp;if(h.art?.kind!=='storyTrap'||!h.snapped){damage(h.dmg,h);if(h.art?.kind==='storyTrap'&&B.hp<oldHp){h.snapped=true;h.dur=Math.min(h.dur,h.t-h.warn+.12);se('clank');}}if(h.art?.variant==='frost'&&B.hp<oldHp)p.slow=Math.max(p.slow||0,.40);} if (h.t > h.warn + h.dur) h.dead = true; } } B.hz = B.hz.filter(h => !h.dead);
  if(B.state==='phaseChange')return;killChainStep();if(B.state==='phaseChange')return;
  const n0 = B.en.length; B.en = B.en.filter(e => !e.dead); if (n0 !== B.en.length) hud();
  if (B.boss && B.state === 'play') bossHud();
  if (B.state === 'play' && !B.en.length && !B.warn.length&&!mirrorActive()&&(!B.abyss||B.abyssDefeated===2)){ B.killQueue = []; if (B.wave < B.waves.length) { spawnWave(); hud(); } else { B.state = 'win'; se('win'); B.st = 0; B.eb = []; B.hz = []; B.bombs = []; B.rainbowShots=[]; B.rw = []; B.eggs=[]; hud(); } }
  trayHud();
}
function finish(win){ B.eggs=[]; finishRecordCombo(); const r = {win, hp: B.hp, coins: B.coins, kills: B.kills, bombK: B.bombK, nodmg: !B.hit, big: B.kind !== 'battle', boss: B.kind === 'boss', bossKey:B.bossKey||null, lab:!!B.lab||!!B.o.practice, forcedWin:!!B.forcedWin, forcedRecord:!!B.forcedRecord, record:{v:1,kills:B.recordKills||0,streak:B.recordStreak||0,streakPeak:B.recordStreakPeak||0,comboDamage:B.recordComboDamage||0,comboDps:B.recordComboDps||0}, time: B.t, name: B.title, combo: B.cbMax, weaponStats: B.weaponStats, taken: B.statTaken || 0, bombs: B.statBombs || 0, dodges: B.justN || 0, limit:B.limitN||0,chain:B.chainN||0,barriers:B.orbBlocks||0,mikiri:B.mikN||0, rareBoss:B.rareBoss||null, rare: B.rare || null, rareWin: B.rareWin || null, rareFled: !!B.rareFled}; if(B.abyss)Object.assign(r,{abyss:true,abyssDefeated:B.abyssDefeated,boss:false});if(B.mirrorTrial)r.mirrorTrial={history:[...B.mirrorTrial.history],killed:B.mirrorTrial.killed};if(B.riftSwarm)r.alteredMobs={spawned:B.riftSwarm.spawned,killed:B.riftSwarm.killed};const f = B.o.onEnd; f(r); }
function loop(now){ if (!B) return; raf = requestAnimationFrame(loop); if (!B.ready) { last = now; return; } /* 絵を読みこみ終わるまでは動かさず、描かない */ let dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if (B.slowT > 0 && !paused) { B.slowT -= dt; dt *= .25; } if (!paused && !B.manual) { const n = dt > .025 ? 2 : 1; for (let i = 0; i < n && B; i++) tick(dt / n); } if (B) draw(); }
function stop(){ if (window.RAREBGM && (RAREBGM.current||B?.rareBgm)) RAREBGM.stop(); /* 低確率の強敵の曲を止める（次の場面の曲は UI が鳴らす） */ if (window.MUS && MUS.pace) MUS.pace(1); /* 曲の速さをもどす */ { const ip = document.getElementById('itemPop'); if (ip) ip.hidden = true; }  cancelAnimationFrame(raf); B = null; paused = false; clearInput(); document.body.classList.remove('inbattle'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }

// ---------- 画面 ----------
const $ = id => document.getElementById(id);
/* ---------- アイテム（戦闘の中で使う。薬は飲む／投げる、道具は押すとすぐ効く） ---------- */
const potF = col => { const n = parseInt(col.slice(1), 16), r = (n >> 16) / 255, gg = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx - mn < .12) return 'grayscale(1) brightness(1.55)'; let h = mx === r ? (gg - b) / (mx - mn) : mx === gg ? 2 + (b - r) / (mx - mn) : 4 + (r - gg) / (mx - mn); h = (h * 60 + 360) % 360; return `hue-rotate(${Math.round(h - 4)}deg) saturate(1.2)`; };
function itemsHud(){ const l = (B.run.items || []); const el = $('items'), key = l.map(x => x.p + (x.a || '') + (x.b || '')).join(',') + '/' + (B.run.known || []).join(','); if (el.dataset.k === key) return; el.dataset.k = key;
  const buttons = l.map((it, k) => { const q = D.ITEMS[it.p] || {}; if (!(C.isPot(it) || q.kind === 'battle')) return ''; const name = C.itemName(B.run, it); return `<button data-k="${k}" aria-label="${name}：選んで使う" title="${name}"><img src="${D.assetUrl(C.itemImg(it, B.run))}" alt=""><span>${C.isPot(it) ? '薬' : '使う'}</span></button>`; }).join('');
  el.innerHTML = buttons ? '<div class="itemHint">アイテム<br><small>タップで選択</small></div>' + buttons : ''; }
function itemPop(k){ const it = B.run.items[k]; if (!it || B.state !== 'play' || !(C.isPot(it) || D.ITEMS[it.p]?.kind === 'battle')) return; paused = true; clearInput(); const P = $('itemPop'), isPotion = C.isPot(it);
  P.innerHTML = `<div class="ph"><img src="${D.assetUrl(C.itemImg(it, B.run))}" alt="">${C.itemName(B.run, it)}</div><p>${C.itemDesc(B.run, it)}</p><p class="itemGuide">${isPotion ? '未鑑定の薬は使うと効果が分かる。<br>' : ''}選択中は一時停止</p><div class="row">${isPotion ? '<button class="btn main" data-a="drink">飲む<small>自分に使う</small></button><button class="btn main" data-a="throw">投げる<small>照準の先へ</small></button>' : '<button class="btn main" data-a="use">使う</button>'}</div><button class="btn" data-a="no">やめる</button>`; P.hidden = false;
  P.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); P.hidden = true; if (document.getElementById('modal').hidden) { paused = false; last = performance.now(); } /* 一時停止のメニューが開いていたら、止めたまま */ if (b.dataset.a !== 'no') useItem(k, b.dataset.a); }); }
function useItem(k, how){ if (!B || B.state !== 'play'||towerNoAttack()) return; const it = (B.run.items || [])[k]; if (!it || (C.isPot(it) && !['drink', 'throw'].includes(how)) || (!C.isPot(it) && D.ITEMS[it.p]?.kind !== 'battle')) return; if (!C.isPot(it)) { const f = USE[it.p]; if (!f || f() === false) return; B.run.items.splice(k, 1); if (B.o.onSeen) B.o.onSeen('it_' + it.p); B.used = (B.used || []).concat('use:' + it.p); se(D.ITEMS[it.p].dark ? 'dark' : 'item'); B.txt.push({x: B.p.x, y: B.p.y - 1.6, t: 0, v: D.ITEMS[it.p].name, w: 1, col: D.ITEMS[it.p].dark ? '#d8a0ff' : '#ffe27a'}); itemsHud(); hud(); return; } B.run.items.splice(k, 1); const ks = it.p === 'mix' ? [it.a, it.b] : [it.p], fresh = C.identify(B.run, it); for (const q of ks) if (B.o.onSeen) B.o.onSeen('it_' + q); if (it.p === 'mix' && B.o.onSeen) B.o.onSeen('it_pot');
  B.used = (B.used || []).concat(ks.map(q => how + ':' + q)); se(how === 'drink' ? 'drink' : 'throw'); const p = B.p, tx = clamp(p.x + Math.cos(B.aim) * 3.5, 1.3, CO - 1.3), ty = clamp(p.y + Math.sin(B.aim) * 3.5, 1.3, RO - 1.3);
  if (how === 'throw') { se('place'); B.fx.push({k: 'ring', x: tx, y: ty, t: 0, l: .4, col: C.itemCol(B.run, it), r: 2.2}); }
  for (const q of ks) (how === 'drink' ? DRINK : THROW)[q](tx, ty);
  B.txt.push({x: p.x, y: p.y - 1.6, t: 0, v: fresh.length ? ks.map(q => D.POTIONS[q].name).join('＋') + 'だった！' : (how === 'drink' ? '飲んだ' : '投げた'), w: 1, col: '#ffe27a'}); itemsHud(); hud(); }
const buff = (k, t) => { B.buf = B.buf || {}; B.buf[k] = B.t + t; }, bon = k => B.buf && B.buf[k] > B.t;
const near = (x, y, r) => B.en.filter(e => !e.dead && hyp(e.x - x, e.y - y) < r + e.r);
const DRINK = {
  heal: () => { B.hp = Math.min(B.P.maxHp, B.hp + Math.round(B.P.maxHp * .3 * (B.P.heal || 1) * (B.apex?.5:1))); fx('fx_heal', B.p.x, B.p.y - .6, 1.2, .6); se('heal'); },
  power: () => { buff('pow', 15); se('fever'); }, haste: () => { buff('spd', 15); se('fever'); }, ice: () => { buff('def', 8); se('shield'); }, thunder: () => { buff('zap', 10); se('fever'); },
  fire: () => buff('fire', 10), magnet: () => buff('mag', 10), mist: () => { B.p.inv = Math.max(B.p.inv, 4); buff('mist', 4); }, giant: () => buff('giant', 12),
  poison: () => { B.hp = Math.max(1, B.hp - 12); se('hurt'); B.p.hurt = .45; B.txt.push({x: B.p.x, y: B.p.y - 1.2, t: 0, v: '-12', me: 1}); },
};
const THROW = {
  heal: (x, y) => { (B.wells = B.wells || []).push({x, y, t: 0}); },
  power: (x, y) => { se('bomb'); B.shake = .35; B.fx.push({k: 'boom', x, y, t: 0, l: .5, r: 2.4}); for (const e of near(x, y, 2.4)) hurt(e, 60 * B.P.bpow, {bomb: true, src: C.otherStat('potion_power', '投げた力の薬', 'ic_bottle')}); },
  haste: (x, y) => { for (const e of near(x, y, 2.6)) { e.slow = 5; e.slowK = e.big ? .6 : .35; } },
  ice: (x, y) => { fx('fx_ice', x, y, 2, .6); for (const e of near(x, y, 2.4)) e.frz = e.big ? 1 : 3; },
  poison: (x, y) => { B.hz.push({mine: true, x, y, r: 1.9, warn: 0, t: 0, dur: 6, tick: 0, dmg: 7 * B.P.bpow, src: C.otherStat('potion_poison', '投げた毒の薬', 'ic_bottle'), k: 'fire'}); },
  fire: (x, y) => { B.hz.push({mine: true, x, y, r: 1.8, warn: 0, t: 0, dur: 6, tick: 0, dmg: 6 * B.P.bpow, src: C.otherStat('potion_fire', '投げた炎の薬', 'ic_bottle'), k: 'fire'}); fx('fx_fire', x, y, 1.6, .6); },
  magnet: (x, y) => { for (const e of near(x, y, 4)) if (!e.big) move(e, (x - e.x) * .8, (y - e.y) * .8, e.br); B.fx.push({k: 'ring', x, y, t: 0, l: .5, col: '#c0c8ff', r: 4}); },
  mist: (x, y) => { for (const e of near(x, y, 2.6)) e.mute = B.t + 6; fx('fx_smoke', x, y, 2.4, .8); },
  giant: (x, y) => { for (const e of near(x, y, 2.4)) { const k = .75; C.recordDamage(B.weaponStats, C.otherStat('potion_giant', '投げた巨人の薬', 'ic_bottle'), e.hp * (1-k)); e.hp *= k; e.max *= k; e.h *= .82; e.r *= .85; } B.fx.push({k: 'ring', x, y, t: 0, l: .4, col: '#ffd0a0', r: 2.4}); },
  thunder: (x, y) => { let from = {x, y}; const done = new Set(); for (let i = 0; i < 6; i++) { let t = null, td = 4.5; for (const q of B.en) if (!done.has(q) && !q.dead) { const l = hyp(q.x - from.x, q.y - from.y); if (l < td) { td = l; t = q; } } if (!t) break; done.add(t); B.fx.push({k: 'bolt', x: from.x, y: from.y, x2: t.x, y2: t.y, t: 0, l: .3, sd: rnd(99)}); hurt(t, 26 * B.P.bpow, {sub: true, src: C.otherStat('potion_thunder', '投げた雷の薬', 'ic_bottle')}); from = t; } },
};
const near1 = (x, y) => { let t = null, d = 99; for (const e of B.en) if (!e.dead) { const l = hyp(e.x - x, e.y - y); if (l < d) { d = l; t = e; } } return t; };
const USE = {
  smoke: () => { buff('smoke', 4); fx('fx_smoke', B.p.x, B.p.y, 2.6, .8); },
  ward: () => { B.p.ward = 2; B.fx.push({k: 'ring', x: B.p.x, y: B.p.y, t: 0, l: .5, col: '#8ac4ff', r: 1.4}); },
  sand: () => { B.stopT = 2; },
  shardi: () => { const s = B.slots[0] && B.slots[0].s; let n = 0; for (const q of B.eb) if (!q.dead) { q.dead = true; const t = near1(q.x, q.y); if (s && t && n++ < 24) shard(q.x, q.y, Math.atan2(t.y - q.y, t.x - q.x), 1.2, s); } B.fx.push({k: 'ring', x: B.p.x, y: B.p.y, t: 0, l: .45, col: '#e8f4ff', r: 9}); },
  springs: () => { buff('roll', 10); B.p.rollCd = 0; },
  whistle: () => { const t = B.small[0] ? B.small[0].s : {...B.slots[0].s, dmg: B.slots[0].s.dmg * .4, r: .13}; for (let i = 0; i < 4; i++) B.small.push({s: t, ready: true, cd: 0, i: -1, small: true}); },
  barrel: () => { B.bombs.push({x: B.p.x, y: B.p.y, t: -1, big: true,type:null,item:'barrel'}); },
  pinseed: () => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3, x = B.p.x + Math.cos(a) * 1.4, y = B.p.y + Math.sin(a) * 1.4; if (!solid(x, y)) { addEnemy('pinata', x, y, true); B.total++; } } },
  caltrop: () => { B.hz.push({mine: true, cal: true, x: B.p.x, y: B.p.y, r: 1.9, warn: 0, t: 0, dur: 8, tick: 0, dmg: 4 * B.P.bpow, src: C.otherStat('caltrop', 'まきびし', 'ic_gear'), k: 'fire'}); },
  rod: () => { (B.tur = B.tur || []).push({x: B.p.x, y: B.p.y, t: 0, l: 8, cd: .3, dmg: 14 * B.P.atk, src: C.otherStat('rod', '雷のくい', 'fx_thunder'), zap: 3, img: 'fx_thunder'}); },
  sprout: () => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; (B.tur = B.tur || []).push({x: B.p.x + Math.cos(a) * 1.2, y: B.p.y + Math.sin(a) * 1.2, t: 0, l: 7, cd: .5, dmg: 7 * B.P.atk, src: C.otherStat('sprout', '花の苗', 'b_seed')}); } },
  rage: () => { B.hp = Math.max(1, B.hp - 10); buff('rage', 10); se('fever'); },
  soulb: () => buff('soul', 10),
  chain: () => { const e = bigFoe(); if (!e) return (B.txt.push({x: B.p.x, y: B.p.y - 1.2, t: 0, v: '拘束対象なし', w: 1}), false); e.stun = 3; fx('fx_dark', e.x, e.y - .5, 1.8, .5); },
  seal: () => { const e = bigFoe(); if (!e) return (B.txt.push({x: B.p.x, y: B.p.y - 1.2, t: 0, v: '封印対象なし', w: 1}), false); e.gOff = B.t + 8; if(e.gims?.includes('reflect'))e.bar=0;if(e.gims?.includes('phase'))e.gone=0;if(e.gimRage){e.gimRage=false;e.rage=false;e.spd/=1.45;} fx('fx_dark', e.x, e.y - .5, 1.8, .5); },
  scope: () => buff('scope', 10), quick: () => buff('quick', 10),
  stars: () => { const l = B.en.filter(e => !e.dead); if (!l.length) return false; for (let i = 0; i < 12; i++) later(i * .08, () => { if (!B) return; const e = l[i % l.length]; if (e.dead) return; fx('fx_star', e.x, e.y - .6, .8, .3); hurt(e, 9 * B.P.atk, {sub: true, src: C.otherStat('stars', '星の砂', 'b_star')}); }); },
  decoy: () => { B.decoy = {x: B.p.x, y: B.p.y, t: B.t + 8}; },
  catal: () => buff('cat', 10),
  rain: () => { for (const e of near(B.p.x, B.p.y, 3.2)) e.wet = 6; fx('fx_ice', B.p.x, B.p.y, 3, .6); },
  oil: () => { for (const e of near(B.p.x, B.p.y, 3.2)) e.oil = 8; B.fx.push({k: 'ring', x: B.p.x, y: B.p.y, t: 0, l: .5, col: '#a08030', r: 3.2}); },
  incense: () => buff('inc', 10),
  twin: () => { let best = null; for (const q of B.slots) if (!best || q.s.dmg > best.s.dmg) best = q; if (!best) return false; B.slots.push({s: best.s, ready: true, cd: 0, i: -2});
    const tray=$('tray');if(tray?.insertAdjacentHTML){const s=best.s;tray.insertAdjacentHTML('beforeend',`<span class="slot" aria-label="写し身の札で複製した玉"><img src="${D.assetUrl(s.img)}" alt=""><em>写</em></span>`);tray.style.setProperty('--n',B.slots.length>8?6:Math.max(6,B.slots.length));tray.classList.toggle('many-orbs',B.slots.length>8);}
  },
  fuse: () => { B.bombs_left += 2; },
  ashcup: () => { B.hp = Math.max(1, Math.ceil(B.hp / 2)); B.ash = true; glare('#402030', .5, .5); se('elite'); },
  bonebell: () => { for (const e of B.en) if (!e.dead) { if (e.big) { if (!e.rage) { e.rage = true; e.spd *= 1.35; } } else { const hp = Math.max(1, e.hp / 2); C.recordDamage(B.weaponStats, C.otherStat('bonebell', '骨の鈴', 'fx_dark'), e.hp - hp); e.hp = hp; } } glare('#e8e0d0', .4, .4); B.shake = .4; },
  hollow: () => { buff('hollow', 8); later(8, () => { if (B && B.state === 'play') { B.hp = Math.max(1, B.hp - 8); B.txt.push({x: B.p.x, y: B.p.y - 1.4, t: 0, v: '-8', me: 1}); hud(); } },true); },
  emberh: () => { if (B.hp > B.P.maxHp * .1) return (B.txt.push({x: B.p.x, y: B.p.y - 1.2, t: 0, v: 'HP10%以下で使用可能', w: 1}), false); B.hp = Math.round(B.P.maxHp * .5); B.p.inv = 5; fx('fx_fire', B.p.x, B.p.y - .5, 2, .8); },
};
function battleNameScript(n){return D.gameNameScript(n,!!set?.dexTranslated);}
function hud(){ comebackHud();itemsHud(); { const im = document.querySelector('#btnBomb img'), src = D.assetUrl(B.P.bombT ? D.bombImg(B.P.bombT) : 'ic_bomb'); if (im && !im.src.endsWith(src)) im.src = src; } /* 持っている爆弾の絵 */ const m = B.P.maxHp; $('hpMask').style.width = (1 - clamp(B.hp / m, 0, 1)) * 65 + '%'; $('hpNum').textContent = `${Math.max(0, B.hp)} / ${m}`; $('foeNum').textContent = mirrorActive()?B.en.filter(e=>!e.dead&&e.mirrorClone).length:B.en.filter(e => !e.dead).length + B.warn.length + B.waves.slice(B.wave).flat().length; $('bombNum').textContent = B.labUnlimitedBombs?'∞':B.bombs_left; $('btnBomb').dataset.hexCost=B.P.hexBomb>0?'HP−6':B.P.hexBomb<0?'HP＋3':''; $('btnBomb').title=B.P.hexBomb>0?'ヘックス：爆弾1回につきHP6消費（HP7未満は使用不可）':B.P.hexBomb<0?'ヘックス反転：爆弾1回につきHP回復3':'爆弾'; if(B.labUnlimitedBombs)$('btnBomb').title='爆弾設置（無制限・実験室）';$('btnBomb').classList.toggle('empty', (!B.labUnlimitedBombs&&!B.bombs_left)||(B.P.hexBomb>0&&B.hp<=B.P.hexBomb)); $('shieldOn').hidden = !(B.p.shield||B.p.ward>0||B.P.ionPower&&B.p.orbBarrier);$('shieldOn').title=B.p.ward>0?'まもりの札：残り'+B.p.ward+'回':B.p.shield?'盾':B.P.ionPower?'守護の祝福（1.5秒でバリア再生）':''; const cleanup=mirrorActive()||B.riftSwarm?.cancelled&&B.en.some(e=>e.riftMob&&!e.dead); $('bossBar').hidden = !B.title||cleanup; $('foePill').hidden = !!B.title&&!cleanup; $('foePill').classList.toggle('rift', !!B.rift); if (B.title) { const ns=battleNameScript(B.title),bn=$('bossName');bn.textContent=ns.glyph;bn.classList.toggle('outer-glyph',ns.system==='outer');bn.classList.toggle('nev',ns.system==='nevra');bn.classList.toggle('mirror-glyph',ns.system==='mirror'); bossHud(); } }
function bossHud(){
  const bar=$('bossBar');bar.classList.toggle('abyss-pair',!!B.abyss);
  if(B.abyss){
    const [a,b]=B.abyssEnemies,pct=e=>!e?1:e.dead?0:clamp(e.hp/e.max,0,1),num=e=>!e?'待機':`${Math.max(0,Math.ceil(e.hp))} / ${Math.ceil(e.max)}`;
    const [x,y]=B.abyssPair.map(q=>q.name),bn=$('bossName'),second=$('bossSecond');
    bn.textContent=x;bn.title=x+' '+num(a);bn.classList.toggle('outer-glyph',false);bn.classList.toggle('nev',false);bn.classList.toggle('mirror-glyph',false);
    bar.classList.toggle('two-phase',true);bar.dataset.phase='①';$('bossMask').style.width=(1-pct(a))*62+'%';
    if(second){second.hidden=false;second.classList.toggle('active',true);$('bossSecondFill').style.width=pct(b)*100+'%';$('bossPhaseLabel').textContent='② '+y;second.title=y+' '+num(b);}
    return;
  }
  const hp=B.boss?clamp(B.boss.hp/B.boss.max,0,1):B.warn.length?1:0;
  if(B.exileVessels)bar.dataset.phase='器 '+(B.exileVessels.index+1)+'/3';
  if(B.rareBoss==='l3_nighthunter')bar.dataset.phase='覚醒 残り'+Math.max(0,3-(B.nightLife||0));
  const extra=$('bossSecond');if(extra)extra.hidden=!B.phase2Def;
  bar.classList.toggle('two-phase',!!B.phase2Def);
  $('bossMask').style.width=(1-(B.phaseIndex===2?0:hp))*62+'%';
  if(B.phase2Def&&extra){$('bossSecondFill').style.width=(B.phaseIndex===2?hp:1)*100+'%';$('bossPhaseLabel').textContent=B.phaseIndex===2?'Ⅱ 第二形態':'Ⅱ 待機';extra.classList.toggle('active',B.phaseIndex===2);bar.dataset.phase='Ⅰ';}
}
let traySig = ''; function trayHud(){ const s = B.slots.map(x => +x.ready+':'+ +erasedSlot(x)).join(''); if (s === traySig) return; traySig = s; document.querySelectorAll('#tray .slot').forEach((el, i) => {const q=B.slots[i];el.classList.toggle('out',q&&!q.ready);el.classList.toggle('meaning-lost',!!q&&!!erasedSlot(q));}); }
// A cached world-size clay plate and a deterministic camera; render only
// changes projection, never combat coordinates or the simulation's RNG.
function owCamera(){
 const a=B.owIsland;if(!a)return;
 const top=a.viewTop,bot=a.viewBot,wh=H-top-bot;
 const left=Math.min(0,W-CO*T),right=Math.max(0,W-CO*T);
 OX=CO*T<=W?(W-CO*T)/2:clamp(W/2-B.p.x*T,left,right);
 OY=RO*T<=wh?top+(wh-RO*T)/2:clamp(top+wh*.53-B.p.y*T,top+wh-RO*T,top);
 a.camera={x:OX,y:OY,tile:T,w:W,h:H,top,bot};
}
function owOutline(){
 const edges=[],by=new Map(),key=(x,y)=>y*(CO+1)+x;
 const add=(x,y,tx,ty,d)=>{const e={x,y,tx,ty,d,used:false};edges.push(e);const k=key(x,y);if(!by.has(k))by.set(k,[]);by.get(k).push(e);};
 for(let y=1;y<RO-1;y++)for(let x=1;x<CO-1;x++)if(B.m[y][x]!==VOID){
  if(B.m[y-1][x]===VOID)add(x,y,x+1,y,0);
  if(B.m[y][x+1]===VOID)add(x+1,y,x+1,y+1,1);
  if(B.m[y+1][x]===VOID)add(x+1,y+1,x,y+1,2);
  if(B.m[y][x-1]===VOID)add(x,y+1,x,y,3);
 }
 const paths=[];
 for(const first of edges){if(first.used)continue;const pts=[];let e=first;
  while(e&&!e.used){e.used=true;pts.push([e.x,e.y]);if(e.tx===first.x&&e.ty===first.y)break;
    const options=(by.get(key(e.tx,e.ty))||[]).filter(f=>!f.used);
    e=options.sort((u,v)=>[1,0,3,2].indexOf((u.d-e.d+4)%4)-[1,0,3,2].indexOf((v.d-e.d+4)%4))[0];
  }
  // Merge straight segments. Only the outer corners are rounded visually;
  // the actual collision remains exactly the underlying tile grid.
  const clean=pts.filter((q,i)=>{const a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];return (q[0]-a[0])*(b[1]-q[1])!==(q[1]-a[1])*(b[0]-q[0]);});
  if(clean.length>=4)paths.push(clean);
 }return paths;
}
function owLandClip(q,scale=T,ox=OX,oy=OY){
 const paths=B.owIsland.outline??=(owOutline());
 q.beginPath();for(const pts of paths){
  for(let i=0;i<pts.length;i++){const [x,y]=pts[i],a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length],r=.21,
   inX=x+(a[0]-x)/hyp(a[0]-x,a[1]-y)*r,inY=y+(a[1]-y)/hyp(a[0]-x,a[1]-y)*r,
   outX=x+(b[0]-x)/hyp(b[0]-x,b[1]-y)*r,outY=y+(b[1]-y)/hyp(b[0]-x,b[1]-y)*r;
   q[i?'lineTo':'moveTo'](ox+inX*scale,oy+inY*scale);q.quadraticCurveTo(ox+x*scale,oy+y*scale,ox+outX*scale,oy+outY*scale);
  }q.closePath();
 }
}
function owIslandLayout(top,bot){
 const a=B.owIsland;a.viewTop=top;a.viewBot=bot;
 // Keep characters comfortably legible on phone-sized screens while moving
 // the larger world underneath. The world scale never shrinks on long maps.
 T=Math.max(12,Math.min(W/9.5,(H-top-bot)/14.6));
 const c=document.createElement('canvas');c.width=Math.ceil(CO*T*DPR);c.height=Math.ceil(RO*T*DPR);
 const q=c.getContext('2d');q.scale(DPR,DPR);
 const plate=IMG[`terrain_overworld_L${B.li+1}`],flow=IMG.terrain_overworld_flow||plate;
 owLandClip(q,T,0,0);q.save();q.shadowColor='rgba(13,9,27,.85)';q.shadowBlur=T*.28;q.shadowOffsetY=T*.19;q.fillStyle='#514662';q.fill();q.restore();
 q.save();owLandClip(q,T,0,0);q.clip();
 const z=Math.max(CO*T/plate.width,RO*T/plate.height);q.drawImage(plate,(CO*T-plate.width*z)/2,(RO*T-plate.height*z)/2,plate.width*z,plate.height*z);
 q.fillStyle='rgba(19,14,34,.08)';q.fillRect(0,0,CO*T,RO*T);
 // Sculpted edge instead of block outlines; side shadow under the slab
 // and a warm lip match the existing clay terrain.
 owLandClip(q,T,0,0);q.lineWidth=T*.24;q.lineJoin='round';q.strokeStyle='rgba(37,24,56,.46)';q.stroke();q.restore();
 owLandClip(q,T,0,0);q.lineWidth=T*.05;q.strokeStyle='rgba(216,192,230,.35)';q.stroke();
 const abyss=document.createElement('canvas');abyss.width=cv.width;abyss.height=cv.height;
 const bg=abyss.getContext('2d');bg.scale(DPR,DPR);const zbg=Math.max(W/flow.width,H/flow.height);
 bg.drawImage(flow,(W-flow.width*zbg)/2,(H-flow.height*zbg)/2,flow.width*zbg,flow.height*zbg);
 bg.fillStyle='rgba(16,10,32,.89)';bg.fillRect(0,0,W,H);a.abyssCv=abyss;
 floorCv=c;B.dpF=true;const zz=Math.max(CO*T/flow.width,RO*T/flow.height);B.flowArt={plate:flow,iw:flow.width*zz,ih:flow.height*zz};owCamera();
}
function layout(){
  DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); const land = W > H; document.body.classList.toggle('land', land);
  if (!B || !B.ready) return; const top = land ? 6 : B.title ? (B.phase2Def||B.abyss?148:118) : 62, bot = land ? 6 : 88;
  if(B.owIsland){owIslandLayout(top,bot);return;}
  T = Math.max(12, Math.min(W / (CO - .5), (H - top - bot) / (RO + .1))); OX = (W - CO * T) / 2; OY = top + Math.max(0, (H - top - bot - RO * T) / 2) + T * .15;
  const im = IMG[B.co.id + '_floor'], c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.scale(DPR, DPR); x.fillStyle = B.co.bg; x.fillRect(0, 0, W, H);
  const x0 = Math.floor(-OX / T) - 1, x1 = Math.ceil((W - OX) / T), y0 = Math.floor(-OY / T) - 1, y1 = Math.ceil((H - OY) / T);
  const plate = B.terrain && IMG[`terrain_${B.co.id}_L${(B.li || 0) + 1}`], dp = plate || IMG[`floor_${B.co.id}_L${(B.li || 0) + 1}`];
  if (plate) {
    // 盤全体を一枚の彫刻として描く。1マスごとの反復も縦横の伸びもなく、実際の盤の比率に合わせて切り取る。
    // ワイド画面でも盤の外は同じ材質を暗く見せるだけで、座標・衝突判定には関与しない。
    const cover = (l,t,w,h,pan=.5) => { const z=Math.max(w/plate.width,h/plate.height), iw=plate.width*z,ih=plate.height*z; x.drawImage(plate,l+(w-iw)*pan,t+(h-ih)/2,iw,ih); };
    x.save();cover(0,0,W,H);x.fillStyle='rgba(14,12,18,.36)';x.fillRect(0,0,W,H);x.beginPath();x.rect(OX,OY,CO*T,RO*T);x.clip();cover(OX,OY,CO*T,RO*T,.32+.36*((C.hash(B.run.seed,B.row,'terrain-pan')>>>12)%101)/100);
    if(B.co.id==='forest'&&B.li===0){x.fillStyle='rgba(74,110,45,.095)';x.fillRect(OX,OY,CO*T,RO*T);}
    if(plate.lum===undefined){const q=document.createElement('canvas');q.width=q.height=16;const t=q.getContext('2d');t.drawImage(plate,0,0,16,16);const a=t.getImageData(0,0,16,16).data;let u=0;for(let i=0;i<a.length;i+=4)u+=a[i]*.3+a[i+1]*.59+a[i+2]*.11;plate.lum=u/256;}
    if(plate.lum>142){x.fillStyle=`rgba(30,34,60,${Math.min(.20,(plate.lum-142)/230)})`;x.fillRect(OX,OY,CO*T,RO*T);}
    x.restore();
    if(B.morph?.overworld){const flow=IMG.terrain_overworld_flow||plate,z=Math.max(CO*T/flow.width,RO*T/flow.height);B.flowArt={plate:flow,iw:flow.width*z,ih:flow.height*z};}
  } else if (dp) { const pt = x.createPattern(dp, 'repeat'); pt.setTransform(new DOMMatrix().translate(OX, OY).scale(T * 6 / dp.width)); x.fillStyle = pt; x.fillRect(0, 0, W, H); if (dp.lum === undefined) { const c2 = document.createElement('canvas'); c2.width = c2.height = 16; const q2 = c2.getContext('2d'); q2.drawImage(dp, 0, 0, 16, 16); const d2 = q2.getImageData(0, 0, 16, 16).data; let s2 = 0; for (let i = 0; i < d2.length; i += 4) s2 += d2[i] * .3 + d2[i + 1] * .59 + d2[i + 2] * .11; dp.lum = s2 / 256; } if (dp.lum > 150) { x.fillStyle = `rgba(30,34,60,${Math.min(.22, (dp.lum - 150) / 300)})`; x.fillRect(0, 0, W, H); } } /* 明るい床（氷河・鏡）は少しだけ落として、玉と敵の弾を見やすく */ /* 深い層の専用の床: 6マスで1枚、つなぎ目なくくり返す */
  else for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++){ const h = C.hash(i, j, B.row); x.save(); x.translate(OX + i * T + T / 2, OY + j * T + T / 2); x.rotate(h % 4 * Math.PI / 2); if (h & 8) x.scale(-1, 1); x.drawImage(im, -T * .51, -T * .51, T * 1.02, T * 1.02); x.restore(); }
  B.dpF = !!dp;
  if(B.morph?.overworld&&!plate){const src=dp||im; B.flowArt={pt:g.createPattern(src,'repeat'),scale:T*(dp?6:1)/src.width};}
  if (B.co.mirror && !dp) folds(x); /* 専用の床があれば、鏡の折り目や宮殿は重ねない */
  if (!dp) { x.fillStyle = B.co.dim; x.fillRect(0, 0, W, H); } /* 専用の床は、もう暗さが入っている */ if (B.co.mirror && !dp) { facets(x); palace(x, 0, 0, W, H, 1, true); } x.fillStyle = B.co.mirror ? 'rgba(40,84,160,.16)' : 'rgba(0,0,0,.42)'; x.beginPath(); x.rect(0, 0, W, H); x.rect(OX + T * .5, OY + T * .5, (CO - 1) * T, (RO - 1) * T); x.fill('evenodd');
  const q = x.createRadialGradient(W / 2, OY + RO * T * .55, T * 2, W / 2, OY + RO * T * .55, RO * T * .7); q.addColorStop(0, 'rgba(255,220,170,.12)'); q.addColorStop(1, B.co.mirror ? 'rgba(20,40,90,.10)' : 'rgba(0,0,0,.28)'); x.fillStyle = q; x.fillRect(0, 0, W, H); if (B.L.tint&&!plate) veins(x); floorCv = c;if(B.mirrorFold)for(const q of B.mirrorFold.turns)foldApplyFloor(q);
}
// オーバーワールドの生きた床。床の模様だけを、元の床に薄く重ねてうねらせる。
// 座標・カメラ・壁の当たり判定は動かさない。演出軽減ではこの飾りを止め、地形の予告は残す。
function overworldFlow(){
  if(!B.morph?.overworld||set.soft||!B.flowArt) return;
  const t=B.t, speed=[.28,.38,.48][B.li], a=t*speed, f=B.flowArt;
  g.save();if(B.owIsland)owLandClip(g);else{g.beginPath();g.rect(X(1),Y(1),(CO-2)*T,(RO-2)*T);}g.clip();
  if(f.plate){
    g.globalAlpha=.07+B.li*.018;g.drawImage(f.plate,OX+(CO*T-f.iw)/2+Math.sin(a)*T*.22,OY+(RO*T-f.ih)/2+Math.cos(a*.83)*T*.16,f.iw,f.ih);
  }else if(f.pt){
    f.pt.setTransform(new DOMMatrix().translate(OX+Math.sin(a)*T*.34,OY+Math.cos(a*.83)*T*.27).scale(f.scale));
    g.fillStyle=f.pt;g.globalAlpha=.12+B.li*.025;g.fillRect(X(1),Y(1),(CO-2)*T,(RO-2)*T);
  }
  // 光の流脈は広い帯にする。敵弾や赤い攻撃予告より暗く、当たり判定がある線のように見せない。
  g.lineCap='round';g.lineJoin='round';
  for(let i=0;i<3;i++){
    g.strokeStyle=['#92ceb6','#bba9da','#d2c68d'][i];g.globalAlpha=.045+B.li*.012;g.lineWidth=T*(.86+i*.17);g.beginPath();
    for(let x=1;x<=CO-1;x+=.5){const y=3+i*4+Math.sin(x*.55+a+i*2.1)*(.75+B.li*.12)+Math.cos(a*.6-i)*.38;g[x===1?'moveTo':'lineTo'](X(x),Y(y));}
    g.stroke();
  }
  g.restore();
}
// 深い層: 床を暗く染めて、光るひび割れを走らせる
function veins(x){ const L = B.L, R = C.rng(C.hash(B.run.seed, B.row, 'vein')); const vc = (a, i) => L.vein === 'rainbow' ? `hsla(${(i * 47) % 360},100%,65%,${a})` : L.vein + a + ')'; if (!B.dpF) { x.fillStyle = L.tint; x.fillRect(0, 0, W, H); } /* 専用の床は、もう深い層の色になっている */ x.save(); x.beginPath(); x.rect(OX + T * .5, OY + T * .5, (CO - 1) * T, (RO - 1) * T); x.clip(); x.lineCap = 'round'; x.lineJoin = 'round';
  for (let i = 0; i < L.veins; i++){ let px = OX + R() * CO * T, py = OY + R() * RO * T, a = R() * TAU; const pts = [[px, py]]; for (let k = 0; k < 7; k++){ a += (R() - .5) * 1.3; px += Math.cos(a) * T * .55; py += Math.sin(a) * T * .55; pts.push([px, py]); }
    for (const [w, al] of [[T * .28, .10], [T * .12, .28], [T * .04, .85]]){ x.strokeStyle = vc(al, i); x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], j) => x[j ? 'lineTo' : 'moveTo'](a, b)); x.stroke(); } }
  x.restore(); const v = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, vc(.22, 3)); x.fillStyle = v; x.fillRect(0, 0, W, H); }
// 鏡の大迷宮: 床を折り目で区切り、向きと大きさのちがう床を映す。奥には上下さかさまの白い宮殿。床だけなので遊びには影響しない
const FOLD = [[[.34, 0], [1, 0], [1, .34]], [[0, .30], [.62, .46], [.5, .62], [0, .52]], [[0, .74], [.58, 1], [0, 1]], [[1, .55], [1, .86], [.66, .68]]];
const facet = (x, q) => { x.beginPath(); q.forEach(([a, b], j) => x[j ? 'lineTo' : 'moveTo'](OX + a * CO * T, OY + b * RO * T)); x.closePath(); };
function facets(x){ FOLD.forEach((q, i) => { facet(x, q); const g0 = x.createLinearGradient(OX + q[0][0] * CO * T, OY + q[0][1] * RO * T, OX + q[2][0] * CO * T, OY + q[2][1] * RO * T), c = ['150,200,255', '190,130,255', '130,230,255', '255,170,230'][i]; g0.addColorStop(0, `rgba(${c},.34)`); g0.addColorStop(1, `rgba(${c},.05)`); x.fillStyle = g0; x.fill(); x.strokeStyle = 'rgba(225,240,255,.5)'; x.lineWidth = T * .05; x.lineJoin = 'round'; x.stroke(); }); }
// 白い宮殿の景色。上半分と下半分が水面のように向かい合う。out のときは床の外側だけ（宮殿が正しい向きで上、下はさかさ）、床の中は逆向き
function palace(x, l, t, w, h, a, out){
  const im = out ? IMG.mirror_palace : IMG.mirror_floorscape, wide = out && w > h, z = wide ? Math.max(w / im.width, h / im.height) : Math.max(w / im.width, h / 2 / im.height), iw = im.width * z, ih = im.height * z; x.save(); x.globalAlpha = a;
  x.beginPath(); x.rect(l, t, w, h); if (out) x.rect(OX + T * .5, OY + T * .5, (CO - 1) * T, (RO - 1) * T); x.clip('evenodd');
  if (wide) { x.drawImage(im, l + (w - iw) / 2, t + (h - ih) * .4, iw, ih); x.restore(); return; }
  for (const k of [0, 1]) { x.save(); x.beginPath(); x.rect(l, t + k * h / 2, w, h / 2 + .5); x.clip(); x.translate(l + w / 2, t + h / 2); if (k) x.scale(1, -1); if (out) x.drawImage(im, -iw / 2, -ih, iw, ih); else { x.translate(0, -h / 2); x.scale(1, -1); x.drawImage(im, -iw / 2, -ih, iw, ih); } x.restore(); } x.restore();
}
function folds(x){
  const f2 = IMG.mirror_floor2, ax = OX, ay = OY, aw = CO * T, ah = RO * T, P = FOLD;
  palace(x, ax, ay, aw, ah, .82, false);
  P.forEach((q, i) => { x.save(); x.beginPath(); q.forEach(([a, b], j) => x[j ? 'lineTo' : 'moveTo'](ax + a * aw, ay + b * ah)); x.closePath(); x.save(); x.clip(); x.translate(ax + aw / 2, ay + ah / 2); x.rotate([.6, -.42, .95, -.8][i]); x.scale(i % 2 ? 1.35 : -1.1, i % 2 ? -1.35 : 1.1); for (let a = -14; a < 14; a++) for (let b = -14; b < 14; b++) x.drawImage(f2, a * T, b * T, T * 1.02, T * 1.02); x.restore(); x.fillStyle = ['rgba(255,255,255,.14)', 'rgba(20,30,80,.28)', 'rgba(170,140,255,.16)', 'rgba(255,255,255,.12)'][i]; x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = T * .07; x.stroke(); x.restore(); });
}
function reflect(im, x, y, h, face, a = .3){ const w = h * im.width / im.height; g.save(); g.globalAlpha = a; g.translate(X(x), Y(y + .36)); g.scale(-face, -.72); g.drawImage(im, -w / 2 * T, -h * T, w * T, h * T); g.restore(); } // 足もとの床に、さかさまに映る
const X = x => OX + x * T, Y = y => OY + y * T;
function shadow(x, y, r, a = .34){ g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(X(x), Y(y), r * T, r * T * .5, 0, 0, TAU); g.fill(); }
const glowC = {}; function glow(col, x, y, r, a = 1){ let c = glowC[col]; if (!c) { c = glowC[col] = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, col); d.addColorStop(1, col + '00'); q.fillStyle = d; q.fillRect(0, 0, 64, 64); } g.globalAlpha = a; g.drawImage(c, X(x) - r * T, Y(y) - r * T, r * 2 * T, r * 2 * T); g.globalAlpha = 1; }
const whiteC = {}; function white(n){ if (whiteC[n]) return whiteC[n]; if (!IMG[n]) return IMG.fx_smoke; const i = IMG[n], c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(0, 0, c.width, c.height); return whiteC[n] = c; }
const tintC = {}; function tint(n, col){ const k = n + col; if (tintC[k]) return tintC[k]; const i = IMG[n], c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = col; q.fillRect(0, 0, c.width, c.height); return tintC[k] = c; }
function mvFx(p, l, dt){ const m = B.mv; if (!m || !m.fx || l < .3 || B.state !== 'play' || B.fx.length > 200) return; if ((p.mfT = (p.mfT || 0) - dt) > 0) return;
  if (m.fx === 'trail') { p.mfT = .06; B.fx.push({k: 'ring', x: p.x - p.face * .15, y: p.y + .32, t: 0, l: .45, col: 'rgba(230,246,255,.45)', r: .18}); } /* ユキ: 氷の滑り跡（薄く） */
  else if (m.fx === 'puff') { p.mfT = .22; fx('fx_smoke', p.x - p.face * .55, p.y + .05, .45, .35); } /* ゴーグル: からくり飛行機のけむり */
  else if (m.fx === 'dust') { p.mfT = .18; if (battleRandom() < .6) spark(p.x - p.face * .5, p.y + .1, 1, '#fff3c8', 3); } /* まほう使い: ほうきの星くず */ }
function rider(im, x, y, h, face, lean, t, o = {}){ const mv = o.mv, w = h * im.width / im.height, bob = mv ? Math.sin(t * mv.bob[1]) * mv.bob[0] - (mv.fly ? .12 : 0) : Math.sin(t * 2.6) * .045, sq = o.sq || 0; if (mv && mv.sway) lean += Math.sin(t * 1.3) * mv.sway; g.save(); g.globalAlpha = o.a === undefined ? 1 : o.a; g.translate(X(x), Y(y + .34 + bob - (o.up || 0))); g.rotate(lean); g.scale(-face * (1 + sq), 1 - sq); g.drawImage(im, -w / 2 * T, -h * T, w * T, h * T); g.restore(); }
// ---------- 景色の小さなアニメーション（コースごと） ----------
const AMB = {forest: [['leaf', 12, 'over'], ['fly', 6, 'under']], cave: [['glint', 10, 'under'], ['drip', 3, 'over']], desert: [['sand', 22, 'over']], glacier: [['snow', 26, 'over']], volcano: [['ember', 18, 'over']], ruins:[['glint',12,'under'],['drip',5,'over']], space: [['star', 26, 'under'], ['shoot', 1, 'over']], mirror: [['mote', 14, 'over']],overworld:[['glint',11,'under'],['mote',10,'over']]};
function ambient(id){ const out = []; for (const [k, n, l] of [...(AMB[id] || []), ...(B.L.wisp ? [['wisp', B.L.wisp, 'over']] : []), ...(B.L.motes ? [['mote', B.L.motes, 'over']] : [])]) for (let i = 0; i < Math.ceil(n * (set.soft ? .5 : 1)); i++) out.push(ambNew({k, l}, true)); return out; }
const ambRnd=(a=1,b)=>b===undefined?B.ambientRng()*a:a+B.ambientRng()*(b-a);
function ambNew(a, first){ const k = a.k; Object.assign(a, {x: ambRnd(.5, CO - .5), y: first ? ambRnd(0, RO) : k === 'ember' || k === 'mote' || k === 'wisp' ? RO + .3 : -.3, t: ambRnd(8), s: ambRnd(.6, 1.2), ph: ambRnd(TAU)});
  if (k === 'sand') { a.x = first ? ambRnd(0, CO) : -.3; a.y = ambRnd(.5, RO - .5); } if (k === 'glint' || k === 'star' || k === 'fly') a.y = ambRnd(.6, RO - .6); if (k === 'drip') { a.y = ambRnd(.6, 6); a.to = ambRnd(4, RO - 2); a.wait = ambRnd(.5, 4); } if (k === 'shoot') { a.wait = ambRnd(2, 6); a.x = ambRnd(0, CO); a.y = ambRnd(0, RO * .4); }
  a.col = k === 'leaf' ? ['#7cbf4a', '#a6d65c', '#e0a040', '#c8742e'][Math.floor(ambRnd(4))] : null; return a; }
function ambStep(a, dt){ a.t += dt; const k = a.k;
  if (k === 'wisp') { a.y -= dt * (.35 + a.s * .3); a.x += Math.sin(a.t * .8 + a.ph) * dt * .3; } else if (k === 'leaf') { a.y += dt * (.55 + a.s * .35); a.x += Math.sin(a.t * 1.6 + a.ph) * dt * .7; } else if (k === 'snow') { a.y += dt * (.5 + a.s * .5); a.x += Math.sin(a.t * 1.2 + a.ph) * dt * .35; } else if (k === 'ember') { a.y -= dt * (.7 + a.s * .6); a.x += Math.sin(a.t * 3 + a.ph) * dt * .4; } else if (k === 'mote') { a.y -= dt * (.25 + a.s * .2); a.x += Math.sin(a.t + a.ph) * dt * .2; }
  else if (k === 'sand') { a.x += dt * (2.2 + a.s * 1.4); a.y += Math.sin(a.t * 4 + a.ph) * dt * .3; } else if (k === 'fly') { a.x += Math.cos(a.t * .7 + a.ph) * dt * .5; a.y += Math.sin(a.t * .9 + a.ph * 2) * dt * .4; }
  else if (k === 'drip') { if ((a.wait -= dt) < 0) { a.y += dt * 9; if (a.y >= a.to) { B.fx.push({k: 'ring', x: a.x, y: a.to + LIFT, t: 0, l: .5, col: 'rgba(200,170,255,.8)', r: .45}); ambNew(a); a.y = ambRnd(.6, 6); } } }
  else if (k === 'shoot') { if ((a.wait -= dt) < 0) { a.x += dt * 9; a.y += dt * 4.5; if (a.x > CO + 2) { ambNew(a); a.x = ambRnd(-2, CO * .5); } } }
  if (a.x < -.5 || a.x > CO + .5 || a.y < -.5 || a.y > RO + .5) if (k !== 'drip' && k !== 'shoot') ambNew(a); }
function amb(l){ for (const a of B.amb){ if (a.l !== l) continue; const x = X(a.x), y = Y(a.y), k = a.k, z = T * .08 * a.s;
  // Scenery only: preserve the original coordinates, timing, scale and motion.
  // Existing handmade clay grains and trails replace crisp procedural shapes.
  if(k==='wisp'){
    glow(B.L.vein==='rainbow'?['#ff4fd8','#4fd8ff','#ffd84f','#a06bff','#4fff9a'][Math.floor(a.ph*10+B.t*.5)%5]:B.L.aura,a.x,a.y,.5*a.s,.22+.12*Math.sin(a.t*2+a.ph));
    glow('#1a0010',a.x,a.y,.24*a.s,.18);
  }else if(k==='leaf')shDraw('fx_pebble',0,a.col,x,y,z*3.6,.5,.5,a.t*2+a.ph,.8,.45+.4*Math.sin(a.t*3+a.ph));
  else if(k==='snow')shDraw('fx_pebble',0,'#f5faff',x,y,z*1.8,.5,.5,a.ph,.75);
  else if(k==='ember'){
    const f=.5+.5*Math.sin(a.t*9+a.ph);glow('#ff8a3a',a.x,a.y,.18*a.s,.5*f);shDraw('fx_pebble',0,'#ffd27a',x,y,z*1.2,.5,.5,a.ph,.6+.4*f);
  }else if(k==='sand')shDraw('fx_comet_trail',0,'#ffe2a8',x,y,T*.3*a.s,.92,.5,0,.35,.65);
  else if(k==='fly'){const f=Math.max(0,Math.sin(a.t*2.2+a.ph));glow('#d8ff7a',a.x,a.y,.22,.6*f);}
  else if(k==='glint'||k==='star'||k==='mote'){
    const f=Math.max(0,Math.sin(a.t*(k==='star'?1.6:2.4)+a.ph))**3,c=k==='glint'?'#e0c8ff':k==='mote'?'#f4fbff':'#ffffff';
    if(f<.02)continue;const q=z*(k==='star'?1.4:2.2)*(.6+f*.6);
    glow(c,a.x,a.y,q/T*.72,f*.22);shDraw('fx_pebble',0,c,x,y,q*1.25,.5,.5,a.ph,f*(k==='star'?.65:.74));
  }else if(k==='drip'){if(a.wait<0)shDraw('fx_pebble',0,'#d8c0ff',x,y,z,.5,.5,Math.PI/2,.8,1.8);}
  else if(k==='shoot'){if(a.wait<0)shDraw('fx_comet_trail',0,'#ffc8ff',x,y,T*1.79,.92,.5,Math.atan2(.8,1.6),.70,.52);}
  }g.globalAlpha=1;}
// 敵の通常弾：コース固有の粘土絵を、判定の中心に小さな発光と濃い縁を添えて載せる。
// 玉ごとの輝き方を統一。味方の玉にこの縁・芯は付けない。96pxのスタンプを
// 素材のコマ単位でキャッシュするので、弾幕でも毎フレームぼかしを計算しない。
const enemyBulletStamps=new Map(), ENEMY_BULLET_STAMP_R=24;
function enemyBulletStamp(name,i,soft,white,col,attribute=false){
  const im=attribute?IMG[name]:null,f=white?null:im?.width?{im,sx:0,sw:im.width,sh:im.height}:shFrame(name,i,null),key=[white?'white':name,i,soft?1:0,!!f,col,attribute].join('|');
  if(enemyBulletStamps.has(key))return enemyBulletStamps.get(key);
  const c=document.createElement('canvas');c.width=c.height=96;
  const q=c.getContext('2d'),m=48,r=ENEMY_BULLET_STAMP_R;
  const disc=(rr,color)=>{q.fillStyle=color;q.beginPath();q.arc(m,m,r*rr,0,TAU);q.fill();};
  // 光は判定半径の1.8倍まで。芯・暗い縁は演出軽減時も同じ明るさ。
  const aura=q.createRadialGradient(m,m,r*.8,m,m,r*1.8);aura.addColorStop(0,soft?'rgba(255,127,83,.34)':'rgba(255,127,83,.58)');aura.addColorStop(.52,soft?'rgba(255,127,83,.09)':'rgba(255,127,83,.19)');aura.addColorStop(1,'rgba(255,127,83,0)');
  disc(1.8,aura);
  // 暗い床には明るい縁、雪や鏡には濃い外縁を読ませる。円の中心は
  // 元の弾の中心と同じ。広くするのは細い識別用の縁だけ。
  // Same visible radii and bright/dark contrast; shallow sculpted shading rather than flat bands.
  const rim=(rr,light,mid,dark)=>{const d=q.createRadialGradient(m-r*.33,m-r*.39,r*.08,m,m,r*rr);d.addColorStop(0,light);d.addColorStop(.65,mid);d.addColorStop(1,dark);disc(rr,d);};
  rim(1.31,'#704154','#452335','#351629');rim(1.15,'#fff4d9','#ffb4a0','#d77e6c');rim(.96,'#a65b57','#6e3543','#5d293b');
  if(f){
    const w=r*2.8,h=w*f.sh/f.sw;
    q.save();q.filter=attribute?'brightness(1.20) saturate(1.12)':'brightness(1.32) saturate(1.05)';q.drawImage(f.im,f.sx,0,f.sw,f.sh,m-w/2,m-h/2,w,h);q.restore();
  }else disc(1,white?'#fff3dd':col);
  // 小さな熱い芯なので、原画の形や色、粘土感は周囲から判別できる。
  const cr=attribute?.38:.67,core=q.createRadialGradient(m,m,0,m,m,r*cr);core.addColorStop(0,attribute?'rgba(255,252,227,.68)':'rgba(255,252,227,.96)');core.addColorStop(.40,attribute?'rgba(255,248,219,.25)':'rgba(255,248,219,.76)');core.addColorStop(1,'rgba(255,248,219,0)');disc(cr,core);
  if(enemyBulletStamps.size>=96)enemyBulletStamps.delete(enemyBulletStamps.keys().next().value);
  enemyBulletStamps.set(key,c);return c;
}
function ebul(b){
  if(b.exileArrow&&IMG.rare_exile_fx_arrow?.width){const im=IMG.rare_exile_fx_arrow,w=T*.92,h=w*im.height/im.width;g.save();g.translate(X(b.x),Y(b.y-LIFT*.6));g.rotate(Math.atan2(b.vy,b.vx));if(!set.soft){g.globalAlpha=.24;g.drawImage(im,0,0,im.width*.45,im.height,-w*1.27,-h*.34,w*.83,h*.68);}g.globalAlpha=1;g.drawImage(im,-w*.78,-h/2,w,h);g.restore();return true;}
  if(b.weaponSprite&&IMG[b.weaponSprite]?.width){
    const im=IMG[b.weaponSprite],w=Math.max(T*.34,b.r*T*3.3),h=w*im.height/im.width;
    g.save();g.translate(X(b.x),Y(b.y-LIFT*.6));g.rotate(b.weaponSpin?B.t*8:Math.atan2(b.vy,b.vx));g.drawImage(im,-w/2,-h/2,w,h);g.restore();return true;
  }
  if(b.mirrorShot&&IMG[b.mirrorImg]?.width){const im=IMG[b.mirrorImg],w=Math.max(T*.24,b.r*T*2.3),h=w*im.height/im.width;g.save();g.translate(X(b.x),Y(b.y-LIFT*.6));if(b.mirrorForm==='spin'||b.mirrorForm==='tornado')g.rotate(B.t*7);g.drawImage(im,-w/2,-h/2,w,h);g.restore();return true;}
  const attr=!b.rf&&D.ENEMY_ATTR[b.enemyAttr],name=attr?attr.img:b.art==='page'?'fx_page_sheet':'eb_'+B.co.id,x=X(b.x),y=Y(b.y-LIFT*.6),a=Math.atan2(b.vy,b.vx),i=attr?0:Math.floor(B.t*10+b.x*2)%(SH[name]||1),white=!!B.whiteArena;
  const c=enemyBulletStamp(name,i,!!set.soft,white,B.co.bul||'#ff9a73',!!attr),sz=b.r*T*c.width/ENEMY_BULLET_STAMP_R;
  if(B.shLog&&!white){const frames=B.shLog[name]=B.shLog[name]||new Set();frames.add(i);}
  g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.translate(x,y);g.rotate(white||attr?0:b.art==='page'?a+Math.PI/2:a);g.drawImage(c,-sz/2,-sz/2,sz,sz);g.restore();return true;
}
// 形と光を毎マス反転させず、同じ粘土素材の二種類から座標で選ぶ。足元の幅は一マス。
function terrainName(x,y,v){ const k=v===WALL?'wall':'brk';const origin=B.mirrorFold?.orig[foldKey(x,y)];if(origin)[x,y]=origin;const p=B.owSurface,q=p&&p.w===CO&&p.h===RO?p.states[y*p.w+x]:255;const second=q<4?q>=2:((C.hash(x,y,B.row,'terrain')>>>10)&1);const co=B.co.id==='space'?chaosWallSource(x,y):B.co.id;return `terrain_${co}_${k}${second?'2':''}`; }
function terrainImage(x,y,v){const n=terrainName(x,y,v);return B.terrainTint?tint(n,B.terrainTint):IMG[n];}
function terrainSize(im,v,x,y){
  // 内側の障害物は元の1マスの足幅。永久外壁だけ、連続した粘土の塊になるよう外側に重ねる。
  // 外側の飾りの高さと位置にのみ変化をつけ、内側への張り出しを抑える。判定はB.mのまま。
  const edge=v===WALL&&(x===0||x===CO-1||y===0||y===RO-1), j=edge?((C.hash(x,y,B.row,'terrain-size')>>>8)%100)/100:0;
  const tall=B.co.mirror||B.co.id==='overworld',maxW=T*(edge?1.22+.19*j:1.07),maxH=T*(edge?(tall?1.75:1.55)+.17*j:v===WALL?(tall?1.63:1.30):(tall?1.45:1.10)),z=Math.min(maxW/im.width,maxH/im.height);
  return [im.width*z,im.height*z];
}
function terrainShadows(){
  // 細長い鏡や膜の柱は、外周の根元に連続する土台の影を置き、隙間に見える場所も壁であることを示す。
  if(!B.owIsland&&(B.co.mirror||B.co.id==='overworld')){
    g.save();g.fillStyle='rgba(27,19,36,.30)';
    for(const y of [0,RO-1]){g.beginPath();g.roundRect(X(.06),Y(y+.48),(CO-.12)*T,T*.43,T*.18);g.fill();}
    for(const x of [0,CO-1]){g.beginPath();g.roundRect(X(x+.16),Y(.32),T*.68,(RO-.64)*T,T*.20);g.fill();}
    g.restore();
  }
  // 接地の陰は床側にのみ置く。全ての予告・弾・キャラより下、地形の増減にも追従。
  for(let y=0;y<RO;y++)for(let x=0;x<CO;x++)if(B.m[y][x]&&B.m[y][x]!==VOID&&!foldMovingCell(x,y)){
    const er=B.morph&&B.morph.erase.some(q=>q.x===x&&q.y===y),fade=er?1-clamp(B.morph.t/(B.morph.eraseW||1.05),0,1)*.64:1;
    g.save();g.globalAlpha=fade;g.fillStyle='rgba(15,11,13,.16)';g.beginPath();g.ellipse(X(x+.55),Y(y+.81),T*.53,T*.28,0,0,TAU);g.fill();g.fillStyle='rgba(12,8,10,.21)';g.beginPath();g.ellipse(X(x+.51),Y(y+.76),T*.44,T*.19,0,0,TAU);g.fill();g.restore();
  }
}
// 視認性を守るために、床や光る味方の技より上に直接描く。線の中心＝実際の当たり判定の中心。
function waveDraw(){
 if(B.state!=='play'||!B.rw?.length)return;
 g.save();g.globalCompositeOperation='source-over';g.globalAlpha=1;
 g.beginPath();g.rect(X(1),Y(1),(CO-2)*T,(RO-2)*T);g.clip();
 for(const w of B.rw){
   if(!w.exileImpact&&w.previewR<(w.maxR||WAVE_MAX))warningWave(w.x,w.y,w.previewR,.14,w.lunar?'#ffe9ae':w.sand?'#fff1b2':'#b7f7ff',.92);
   if(w.live){
     warningWave(w.x,w.y,w.r,w.th,'#ff573e',.94);
     warningWave(w.x,w.y,w.r,Math.min(.16,w.th),'#fff4cb',.82);
   }else warningPatch(w.x,w.y,.38,'#b7f7ff',.92,false,'mist');
 }
 g.restore();
}
function frostFissureDraw(){
 if(B.state!=='play'||B.co.id!=='glacier')return;
 for(const h of B.hz.filter(h=>h.art?.kind==='earlyTerrain')){
   // This extra top-layer ice texture keeps the threat readable over player FX.
   warningPatch(h.x,h.y,h.r+.05,h.t>h.warn?'#a8edff':'#f2fafe',h.t>h.warn?.76:.60,h.t>h.warn,'ice');
 }
}
function draw(){drawing=true;try{return drawScene();}finally{drawing=false;}}
function whitePresence(){
  if(!B.whiteArena)return;const im=IMG[B.whiteArena];if(!im)return;
  // A faint washed clay tint affects only the lower floor, never the warnings or projectiles.
  g.save();g.fillStyle='rgba(228,220,222,.12)';g.fillRect(X(1),Y(WHITE_EDGE),(CO-2)*T,(RO-WHITE_EDGE-1)*T);g.restore();
  const y=Y(0),bottom=Y(WHITE_EDGE),h=bottom-y,b=B.boss,fade=b?.dead ? .35 : 1;
  g.save();g.beginPath();g.rect(0,y,W,h);g.clip();
  g.fillStyle='#221a24';g.fillRect(0,y,W,h);
  // Extend the entity's shadow across landscape margins without moving gameplay.
  const cover=Math.max(W/im.width,h/im.height);
  g.globalAlpha=.20*fade;g.drawImage(im,(W-im.width*cover)/2,bottom-im.height*cover,im.width*cover,im.height*cover);
  // Keep every sculpted motif in frame, even when the 11-tile board is slightly wider than the phone.
  const z=Math.min(Math.min(W,CO*T)/im.width,h/im.height),iw=im.width*z,ih=im.height*z;
  g.globalAlpha=fade;g.drawImage(im,X(CO/2)-iw/2,bottom-ih,iw,ih);
  g.globalAlpha=1;const fog=g.createLinearGradient(0,bottom-T*.85,0,bottom);
  fog.addColorStop(0,'rgba(22,17,31,0)');fog.addColorStop(1,'rgba(22,17,31,.68)');g.fillStyle=fog;g.fillRect(0,bottom-T*.85,W,T*.85);g.restore();
  // The bright threshold marks the actual solid edge (feet and projectile coordinates).
  g.save();g.lineWidth=Math.max(2,T*.08);g.strokeStyle='#e9e0db';g.shadowColor='#e8dcd5';g.shadowBlur=T*.16;g.beginPath();g.moveTo(X(1),bottom);g.lineTo(X(CO-1),bottom);g.stroke();g.shadowBlur=0;g.strokeStyle='#3a293e';g.lineWidth=Math.max(1,T*.045);g.beginPath();g.moveTo(X(1),bottom+T*.10);g.lineTo(X(CO-1),bottom+T*.10);g.stroke();g.restore();
}
function whiteNucleus(e){
  if(e.dead)return;
  const x=X(e.x),y=Y(e.y),r=e.r*T,phase=e.gone>B.t,hit=e.hit>0;
  g.save();g.globalAlpha=phase?.24:1;
  const pulse=set.soft?0:Math.sin(B.t*2.2)*.045,top=Y(WHITE_EDGE)-T*.67;
  // Pale clay folds descend from the plate's converging relief into its damageable organ.
  // The stem is decoration only; the circle at the core's real coordinates is the hit outline.
  const ivory=g.createLinearGradient(x-r*.66,top,x+r*.68,y+r*.61);
  ivory.addColorStop(0,'#d7c8bd');ivory.addColorStop(.42,'#f5e8d9');ivory.addColorStop(.75,'#e3d2c1');ivory.addColorStop(1,'#9c8479');
  g.fillStyle=ivory;g.strokeStyle='#b4a096';g.lineWidth=Math.max(1,T*.035);g.beginPath();
  g.moveTo(x-r*.78,top);g.bezierCurveTo(x-r*.22,top+r*.25,x-r*.62,y-r*.34,x-r*.62,y+r*.14);
  g.bezierCurveTo(x-r*.60,y+r*.54,x-r*.31,y+r*.71,x,y+r*.74);
  g.bezierCurveTo(x+r*.48,y+r*.65,x+r*.70,y+r*.29,x+r*.61,y-r*.12);
  g.bezierCurveTo(x+r*.57,y-r*.40,x+r*.29,top+r*.25,x+r*.75,top-r*.02);
  g.bezierCurveTo(x+r*.21,top+r*.10,x-r*.25,top+r*.18,x-r*.78,top);g.closePath();g.fill();g.stroke();
  // Inward folds and a small dark aperture, not a separate jewel or an eye.
  g.strokeStyle='rgba(157,134,121,.77)';g.lineWidth=Math.max(1,T*.055);g.lineCap='round';
  for(const side of [-1,1]){g.beginPath();g.moveTo(x+side*r*.37,top+r*.16);g.bezierCurveTo(x+side*r*.15,y-r*.39,x+side*r*.52,y-r*.11,x+side*r*.29,y+r*.40);g.stroke();}
  const c=g.createRadialGradient(x-r*.11,y-r*.13,0,x,y,r*.49);
  c.addColorStop(0,'#3c302d');c.addColorStop(.38,'#655047');c.addColorStop(.64,hit?'#fffaf1':'#e8ceae');c.addColorStop(1,hit?'#fff':'#fff3dc');
  g.fillStyle=c;g.beginPath();g.moveTo(x-r*.05,y-r*.49);
  g.bezierCurveTo(x+r*(.31+pulse),y-r*.28,x+r*.13,y-r*.15,x+r*.23,y+r*.04);
  g.bezierCurveTo(x+r*.11,y+r*.15,x+r*.09,y+r*.36,x-r*.04,y+r*.44);
  g.bezierCurveTo(x-r*.20,y+r*.30,x-r*.12,y+r*.13,x-r*.28,y-r*.06);
  g.bezierCurveTo(x-r*.10,y-r*.20,x-r*.11,y-r*.36,x-r*.05,y-r*.49);g.closePath();g.fill();
  // The outer ring is the actual damage radius, with no invisible extension.
  g.lineWidth=Math.max(2,T*.13);g.strokeStyle='rgba(46,34,34,.82)';g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
  g.lineWidth=Math.max(2,T*.075);g.strokeStyle=hit?'#ffffff':e.apexGate?'#dfb8ff':'#ffe8c7';g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();g.restore();
  gimDraw(e);brkDraw(e);
}
function whiteAttackTell(e){
  const a=e.act;if(!e.whiteCore||!a)return;
  if(a.k==='threat_pull_beam'){
    if(a.beamAt===undefined){
      // Non-damaging inward current. Animate radius contracting to distinguish it from shockwave.
      const t=Math.max(0,a.t-a.w),r=3.7-(a.t<a.w?0:t*2.5);
      for(let i=0;i<3;i++)warningWave(e.x,e.y,r+i*.43,.16,'#dfd2ee',.72);
    }else{
      const on=a.t-a.beamAt>=1.15;
      g.save();g.beginPath();g.rect(X(1),Y(WHITE_EDGE),(CO-2)*T,(RO-WHITE_EDGE-1)*T);g.clip();
      shLine('fx_ebeam_sheet',on?3+Math.floor(B.t*12)%4:2,on?'#f7efdc':'#ff594c',e.x,e.y,e.x+Math.cos(a.a)*20,e.y+Math.sin(a.a)*20,1,on?.88:.48,on?.88:.55);g.restore();
    }return;
  }
  const gate=a.k==='threat_gate_fan';
  if((a.k!=='threat_split'&&!gate)||!a.spots)return;
  for(const [x,y,ang] of a.spots){
    warningPatch(x,y,.30,'#f3e6db',.78,false,'portal');
    const index=a.spots[0][0]===x?1:2;
    if(a.t<a.w+(gate?1+(index-1)*.46:(index-1)*.48)){
      const t=ang+(index%2?(gate?.18:.32):(gate?-.18:-.32));
      for(const i of [-2,-1,1,2])shLine('fx_ebeam_sheet',2,'#ff776e',x,y,x+Math.cos(t+i*(gate?.31:.4))*2.7,y+Math.sin(t+i*(gate?.31:.4))*2.7,.11,.45,.32);
    }
  }
  if(gate&&a.t<a.w)for(const [x,y] of a.summon||[])spawnRift(x,y,a.t/a.w,1.2);
}
// ブラックホールの空間演出。描画専用：吸引・爆発の実際の判定は ionHolePull / explode に任せる。
// 画面中心ではなく、置かれた爆弾の座標へ星雲と星屑を落とす。地形と敵は薄く残し、予告・弾・自機は前面。
function holeView(){
 if(B.state!=='play')return null;
 const elapsed=b=>b.pulled?1+Math.max(0,b.t-.4):b.t;
 let h=null;for(const b of B.bombs)if(b.type==='hole'&&!b.dead&&(!h||elapsed(b)>elapsed(h)))h=b;
 if(!h)return null;
 const life=1+(h.holeDelay||0),inT=h.pulled?.42:h.t,
   endT=h.pulled?life-h.t:1,fade=clamp(inT/.32,0,1)*clamp(endT/.24,0,1);
 return {h,fade,age:elapsed(h)};
}
function holeCosmos(v,sx,sy){
 const {h,fade,age}=v;if(fade<=0)return;warningLog('hole_cosmos');
 const cx=X(h.x)+sx,cy=Y(h.y)+sy,R=Math.hypot(Math.max(cx,W-cx),Math.max(cy,H-cy)),k=set.soft?0:age;
 const a=fade*(set.soft?.84:.96),neb=IMG.terrain_space_L3;
 g.save();g.setTransform(DPR,0,0,DPR,0,0);g.globalAlpha=a;g.fillStyle='#0c081c';g.fillRect(0,0,W,H);
 // Sculpted cosmic terrain becomes a single expansive nebula; its whirlpool is anchored to the actual bomb.
 if(neb?.width){g.save();g.translate(cx,cy);g.rotate(k*.19);const span=R*3.8*(1-.045*Math.min(2,k));
   g.globalAlpha=fade*(set.soft?.56:.70);g.drawImage(neb,-span*.635,-span*.69,span,span);g.restore();}
 // Shadowed volume, not a circle outline. The handmade spiral stays around the event horizon.
 const shade=g.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,R));
 shade.addColorStop(0,'rgba(8,4,23,.12)');shade.addColorStop(.5,'rgba(12,5,32,.22)');shade.addColorStop(1,'rgba(5,4,21,.66)');
 g.globalAlpha=fade;g.fillStyle=shade;g.fillRect(0,0,W,H);
 if(window.LHFluidFX?.draw(g,B,W,H,B.t,[],{x:cx/W,y:cy/H,amount:fade},set.soft))warningLog('fluid_hole');
 // Seeded dust, independent of combat RNG. Continuous radial contraction, with a slight orbital drift.
 const step=set.soft?2:1;g.globalAlpha=1;
 // Fine distant stars read as deep space even on a phone; all travel inward,
 // but never compete with the large enemy projectile art layered above.
 for(let i=0;i<210;i+=step){
   const a=warningMix(81,i),b=warningMix(16,i),speed=.09+.15*warningMix(18,i),
     progress=set.soft?0:(k*speed)%1,scale=1-progress*.52,
     x=cx+(a*W-cx)*scale,y=cy+(b*H-cy)*scale,size=.65+warningMix(71,i)*1.15;
   warningMistPx(x,y,size,size,['#e2d7ff','#badfff','#f6ddca'][i%3],fade*(.18+.34*warningMix(43,i)));
 }
 warningMistPx(cx,cy,Math.min(W,H)*.31,Math.min(W,H)*.31,'#8a52c8',fade*.20);
 for(let i=0;i<168;i+=step){
   const u=(Math.sin(i*71.21+8.23)*43758.55)%1,v2=(Math.sin(i*13.71+1.81)*9723.31)%1,
     f=u-Math.floor(u),seed=v2-Math.floor(v2),q=(seed+k*(.30+f*.22))%1,dist=R*(.11+1.02*(1-q)**1.35),
     ang=i*2.399963+k*(.32+.6*q)+q*.58,x=cx+Math.cos(ang)*dist,y=cy+Math.sin(ang)*dist,
     sz=(.9+f*3.5)*(1+.5*q),light=Math.min(1,(1-q)*7,q*7)*(.32+f*.5)*fade;
   if(x<-20||y<-20||x>W+20||y>H+20)continue;
   if(!shDraw('fx_clay_spark',0,['#f8dbff','#a5ccef','#f4d4a0','#b0a6f8'][i%4],x,y,sz*(set.soft?1:2.6+2*q),.5,.5,ang,light,set.soft?1:.25)){
     warningMistPx(x,y,sz,sz*.65,'#c9b9ef',light);
   }
 }
 // The event horizon absorbs rather than shines. Sculpted amber accretion
 // and lensing light wrap around it; never an icon-shaped purple vortex.
 const generated=IMG.fx_blackhole_lens_generated?.width?IMG.fx_blackhole_lens_generated:null,lens=generated||IMG.fx_blackhole_lens,z=Math.max(T*6.5,Math.min(W,H)*.96)*(1-.055*Math.min(2,k));
 if(lens?.width){
   if(generated)warningLog('hole_lens_generated');
   g.save();g.translate(cx,cy);g.rotate(set.soft?0:Math.sin(k*.75)*.10);g.globalAlpha=fade;
   const w=generated?z*1.37:z,hh=w*lens.height/lens.width;
   // The two luminous lobes are separated by the foreground disk; their combined
   // shadow center is at 47.8% x / 50.5% y on the generated transparent source.
   g.drawImage(lens,-w*(generated?.478:.5),-hh*(generated?.505:.5),w,hh);g.restore();
 }else{
   // Safe material fallback, still no outline: deep shadow with softly uneven warm light.
   warningMistPx(cx,cy-z*.11,z*.23,z*.16,'#ffad4c',fade*.65);
   warningMistPx(cx,cy+z*.035,z*.32,z*.07,'#ffbb6d',fade*.78);
   const core=g.createRadialGradient(cx,cy,0,cx,cy,z*.20);
   core.addColorStop(0,'#03010b');core.addColorStop(.84,'#03010b');core.addColorStop(1,'transparent');
   g.globalAlpha=fade;g.fillStyle=core;g.fillRect(cx-z*.20,cy-z*.20,z*.4,z*.4);
 }g.restore();
}
// Render-only history of real pulled positions. Never invent suction for bosses
// or entities whose movement the collision solver blocked; real sprite stays at e.x/e.y.
const holePullHistory=new WeakMap();
function holePullTrail(v){
 const h=v.h;let history=holePullHistory.get(h);
 if(!history){history={previous:new Map(),trails:null};holePullHistory.set(h,history);}
 if(!h.pulled){
   for(const e of B.en)if(!e.big&&!e.dead)history.previous.set(e,{x:e.x,y:e.y});
   return;
 }
 if(!history.trails){
   history.trails=[];
   for(const e of B.en){
     const p=history.previous.get(e);if(!p||e.big||e.dead)continue;
     const before=hyp(p.x-h.x,p.y-h.y),after=hyp(e.x-h.x,e.y-h.y);
     if(before>=4.15||before-after<.16)continue;
     history.trails.push({e,x:p.x,y:p.y,ex:e.x,ey:e.y});
   }
   history.previous.clear();
 }
 if(set.soft)return; // no ghosting in reduced motion; the real moved position remains visible.
 const age=clamp((h.t-.4)/.40,0,1);if(age>=1)return;
 for(const q of history.trails){
   const e=q.e,im=IMG[e.img];if(e.dead||!im?.width)continue;
   const ang=Math.atan2(q.ey-q.y,q.ex-q.x);warningLog('hole_real_pull_trail');
   for(let i=0;i<3;i++){
     const u=Math.min(1,age+(i*.16)),x=q.x+(q.ex-q.x)*u,y=q.y+(q.ey-q.y)*u,
       hh=e.h*T*(1-.44*u),ww=hh*im.width/im.height;
     g.save();g.globalAlpha=(1-age)*(.17-i*.035);g.translate(X(x),Y(y-e.h*.34));g.rotate(ang);
     g.scale(1.45,.7);g.rotate(-ang);g.drawImage(im,-ww/2,-hh/2,ww,hh);g.restore();
     warningSparkPx(X(x),Y(y-e.h*.4),T*.20,'#ffd593',(1-age)*.55,ang);
   }
 }
}
// Small clay fragments and compact confirmation labels, never attack-shaped
// warning geometry, never change collision or screen shake. Drawn below enemy tells.
function payoffDraw(){
 const q=B.payoff?.recent;if(!q?.length||B.state!=='play')return;
 for(const e of q){
  const t=B.t-e.at,k=t/e.life;if(k<0||k>=1||e.kind==='awakening'||e.kind==='limit_end')continue;
  const im=IMG[e.img]||IMG.fx_clay_spark;if(!im)continue;
  const x=X(e.x),y=Y(e.y-.62),alpha=Math.min(1,t/.06)*(1-k*k);
  if(!set.soft&&Number.isFinite(e.fromX)){
   const sx=X(e.fromX),sy=Y(e.fromY-.55),a=Math.atan2(y-sy,x-sx);
   for(let j=0;j<4;j++){const f=clamp(k*2-j*.14,0,1),w=T*(.16+j*.045);g.save();g.globalAlpha=alpha*(.28+j*.12);g.translate(sx+(x-sx)*f,sy+(y-sy)*f-Math.sin(f*Math.PI)*T*.23);g.rotate(a);g.drawImage(im,-w/2,-w*im.height/im.width/2,w,w*im.height/im.width);g.restore();}
  }
  const label=e.kind==='cascade'?e.n+'連鎖':e.kind==='retaliation'?'反撃':e.n+'反射';
  const newest=q.findLast(f=>f.kind===e.kind&&(e.kind!=='cascade'||e.origin===f.origin));
  g.save();g.globalAlpha=alpha;const w=T*(.29+.16*Math.sin(k*Math.PI));g.drawImage(im,x-w/2,y-w/2,w,w*im.height/im.width);if(newest===e)sprAt(label,Math.max(13,Math.round(T*.34)),'#ffe7ad',T*.09,x,y-T*(.32+k*.5));g.restore();
 }
}
// Shared low-resolution fluid overlay below all enemy warning sprites. This is
// purely render-time, with fixed emitter budget and existing clay visuals intact.
function localFluidDraw(sx,sy){
 if(!window.LHFluidFX||set.soft||B.state!=='play')return;
 const e=[];
 const add=(x,y,r,kind,amount,seed)=>{
  if(e.length>=12)return;
  const px=(X(x)+sx)/W,py=(Y(y)+sy)/H;if(px<-.1||px>1.1||py<-.1||py>1.1)return;
  e.push({x:px,y:py,radius:clamp(r*T/W*.38,.014,.11),kind,amount,vx:Math.sin(seed+B.t*3)*4,vy:kind==='warning'?-2:-9});
 };
 for(const h of B.hz){if(!h.mine&&['fire','smoke','bomb'].includes(h.k)){const on=h.t>h.warn;add(h.x,h.y,h.r,on?(h.k==='fire'?'fire':'smoke'):'warning',on?.40:.22,h.x*7+h.y);}}
 for(const f of B.fx)if(f.t>=0&&f.t<f.l&&(f.k==='img'&&['fx_fire','fx_smoke'].includes(f.img)||f.k==='boom')){
  const k=f.t/f.l;add(f.x,f.y,f.r||f.s||1,f.img==='fx_smoke'?'smoke':'fire',.43*(1-k),f.x*3+f.y);
 }
 // draw() uses viewport space; restore the existing shaken world transform.
 g.save();g.translate(-sx,-sy);if(window.LHFluidFX.draw(g,B,W,H,B.t,e,null,set.soft))warningLog('fluid_local');g.restore();
}
function drawScene(){ if (!B) return; // 戦闘が終わったあとに呼ばれても何もしない
  const sh = set.shake ? B.shake : 0, sx = sh ? rnd(-1, 1) * sh * T * .35 : 0, sy = sh ? rnd(-1, 1) * sh * T * .35 : 0; g.setTransform(DPR, 0, 0, DPR, 0, 0); const mir = B.co.mirror; if (mir && B.state === 'intro' && !set.soft) { g.fillStyle = B.co.bg; g.fillRect(0, 0, W, H); const z = -Math.cos(Math.min(1, B.st / (introT() * .9)) * Math.PI); g.translate(0, H / 2); g.scale(1, Math.abs(z) < .03 ? .03 : z); g.translate(0, -H / 2); } /* 始まりに世界がくるっと上下に返る */ if(B.owIsland){owCamera();g.drawImage(B.owIsland.abyssCv,0,0,W,H);g.drawImage(floorCv,OX,OY,CO*T,RO*T);}else g.drawImage(floorCv, 0, 0, W, H);foldMotionDraw();foldWarningDraw(); overworldFlow(); g.translate(sx, sy); if(B.terrain)terrainShadows(); whitePresence(); dgGroundDraw(); const p = B.p, hole=holeView(); if(hole){holeCosmos(hole,sx,sy);holePullTrail(hole);}else localFluidDraw(sx,sy);
  // 床の予告
  crossStageDraw();smStageDraw();
  if (B.rare) rareDrawUnder();
  for(const h of B.hz){
    const on=h.t>h.warn, k=h.warn?clamp(h.t/h.warn,0,1):1, col=h.mine?(h.col||'#ffa040'):'#ff594c';
    if(h.mine) artCircle('fx_pool_sheet',Math.floor((h.t+(h.ph||0))*10)%6,col,h.x,h.y,h.r,.78,.86);
    else {
      const abyss=h.art?.kind==='abyssRift',magma=h.art?.kind==='magmaVent',ice=h.art?.kind==='earlyTerrain',
        pale=B.whiteArena&&h.art?.kind==='erosion',c=h.art?.kind==='mirrorClone'?h.art.col:abyss?'#c69aee':magma?'#ffb858':ice?'#b7edff':pale?'#f2ede1':col;
      warningPatch(h.x,h.y,h.r,c,(B.co.id==='overworld'&&B.depth===3)?(on?1:.82+.14*k):(on?.92:.68+.14*k),on,ice?'ice':'crack');
      if(abyss)continue;
      const im=IMG[h.art?.img||(({fire:'fx_fire',ice:'fx_ice',dark:'fx_dark',poison:'fx_poison',bomb:'ic_bomb',smoke:'fx_smoke'})[h.k])];
      if(h.art?.kind==='letters') shDraw('fx_letters_sheet',on?3+Math.floor(h.t*12)%4:Math.min(2,Math.floor(k*3)),null,X(h.x),Y(h.y),2*h.r*T,.5,.5,h.art.rot,on?.95:.65,2.5);
      else if(im){const w=h.r*T*(on?1.4:.95),hh=w*im.height/im.width;g.save();g.globalAlpha=on?.65:.2+.3*k;g.drawImage(im,X(h.x)-w/2,Y(h.y)-hh/2,w,hh);g.restore();}
    }
  }
  for(const w of B.grw){ const k=clamp(w.t/(w.w||.9),0,1), ow=B.morph?.overworld, im=B.terrain?terrainImage(w.x,w.y,w.v):IMG[B.co.id+(w.v===WALL?'_wall':'_brk')], sz=T*(ow&&set.soft?.94:.35+.6*k); warningPatch(w.x+.5,w.y+.5,.49,w.shift?(ow?'#c9ecae':'#aaddff'):'#e9d4bd',.85,false,'crack'); g.globalAlpha=ow&&set.soft?.55:.25+.35*k;if(B.terrain){const [tw,th]=terrainSize(im,w.v,w.x,w.y),f=ow&&set.soft?.94:.35+.6*k;g.drawImage(im,X(w.x+.5)-tw*f/2,Y(w.y+1.01)-th*f,tw*f,th*f);}else g.drawImage(im,X(w.x+.5)-sz/2,Y(w.y+.8)-sz,sz,sz*im.height/im.width);g.globalAlpha=1;

  } // 壁が生える予告
  cometDraw();
  if(!hole||hole.fade<.5)amb('under');
  for(const w of B.warn) if(!B.rareEntry||w.s?.img!==B.rareEntry.img)spawnRift(w.x,w.y,w.t/.85,typeof w.s==='object'?1.75:1);
  if(B.exileVessels){const v=B.exileVessels;for(let i=0;i<v.pts.length;i++)if(i!==v.index){const [x,y]=v.pts[i],im=IMG.rare_exile_empty;if(im){shadow(x,y+.23,.52,.3);rider(im,x,y,1.65,1,0,0,{a:i<v.index?.7:1});}}}
  for(const e of B.en){whiteAttackTell(e);riftAttackDraw(e);const a=e.act;if(e.big?.id==='l3_towerknight'&&a&&['tower_slash','tower_whirl','tower_slam','tower_offering'].includes(a.k)&&a.t<a.w)warningPatch(e.x,e.y,a.k==='tower_whirl'?2:2.2,'#ff9368',.55,false,'crack');if(a?.k==='cabin_angler'&&a.t<a.w+.26&&IMG.rare_story_hook){const im=IMG.rare_story_hook,w=T*.55;g.save();g.globalAlpha=.8;g.drawImage(im,X(a.x)-w/2,Y(a.y)-w*im.height/im.width,w,w*im.height/im.width);g.restore();}}abyssVolleyDraw();
  for(const e of B.en) if(e.act&&PAT[e.act.k]&&PAT[e.act.k].line){const a=e.act,two=PAT[a.k].line===2,on=a.t>a.w;if(on&&!two)continue;for(const m of PAT[a.k].multi||[0]){const ang=a.a+m,len=two?20:6;g.save();g.beginPath();g.rect(X(.9),Y(.9),(CO-1.8)*T,(RO-1.8)*T);g.clip();const i=on?3+Math.floor(B.t*12)%4:2;shLine('fx_ebeam_sheet',i,on?(e.whiteCore?'#f7efdc':'#ffce85'):'#ff594c',e.x,e.y,e.x+Math.cos(ang)*len,e.y+Math.sin(ang)*len,1,on?(B.co.id==='overworld'&&B.depth===3?.96:.88):(B.co.id==='overworld'&&B.depth===3?.82:.48),on?[.78,.9,.89,.86][i-3]:.48);g.restore();}}
    else if(e.act&&e.act.k==='dash'&&e.act.t<e.act.w){const a=e.act.a;shLine('fx_ebeam_sheet',2,'#ff594c',e.x,e.y,e.x+Math.cos(a)*3.7,e.y+Math.sin(a)*3.7,.5,.52,.48);} else if(e.act&&e.act.k==='warp') spawnRift(e.act.x,e.act.y,.65,.8);
  // 割れ目の破片: 実際に生成する弾の固定方位。射線は壁で止まる。
  for(const h of B.hz)if(h.art?.kind==='owWakeShards'&&h.t<h.warn&&!solid(h.x,h.y))for(const a of h.art.angles){
    const len=Math.min(3.6,quakeWall(h.x,h.y,a,3.6));if(len>.20)shLine('fx_ebeam_sheet',2,'#ffb3a2',h.x,h.y,h.x+Math.cos(a)*len,h.y+Math.sin(a)*len,.15,.82,.58);
  }
  // 事象圏の弾の射線。細い粘土の残光で照準を示し、光線の当たり幅とは区別する。
  for(const e of B.en){const a=e.act,P=a&&PAT[a.k];if(!P?.projectileTell||!Number.isFinite(a.a)||e.dead)continue;const thread=a.k==='ow_thread_cross',tell=thread?(a.t<a.w||a.n>0&&a.n<3&&a.t<a.w+a.n*.5):a.fanTell;if(!tell)continue;
    for(const m of P.multi){const ang=a.a+m+(thread?(a.n||0)*.15:0),len=Math.min(6.0,quakeWall(e.x,e.y,ang,6.0));if(len>.15)shLine('fx_ebeam_sheet',2,'#ffad82',e.x,e.y,e.x+Math.cos(ang)*len,e.y+Math.sin(ang)*len,.21,.7,.48);}
  }
  // 次のノヴァの開口：緑の粘土光を、弾が出ない角度へ置く。既存の弾や壁を消す効果はない。
  for(const e of B.en){const a=e.act;if(a?.k!=='sp_ow_nova'||!Number.isFinite(a.gap))continue;const ang=a.gap+(a.n||0)*.28,len=Math.min(4,quakeWall(e.x,e.y,ang,4));if(len>.3){shLine('fx_ebeam_sheet',2,'#8cffc3',e.x,e.y,e.x+Math.cos(ang)*len,e.y+Math.sin(ang)*len,.18,.85,.48);}}
  // ねらいの線
  if (B.state === 'play' || B.state === 'intro'&&!B.mirrorTrial?.opening&&!B.rareEntry){ let x = p.x, y = p.y, vx = Math.cos(B.aim) * .42, vy = Math.sin(B.aim) * .42, bn = 1; for (let i = 0; i < 26; i++){ let nx = x + vx, ny = y + vy; if (solid(nx, ny)) { if (bn-- <= 0) break; const a = solid(nx, y), c = solid(x, ny); if (a || !c) vx = -vx; if (c || !a) vy = -vy; continue; } x = nx; y = ny; if (i > 1) { shDraw('fx_clay_spark',0,null,X(x),Y(y-LIFT),T*.16,.5,.5,i*.27,.75*(1-i/27)); } } g.globalAlpha = 1; }
  if (mir) { const s = IMG.mirror_shard; for (let i = 0; i < 6; i++){ const a = B.t * (.16 + i * .03) + i * 1.9, z = T * (.5 + i % 3 * .28); g.save(); g.globalAlpha = .2; g.translate(X(CO / 2 + Math.cos(a) * (2.4 + i * .3)), Y(RO / 2 + Math.sin(a * .8) * (4 + i * .5))); g.rotate(a * 2); g.drawImage(s, -z / 2, -z / 2, z, z * s.height / s.width); g.restore(); } for (const e of B.en) if (IMG[e.img] && !e.under) reflect(IMG[rarePose(e)], e.x, e.y, e.h, e.face, e.ghost ? .12 : .3); /* 読みこみ中の絵は、うつさない */ reflect(B.p.hurt > 0 ? IMG[B.hk + '_hurt']||IMG[B.hk] : IMG[B.hk], p.x, p.y, 1.62, p.face, .36); }
  if (pw('metal')) glow('#dfe8f2', B.p.x, B.p.y - .5, .9, .38 + .12 * Math.sin(B.t * 10)); if (pw('fire')) glow('#ff8a3a', B.p.x, B.p.y - .4, .8, .35); if (pw('spd')) glow('#9affc0', B.p.x, B.p.y + .1, .6, .35); if (pw('dbl')) glow('#ffd8f0', B.p.x, B.p.y - .5, .6, .3); if (B.stopT > 0) glow('#bfe6ff', B.p.x, B.p.y - .5, 1.2, .25); if (pw('star')) glow(['#ff6a6a', '#ffd84a', '#7dff9a', '#7ab8ff', '#e08aff'][Math.floor(B.t * 12) % 5], B.p.x, B.p.y - .5, .9, .32); if (pw('magnet')) glow('#ffb0d0', B.p.x, B.p.y - .3, .7, .3); if (pw('gold')) glow('#ffd24a', B.p.x, B.p.y - .5, .7, .35); if (pw('curse')) glow('#b07ae0', B.p.x, B.p.y - .3, .6, .25);
  if (B.pk) for (const h of B.pk) { const im = IMG[PK[h.k || 'heal'].img]; if (!im || (h.t > 9.5 && Math.floor(h.t * 8) % 2)) continue; if (h.k && h.k !== 'heal') glow('#fff3a0', h.x, h.y - .45, .5, .45 + .2 * Math.sin(h.t * 6)); const w = (h.k && h.k !== 'heal' ? .74 : .62) * Math.min(1, h.t * 5), hh = w * im.height / im.width, bob = Math.sin(h.t * 4) * .08; g.globalAlpha = .35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(X(h.x), Y(h.y + .1), T * .22, T * .08, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.drawImage(im, X(h.x - w / 2), Y(h.y - .2 + bob) - hh * T, w * T, hh * T); } /* 回復のハート（12秒で消える。最後は点滅） */
  { const ph = window.ADAPT && ADAPT.ready && B.state === 'play' && !set.soft ? ADAPT.phase() : null; if (ph) { const p = B.p, k = (1 - ph.f) ** 3, col = {explore: '#cfe8ff', battle: '#ffe9a8', combo: '#ffe27a', awaken2:'#ffb0e0', awaken3:'#b8e8ff', boss: '#ff9a7a', danger: '#ff7a7a'}[ph.mode] || '#fff'; /* 拍に合わせた小さなパルスと、小節の頭の大きな輪（敵の弾より目立たないよう薄く） */
    shDraw('fx_ring_sheet',Math.floor((1-ph.f)*4),col,X(p.x),Y(p.y+.2),T*(1.1+.4*k),.5,.5,ph.beat*.2,.16+.16*k,.6);
    if(ph.beat%4===0&&ph.f<.5){const q=ph.f/.5;shDraw('fx_ring_sheet',Math.floor(q*8),col,X(p.x),Y(p.y+.2),T*(1.2+q*8),.5,.5,0,.13*(1-q),.6);}
  } }
  // 影
  shadow(p.x,p.y+.26,B.mv&&B.mv.fly?.3+.03*Math.sin(B.t*B.mv.bob[1]):.42); if(p.shield)glow('#8ac4ff',p.x,p.y-.4,1.15,.45); // 自機の当たり判定はそのまま、表示のみ非表示
  for (const e of B.en) if (e.boss && B.L.aura) glow(B.L.aura, e.x, e.y - e.h * .4, e.h * .75, .35 + .15 * Math.sin(B.t * 3));
  for (const e of B.en) if (e.big && e.big.circle || e.ghost) sigil(X(e.x), Y(e.y + .3), T * (e.ghost ? .85 : 1.75) * Math.min(1, e.born * 2), e.t * (e.act ? 3 : 1), e.ghost ? .4 : .95);
  for (const e of B.en) if(!e.eyeOf) shadow(e.x, e.y + .28, e.r * 1.05, .4); for (const b of B.balls) shadow(b.x, b.y + .08, b.s.r * .8, .28);
  // The Exile's tiny actual-sprite afterimages are transient effects, not
  // extra enemies or colliders. Under actors/obstacles, reduced-motion skips.
  if(!set.soft&&B.state==='play'&&B.rareBoss==='l3_exile')for(const f of B.fx)if(f.k==='exileAfterimage'&&f.t>=0&&f.t<f.l){const im=IMG[f.img];if(im?.width)rider(im,f.x,f.y,f.h,f.face,0,0,{a:f.alpha*(1-f.t/f.l)});}
  // 奥から順に: 岩・キャラ・爆弾
  const act = []; for (const e of B.en) act.push({y: e.y, e}); for(const a of B.virusAllies||[])if(!a.dead&&a.hp>0)act.push({y:a.y,va:a}); act.push({y: p.y, p}); for (const b of B.bombs) act.push({y: b.y, b}); act.sort((a, b) => a.y - b.y); let ai = 0;
  const wi = IMG[B.co.id + '_wall'], bi = IMG[B.co.id + '_brk'], wt = B.terrain?null:mir ? tint(B.co.id + '_wall', 'rgba(40,70,150,.12)') : B.L.wall ? tint(B.co.id + '_wall', B.L.wall) : wi;
  for (let y = 0; y < RO; y++){ while (ai < act.length && act[ai].y < y + .45) actor(act[ai++],hole?.fade||0,hole?.h); for (let x = 0; x < CO; x++){ const v = B.m[y][x]; if (!v || v===VOID || foldMovingCell(x,y) || (B.whiteArena&&y<WHITE_EDGE)) continue; const im = B.terrain?terrainImage(x,y,v):v === WALL ? wt : bi; if(!B.terrain){g.fillStyle = B.co.base; g.globalAlpha = .8*(1-(hole?.fade||0)*.72); g.beginPath(); g.roundRect(X(x) + T * .02, Y(y) + T * .12, T * .96, T * .88, T * .2); g.fill(); g.globalAlpha = 1;} const [w,h]=B.terrain?terrainSize(im,v,x,y):[T*(mir?1.1:1.24),T*(mir?1.42:v===WALL?1.2:1.06)], k = B.hpB[x + ',' + y], j = v === BRK && k < 6 ? (6 - k) * .012 : 0, flip = !B.terrain&&(C.hash(x, y) & 1); g.save(); g.translate(X(x+.5+(B.terrain?(x===0?-.11:x===CO-1?.11:0):0)),Y(y+(B.terrain?(y===0?.92:y===RO-1?1.10:1.01):1.06))); g.scale(flip ? -1 : 1, 1 - j); const er=B.morph&&B.morph.erase.some(q=>q.x===x&&q.y===y), ow=B.morph?.overworld, ek=er?clamp(B.morph.t/(B.morph.eraseW||1.05),0,1):0; if(er){g.globalAlpha=ow&&set.soft?.6:1-ek*.68;if(!(ow&&set.soft))g.scale(1,1-ek*.18);} g.globalAlpha*=1-(hole?.fade||0)*.72;g.drawImage(im, -w / 2, -h, w, h); if(ow&&!er&&!set.soft&&x>0&&x<CO-1&&y>0&&y<RO-1){g.globalAlpha=.055+.055*Math.sin(B.t*(.8+B.li*.22)+x*.61+y*.47);g.drawImage(tint(B.terrain?terrainName(x,y,v):B.co.id+(v===WALL?'_wall':'_brk'),'rgba(178,238,203,.28)'),-w/2,-h,w,h);} g.restore(); if (mir && v === WALL) glint(x, y); if(er){warningPatch(x+.5,y+.5,.49,ow?'#d2b5f0':'#97edff',.85,false,'crack');} } }
  while (ai < act.length) actor(act[ai++],hole?.fade||0,hole?.h);

  for(const a of B.virusAllies||[])if(!a.dead&&a.hp>0)virusAllyBadge(a);
  /* バリアの絵だけを乗せる。プレイヤーの当たり判定・無敵は変えない。 */
  if (B.p.orbBarrier && B.state === 'play' && IMG.fx_barrier_active) {
    const w = T * (B.p.orbBarrierRank>=3?2.45:B.p.orbBarrierRank===2?2.25:2.05), im = IMG.fx_barrier_active; g.save(); g.globalAlpha = .72;
    g.drawImage(im, X(B.p.x) - w / 2, Y(B.p.y - .55) - w / 2, w, w); g.restore();
  }
  formDraw(); eggDraw(); /* 玉以外のカタチ */
  // 玉
  if (B.decoy && B.decoy.t > B.t && IMG[B.hk]) { const im = IMG[B.hk], h = 1.4, w = h * im.width / im.height; g.globalAlpha = .45 + .15 * Math.sin(B.t * 8); g.drawImage(im, X(B.decoy.x) - w * T / 2, Y(B.decoy.y + .3) - h * T, w * T, h * T); g.globalAlpha = 1; }
  if(B.wells)for(const w of B.wells) artCircle('fx_pool_sheet',Math.floor(B.t*10)%6,'#7dffb0',w.x,w.y,1.6,.7*Math.min(1,5-w.t),.86);
  fiveDraw();g4Draw();
  if (B.tur) for (const t of B.tur) { const im = IMG[t.img || 'b_seed']; if (!im) continue; const w = T * .62 * (t.range||1) * Math.min(1, t.t * 5), a = t.l - t.t < 1 ? (t.l - t.t) : 1; g.globalAlpha = a; g.drawImage(im, X(t.x) - w / 2, Y(t.y) - w, w, w); g.globalAlpha = 1; }
  for (const b of B.balls){ const s = b.s, y = b.y - LIFT; for (let i = 0; i < b.tr.length; i += 2){ const k = i / b.tr.length; shDraw('fx_clay_spark',0,s.col,X(b.tr[i]),Y(b.tr[i+1]-LIFT),s.r*T*(.7+k*1.1),.5,.5,b.rot+i*.17,k*.34); } g.globalAlpha = 1; glow(s.col, b.x, y, s.r * 2.5, .55); const im = IMG[s.img], z = s.r * 2.95 * T * (1 + (b.k - 1) * .16) / Math.max(im.width, im.height); const va = Math.atan2(b.vy, b.vx), sp = b.ret ? 0 : Math.min(.22, hyp(b.vx, b.vy) * .011), q = (b.sq || 0) * .32; g.save(); g.translate(X(b.x), Y(y)); g.rotate(va); g.scale(1 + sp - q, 1 - sp * .6 + q * .8); g.rotate((s.pierce ? Math.PI / 2 : b.rot - va)); g.drawImage(im, -im.width * z / 2, -im.height * z / 2, im.width * z, im.height * z); g.restore(); if (s.dots && s.dots.length) s.dots.forEach((c, i) => { const a = B.t * 7 + i * TAU / s.dots.length, R2 = s.r * 1.25 * T; shDraw('fx_clay_spark',0,c,X(b.x)+Math.cos(a)*R2,Y(y)+Math.sin(a)*R2,T*.20,.5,.5,a,.9); }); /* 3つめ・4つめの属性は、まわりを回る点 */ }
  satColorDraw();
  for(const b of B.eb)if(b.orb&&!b.dead){const k=b.sp-b.t,i=k<.4?4+(k<.2?1:0):Math.floor(B.t*12)%4;glow('#b04aff',b.x,b.y-LIFT*.6,b.r*3,.7);shDraw('fx_forbid_orb_sheet',i,'#c070ff',X(b.x),Y(b.y-LIFT*.6),b.r*2.6*T);}

  if(!hole||hole.fade<.5)amb('over'); rainbowFlashDraw(); for (const f of B.fx) {if(hole&&f.k==='ring'&&f.col==='#7a40c0'&&f.r===4&&B.bombs.some(b=>b.type==='hole'&&b.x===f.x&&b.y===f.y))continue;part(f);} g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const t of B.txt){ if(t.payoffHidden||t.d===0)continue; // 数字は跳ねて出る。大きいダメージほど大きく、赤く
    if (t.w && !t.ch) continue; /* 2026-12-26 春さんの決め: 説明の言葉は出さない（ソウル系のように見た目で伝える）。スキルの名前の詠唱だけ出す */
    const k = t.t / .75, pw = t.d ? clamp(Math.log2(Math.max(1, t.d / 7)) / 4.2, 0, 1) : 0, x = t.x + (t.vx || 0) * t.t, y = t.y - (t.vx === undefined ? k * .7 : t.t * 3.4 - t.t * t.t * 4.6), z = t.t < .07 ? .4 + t.t / .07 : Math.max(1, 1.4 - (t.t - .07) * 4), s = (t.me || t.w ? .62 : (t.s ? .36 : .5) + pw * .4 + (t.c ? .2 : 0) + Math.min(.12, ((t.n || 1) - 1) * .03)) * (set.soft ? Math.min(1, z) * .85 : z); g.globalAlpha = 1 - k * k * k;
    if (t.c || pw > .72) { const im = IMG.ui_hit, w = T * s * 3; g.drawImage(im, X(x) - w / 2, Y(y) - w * .31, w, w * im.height / im.width); }
    { const zz = set.soft ? Math.min(1, z) * .85 : z, b0 = Math.max(.2, Math.round(s / zz * 20) / 20), px = Math.round(T * b0); g.save(); g.translate(X(x), Y(y)); g.scale(s / b0, s / b0); sprAt(String(t.v), px, t.col ? t.col : t.me ? '#ff6a5a' : t.w ? '#ffe27a' : t.c ? '#c8321e' : t.g ? '#b8c8d8' : pw > .6 ? '#ff9a3a' : pw > .34 ? '#ffe27a' : '#fff', T * (.1 + b0 * .09), 0, 0, 'center', t.c ? '#fff4dc' : '#2b1a12'); g.restore(); } } g.globalAlpha = 1;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  { const lo = B.state === 'play' ? 1 - B.hp / B.P.maxHp : 0; if (lo > .6) { const k = Math.min(1, (lo - .6) / .32), hb = Math.max(0, Math.sin(B.t * (4.5 + 5.5 * k))) ** 2; const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (.36 - .14 * k), W / 2, H / 2, Math.max(W, H) * .62); v.addColorStop(0, 'rgba(210,0,30,0)'); v.addColorStop(.55, `rgba(200,0,30,${(.06 + .12 * k) * (set.soft ? .6 : 1)})`); v.addColorStop(1, `rgba(190,0,25,${((set.soft ? .35 : .5) + .3 * k) * (.7 + .3 * hb)})`); g.fillStyle = v; g.fillRect(0, 0, W, H); } } /* 体力が減ると、画面のふちが赤く脈うつ（少ないほど速く濃く） */
  if (B.P.night && B.state === 'play') { const v = g.createRadialGradient(X(B.p.x), Y(B.p.y), T * 1.7, X(B.p.x), Y(B.p.y), T * 4.2); v.addColorStop(0, 'rgba(6,4,16,0)'); v.addColorStop(1, 'rgba(6,4,16,.9)'); g.fillStyle = v; g.fillRect(0, 0, W, H); } /* 長い夜: 遠くが暗い */
  if (B.L.pulse && !set.soft){ const k = .5 + .5 * Math.sin(B.t * 1.7), c = B.L.pulse === 'chaos' ? `hsla(${(B.t * 50) % 360},90%,45%,` : B.L.pulse === 'shine' ? 'rgba(255,244,200,' : 'rgba(120,0,10,', v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .32, W / 2, H / 2, Math.max(W, H) * .7); v.addColorStop(0, c + '0)'); v.addColorStop(1, c + (.12 + .1 * k) + ')'); g.fillStyle = v; g.fillRect(0, 0, W, H); } // 3層: 画面のふちが脈打つ
  if (B.ouch !== undefined && B.t - B.ouch < .45){ const k = 1 - (B.t - B.ouch) / .45, v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72); v.addColorStop(0, 'rgba(255,40,30,0)'); v.addColorStop(1, `rgba(255,40,30,${(set.soft ? .3 : .55) * k * k})`); g.fillStyle = v; g.fillRect(0, 0, W, H); } // 当たったら画面のふちが赤く光る
  { const n = B.cb, e = B.cbEnd && B.t - B.cbEnd.t < .5 ? B.cbEnd : null; if (n >= 3 || e) { const v = n >= 3 ? n : e.n, k = n >= 3 ? 0 : (B.t - e.t) / .5, pop = n >= 3 && !set.soft ? Math.max(0, .14 - (B.t - B.cbShow)) * 3.5 : 0, z = (1 + Math.min(.7, v / 70) + pop) * (set.soft ? .85 : 1), bg = B.cbBig && B.t - B.cbBig.t < [ .72,.84,1.02,1.18,1.36 ][B.cbBig.stage] ? 1-(B.t-B.cbBig.t)/[.72,.84,1.02,1.18,1.36][B.cbBig.stage] : 0, cx = B.owIsland?W/2:OX + CO * T / 2, cy = B.owIsland?B.owIsland.viewTop+T*1.8:OY + T * 1.8;
    g.save(); g.globalAlpha = 1 - k; g.translate(cx, cy - k * T * .6); g.scale(z, z); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (bg) { g.save(); g.globalAlpha = bg; g.scale(1 + (set.soft?0:(1-bg)*.35), 1 + (set.soft?0:(1-bg)*.35)); {const i=B.cbBig.stage,im=IMG.fx_clay_spark,age=B.t-B.cbBig.t;if(im&&!set.soft)for(let j=0;j<=i;j++){const u=clamp((age-j*.045)/.24,0,1);if(u<=0)continue;const w=T*(.23+i*.035)*Math.sin(u*Math.PI*.8+.2),x=(j-i/2)*T*.42,y=-T*(1.17+u*.3);g.save();g.globalAlpha=bg*.65;g.drawImage(im,x-w/2,y-w/2,w,w*im.height/im.width);g.restore();}} sprAt(CB_LABEL[B.cbBig.stage], Math.round(T * .5), CB_COL[B.cbBig.stage], T * .14, 0, -T * .72); g.restore(); }
    sprAt(String(v), Math.round(T * 1.05), cbCol(v), T * .2, v>=1000?-T*.58:-T*.7, 0); sprAt('HIT', Math.round(T * .5), '#fff', T * .14, v>=1000?T*.90:T*.05, T * .12, 'left'); if (n >= 100 && !bg) sprAt(['覚醒 I','覚醒 II','覚醒 III','覚醒 IV','覚醒 MAX'][cbStage(n)], Math.round(T*.3), cbCol(n), T*.09, 0, -T*.95); if (n >= 3) sprAt('威力 ×' + (1 + Math.min(n, 40) * .01).toFixed(2), Math.round(T * .32), '#ffe27a', T * .1, 0, T * .68, 'center', '#2b1a12', 'system-ui,sans-serif'); { const dd = n >= 3 ? Math.round(B.recordCombo?.damage || 0) : e && e.d; if (dd >= 30) sprAt('合計 ' + dd.toLocaleString(), Math.round(T * (n >= 3 ? .42 : .55)), dd >= 1000 ? '#ff9a3a' : '#fff', T * .12, 0, T * (n >= 3 ? 1.12 : 1.05)); } g.restore(); } }
  if (B.state==='play' && limitOn()) { sprAt('限界突破 '+Math.ceil(B.limitUntil-B.t)+'秒', Math.round(T*.42), '#ffacdc', T*.12, X(B.p.x), Y(B.p.y-1.5)); }
  if (B.glare){ const q = B.glare, k = 1 - q.t / q.l; g.globalAlpha = q.a * k * k; g.fillStyle = q.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  g.save();g.translate(sx,sy);
  payoffDraw();
  // 味方の技・砂煙・暗い世界の効果に埋もれないよう、通常敵弾だけを
  // 波の予告と同じ前景層に載せる。座標・判定・移動・ダメージは変更しない。
  for(const b of B.eb)if(!b.orb&&!b.dead)ebul(b);
  waveDraw();frostFissureDraw();g.restore();towerFractureDraw(); /* 味方の光・地形・画面効果にも埋もれない最前面の波 */
  if(B.state==='phaseChange'&&B.phaseChange?.exile)exileRebirthDraw(B.phaseChange);
  else if(B.state==='phaseChange'&&B.phaseChange?.mirror)mirrorChangeDraw(B.phaseChange);
  else if(B.state==='phaseChange'&&B.phaseChange?.night)nightAwakeningDraw(B.phaseChange);
  else if(B.state==='phaseChange'&&B.phaseChange){
    const q=B.phaseChange,k=clamp(q.t/1.7,0,1),cx=W/2,cy=H*.42;g.save();g.globalAlpha=.72;g.fillStyle='#140c20';g.fillRect(0,0,W,H);
    const im=IMG[k<.48?q.img:B.phase2Def.img];if(im){const h=Math.min(H*.37,W*.65,W*.84*im.height/im.width),w=h*im.width/im.height;g.globalAlpha=Math.max(.15,Math.abs(k-.48)*2);g.drawImage(im,cx-w/2,cy-h/2,w,h);}
    g.globalAlpha=1;sprAt('第二形態',Math.round(Math.min(W*.065,34)),'#fff0c8',3,cx,cy+Math.min(H*.22,W*.39));g.restore();
  }
  if(B.state==='intro'&&B.mirrorTrial?.opening)mirrorOpeningDraw(B.mirrorTrial.opening);
  else if((B.state==='intro'||B.state==='rareIntro')&&rareIntroId())rareEntryDraw();
  else if (B.title && (B.state === 'intro' || (B.state === 'play' && B.st < .25&&!rareIntroId()))) cutin();
  if (B.rare) rareDrawOver();
  rareDeathDraw();towerHandDraw();
  pinchDraw();
  if (B.chants && B.chants.length) chantDraw();
  if (B.spc && B.state === 'play' && B.t - B.spc.t < 1.6) spBanner();
  if (B.brkT !== undefined && B.t - B.brkT < 1) { const k = B.t - B.brkT; g.save(); g.globalAlpha = Math.min(1, (1 - k) * 3); g.translate(W / 2, H * .42); const z = 1 + Math.max(0, .2 - k) * 4; g.scale(z, z); /* ブレイクの文字は出さない（光と揺れで伝える） */ g.restore(); }
  if(mv&&mv.drag&&B.state==='play'){
    shDraw('fx_orbit_trail',0,null,mv.sx,mv.sy,76/.88,.5,.5,0,.45);
    const dx=mv.x-mv.sx,dy=mv.y-mv.sy,d=hyp(dx,dy)||1,k=Math.min(1,38/d);
    shDraw('fx_pebble',0,'#f5e3bd',mv.sx+dx*k,mv.sy+dy*k,28,.5,.5,0,.72);
  }
  if(aimPt&&B.t-aimPt.t0<.35){const k=(B.t-aimPt.t0)/.35;shDraw('fx_target_marker',0,'#ffe27a',aimPt.x,aimPt.y,2*(10+k*18)/.88,.5,.5,0,1-k);}

}
function glint(x, y){ // 鏡の面を光がすべる。玉がはね返った鏡は強く光る
  const hit = B.gl[x + ',' + y], k = hit === undefined ? 1 : (B.t - hit) / .3; if (k < 1) glow('#ffffff', x + .5, y + .4, .85, (1 - k) * .9);
  const q = (B.t * .42 + (C.hash(x, y) % 100) / 28) % 3.6; if (q > 1) return; const a = X(x + .22), b = Y(y - .2), w = .56 * T, h = .86 * T, c = a + (q * 1.5 - .3) * w; g.save(); g.beginPath(); g.rect(a, b, w, h); g.clip(); g.globalAlpha = .55; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c, b); g.lineTo(c + w * .2, b); g.lineTo(c - w * .15, b + h); g.lineTo(c - w * .35, b + h); g.fill(); g.restore();
}
// 光の魔法陣（床にねかせた円）。x,y,r は画面の座標
function sigil(x,y,r,t,a=1,flat=.36){
  // 登場演出の魔法陣自体は当たり判定ではない。粘土の刻印・埃の絵で地面に描く。
  const im=IMG.fx_warn_sheet;if(!im)return;
  const w=2*r/.78,hh=2*r*flat/.78;
  shDraw('fx_warn_sheet',set.soft?3:Math.floor(t*3)%6,'#d4ecff',x,y,w,.5,.5,0,a*.72,hh/(w*im.height/(im.width/SH.fx_warn_sheet)));
  const aura=IMG.fx_aura_sheet;if(aura)shDraw('fx_aura_sheet',set.soft?3:Math.floor(t*6)%8,'#ffdf9a',x,y,w*.79,.5,.5,0,a*.35,hh*.79/(w*.79*aura.height/(aura.width/SH.fx_aura_sheet)));
}

function abyssCutin(){
  const t=B.st,out=B.state==='play'?clamp(1-t/.25,0,1):1,u=Math.min(W,620),cy=H*.46,ih=Math.min(H*.24,220),z=clamp(t*7,0,1);
  g.save();g.globalAlpha=out*z*(set.soft?.5:.73);g.fillStyle='#11091b';g.fillRect(0,0,W,H);g.globalAlpha=out*z;
  const grad=g.createLinearGradient(0,0,W,0);grad.addColorStop(0,'#30174d');grad.addColorStop(.5,'#8250aa');grad.addColorStop(1,'#30174d');g.fillStyle=grad;g.fillRect(0,cy-ih*.72,W,ih*1.44);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.font=`900 ${Math.min(24,u*.062)}px ${JP_F}`;g.strokeStyle='#200b35';g.lineWidth=4;g.fillStyle='#fff1dc';g.strokeText(B.title,W/2,cy-ih*.84);g.fillText(B.title,W/2,cy-ih*.84);
  for(let i=0;i<2;i++){const im=IMG[B.waves[0][i].img],x=W/2+(i?1:-1)*u*.24;if(im?.width){const w=Math.min(u*.40,ih*im.width/im.height),h=w*im.height/im.width;g.drawImage(im,x-w/2,cy+ih*.28-h,w,h);}const name=B.abyssPair[i].name,sz=Math.min(u*.039,u*.39/Math.max(1,name.length));g.font=`900 ${sz}px ${JP_F}`;g.lineWidth=3;g.strokeText(name,x,cy+ih*.48);g.fillText(name,x,cy+ih*.48);}
  g.restore();
}
// Unique clay entrance compositions. Presentation clock only: no damage, hitboxes,
// spawn advancement, flashes, combat RNG, or movement while the card is present.
// Staged actors are drawn at real arena coordinates, using existing map,
// camera, walls and player. All props are visual-only until entry handoff.
// Anatomical pupil centres measured on the original unmirrored clay WebPs.
// This includes every actual walking / card-drawing inbetween; no detached
// eye asset or unrelated face crop is used. Coordinates are normalized at
// render time so the same source pixels and transform appear before/after reveal.
const STORY_ENTRY_EYES={
  rare_story_walk:[467,439,367.8,144.5,395.2,149.1],
  rare_story_inbetween_stride_a:[445,445,359.0,136.2,382.3,139.5],
  rare_story_inbetween_stride_b:[464,446,356.4,136.2,381.0,140.0],
  rare_story_inbetween_reach:[452,474,338.6,144.3,363.2,148.0],
  rare_story_draw:[451,477,306.0,135.0,331.8,141.8],
  rare_story_inbetween_raise:[507,473,338.5,136.3,359.8,137.6],
  rare_story_play:[497,482,304.2,127.7,328.8,129.7],
  el_l3_storykeeper:[440,415,254.0,112.2,274.0,113.5]
};
// Old tight crops included the card hand at different widths, making the
// head jump left/right although the feet were at the same world centre.
// Follow one continuous head track through all poses, ending at the exact
// ordinary actor anchor. Small crop correction moves the sprite, not its
// collision position; at the final pose there is zero correction.
function storyEntryHead(k,h){
 const track=[[0,-.791,-1.310],[.43,-.791,-1.310],[.55,-.667,-1.411],[.65,-.501,-1.472],[.755,-.533,-1.535],[.875,-.375,-1.593],[.98,-.292,-1.665],[1,-.292,-1.665]];
 let i=0;while(i<track.length-2&&k>track[i+1][0])i++;
 const a=track[i],b=track[i+1],t=clamp((k-a[0])/(b[0]-a[0]),0,1),u=t*t*(3-2*t),s=h/2.75;
 return [(a[1]+(b[1]-a[1])*u)*s,(a[2]+(b[2]-a[2])*u)*s];
}
function storyEntryGeometry(name,im,k,h,height,xx,yy){
 const e=STORY_ENTRY_EYES[name],z=height/im.height,px=[e[2]/e[0]*im.width,e[4]/e[0]*im.width],py=[e[3]/e[1]*im.height,e[5]/e[1]*im.height];
 const cx=(px[0]+px[1])/2,cy=(py[0]+py[1])/2,dx=(im.width/2-cx)*z,dy=.34+(cy-im.height)*z;
 // Final frame must be exactly the existing actor placement. Use the
 // authored anchor itself, not a rounded table measurement at the handoff.
 const [ax,ay]=k>=.98?[dx,dy]:storyEntryHead(k,h);
 return {x:xx+ax-dx,y:yy+ay-dy,z,w:im.width*z,px,py};
}
function storyEntryPupils(name,im,q,height,alpha,vis){
 if(alpha<=0||vis>=1)return;
 // Mask only the pupils from THIS sprite; they use the very same mirrored
 // transform as rider() below. The body fades over those exact pixels.
 // The tiny soft amber falloff makes anatomically small eyes visible in
 // darkness without adding a second pair or any independent moving prop.
 for(let i=0;i<2;i++){
   const ex=q.x+(im.width/2-q.px[i])*q.z,ey=q.y+.34+(q.py[i]-im.height)*q.z;
   glow('#f4a248',ex,ey,.105,alpha*(1-vis)*.62);
 }
 g.save();g.globalAlpha=alpha;g.translate(X(q.x),Y(q.y+.34));g.scale(-1,1);
 for(let i=0;i<2;i++){
   const px=q.px[i],py=q.py[i],rx=(i?6:7)*im.width/STORY_ENTRY_EYES[name][0],ry=5.8*im.height/STORY_ENTRY_EYES[name][1],lx=(px-im.width/2)*q.z*T,ly=(py-im.height)*q.z*T;
   g.save();g.beginPath();g.ellipse(lx,ly,rx*q.z*T,ry*q.z*T,0,0,TAU);g.clip();
   g.drawImage(im,px-rx,py-ry,rx*2,ry*2,lx-rx*q.z*T,ly-ry*q.z*T,rx*2*q.z*T,ry*2*q.z*T);
   g.restore();
 }
 g.restore();
}
function rareEntryDraw(){
  const q=B.rareEntry,id=q?.id;
  if(!q)return;
  const p=clamp(B.st/rareEntryAnimT(),0,1),k=set.soft?1:p,h=id==='wanderer'?2.9:B.rareBoss?2.75:2.15;
  const x=q.x,y=q.y,cx=X(x),cy=Y(y),u=T;
  const ease=(a,b)=>{const t=clamp((k-a)/(b-a),0,1);return t*t*(3-2*t);};
  const art=(name,xx,yy,height,alpha=1,rot=0,up=0)=>{
    const im=IMG[name];if(!im?.width||!im.height||alpha<=0)return;
    rider(im,xx,yy,height,1,rot,p>=1&&name===q.img?Math.max(0,B.st-rareEntryAnimT()):0,{a:clamp(alpha,0,1),up});
  };
  const prop=(name,xx,yy,height,a=1,r=0)=>art(name,xx,yy,height,a,r);
  const body=(name,z,alpha=1,up=0,lean=0)=>{if(alpha>.04)shadow(x,y+.25,.7,alpha*.3);art(name,x,y,z,alpha,lean,up);};
  const reveal=ease(.18,.58),end=ease(.57,.84);
  if(id==='maskbook'){
    body(k<.45?q.img+'_body':k<.85?q.img+'_cast':q.img+'_body',h,reveal);
    for(let i=0;i<5;i++){
      const a=ease(.08+i*.06,.42+i*.07);
      shDraw('fx_page_sheet',Math.min(5,Math.floor(k*6)),null,cx+(i-2)*T*.48,cy-T*1.65+(1-a)*T*.9,T*.53,.5,.5,(i-2)*.2,a*.8*(1-end));
    }
    shDraw('el_rare_maskbook_book_sheet',Math.min(5,Math.floor(k*6)),null,cx+T*.62,cy-T*.8,T*.65,.5,.5,0,reveal);
  }else if(id==='eyemage'){
    body(k<.54?q.img+'_body':k<.86?q.img+'_big':q.img+'_body',h,reveal);
    for(let i=0;i<4;i++){
      const a=ease(.06+i*.13,.25+i*.13),ex=cx+(i%2?1:-1)*T*(1.3-.35*end),ey=cy-T*(i<2?1.7:.6);
      shDraw('el_rare_eyemage_eye_sheet',a>.8?2:0,null,ex,ey,T*.68,.5,.5,0,a);
    }
  }else if(id==='wanderer'){
    for(let i=0;i<3;i++)prop('fx_dark',x+(i-1)*.75,y+.24,1.2,ease(i*.1,.5+i*.08)*.42*(1-end));
    body(k<.4?q.img+'_cast':q.img,h,reveal);
  }else if(id==='l3_exile'){
    const lit=ease(.34,.49);
    if(k<.43)body('rare_exile_empty',h*.60,1);
    else if(k<.49)body('rare_exile_inbetween_ember',h*.68);
    else if(k<.56)body('rare_exile_inbetween_lift',h*.73);
    else if(k<.65)body('rare_exile_kneel',h*.81);
    else if(k<.74)body('rare_exile_inbetween_half',h*.87);
    else if(k<.82)body('rare_exile_rise',h*.95);
    else if(k<.92)body('rare_exile_inbetween_stand',h*.97);
    else body(q.img,h);
    if(k<.51){const a=ease(.03,.51);glow('#ef8141',x-2.7*(1-a),y-2.4*(1-a)-.42,.65,.45);
      art('rare_exile_flame',x-2.7*(1-a),y-2.4*(1-a)-.47,.85*(1-.24*lit),1-lit*.8,0);}
  }else if(id==='l3_towerknight'){
    const deck=['omen_twin','omen_blast','omen_focus','omen_recall','omen_parry','omen_rhythm'];
    for(let i=0;i<13;i++){
      const d=clamp((k-.016*i)/.20,0,1),fall=d*d;
      const xx=x+((i*7%13)-6)*.32,yy=y+.55+(i%3)*.24-(1-fall)*7.5;
      prop(deck[i%deck.length],xx,yy,.56+i%3*.06,ease(.016*i,.016*i+.045)*(1-ease(.87,.99)*.88),(i%2?1:-1)*(1.4*(1-d)+.5));
    }
    if(k<.40){} // only falling cards; the knight is not visible yet
    else if(k<.61){
      const drop=clamp((k-.40)/.21,0,1),pose=drop<.43?'rare_knight_fall':drop<.80?'rare_knight_inbetween_0':'rare_knight_inbetween_1';
      body(pose,h*1.03,ease(.40,.44),7.5*(1-drop*drop));
    }
    else if(k<.66)body('rare_knight_impact',h*.79);
    else if(k<.74)body('rare_knight_inbetween_2',h*1.04);
    else if(k<.79)body('rare_knight_rise',h*.88);
    else if(k<.85)body('rare_knight_inbetween_3',h*1.04);
    else if(k<.93)body('rare_knight_inbetween_4',h*1.04);
    else body(q.img,h);
    const impact=ease(.605,.64)*(1-ease(.66,.74));
    for(let i=0;i<3;i++)shDraw('fx_boom_sheet',Math.floor(ease(.61,.74)*6),null,cx+(i-1)*T*.65,cy+T*.24,T*.8,.5,.5,0,impact);
  }else if(id==='l3_nighthunter'){
    const dark=ease(.31,.48),burst=ease(.62,.76),enter=ease(.82,.95);
    // Every figure stands on a distinct walkable tile. At rupture each
    // figure vanishes in situ, with only little pieces of its own clay art.
    for(let i=0;i<q.crowd.length;i++){
      const m=q.crowd[i],lag=(C.hash(i,'crowd')%100)*.0022,a=ease(lag,lag+.065);
      if(a<=0)continue;
      if(k<.62){shadow(m.x,m.y+.24,.26,.25*a);art(m.img,m.x,m.y,1.65,a);}
      else if(burst<1&&!set.soft)rareClayRupture(m,burst);
    }
    g.save();g.globalAlpha=dark*.62*(1-enter*.67)*(1-burst*.68);g.fillStyle='#080a22';g.fillRect(X(0),Y(0),CO*T,RO*T);g.restore();
    if(k>=.79){
      const i=k<.835?0:k<.88?1:k<.925?2:k<.97?3:4;
      body(i===4?q.img:'rare_night_inbetween_'+i,h,ease(.79,.83),0);
    }
  }else if(id==='l3_storykeeper'){
    const near=ease(.02,.43),from=q.approach||[x,Math.max(1.5,y-3)],xx=from[0]+(x-from[0])*near,yy=from[1]+(y-from[1])*near,vis=ease(.30,.52);
    // The eyes are actual anatomical pixels of the frame that will be
    // revealed. Frame-to-frame crop differences follow a continuous head
    // anchor; there is no separate eye object sliding onto the face.
    g.save();g.globalAlpha=(1-ease(.45,.68))*.56;g.fillStyle='#12100d';g.fillRect(X(0),Y(0),CO*T,RO*T);g.restore();
    let name,height;
    if(k<.50){const step=Math.floor(B.st*5)%3;name=['rare_story_walk','rare_story_inbetween_stride_a','rare_story_inbetween_stride_b'][step];height=h*.88;}
    else if(k<.60){name='rare_story_inbetween_reach';height=h*.92;}
    else if(k<.70){name='rare_story_draw';height=h*.93;}
    else if(k<.81){name='rare_story_inbetween_raise';height=h*.96;}
    else if(k<.94){name='rare_story_play';height=h*.96;}
    else{name=q.img;height=h;}
    const im=IMG[name];
    if(im?.width&&STORY_ENTRY_EYES[name]){
      const pose=storyEntryGeometry(name,im,k,h,height,xx,yy);
      if(vis>.04)shadow(pose.x,pose.y+.25,.7,vis*.3);
      storyEntryPupils(name,im,pose,height,ease(.02,.18),vis);
      art(name,pose.x,pose.y,height,vis);
    }
    for(let i=0;i<2;i++)prop('item_candle',x+(i?1:-1)*1.25,y+.25,.65,ease(.40,.60)*(1-ease(.90,1)));
    if(k>.68&&k<.98)for(const [i,b] of STORY_BEASTS.entries())prop('rare_card_'+b,x+(i-1.5)*.70,y+.55,.65,ease(.68+i*.035,.77+i*.035),.10*(i-1.5));
  }else body(q.img,h);
  // Name above the in-world enemy, never a separate backdrop.
  if(end>0){
    const ns=battleNameScript(B.title),font=ns.system==='outer'?'OutsideScript':ns.system==='mirror'?'MirrorNevra':ns.system==='nevra'?'Nevra':JP_F;
    g.save();g.globalAlpha=end;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    let fs=Math.min(T*.56,22);g.font=(ns.system?'400 ':'900 ')+fs+'px '+font;fs*=Math.min(1,(W-20)/Math.max(1,g.measureText(ns.glyph).width));g.font=(ns.system?'400 ':'900 ')+fs+'px '+font;g.lineWidth=3;g.strokeStyle='#291b23';g.fillStyle='#fff3df';
    g.strokeText(ns.glyph,clamp(cx,W*.28,W*.72),cy-T*(h+.1));g.fillText(ns.glyph,clamp(cx,W*.28,W*.72),cy-T*(h+.1));g.restore();
  }
}
function rareClayRupture(m,k){
  const im=IMG[m.img];if(!im||k>=1)return;
  // Cut out tiny irregular portions of the actual alpha-masked sprite;
  // these are material fragments, not entire flying copies of the enemy.
  for(let j=0;j<5;j++){
    const seed=C.hash(m.x,m.y,j),a=seed/4294967296*TAU,rx=(.16+(seed%51)/100)*im.width,ry=(.19+(seed%49)/100)*im.height;
    const s=Math.min(im.width,im.height)*.27,r=T*(.12+(seed%10)*.012),v=(.45+(seed%7)*.14)*T;
    const dx=X(m.x)+Math.cos(a)*v*k*2.1,dy=Y(m.y-.53)+Math.sin(a)*v*k*1.5-T*Math.sin(k*Math.PI)*.38;
    g.save();g.globalAlpha=(1-k)**.72;g.translate(dx,dy);g.rotate(a+k*2);
    g.beginPath();g.moveTo(-r*.8,-r*.3);g.quadraticCurveTo(-r*.5,-r,r*.13,-r*.73);g.quadraticCurveTo(r*.95,-r*.55,r*.69,r*.28);g.quadraticCurveTo(r*.36,r*.95,-r*.33,r*.6);g.quadraticCurveTo(-r*.95,r*.42,-r*.8,-r*.3);g.closePath();g.clip();
    g.drawImage(im,clamp(rx-s/2,0,im.width-s),clamp(ry-s/2,0,im.height-s),s,s,-r,-r,r*2,r*2);g.restore();
  }
  shDraw('fx_boom_sheet',Math.min(7,Math.floor(k*7)),null,X(m.x),Y(m.y-.45),T*.65,.5,.5,0,(1-k)*.72);
}
function cutin(){ // ボス・エリート登場: 暗くして、姿と名前をドンと出す
  if(B.abyss)return abyssCutin();
  const t = B.st, out = B.state === 'play' ? 1 - t / .25 : 1, boss = B.kind === 'boss', k = B.state === 'play' ? 9 : t, slam = clamp((k - .16) / .16, 0, 1), im = IMG[B.waves[0][0].img], cy = H * .46, bh = Math.min(H * .3, 230), u = Math.min(W, 620), big = boss ? 1 : .82;
  g.save(); g.globalAlpha = out * Math.min(1, k * 7) * (set.soft ? .5 : .72); g.fillStyle = '#080410'; g.fillRect(0, 0, W, H); g.globalAlpha = out * Math.min(1, k * 8); const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, boss ? '#5a0f2a' : '#3a1a5a'); q.addColorStop(.5, boss ? '#b0283a' : '#7a3ab0'); q.addColorStop(1, boss ? '#5a0f2a' : '#3a1a5a'); g.fillStyle = q; const h = bh * big * Math.min(1, k * 8); g.fillRect(0, cy - h / 2, W, h); g.fillStyle = '#ffd86a'; g.fillRect(0, cy - h / 2 - 5, W, 4); g.fillRect(0, cy + h / 2 + 1, W, 4);
  // 大きい横長の姿も、登場後は携帯の画面に全身が入る。中心位置とスライド演出を保ち、縦横比だけは崩さない。
  const cx = W / 2 + u * .27, pad = Math.max(8, Math.min(18, W * .025)), aspect = im.width / im.height;
  const iw = Math.min(bh * big * 1.35 * aspect, Math.max(1, 2 * (Math.min(cx, W - cx) - pad))), ih = iw / aspect;
  const e = 1 - Math.pow(1 - clamp(k / .26, 0, 1), 3), xx = cx + (1 - e) * W * .7;
  if (B.boss ? B.boss.big.circle : B.waves[0][0].big.circle) sigil(xx, cy + h / 2 - ih * .04, iw * .62, t * 3, out, .3); g.drawImage(im, xx - iw / 2, cy + h / 2 - ih, iw, ih);
  if (slam > 0){ const z = set.soft ? 1 : 2.6 - 1.6 * (1 - Math.pow(1 - slam, 3)), sh = !set.soft && k < .5 ? (.5 - k) * 22 : 0, ns=battleNameScript(B.title),n = ns.glyph,fontFace=ns.system==='outer'?'OutsideScript':ns.system==='mirror'?'MirrorNevra':ns.system==='nevra'?'Nevra':JP_F, x0 = W / 2 - u * .17, nameSpace = Math.max(u * .18, Math.min(u * .56, 2 * (cx - iw / 2 - x0 - pad * .65))), fs = Math.min(u * .092, u * .56 / Math.max(1, n.length)) * z, x = x0 + rnd(-sh, sh), y = cy + bh * .07 + rnd(-sh, sh); g.globalAlpha = out * slam; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#1a0a10'; g.fillStyle = '#fff6e0'; g.font = `${ns.system?400:900} ${fs}px ${fontFace}`; const measured = (g.measureText?.(n)?.width || fs * n.length) + fs * .24, fit = Math.min(1, nameSpace / Math.max(1, measured)), f = fs * fit; if (fit < 1) g.font = `${ns.system?400:900} ${f}px ${fontFace}`; g.lineWidth = f * ((ns.system==='nevra'||ns.system==='mirror')?.13:.24); g.strokeText(n, x, y); g.fillText(n, x, y); g.font = `900 ${u * .045}px system-ui,sans-serif`; g.lineWidth = u * .012; g.fillStyle = '#ffd86a'; const s = B.rareBoss ? '稀少ボス出現' : B.rare ? '異端者' : boss ? 'ボス出現' : 'エリート'; g.strokeText(s, x, cy - bh * .22); g.fillText(s, x, cy - bh * .22); } g.restore();
}
function virusMarkDraw(e){
  const x=X(e.x+e.r*.58),y=Y(e.y-e.h*.58),r=T*.19,im=IMG.b_virus;
  g.save();g.globalAlpha=.96;g.fillStyle='#502938';g.beginPath();g.arc(x,y,r*1.15,0,TAU);g.fill();
  if(im){g.drawImage(im,x-r,y-r,2*r,2*r);}else{g.fillStyle=VIRUS_COL;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
  g.restore();
}
function virusAllyDraw(a){
  const im=IMG[a.img];if(!im)return;
  shadow(a.x,a.y+.24,.37,.38);g.save();g.strokeStyle='#b0f8e6';g.lineWidth=Math.max(1.4,T*.045);g.fillStyle='rgba(46,171,156,.32)';g.beginPath();g.ellipse(X(a.x),Y(a.y+.16),T*.40,T*.22,0,0,TAU);g.fill();g.stroke();g.restore();
  rider(tint(a.img,'rgba(92,217,193,.34)'),a.x,a.y,a.h,a.face,0,a.t,{sq:a.attack>B.t?.08:0,a:.94});
}
function virusAllyBadge(a){
  // 味方マークは敵と重なっても見えるよう、奥行き描画が終わってから重ねる。
  const x=X(a.x),y=Y(a.y+a.r+.32);g.save();g.fillStyle='#153b38';g.beginPath();g.roundRect(x-T*.46,y-T*.14,T*.92,T*.42,5);g.fill();
  g.fillStyle='#9ff4d7';g.beginPath();g.roundRect(x-T*.39,y+T*.17,T*.78*clamp(a.hp/a.max,0,1),T*.065,3);g.fill();
  g.fillStyle='#c8ffeb';g.font='900 '+Math.max(10,Math.round(T*.28))+'px "LittleHexesClay",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ALLY',x,y+.025*T);g.restore();
}

// Pan animation is keyed to the actual strike clock; none of these frames
// schedules hits or changes a windup/roll/recovery duration. Do not crossfade
// separate puppets (that would create doubled limbs or a ghost weapon).
function exilePanchakuArt(a,t){
 if(!a)return null;
 const times=a.panTimes||(a.k==='exile_pan'?[.25,.50,.75]:null);if(!times?.length)return null;
 // The original authored roll/dash is preserved. The first anticipation
 // starts immediately once the rolling actor has reached its locked point.
 if(t<0){return a.k==='exile_pan'?'rare_exile_pan_frame_0':null;}
 if(!a.dash||a.dash.used<a.dash.duration)return null;
 if(a.finish?.length&&t>=a.finish[0].at-.30)return null;
 const last=times.length-1;
 if(t>times[last]+.13)return 'rare_exile_pan_frame_7'; // transfer/recovery until the next weapon is drawn
 let i=0;while(i<last&&t>=(times[i]+times[i+1])*.5)i++;
 const delta=t-times[i],odd=i%2;
 // Eight actual sculpts: ready, accelerate, impact, transfer, opposite
 // accelerate, opposite impact, follow-through, return. Alternating impact
 // frames stay aligned with each real 3/4/5-hit sequence even at .19s cadence.
 let frame;if(!odd)frame=delta<-.067?0:delta<-.006?1:delta<.033?2:3;
 else frame=delta<-.067?3:delta<-.006?4:delta<.033?5:delta<.082?6:7;
 return 'rare_exile_pan_frame_'+frame;
}
function exileRollArt(a,t){const q=a?.dash;if(!q?.roll||t<0)return null;const d=q.duration||.10,elapsed=t-(a.dashAt||0);if(elapsed<0||elapsed>d+.06)return null;const n=elapsed<d?Math.min(2,Math.floor(elapsed/d*3)):3,key='rare_exile_roll_phase_'+n;return IMG[key]?.width?key:'rare_exile_roll';}
function exileFacingAngle(e){const a=e.act;if(a?.retreat&&!a.retreat.done)return a.retreat.an;return a?.dash&&a.dash.used<a.dash.duration&&Number.isFinite(a.moveAngle)?a.moveAngle:Number.isFinite(a?.panAngle)?a.panAngle:Number.isFinite(a?.a)?a.a:toP(e);}
function exileFacingAsset(e,asset){const an=exileFacingAngle(e),d=Math.abs(Math.sin(an))>Math.abs(Math.cos(an))*1.08?(Math.sin(an)>0?'front':'back'):null;if(!d)return asset;if(asset==='rare_exile_motion_guard'){const key='rare_exile_motion_guard_'+d+'_idle';if(IMG[key]?.width)return key;}const m=asset?.match(/^rare_exile_pan_frame_(\d)$/);if(m){const frame=Number(m[1]),key='rare_exile_pan_'+d+'_'+frame;if(IMG[key]?.width)return key;}const type=({rare_exile_greatlift:'great',rare_exile_greatslam:'great',rare_exile_lance:'lance',rare_exile_scythe:'scythe',rare_exile_flint:'flint',rare_exile_motion_flint_wind:'flint',rare_exile_club:'club',rare_exile_cursed:'cursed'}[asset]);if(type){const key='rare_exile_'+type+'_'+d+'_strike';if(IMG[key]?.width)return key;}return asset;}
function exileFacingSign(e,asset){return /_(front|back)_/.test(asset)?-1:Math.cos(exileFacingAngle(e))<0?1:-1;}
function rareCombatArt(e,aKey,tAct){
  if(e.big?.id==='l3_towerknight'){
    if(e.hit>0)return 'rare_tower_hurt';
    if(aKey==='tower_slash'||aKey==='tower_slam')return tAct<0?'rare_tower_windup':tAct<TOWER_DASH?'rare_tower_charge':!e.act?.struck?'rare_tower_windup':'rare_tower_slash';
    if(aKey==='tower_offering'){const t=tAct-(e.act?.dash?.at||0);return tAct<0||t<0?'rare_tower_windup':t<TOWER_DASH?'rare_tower_charge':t<TOWER_STRIKE?'rare_tower_windup':t<.46?'rare_tower_slash':'rare_tower_windup';}
    if(aKey==='slam')return tAct<0?'rare_tower_windup':'rare_tower_slash';
    if(aKey==='tower_block')return 'rare_tower_card';
    if(aKey==='tower_whirl')return tAct<0?'rare_tower_windup':tAct<TOWER_DASH?'rare_tower_charge':'rare_tower_sweep';
    if(aKey==='sp_demon')return tAct<0?'rare_tower_transform':tAct%.38>.22?'rare_tower_card':'rare_tower_sweep';
    if(!aKey&&Math.floor(e.t*5)%2===1)return 'rare_tower_charge';
  }
  if(e.big?.id==='l3_exile'){
    if(e.act?.retreat)return e.act.retreat.done?'rare_exile_motion_guard':'rare_exile_motion_sprint';
    const rollArt=exileRollArt(e.act,tAct);if(rollArt)return rollArt;
    const pan=exilePanchakuArt(e.act,tAct);if(pan&&IMG[pan])return pan;
    if(e.act?.pose)return e.act.pose;
    if(e.hit>0)return 'rare_exile_motion_hurt';
    if(aKey==='exile_parry'&&tAct<0)return 'rare_exile_motion_guard';
    if(aKey==='exile_roll'&&tAct<0)return 'rare_exile_motion_crouch';
    if(aKey==='exile_roll'&&tAct>=0&&tAct<(e.act?.dashDur||.1))return 'rare_exile_roll';
    if(aKey&&tAct>=0&&e.act?.dash&&e.act.dash.used<e.act.dash.duration&&!['exile_roll','exile_turret'].includes(aKey))return 'rare_exile_motion_sprint';
    if(aKey==='exile_pan'&&!(e.act?.strikes))return 'rare_exile_motion_panchaku_wind';
    if(aKey==='exile_flint'&&!(e.act?.strikes))return 'rare_exile_motion_flint_wind';
    if(aKey==='exile_greatsword'&&!(e.act?.strikes))return 'rare_exile_greatlift';
    if(aKey&&tAct>=0&&tAct<(e.act?.dashDur||.30)&&!['exile_roll','exile_turret','clones','sp_rebirth'].includes(aKey))return 'rare_exile_motion_sprint';
    // A resting actor never alternates sprint and idle just because the clock ticks.
    if(!aKey)return 'rare_exile_motion_guard';
  }
  if(e.big?.id==='l3_storykeeper'){
    if(e.hit>0)return 'rare_story_motion_hurt';
    if(aKey==='cabin_angler')return tAct<0?'rare_story_motion_aim':'rare_story_motion_snap';
    if(aKey==='cabin_prospector'||aKey==='cabin_trapper')return tAct<0?'rare_story_motion_scale':'rare_story_motion_cast';
    if(aKey==='cabin_capture')return tAct<0?'rare_story_motion_aim':'rare_story_motion_snap';
    if(aKey==='cabin_beasts')return 'rare_story_motion_cast';
    if(aKey==='cabin_scale')return 'rare_story_motion_scale';
    if(aKey==='sp_moontrial')return 'rare_story_motion_moon';
    if(!aKey&&Math.floor(e.t*4)%2===1)return 'rare_story_motion_step';
  }
  if(e.big?.id==='l3_nighthunter'){
    if(e.hit>0)return 'rare_night_hurt';
    if(aKey==='night_scythe'||aKey==='sp_endless')return tAct<0?'rare_night_scythe_wind':'rare_night_scythe_swing';
    if(aKey==='night_whip')return 'rare_night_whip';
    if(aKey==='night_cross'||aKey==='night_wand'||aKey==='night_axe')return 'rare_night_cross';
    if(aKey==='night_rain')return 'rare_night_water';
    if(!aKey&&Math.floor(e.t*3)%2===1)return 'rare_night_hover';
  }
  return null;
}
function rareDeathDraw(){
 const q=B.rareDeath;if(!q)return;const age=B.t-q.at;if(age>1.1)return;
 const im=IMG[q.img];if(im)rider(im,q.x,q.y,q.h, q.face,0,0,{a:clamp((1.16-age)/.27,0,1)});
}
function actor(a,holeFade=0,holeBomb=null){ if(a.va){virusAllyDraw(a.va);return;} if(a.e&&a.e.eyeOf)return; if (a.e && a.e.under) { const e = a.e; g.fillStyle = 'rgba(60,40,30,.5)'; g.beginPath(); g.ellipse(X(e.x), Y(e.y + .1), T * .5, T * .2, 0, 0, TAU); g.fill(); return; } /* もぐっている */
  if (a.p){ const p = a.p, lose = B.state === 'lose'; if (lose) { const im = IMG[B.hk + '_down']||IMG[B.hk], w = 1.7; g.drawImage(im, X(p.x - w / 2), Y(p.y + .4) - w * T * im.height / im.width, w * T, w * T * im.height / im.width); return; } const runI = B.mv && B.mv.run && B.state === 'play' && (p.mvA || 0) > .15 && !(p.hurt > 0) ? IMG[B.hk + '_run' + (Math.floor(B.anT || 0) % B.mv.run)] : null, im = B.state === 'win' ? IMG[B.hk + '_cheer']||IMG[B.hk] : p.hurt > 0 ? IMG[B.hk + '_hurt']||IMG[B.hk] : runI || IMG[B.hk]; /* 被弾・勝ちが優先。止まっているときは立ち絵 */ if (p.roll) { const k = p.roll.t / p.roll.dur, h = 1.62 * .82, w = h * im.width / im.height; g.save(); g.translate(X(p.x), Y(p.y + .34 - h / 2 - Math.sin(k * Math.PI) * .18)); g.rotate(k * TAU * (p.roll.sp || 1)); g.scale(-p.face, 1); g.drawImage(im, -w / 2 * T, -h / 2 * T, w * T, h * T); g.restore(); return; } rider(im, p.x, p.y, 1.62 * (runI ? B.mv.k || 1 : 1), p.face, B.mv && !B.mv.fly && B.mv.kind !== 'ride' ? p.lean * .4 : p.lean, B.t, {mv: B.mv, sq: p.cast > 0 ? .08 : 0, up: B.state === 'win' ? Math.abs(Math.sin(B.st * 8)) * .25 : 0, a: p.inv > 0 && B.state === 'play' && p.hurt <= 0 ? .6 + .4 * Math.sin(B.t * 22) : 1}); if (p.slow > 0) glow('#a8ecff', p.x, p.y, .7, .5); return; }
  if (a.b){ const b = a.b;if(b===holeBomb&&holeFade>.05)return; const k = b.t, im = IMG[b.item==='barrel'?D.ITEMS.barrel.img:b.type?D.bombImg(b.type):'ic_bomb'] || IMG.ic_bomb, s = .85 + .1 * Math.sin(k * k * 30); artCircle('fx_warn_sheet',Math.floor(k*FPS)%6,'#ffba65',b.x,b.y,b.item==='barrel'?2.3*1.6*(B.P.brad||1):2.3,.75,.78); shadow(b.x, b.y + .2, .35); g.drawImage(im, X(b.x - s / 2), Y(b.y + .3 - s), s * T, s * T * im.height / im.width); return; }
  const e = a.e; if(e.cardBeast&&e.cardShown>B.t){const im=IMG[e.cardBeast==='moon'?'rare_story_moon':'rare_card_'+e.cardBeast],k=clamp(1-(e.cardShown-B.t)/.65,0,1);if(im)rider(im,e.x,e.y,1.1,1,.12*Math.sin(Math.PI*k),0,{a:Math.min(1,k*5),up:.15*Math.sin(Math.PI*k)});return;} if(e.mirrorClone){mirrorCloneDraw(e);return;} if(e.whiteCore){whiteNucleus(e);return;} if (e.eyeOf) { if (e.hit > 0) glow('#ffffff', e.x, e.y - .25, .45, .8); return; } if (!IMG[e.img]) { if (!e.ldg) { e.ldg = 1; load([e.img]).catch(() => {}); } return; } /* 読みこめていない絵は、読みこんでから描く */ const air = e.act && PAT[e.act.k] && PAT[e.act.k].air && e.act.t < e.act.w ? Math.sin(Math.min(1, e.act.t / e.act.w) * Math.PI) * 2.4 : 0, wind = e.wind > 0 || (e.act && e.act.t < e.act.w), pop = Math.min(1, e.born / .2); const aKey=e.act?.k,tAct=e.act?e.act.t-e.act.w:0,exileArt=e.big?.id==='l3_exile'?({exile_roll:'rare_exile_roll',exile_cursed:'rare_exile_cursed',exile_shed:'rare_exile_cursed',exile_dashrush:'rare_exile_cursed',exile_lance:'rare_exile_lance',exile_greatsword:e.act?.strikes?'rare_exile_greatslam':'rare_exile_greatlift',exile_club:'rare_exile_club',exile_scythe:'rare_exile_scythe',exile_pan:'rare_exile_pan',exile_flint:'rare_exile_flint'}[aKey]):null;const foldPhoneArt=e.img==='en_ruins_rupturedeye'&&e.rs?.k==='fuse'&&e.rs.t<=.55?'en_ruins_rupturedeye_snap':null;const combatArt=foldPhoneArt||rareCombatArt(e,aKey,tAct)||exileArt||(e.big?.id==='l3_exile'?'rare_exile_motion_guard':null);const baseAsset=combatArt&&IMG[combatArt]?combatArt:rarePose(e),asset=e.big?.id==='l3_exile'?exileFacingAsset(e,baseAsset):baseAsset; let im = e.mini ? tint(asset, B.co.bul + '88') : e.brute || e.heavy ? tint(asset, 'rgba(60,0,20,.45)') : e.dark ? tint(asset, B.L.aura + '77') : e.boss && B.L.aura && !e.big?.rareBoss ? tint(asset, B.L.wall) : IMG[asset]; if(e.hit>0&&!combatArt)im=white(asset);else if(e.frz>0)im=tint(asset,'rgba(120,200,255,.6)');else if(e.poi>0)im=tint(asset,'rgba(120,220,40,.15)');
  if (!e.dead && (e.open2 > B.t || (e.open > B.t && gh(e, 'armor')))) glow('#fff2a0', e.x, e.y - e.h * .4, e.h * .55, .55 + .25 * Math.sin(B.t * 18)); /* すき: 言葉のかわりに黄色く光る */
  if (!e.dead && (e.thief || e.glut)) glow(e.thief ? '#ffd24a' : '#c07aff', e.x, e.y - e.h * .35, e.h * .45, .5);
  if (e.big && !e.dead && !e.boss && e.gims) glow(e.rage ? '#ff3a2a' : D.GIM[e.gims[e.gims.length > 1 ? Math.floor(B.t / 1.2) % 2 : 0]].col, e.x, e.y - e.h * .35, e.h * .5, e.rage ? .75 : .55); /* コースのエリートのオーラ、怒りの赤 */
  const pulled=holeBomb?.pulled&&holePullHistory.get(holeBomb)?.trails?.some(q=>q.e===e);
 const nearCore=pulled?clamp(1-hyp(e.x-holeBomb.x,e.y-holeBomb.y)/1.8,0,1)*holeFade:0;
 const kb = (e.kk || 0) * (e.big ? .5 : 1) * (set.soft ? .5 : 1); rider(im, e.x + (e.kx || 0) * .26 * kb, e.y + (e.ky || 0) * .16 * kb, e.h * pop * (1 - .07 * kb)*(1-nearCore*(set.soft?.22:.48)), e.big?.id==='l3_exile'?exileFacingSign(e,asset):e.face, (/^rare_exile_pan_(?:frame_|front_|back_)/.test(asset)?0:e.big?.id==='l3_exile'?e.lean*.28:e.lean) + (e.kx || 0) * .34 * kb, e.frz > 0 || /^rare_exile_pan_(?:frame_|front_|back_)/.test(asset)?0:e.t, {sq: (wind ? (/^rare_exile_pan_(?:frame_|front_|back_)/.test(asset)?0:e.big?.id==='l3_exile'?.018:.07) * Math.sin(e.t * 30) : 0) + (e.sq > 0 ? Math.sin((1 - e.sq) * Math.PI * 2.2) * e.sq * (set.soft ? .07 : .16) : 0), up: air + (e.fly ? .45 + Math.sin(e.t * 3) * .12 : 0), a: (e.gone > B.t ? (e.big?.id==='l3_exile'?1:.16) : e.big && e.big.id === 'shade' && !e.act ? .62 : e.ghost ? .5 : 1)*(1-holeFade*.60)*(1-nearCore*.45)});
  if(!e.dead){const marks=[e.orbWaterMark&&IMG.b_water,e.orbBubbleMark&&IMG.b_bubble].filter(Boolean);marks.forEach((mark,i)=>{const w=T*.37,hh=w*mark.height/mark.width;g.save();g.globalAlpha=.92;g.drawImage(mark,X(e.x)+(i-(marks.length-1)/2)*T*.40-w/2,Y(e.y-e.h-.10)-hh,w,hh);g.restore();});}
  if(e.act?.cardImg||e.act?.maskImg){const prop=IMG[e.act.cardImg||e.act.maskImg];if(prop){const w=T*.68,hh=w*prop.height/prop.width;g.save();g.globalAlpha=.98;g.drawImage(prop,X(e.x)-w/2,Y(e.y-e.h-.65)-hh/2,w,hh);g.restore();}}
  if(e.big?.id==='l3_towerknight'&&e.towerBlock>0&&IMG.ar_shield){const im=IMG.ar_shield,w=T*.48;g.drawImage(im,X(e.x)+T*.48,Y(e.y-e.h*.7),w,w*im.height/im.width);}
  if(e.big?.id==='l3_storykeeper'&&storyBlocked(e)){const a=IMG.rare_story_cards;if(a){g.save();g.globalAlpha=.9;g.drawImage(a,X(e.x)-T*.37,Y(e.y-e.h-.26),T*.74,T*.74*a.height/a.width);g.restore();}}
  if (e.big && !e.dead) { gimDraw(e); brkDraw(e); }
  if (e.sks && !e.dead && !(e.bkW > B.t)) e.sks.forEach((k, i) => { const cx = X(e.x) + (i - (e.sks.length - 1) / 2) * T * .3, cy = Y(e.y - e.h - .12); shDraw('fx_pebble',0,SKILLS[k].col,cx,cy,T*.29,.5,.5,(i%3-1)*.17,1); }); /* スキルの印（色の点） */
  if(e.tel&&e.tel.until>B.t&&!e.dead){const t=e.tel;for(const m of t.multi||[0]){const a=t.a+m,len=t.projectile?Math.min(t.len,quakeWall(e.x,e.y,a,t.len)):t.len;shLine('fx_ebeam_sheet',2,t.col,e.x,e.y,e.x+Math.cos(a)*len,e.y+Math.sin(a)*len,.25,t.projectile?.85:.65,.48);}}
  if(e.beam&&e.beam.until>B.t&&!e.beam.q.dead)shLine('fx_beam_sheet',Math.floor(B.t*12)%6,'#78ff96',e.x,e.y-e.h*.5,e.beam.q.x,e.beam.q.y-e.beam.q.h*.5,.18,.7,.92);
  if(e.nr==='aura'&&!e.dead)artCircle('fx_aura_sheet',Math.floor(B.t*12)%8,'#9fd8ff',e.x,e.y,2.6,.55,.89,1.76);
  if (e.burnT > 0 && !e.dead) { const f = IMG.fx_fire, s = .5 + .08 * Math.sin(e.t * 18); g.globalAlpha = .85; g.drawImage(f, X(e.x - s / 2), Y(e.y - .2 - s / 2), s * T, s * T); g.globalAlpha = 1; }
  if (e.wind > 0) { glow(B.co.bul, e.x - e.face * -.5, e.y - .7, .55, .9);
    if(Number.isFinite(e.spaceAim)||Number.isFinite(e.hardAim)||Number.isFinite(e.entryAim))for(const d of (Number.isFinite(e.spaceAim)?SPACE_SPREAD:Number.isFinite(e.entryAim)?entryAngles():[...HARD_FLANK,0])){const a=(e.spaceAim??e.hardAim??e.entryAim)+d;
      // 壁で切れる方向の予告。中央は追尾するため短い光（直線の最終経路ではない）。
      const dx=Math.cos(a),dy=Math.sin(a),cap=d===0?2.1:4.2;let len=.12;
      while(len<cap&&!solid(e.x+dx*len,e.y+dy*len))len+=.12;
      len=Math.max(0,Math.min(cap,len-.12));
      if(len>.12)shLine('fx_ebeam_sheet',2,B.co.bul,e.x,e.y,e.x+dx*len,e.y+dy*len,.19,.85,.48);
    }
  }
  if(virusOn(e))virusMarkDraw(e);
  if (!e.big && (e.hp < e.max||e.cardBeast==='moon')){ const w = e.cardBeast==='moon'?2.4:.95, y = e.y - e.h + .22; clayWorldGauge(X(e.x - w/2),Y(y),w*T,T*.13,e.hp/e.max,e.cardBeast==='moon'?'#e6ca75':e.k==='shot'?'#ffb13a':'#ff6a5a'); }
}
function brkDraw(e){ if (!e.big || e.dead || B.kind === 'battle') return; const w = 1.9 * T, x = X(e.x) - w / 2, y = Y(e.y - e.h - .25);
  if (e.down > B.t) { const k = (e.down - B.t) / 3; clayWorldGauge(x,y,w,6,k,'#ffe27a'); if (Math.sin(B.t * 14) > -.3) sprAt('ダウン！', Math.round(T * .42), '#ffe27a', T * .12, X(e.x), y - T * .38); for (let i = 0; i < 3; i++) { const a = B.t * 5 + i * TAU / 3; sprAt('★', Math.round(T * .34), '#fff3a0', T * .06, X(e.x) + Math.cos(a) * T * .6, Y(e.y - e.h * .95) + Math.sin(a) * T * .2); } return; }
  const k = (e.bg || 0) / (e.bgN || 26); clayWorldGauge(x,y,w,5,k,k>.8&&Math.sin(B.t*18)>0?'#fff':'#ffb03a','rgba(43,26,18,.75)'); }
function gimDraw(e){ // ギミックの見た目
  if(e.apexRage)artCircle('fx_aura_sheet',set.soft?3:Math.floor(B.t*8)%8,'#ff917e',e.x,e.y-e.h*.45,e.h*.60,.65,.89,1.9);
  if(e.apexGate){artCircle('fx_aura_sheet',set.soft?3:Math.floor(B.t*9)%8,'#d6baff',e.x,e.y-e.h*.45,e.h*.72,.85,.89,1.9);artCircle('fx_ring_sheet',3,'#f4c9ff',e.x,e.y-.12,e.h*.63,.8);}
  if(e.bar>B.t) artCircle('fx_aura_sheet',Math.floor(B.t*12)%8,'#bfe8ff',e.x,e.y-e.h*.45,e.h*.58,.75,.89,1.9);
  if(gh(e,'guard')&&e.gd)for(const q of e.gd)if(q.ok&&q.x!==undefined)shDraw('fx_forbid_orb_sheet',Math.floor(B.t*12)%4,'#7fb0ff',X(q.x),Y(q.y-.2),T*1.0);
}
/* 文字は一度だけ絵にして取っておき、拡大・縮小して貼る（毎コマちがう大きさで字を描くと、スマホで字の形の作り直しが重い） */
const SPR = new Map(); let sprT = 0;
// Canvas text cached before webfont loading is regenerated once it is ready.
try { document.fonts?.load('900 24px LittleHexesClay','魔法玉ABC012').then(()=>SPR.clear()).catch(()=>{}); } catch(e) {}
function spr(text, px, fill, lw, ink = '#2b1a12', font = '"LittleHexesClay","M PLUS Rounded 1c","Hiragino Maru Gothic ProN",system-ui,sans-serif'){
  if (sprT !== T) { SPR.clear(); sprT = T; } const k = text + '|' + px + '|' + fill + '|' + lw + '|' + ink + '|' + font; let c = SPR.get(k); if (c) return c;
  const q = DPR * 1.6, m = document.createElement('canvas').getContext('2d'), f = `${font.includes('Nevra')||font.includes('OutsideScript')?400:900} ${px * q}px ${font}`; m.font = f; const w = Math.ceil(m.measureText(text).width + lw * q * 2 + 4), h = Math.ceil(px * q * 1.45 + lw * q * 2);
  m.canvas.width = w; m.canvas.height = h; m.font = f; m.textAlign = 'center'; m.textBaseline = 'middle'; m.lineJoin = 'round'; if (lw) { m.lineWidth = lw * q; m.strokeStyle = ink; m.strokeText(text, w / 2, h / 2); } m.fillStyle = fill; m.fillText(text, w / 2, h / 2);
  c = {cv: m.canvas, w: w / q, h: h / q}; if (SPR.size > 400) SPR.delete(SPR.keys().next().value); SPR.set(k, c); return c; }
function sprAt(text, px, fill, lw, x, y, align = 'center', ink, font){ const c = spr(text, px, fill, lw, ink, font), dx = align === 'left' ? x - lw : align === 'right' ? x - c.w + lw : x - c.w / 2; g.drawImage(c.cv, dx, y - c.h / 2, c.w, c.h); }
const JP_F = '"LittleHexesClay","Hiragino Maru Gothic ProN","M PLUS Rounded 1c",system-ui,sans-serif', NEV_F = '"Nevra",serif', MIRROR_F='"MirrorNevra",serif';
/* 詠唱の文字: 日本語 → そのまま。ネヴラ語 → 字形（フォントが読めないときだけローマ字） */
function chTxt(c, alt){ if (!c) return [alt || '', JP_F]; if (c.j) return [c.j, JP_F]; if(c.system==='outer')return [c.g,'OutsideScript,serif']; if(c.system==='mirror')return window.CHANT?.mirrorFontOk?[c.g,MIRROR_F]:[c.n,JP_F]; return window.CHANT && CHANT.fontOk ? [c.g, NEV_F] : [c.n, JP_F]; }
function chantDraw(){ // 頭の上に1行。画面の上下の帯（HUD）にかからないように寄せる
  for (const q of B.chants){ if (q.kind === 'sp') continue; const e = q.e, k = q.t / q.l, a = Math.min(1, q.t * 8) * Math.min(1, (1 - k) * 5); if (a <= 0) continue; const [tx, ft] = chTxt(q.c), nev = ft === NEV_F || ft === MIRROR_F, px = Math.round(T * (nev ? .5 : .4));
    const x = clamp(X(e.x), W * .18, W * .82), y = clamp(Y(e.y - e.h - .45) - q.t * 6, H * .12, H * .78); const sp = spr(tx, px, '#fff', px * .2, '#000', ft), bw = Math.min(W * .94, sp.w + px * .8), bh = px * 1.7; g.save(); g.globalAlpha = a * .62; g.fillStyle = q.c.j ? '#2a0818' : '#140626'; g.beginPath(); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, bh / 2); g.fill(); g.globalAlpha = a; sprAt(tx, px, q.c.j ? '#fff0f6' : '#e9d4ff', px * .2, x, y, 'center', q.c.j ? '#3a0a24' : '#1c0830', ft); g.restore(); } }
function spBanner(){ // 必殺技: 暗くして、名前をドンと出す
  const k = B.t - B.spc.t, a = Math.min(1, k * 6) * Math.min(1, (1.6 - k) * 4); if (a <= 0) return;
  g.save(); g.globalAlpha = a * (set.soft ? .25 : .45); g.fillStyle = '#100418'; g.fillRect(0, 0, W, H); g.globalAlpha = a;
  const cy = H * .3, h = Math.min(120, H * .13), q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, 'rgba(120,10,40,0)'); q.addColorStop(.5, '#b0283a'); q.addColorStop(1, 'rgba(120,10,40,0)'); g.fillStyle = q; g.fillRect(0, cy - h / 2, W, h);
  const fs = Math.min(W * .085, 46), F = s => `900 ${s}px "LittleHexesClay","Hiragino Maru Gothic ProN","M PLUS Rounded 1c",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const z = 1 + Math.max(0, .25 - k) * (set.soft ? 0 : 2); g.translate(W / 2, cy + h * .12); g.scale(z, z); { const [tx, ft] = chTxt(B.spc.ch, B.spc.name), f2 = Math.min(fs, W * .8 / Math.max(4, tx.length) * (ft === NEV_F || ft === MIRROR_F ? 1.1 : 1)); sprAt(tx, Math.round(f2), '#fff6e0', f2 * .16, 0, 0, 'center', '#1a0a10', ft); } g.restore();
}
function part(f){
  if(f.payoffHidden)return;
  if(f.k==='exileAfterimage')return; // already drawn in world order
  if(f.k==='exileWeaponFx'){
    const im=IMG[f.img];if(!im?.width||f.t<0||f.t>=f.l)return;
    const k=f.t/f.l,style=f.style||'blade',fracture=style==='fracture',dust=style==='club',flame=style==='flint',thrust=style==='lance',wide=style==='great'||style==='scythe',pan=style==='pan';
    // A real bitmap's leading edge runs from the weapon to its committed target.
    // Stretch the strike, expose the authored clay texture progressively, and
    // let the tail fragment and peel away. Nothing here changes hitboxes.
    const sweep=clamp(k/(fracture?.56:dust?.34:flame?.38:.26),0,1),lead=1-Math.pow(1-sweep,2),tail=clamp((k-.40)/.6,0,1);
    const reach=f.s*T*(fracture?.68+.32*lead:thrust?.72+.38*lead:flame?.76+.34*lead:.78+.28*lead);
    const h=reach*im.height/im.width*(dust?.78+.35*lead:wide?.76+.24*lead:thrust?.66+.18*lead:.9+.1*lead);
    const alpha=(set.soft?.68:.98)*Math.pow(1-tail,1.25),start=-reach*.50;
    g.save();g.translate(X(f.x),Y(f.y));g.rotate(f.rot+(pan?1.0*(sweep-.52)*(f.flip||1):wide?(.26*(sweep-.5))*(f.flip||1):0));g.scale(1,f.flip||1);
    if(!set.soft&&!fracture&&k<.62){g.globalAlpha=alpha*(pan?.42:.28);const n=Math.min(1,.28+lead*.56);g.save();if(pan)g.rotate(-.38*(f.flip||1)*(1-sweep));g.drawImage(im,0,0,im.width*n,im.height,start-reach*(pan?.25:.13),-h*.36,reach*n*(pan?1.17:.94),h*.72);g.restore();}
    g.globalAlpha=alpha;const u=fracture?.16+.84*lead:.22+.78*lead,v=Math.min(im.width,Math.max(1,im.width*u));
    g.drawImage(im,0,0,v,im.height,start,-h*.5,reach*u,h);
    // Material fragments, sampled directly from the artwork, fly away after
    // the strike (not abstract shapes or a second damaging effect).
    if(!set.soft&&!fracture&&k>.22){const q=clamp((k-.22)/.78,0,1),n=dust||flame?5:3;for(let i=0;i<n;i++){const m=(i%2?1:-1),sx=im.width*(.61+i*.045),sw=Math.min(im.width-sx,im.width*.115),sy=im.height*(.18+(i%3)*.22),sh=Math.min(im.height-sy,im.height*.22),w=reach*(dust?.13:.09)*(1-.40*q),hh=w*sh/sw;g.globalAlpha=alpha*(1-q)*.72;g.save();g.translate(start+reach*(.78+.26*q+i*.045),m*h*(.20+q*(.35+i*.08)));g.rotate(m*q*(.5+i*.22));g.drawImage(im,sx,sy,sw,sh,-w/2,-hh/2,w,hh);g.restore();}}
    g.restore();return;}
  if (f.t < 0) return; // 少し遅れて出る輪などは、出るまで描かない（前は始まる前に描いて半径がマイナスになり、そのコマの絵が止まった。12/27）
  const k = f.t / f.l; if (f.k === 'img'){ const im = IMG[f.img]; if (!im || !im.width) { if (f.img && !IMG[f.img] && !f.ld) { f.ld = 1; load([f.img]).catch(() => {}); } return; } /* 読みこめていない絵は飛ばす（2026-12-28 測定中に1回止まった） */ const s = f.s * (.6 + .4 * Math.min(1, k * 4)); g.globalAlpha = 1 - Math.max(0, (k - .5) * 2); g.drawImage(im, X(f.x - s / 2), Y(f.y - s / 2), s * T, s * T * im.height / im.width); }
  else if(f.k==='evoSignature'){
    const im=IMG[f.img];if(!im?.width||!im.height)return;
    const sz=f.s*T*(set.soft?1:.82+.18*Math.min(1,k*5)),scale=sz/Math.max(im.width,im.height),w=im.width*scale,h=im.height*scale;
    g.save();g.globalAlpha=(set.soft?.58:.82)*Math.min(1,(1-k)*2.8)*Math.min(1,.45+k*7);g.translate(X(f.x),Y(f.y));if(f.rot)g.rotate(f.rot);g.drawImage(im,-w/2,-h/2,w,h);g.restore();
  }
  else if (f.k === 'barrierBreak') {
    if (!IMG.fx_barrier_break) return;
    const w = T * (2.05 + .85 * k); g.globalAlpha = 1 - k; g.drawImage(IMG.fx_barrier_break, X(f.x) - w / 2, Y(f.y) - w / 2, w, w);
  }
  else if (f.k === 'meteorFall') {
    if (!IMG.fx_meteor_fall) return;
    const w = T * 3.1, i = 1 - k; shadow(f.x, f.y, .40 + k * .28);
    g.globalAlpha = .92; g.drawImage(IMG.fx_meteor_fall, X(f.x - 2.0 * i) - w * .68, Y(f.y - 3.5 * i) - w * .68, w, w);
  }
  else if (f.k === 'meteorImpact') {
    if (!IMG.fx_meteor_impact) return;
    const w = T * 2.4 * f.r * (.66 + .34 * Math.min(1, k * 4)); g.globalAlpha = 1 - Math.max(0, (k - .25) / .75); g.drawImage(IMG.fx_meteor_impact, X(f.x) - w / 2, Y(f.y) - w / 2, w, w);
  }
  else if (f.k === 'spark'){ const q = f.t * (1 - k * .45), x = f.x + f.vx * q, y = f.y + f.vy * q, l = .05 * (1 - k); shDraw('fx_clay_spark',0,f.col,X(x),Y(y),T*(.19+.6*l),.5,.5,Math.atan2(f.vy,f.vx),1-k*k,.65); }
  else if (f.k === 'corpse'){ const s = set.soft ? 0 : .06; rider(k > .25 ? white(f.img) : IMG[f.img], f.x + rnd(-s, s), f.y, f.h * (1 + k * .22), f.face, rnd(-s, s), 0); glow('#fff0b0', f.x, f.y - f.h * .35, f.h * (.4 + k * .8), k * .8); }
  else if(f.k==='pop'){if(!shDraw('fx_hit_sheet',Math.floor(k*5),f.col,X(f.x),Y(f.y-LIFT),2*f.r*T,.5,.5,0,1-k))artCircle('fx_ring_sheet',3,f.col,f.x,f.y-LIFT,f.r,1-k);}
  else if(f.k==='ring'&&f.tell)warningPatch(f.x,f.y-LIFT,f.r,f.col,.68+.20*k,false,'mist');
  else if(f.k==='ring')artCircle('fx_ring_sheet',Math.floor(k*8),f.col,f.x,f.y-LIFT,f.r*(.4+k),1-k,.82);
  else if(f.k==='bolt')shLine('fx_bolt_sheet',Math.floor(k*6),f.col||'#ffd86a',f.x,f.y-.4,f.x2,f.y2-.4,.38,1-k*.7,.8);
  else if (f.k === 'boom' && IMG.fx_boom_sheet){ const a = 1 - Math.max(0, (k - .75) / .25); glow(f.col || '#ffb050', f.x, f.y, f.r * 1.15, (1 - k) * .55); g.globalAlpha = 1; shDraw('fx_boom_sheet', Math.floor(k * 10), f.col || '#ffb060', X(f.x), Y(f.y - .1), 2 * f.r * T / .82, .5, .5, (f.sd || 0), a); } /* 光る芯→粘土の煙がふくらむ→ちぎれて消える（10コマ） */
  else if (f.k === 'boom'){ const im = IMG.fx_fire, s = f.r * 2 * Math.min(1, .4 + k * 2.4); g.globalAlpha = 1 - Math.max(0, (k - .35) / .65); glow('#ffb050', f.x, f.y, f.r * 1.2, g.globalAlpha * .7); g.globalAlpha = 1 - Math.max(0, (k - .35) / .65); g.save(); g.translate(X(f.x), Y(f.y)); g.rotate(k * 1.6); g.drawImage(im, -s / 2 * T, -s / 2 * T, s * T, s * T); g.restore(); }
  else { const im = IMG[f.k === 'coin' ? 'ic_coin' : 'fx_star'], x = f.x + f.vx * f.t, y = f.y + f.vy * f.t + 4 * f.t * f.t, s = f.s; g.globalAlpha = 1 - Math.max(0, (k - .6) / .4); g.drawImage(im, X(x - s / 2), Y(y - s / 2), s * T, s * T * im.height / im.width); }
  g.globalAlpha = 1;
}

// ---------- 操作 ----------
/* ローリング: ダブルタップ（パソコンは Shift かダブルクリック）で、その方向へ転がってよける。転がっているあいだ（0.3秒）は当たらない。0.75秒に1回まで */
function roll(dx, dy){ const p = B && B.p; if (!p || B.state !== 'play' || paused || p.roll || p.rollCd > 0) return false; let l = hyp(dx, dy); if (l < .1) { dx = p.ldx || p.face || 1; dy = p.ldy || 0; l = hyp(dx, dy) || 1; }
  if(pact('gale')&&!(B.pactGaleAt>B.t)){B.pactGaleAt=B.t+2;const r=1.9; B.fx.push({k:'ring',x:p.x,y:p.y,t:0,l:.35,col:'#a8ddc9',r});for(const e of nearEn(p.x,p.y,r).filter(e=>!e.peace).slice(0,8))hurt(e,12*B.P.atk,{noChain:true,src:C.otherStat('omen_gale','風渡りの足跡','omen_gale')});}
  p.roll = {t: 0, dur: bon('roll') ? .42 : .34, sp: (p.face || 1) >= 0 ? 1 : -1}; p.inv = Math.max(p.inv || 0, bon('roll') ? .48 : .36); p.rollCd = Math.max(.05,(bon('roll') || pw('roll') ? .05 : B.P.ghost ? .55 : .75)*(B.P.hexRoll||1)); if (B.P.ghost) p.inv = Math.max(p.inv, .44); se('roll'); fx('fx_smoke', p.x, p.y + .2, .8, .3); B.rollN = (B.rollN || 0) + 1; return true; }
function rollTo(x, y){ if (!B) return; const wx = (x - OX) / T, wy = (y - OY) / T + LIFT; roll(wx - B.p.x, wy - B.p.y); }
let lastTap = null, lastTap2 = null;
function setAim(x, y){ const wx = (x - OX) / T, wy = (y - OY) / T + LIFT; if (hyp(wx - B.p.x, wy - B.p.y) > .25) B.aim = Math.atan2(wy - B.p.y, wx - B.p.x); }
function tapAt(x, y, hold, id){ setAim(x, y); aimPt = {x, y, t0: B.t, hold, id}; if (!set.auto) volley(); }
cv.addEventListener('pointerdown', e => { if (!B || paused) return; if(B.state==='intro'||B.state==='rareIntro'){const q=B.mirrorTrial?.opening;if(q){if(q.t>=Math.min(.35,q.dur*.5))q.t=Math.max(q.t,q.dur-.05);}else if(B.title&&B.st>.3)B.st=Math.max(B.st,B.rareEntry?rareEntryAnimT()-.05:introT()-.05);e.preventDefault();return;} if(B.state!=='play')return; B.tapT = B.t; /* タップ・クリックした時刻（放浪者に「ねらって攻撃した」かの判定。マウスを動かすだけでは数えない） */ e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} if (e.pointerType === 'mouse'){ mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; if (e.button === 0) { mouse.down = true; tapAt(e.clientX, e.clientY, false); } return; } mouse.on = false;
  if (!mv) mv = {id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), drag: false}; else { const now = performance.now(); if (lastTap2 && now - lastTap2.t < 420 && hyp(e.clientX - lastTap2.x, e.clientY - lastTap2.y) < 130) { lastTap2 = null; roll(0, 0); } else { lastTap2 = {t: now, x: e.clientX, y: e.clientY}; } tapAt(e.clientX, e.clientY, true, e.pointerId); } }); /* 移動しながら、2本目の指で2回タップすると回る */
cv.addEventListener('pointermove', e => { if (!B||paused||B.state!=='play') return; if (e.pointerType === 'mouse'){ mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; return; } if (mv && e.pointerId === mv.id) { mv.x = e.clientX; mv.y = e.clientY; if (!mv.drag && hyp(mv.x - mv.sx, mv.y - mv.sy) > 11) mv.drag = true; } else if (aimPt && aimPt.id === e.pointerId) { aimPt.x = e.clientX; aimPt.y = e.clientY; } });
const up = e => { if (e.pointerType === 'mouse') { mouse.down = false; return; } if (mv && e.pointerId === mv.id) { if (!mv.drag && B && !paused && e.type === 'pointerup') { const now = performance.now(); if (lastTap && now - lastTap.t < 320 && hyp(e.clientX - lastTap.x, e.clientY - lastTap.y) < 60) { rollTo(e.clientX, e.clientY); lastTap = null; } else { lastTap = {t: now, x: e.clientX, y: e.clientY}; tapAt(e.clientX, e.clientY, false); } } mv = null; } else if (aimPt && aimPt.id === e.pointerId) aimPt.hold = false; };
cv.addEventListener('dblclick', e => { if (B) { e.preventDefault(); rollTo(e.clientX, e.clientY); } }); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel',e=>{up(e);lastTap=lastTap2=null;}); cv.addEventListener('lostpointercapture', e=>{if(e.pointerType==='mouse')mouse.down=false;if(mv?.id===e.pointerId){mv=null;lastTap=null;}if(aimPt?.id===e.pointerId&&aimPt.hold){aimPt.hold=false;lastTap2=null;}}); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!B) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if(B.state==='intro'||B.state==='rareIntro'||B.state==='mirrorFold'||paused){if(!e.repeat&&(e.code==='Escape'||e.code==='KeyP'))UI.pause();return;} keys[e.code] = true; if (!e.repeat && (e.code === 'KeyE' || e.code === 'Space')) bomb(); if (!e.repeat && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyR')) roll(0, 0); /* パソコン: Shift か R で回る */ if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) UI.pause(); }); addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur',clearInput); document.addEventListener('visibilitychange', () => { if (document.hidden && B && B.state === 'play' && !paused) UI.pause(); }); addEventListener('resize', layout);
$('btnBomb').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bomb(); }); $('btnRoll').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); roll(0, 0); }); /* 回避ボタン: 移動の指を離さずに、もう1本の指で押す */
$('items').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (B && !paused) itemPop(+b.dataset.k); });
$('items').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b && B && !paused) itemPop(+b.dataset.k); });
$('itemPop').addEventListener('pointerdown', e => e.stopPropagation());
// 確認用: いまの戦闘をすぐ終わらせる
function force(win){ if (!B || B.done) return; if(B.state==='phaseChange'||B.state==='mirrorFold')return;if (B.state === 'intro'||B.state==='rareIntro') { B.state = 'play'; B.rareEntry=null; B.st = 1;if(B.mirrorTrial&&!B.mirrorTrial.history.length)mirrorStartWave(0); } if (!win) { B.forcedRecord=true; B.god = false; B.p.inv = 0; B.p.shield = false; B.p.orbBarrier=false; B.run.revived = true; return damage(99999); } B.forcedWin=true;if(!mirrorActive())B.wave=B.waves.length; B.warn = []; for (const e of [...B.en]) hurt(e, 1e9, {noStats: true}); }
window.Battle = {force, start, stop, bomb, load, IMG, miniS, get paused(){ return paused; }, set paused(v){ paused = v; if (v) { const ip = document.getElementById('itemPop'); if (ip) ip.hidden = true; } /* 一時停止したら消耗品の窓は閉じる */ clearInput(); last = performance.now(); }, get active(){ return !!B && !!B.ready && !B.done; }, get B(){ return B; }, tick, draw, arena, overworldArena, overworldSurfacePlan, terrainName, PAT, damage, hud, hurt, strike, addEnemy, stepBall, useItem, itemPop, roll, rollTo, crack, pkUse, explode};
})();
