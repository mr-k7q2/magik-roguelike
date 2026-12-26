// 監査用の自動プレイヤー（tests/bot.js の後に読む）。
// ・戦闘ごとに乱数を「シード＋マス」で固定する → 同じシードなら同じ結果になる
// ・プレイヤーのダメージが、どこから来たかを数える（雑魚の役割ごと・床・体当たり）。近くにあったものから推測するので、だいたいの数
// ・方針 pol: 'take' = カース・のろいの選択肢を取る / 'avoid' = 取らない
(() => {
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hs = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const DARK = /カース|のろい|呪い/;
window.__auditRun = async (course, o = {}) => {
  const {UI, Battle, C, D} = window.__g, log = [], $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), vis = e => e && !e.disabled, pol = o.pol || 'take';
  let snap = {}; const src = {}, darkPick = [], add = (k, n) => { src[k] = (src[k] || 0) + n; };
  const role = e => e ? (e.big ? (e.boss ? 'ボス' : 'エリート') : (e.nr || e.id || 'ふつう')) : '?';
  UI.set.instant = true; window.__deeps = [];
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
        window.__bot(B2, mv);
      };
      const t0 = B.hp, ty = B.kind, L = UI.run.layer; let k = 0; while (Battle.B === B && !B.done && k++ < 60 * 240) Battle.tick(1 / 60);
      const roles = {}; for (const e of B.allEn || []) roles[role(e)] = 1;
      log.push({L, ty, name: B.title, t: Math.round(B.t), hp0: t0, hp1: B.hp, max: B.P.maxHp, stuck: k >= 60 * 240}); if (k >= 60 * 240) return {log, src, darkPick, win: false, stuck: true};
      window.__useB = false; await wait(0); continue;
    }
    const r = UI.run; if (r && r.balls) snap = {L: r.layer, balls: r.balls.filter(Boolean).map(b => C.ballName(b)), els: r.balls.filter(Boolean).map(b => C.els(b)), curses: (r.curses || []).slice(), arts: (r.arts || []).slice(), items: (r.items || []).map(i => i.p), gold: r.gold}; // 終わりの画面ではランが消えるので、最後に見た持ち物を残す
    if ($('.end')) return {log, src, darkPick, win: !!$('.end').src.match(/clear/), deeps: window.__deeps || [], ...snap};
    if (r) for (let i = 0; i < r.balls.length; i++) for (let j = i + 1; j < r.balls.length; j++) if (r.balls[i] && r.balls[j] && C.canFuse(r, r.balls[i], r.balls[j]) && r.phase === 'map') C.fuse(r, i, j);
    const nd = [...document.querySelectorAll('.nd.can')]; if (nd.length) { const low = r.hp < 35, want = low ? ['rest', 'event', 'shop', 'chest', 'battle', 'elite'] : ['chest', 'elite', 'shop', 'event', 'battle', 'rest'], ty = e => C.node(r, e.dataset.n).type; nd.sort((a, b) => want.indexOf(ty(a)) - want.indexOf(ty(b))); const t = ty(nd[0]); nd[0].click(); for (let q = 0; q < 200 && ['battle', 'elite', 'boss'].includes(t) && !(Battle.B && Battle.B.ready); q++) await wait(20); await wait(10); continue; }
    const cards = [...document.querySelectorAll('.card')].filter(vis);
    if (cards.length && !$('#screen .npc[src*=merchant]')) { const cu = cards.filter(c => c.classList.contains('curse')), ok = cards.filter(c => !c.classList.contains('curse'));
      let s; if (pol === 'take' && cu.length) { s = cu[0]; darkPick.push('カード'); } else { const pool = ok.length ? ok : cards; s = pool.find(c => /進化玉|Lv\d → /.test(c.innerText)) || pool[0]; if (pool === cards && cu.length) darkPick.push('カード（しかたなく）'); }
      s.click(); await wait(0); continue; }
    if (cards.length) { cards[0].click(); await wait(0); continue; }
    const ev = [...document.querySelectorAll('.cards .btn')].filter(vis);
    if (ev.length) { const dk = ev.filter(b => DARK.test(b.innerText)), lt = ev.filter(b => !DARK.test(b.innerText));
      let s; if (pol === 'take' && dk.length) { s = dk[0]; darkPick.push('できごと:' + s.innerText.split('\n')[0]); } else s = lt[0] || ev[0];
      s.click(); await wait(0); continue; }
    if ($('#a') && $('#b') && r) { (r.hp < C.derive(r, UI.perm()).maxHp * .7 || !vis($('#b')) ? $('#a') : $('#b')).click(); await wait(0); const m = $('#modal .ball:not(:disabled)'); if (m) m.click(); await wait(0); continue; }
    if ($('#nx')) { $('#nx').click(); await wait(0); continue; } await wait(20);
  } return {log, src, darkPick, win: false, stuck: true};
};
})();
