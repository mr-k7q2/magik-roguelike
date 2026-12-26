// 監査用の自動プレイヤー（tests/bot.js の後に読む）。
// ・戦闘ごとに乱数を「シード＋マス」で固定する → 同じシードなら同じ結果になる
// ・プレイヤーのダメージが、どこから来たかを数える（雑魚の役割ごと・床・体当たり）。近くにあったものから推測するので、だいたいの数
// ・方針 pol: 'take' = カース・のろいの選択肢を取る / 'avoid' = 取らない
(() => {
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hs = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const DARK = /カース|のろい|呪い/;
// うまさ sk: 0=慣れていない 1=ある程度（tests/bot.js と同じ） 2=上手。戦闘の動き
window.__botS = (B, mv, sk) => { const OFF = window.__skOff || '';
  if (sk === 1) return window.__bot(B, mv);
  const p = B.p, Bt = window.__g.Battle; let t = null, d = 99; for (const e of B.en) if (!e.dead) { const q = Math.hypot(e.x - p.x, e.y - p.y); if (q < d) { d = q; t = e; } }
  for (const e of B.en) { e._vx = e._px === undefined ? 0 : (e.x - e._px) * 60; e._vy = e._py === undefined ? 0 : (e.y - e._py) * 60; e._px = e.x; e._py = e.y; }
  const J = sk === 0 ? .75 : .25, RT = sk === 0 ? .7 : .25; /* 上手な人も、ねらいは ある程度の人と同じ（細かくしても強くならなかった） */ // ねらいのぶれと、ねらい直す間隔
  if (t && (!B._a || B.t > B._a)) { B._a = B.t + RT; const lead = sk === 2 && OFF.includes('+lead') ? Math.min(.5, d / 7) : 0 /* 先読みのねらいは弱くなったので使わない */, tx = t.x + (t._vx || 0) * lead, ty = t.y + (t._vy || 0) * lead; B.aim = Math.atan2(ty - p.y, tx - p.x) + (Math.random() - .5) * J; }
  let x = 0, y = 0; const away = (a, b, r, w) => { let dx = p.x - a, dy = p.y - b, l = Math.hypot(dx, dy); if (l < .05) { dx = 5.5 - p.x; dy = 11 - p.y; const m = Math.hypot(dx, dy) || 1; dx = dx / m * .05; dy = dy / m * .05; l = .05; } if (l < r) { x += dx / l * w * (r - l); y += dy / l * w * (r - l); } };
  if (sk === 0) { // 慣れていない: 敵に近づきすぎ、弾は近くに来てから気づく。床は予告の後半まで気づかない
    for (const e of B.en) away(e.x, e.y, 2, .8); for (const b of B.eb) if (b.t > .3) away(b.x, b.y, .9, 1.2); for (const h of B.hz) if (!h.mine && h.t > h.warn * .6) away(h.x, h.y, h.r + .3, 2.2);
    x += Math.cos(B.t * .9) * .25; y += Math.sin(B.t * .7) * .25; // うろうろ
  } else { // 上手: 先読みで弾をよけ、予告の線からはずれ、床から早めに出る
    for (const e of B.en) away(e.x, e.y, e.big ? 4 : 3, 1); for (const b of B.eb) away(b.x + b.vx * .25, b.y + b.vy * .25, 1.5, 2.2); for (const h of B.hz) if (!h.mine) away(h.x, h.y, h.r + (OFF.includes('zone') ? .7 : 1), 3); /* ある程度の人と同じ重みに、床は早めに出る */
    for (const e of B.en) if (e.tel && !OFF.includes('tel')) { const ax = Math.cos(e.tel.a), ay = Math.sin(e.tel.a), rx = p.x - e.x, ry = p.y - e.y, along = rx * ax + ry * ay; if (along > 0 && along < (e.tel.len || 6)) { const side = rx * -ay + ry * ax; if (Math.abs(side) < 1) { const sg = side >= 0 ? 1 : -1; x += -ay * sg * 1.5; y += ax * sg * 1.5; } } }
    if (B.rw && !(p.rollCd > 0) && B.rw.some(w => { const dd = Math.hypot(p.x - w.x, p.y - w.y); return !w.hit && w.r < dd && dd - w.r < w.v * .14 + w.th; })) Bt.roll(0, 0); /* 上手な人: ボスの波を回ってぬける */
    const near = B.eb.filter(b => { const fx = b.x + b.vx * .18, fy = b.y + b.vy * .18; return Math.hypot(fx - p.x, fy - p.y) < .5; }); if (near.length && !(p.rollCd > 0) && !OFF.includes('roll')) { const b = near[0], vl = Math.hypot(b.vx, b.vy) || 1; Bt.roll(-b.vy / vl, b.vx / vl); }
  }
  { const hp = B.en.reduce((a, e) => a + (e.dead ? 0 : e.hp), 0); if (hp !== B._hpS) { B._hpS = hp; B._hpT = B.t; } }
  if (B.t - (B._hpT || 0) > 8 && t) { x += (t.x - p.x) * .5; y += (t.y - p.y) * .5; } else { x += (5.5 - p.x) * .12; y += (11 - p.y) * .1; } /* 8秒だれにも当たらなければ近づく（人もそうする） */ const l = Math.hypot(x, y); if (l > .25) mv([x / l, y / l]);
  if (sk === 2 && B.bombs_left && !B.bombs.length && (d < 1.9 || (!OFF.includes('bomb') && B.eb.filter(b => Math.hypot(b.x - p.x, b.y - p.y) < 2).length >= 4))) Bt.bomb(); /* ある程度の人と同じく敵が近いとき＋弾が混んだとき */
  const it = B.run.items || [], k = it.findIndex(q => q.p !== 'pot'); if (k >= 0 && !(B._it > B.t) && B.t > 2) { B._it = B.t + 3; const lim = sk === 0 ? .2 : .45; if (B.hp < B.P.maxHp * lim) Bt.useItem(k, 'drink'); else if (sk === 2 && t && B.en.filter(e => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) < 2.5).length >= 3) { B.aim = Math.atan2(t.y - p.y, t.x - p.x); Bt.useItem(k, 'throw'); } }
};
window.__auditRun = async (course, o = {}) => {
  const {UI, Battle, C, D} = window.__g, log = [], $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), vis = e => e && !e.disabled, pol = o.pol || 'take', sk = o.skC === undefined ? (o.sk === undefined ? 1 : o.sk) : o.skC, skP = o.skP === undefined ? sk : o.skP, /* 選び方 sk と戦い方 skP を別にもできる */ cR = mul(hs(o.seed + ':choice:' + sk)), pickR = a => a[Math.floor(cR() * a.length)]; /* 選ぶときの乱数（シードで固定） */ const rars = [];
  let snap = {}; const src = {}, darkPick = [], add = (k, n) => { src[k] = (src[k] || 0) + n; };
  const role = e => e ? (e.big ? (e.boss ? 'ボス' : 'エリート') : (e.nr || e.id || 'ふつう')) : '?';
  UI.set.instant = true; window.__deeps = []; window.__skOff = o.off || '';
  window.requestAnimationFrame = () => 0; // 画面の描画は止める
  SFX.on = false; MUS.on = false; UI.set.sound = false; UI.set.music = false; // 音と曲もタイマーで乱数を使うので止める
  // 戦闘だけの乱数: 戦闘が始まった瞬間から終わるまでは bR、それ以外（曲・演出・タイマー）は別の乱数 jk を使う
  const jk = mul(12345); let bR = null; window.__useB = false; Math.random = () => window.__useB ? bR() : jk();
  if (!Battle._st) Battle._st = Battle.start; Battle.start = so => { const r = UI.run, key = o.seed + ':' + (r && r.node) + ':' + (r && r.layer); bR = mul(hs(key + ':start')); window.__useB = true; const ret = Battle._st(so); window.__useB = false; const B = Battle.B;
    if (B) { let rd = B.ready; Object.defineProperty(B, 'ready', {configurable: true, get: () => rd, set: v => { rd = v; if (v) { bR = mul(hs(key + ':ready')); window.__useB = true; } }}); } // 絵の読みこみを待つ間は別の乱数。準備ができた瞬間から戦闘の乱数
    return ret; };
  const run = C.newRun(course, o.seed, !!o.hard); run.phase = 'map'; run.balls = [C.mk(o.ball || 'fire', 1)]; if (o.curses) run.curses = o.curses.slice(); /* 最初からカースを持たせる（カースの検証） */ run.hp = C.derive(run, UI.perm()).maxHp; UI.run = run; UI.map();
  for (let g = 0; g < 3000; g++) {
    if (!document.querySelector('#modal').hidden) { const b = $('#modal #fu') || $('#modal #ok') || $('#modal #mClose'); b.click(); await wait(0); continue; }
    if (Battle.B && !Battle.B.ready) { await wait(20); continue; }
    if (Battle.B) {
      const B = Battle.B; B.manual = true;
      let lastHp = B.hp, near = []; const seen = new Set();
      B.bot = (B2, mv) => { // ダメージのもとを推測してから、いつもの自動プレイヤーで動く
        const p = B2.p;
        for (const b of B2.eb) if (!seen.has(b)) { seen.add(b); let t = null, d = .6; for (const e of B2.en) { const q = Math.hypot(e.x - b.x, e.y - b.y); if (q < d) { d = q; t = e; } } b._r = t ? role(t) : '弾（不明）'; }
        if (B2.hp < lastHp) { const n = lastHp - B2.hp; const z = B2.hz.find(h => !h.mine && h.t >= h.warn && Math.hypot(h.x - p.x, h.y - p.y) < h.r + .3); const b = near.find(b => !B2.eb.includes(b) || b.dead);
          if (b) add('弾:' + b._r, n); else if (z) add('床:' + (z.k || '?'), n); else { let t = null, d = 1.6; for (const e of B2.en) { const q = Math.hypot(e.x - p.x, e.y - p.y); if (q < d) { d = q; t = e; } } add(t ? '体:' + role(t) : 'その他', n); } }
        lastHp = B2.hp; near = B2.eb.filter(b => Math.hypot(b.x - p.x, b.y - p.y) < 1.2);
        window.__botS(B2, mv, skP);
      };
      const t0 = B.hp, ty = B.kind, L = UI.run.layer; let k = 0; while (Battle.B === B && !B.done && k++ < 60 * 240) Battle.tick(1 / 60);
      const roles = {}; for (const e of B.allEn || []) roles[role(e)] = 1;
      log.push({L, ty, name: B.title, t: Math.round(B.t), hp0: t0, hp1: B.hp, max: B.P.maxHp, stuck: k >= 60 * 240}); if (k >= 60 * 240) return {log, src, darkPick, win: false, stuck: true};
      window.__useB = false; await wait(0); continue;
    }
    const r = UI.run; if (r && r.balls) snap = {L: r.layer, balls: r.balls.filter(Boolean).map(b => C.ballName(b)), els: r.balls.filter(Boolean).map(b => C.els(b)), curses: (r.curses || []).slice(), arts: (r.arts || []).slice(), items: (r.items || []).map(i => i.p), gold: r.gold}; // 終わりの画面ではランが消えるので、最後に見た持ち物を残す
    if ($('.end')) return {log, src, darkPick, rars, win: !!$('.end').src.match(/clear/), deeps: window.__deeps || [], ...snap};
    if (r && r.phase === 'map' && (sk > 0 || cR() < .25)) for (let i = 0; i < r.balls.length; i++) for (let j = i + 1; j < r.balls.length; j++) if (r.balls[i] && r.balls[j] && C.canFuse(r, r.balls[i], r.balls[j]) && r.phase === 'map') C.fuse(r, i, j); /* 慣れていない人は、合成にあまり気づかない */
    const nd = [...document.querySelectorAll('.nd.can')]; if (nd.length) { const mx = C.derive(r, UI.perm()).maxHp, low = sk === 2 ? r.hp < mx * .55 : r.hp < 35, want = low ? ['rest', 'event', 'shop', 'chest', 'battle', 'elite'] : ['chest', 'elite', 'shop', 'event', 'battle', 'rest'], ty = e => C.node(r, e.dataset.n).type; if (sk === 0) { const q = pickR(nd); nd.splice(nd.indexOf(q), 1); nd.unshift(q); } else nd.sort((a, b) => want.indexOf(ty(a)) - want.indexOf(ty(b))); /* 慣れていない人は道を適当に選ぶ */ const t = ty(nd[0]); nd[0].click(); for (let q = 0; q < 200 && ['battle', 'elite', 'boss'].includes(t) && !(Battle.B && Battle.B.ready); q++) await wait(20); await wait(10); continue; }
    if ($('#screen .npc[src*=merchant]') && document.querySelector('#modal').hidden) { const gs = [...document.querySelectorAll('.good:not(:disabled)')].filter(e => !(window.__tried || new Set()).has(e.dataset.id)); window.__tried = window.__tried || new Set();
      if (gs.length && !(sk === 0 && cR() < .5)) { const e = gs[0]; window.__tried.add(e.dataset.id); e.click(); await wait(0); const b = $('#modal #buy'); if (b && !b.disabled) b.click(); else { const c = $('#modal #mClose'); if (c) c.click(); } await wait(0); continue; }
      window.__tried = new Set(); if ($('#nx')) { $('#nx').click(); await wait(0); continue; } } /* お店の棚: 買えるものを前から買う */
    const cards = [...document.querySelectorAll('.card')].filter(vis);
    if (cards.length && !$('#screen .npc[src*=merchant]')) { rars.push({L: r && r.layer, ty: r && r.reward ? (r.reward.boss ? 'boss' : r.reward.elite ? 'elite' : 'battle') : 'other', r: cards.map(c => +((c.className.match(/\br(\d)\b/) || [])[1] ?? -1))}); const cu = cards.filter(c => c.classList.contains('curse')), ok = cards.filter(c => !c.classList.contains('curse'));
      if (sk === 0) { const s = pickR(cards); if (s.classList.contains('curse')) darkPick.push('カード（適当）'); s.click(); await wait(0); continue; } /* 慣れていない人は、なんとなく選ぶ */
      if (sk === 2) { const cs = r && r.reward && r.reward.cards && r.reward.cards.length === cards.length ? r.reward.cards : null, mx = r ? C.derive(r, UI.perm()).maxHp : 100, rk = (c, i) => { const q = cs && cs[i], rr = +((c.className.match(/\br(\d)\b/) || [])[1] || 0); if (c.classList.contains('curse')) return pol === 'take' && r && r.hp > mx * .6 ? 3.5 : -9; if (!q) return rr; if (q.k === 'evo') return 12 + rr; if (q.k === 'ball') { const own = r.balls.some(b => b.b === q.b && b.c === null && b.e === null); return (own ? 6 : r.balls.length < 4 ? 8 : 1) + rr; } if (q.k === 'art') return 4 + rr * 1.5; if (q.k === 'stat') return 3 + rr; if (q.k === 'bomb') return 2 + rr; return 1 + rr; }; /* 上手な人: 進化・新しい玉・玉のLvを先に、そのあとアーティファクト */ const s = cards.map((c, i) => [c, rk(c, i)]).sort((a, b) => b[1] - a[1])[0][0]; if (s.classList.contains('curse')) darkPick.push('カード'); s.click(); await wait(0); continue; } /* 上手な人は、強くなるものを選ぶ */
      let s; if (pol === 'take' && cu.length) { s = cu[0]; darkPick.push('カード'); } else { const pool = ok.length ? ok : cards; s = pool.find(c => /進化玉|Lv\d → /.test(c.innerText)) || pool[0]; if (pool === cards && cu.length) darkPick.push('カード（しかたなく）'); }
      s.click(); await wait(0); continue; }
    if (cards.length) { if (sk === 0 && cR() < .5 && $('#nx')) { $('#nx').click(); await wait(0); continue; } cards[0].click(); await wait(0); continue; } /* お店: 慣れていない人は半分は何も買わずに出る */
    const ev = [...document.querySelectorAll('.cards .btn')].filter(vis);
    if (ev.length) { const dk = ev.filter(b => DARK.test(b.innerText)), lt = ev.filter(b => !DARK.test(b.innerText)); if (sk === 0) { const s = pickR(ev); if (DARK.test(s.innerText)) darkPick.push('できごと（適当）:' + s.innerText.split('\n')[0]); s.click(); await wait(0); continue; } if (sk === 2 && pol === 'take' && dk.length && r && r.hp < C.derive(r, UI.perm()).maxHp * .6) { (lt[0] || ev[0]).click(); await wait(0); continue; } /* 上手な人は、HPが少ないときは代償を取らない */
      let s; if (pol === 'take' && dk.length) { s = dk[0]; darkPick.push('できごと:' + s.innerText.split('\n')[0]); } else s = lt[0] || ev[0];
      s.click(); await wait(0); continue; }
    if ($('#a') && $('#b') && r) { (sk === 0 ? (cR() < .5 && vis($('#a')) || !vis($('#b')) ? $('#a') : $('#b')) : (r.hp < C.derive(r, UI.perm()).maxHp * (sk === 2 ? .6 : .7) || !vis($('#b')) ? $('#a') : $('#b'))).click(); await wait(0); const m = $('#modal .ball:not(:disabled)'); if (m) m.click(); await wait(0); continue; }
    if ($('#nx')) { $('#nx').click(); await wait(0); continue; } await wait(20);
  } return {log, src, darkPick, win: false, stuck: true};
};
})();
