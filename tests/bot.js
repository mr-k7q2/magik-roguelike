// ブラウザの中で動く自動プレイヤー。人間なみに雑な動き（弾と敵から離れ、いちばん近い敵をねらう）
window.__bot = (B, mv) => {
  const p = B.p; let t = null, d = 99; for (const e of B.en) { const q = Math.hypot(e.x - p.x, e.y - p.y); if (q < d) { d = q; t = e; } }
  if (t && (!B._a || B.t > B._a)) { B._a = B.t + .25; B.aim = Math.atan2(t.y - p.y, t.x - p.x) + (Math.random() - .5) * .25; }
  let x = 0, y = 0; const away = (a, b, r, w) => { let dx = p.x - a, dy = p.y - b, l = Math.hypot(dx, dy); if (l < .05) { dx = 5.5 - p.x; dy = 11 - p.y; const m = Math.hypot(dx, dy); if (m < .05) { dx = 1; dy = 0; } else { dx /= m; dy /= m; } dx *= .05; dy *= .05; l = .05; } /* 真上に置かれたら、まん中へ逃げる（前は0の向きで動けなかった） */ if (l < r) { x += dx / l * w * (r - l); y += dy / l * w * (r - l); } };
  for (const e of B.en) away(e.x, e.y, e.big ? 4 : 3, 1); for (const b of B.eb) away(b.x + b.vx * .25, b.y + b.vy * .25, 1.5, 2.2); for (const h of B.hz) if (!h.mine) away(h.x, h.y, h.r + .7, 3);
  x += (5.5 - p.x) * .12; y += (11 - p.y) * .1; const l = Math.hypot(x, y); if (l > .25) mv([x / l, y / l]);
  if (B.bombs_left && d < 1.9 && !B.bombs.length) window.__g.Battle.bomb();
  // 消耗品: HPが4割を切ったら飲む。敵が3体以上近くにいたら投げる（人間なみに雑に）
  const it = B.run.items || [], k = it.findIndex(q => q.p !== 'pot'); if (k >= 0 && !(B._it > B.t) && B.t > 2) { B._it = B.t + 3; if (B.hp < B.P.maxHp * .4) window.__g.Battle.useItem(k, 'drink'); else if (t && B.en.filter(e => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) < 2.5).length >= 3) { B.aim = Math.atan2(t.y - p.y, t.x - p.x); window.__g.Battle.useItem(k, 'throw'); } }
};
// ランをまるごと遊ぶ。戻り値はマスごとの記録
window.__playRun = async (course, o = {}) => {
  const {UI, Battle, C} = window.__g, log = [], $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), vis = e => e && !e.disabled;
  UI.set.instant = true; const run = C.newRun(course, o.seed || (Math.random() * 1e9) | 0, !!o.hard); run.phase = 'map'; run.hp = C.derive(run, UI.perm()).maxHp; run.balls = [C.mk(o.ball || 'fire', 1)]; if (o.arts) { run.arts = o.arts.slice(); run.hp = C.derive(run, UI.perm()).maxHp; } UI.run = run; UI.map();
  for (let g = 0; g < 2000; g++) {
    if (!document.querySelector('#modal').hidden) { const b = $('#modal #fu') || $('#modal #ok') || $('#modal #mClose'); b.click(); await wait(0); continue; }
    if (Battle.B && !Battle.B.ready) { await wait(20); continue; }
    if (Battle.B) {
      const B = Battle.B; B.manual = true; B.bot = window.__bot; const t0 = B.hp, n = UI.run.node, ty = B.kind; let k = 0; while (Battle.B === B && !B.done && k++ < 60 * 240) Battle.tick(1 / 60);
      log.push({n, ty, name: B.title, t: Math.round(B.t), hp: t0 + '→' + B.hp, balls: B.slots.map(s => s.s.img).join(), stuck: k >= 60 * 240, spot: B.en.map(e => [e.x.toFixed(1), e.y.toFixed(1)]).join(' '), why: k >= 60 * 240 ? {state: B.state, en: B.en.map(e => ({k: e.k || e.kind || (e.big && e.big.name) || e.img, dead: e.dead, hp: Math.round(e.hp), gone: e.gone > B.t, under: !!e.under, down: e.down > B.t, born: +(e.born || 0).toFixed(1), x: +e.x.toFixed(1), y: +e.y.toFixed(1)})), warn: B.warn.length, wave: B.wave + '/' + B.waves.length} : undefined}); if (k >= 60 * 240) return {log, win: false, stuck: true}; await wait(0); continue;
    }
    if ($('.win.fin') || $('.end.lose')) return {log, iters: g, cu: window.__cu, win: !!$('.win.fin'), html: $('#screen').innerText.slice(0, 200)};
    const r = UI.run; if (r && (!o.many || r.balls.length >= C.SLOTS)) for (let i = 0; i < r.balls.length; i++) for (let j = i + 1; j < r.balls.length; j++) if (r.balls[i] && r.balls[j] && C.canFuse(r, r.balls[i], r.balls[j]) && r.phase === 'map') C.fuse(r, i, j);
    const nd = [...document.querySelectorAll('.nd.can')]; if (nd.length) { const low = r.hp < 35, want = low ? ['rest', 'event', 'shop', 'chest', 'battle', 'elite'] : ['chest', 'elite', 'shop', 'event', 'battle', 'rest'], ty = e => C.node(r, e.dataset.n).type; nd.sort((a, b) => want.indexOf(ty(a)) - want.indexOf(ty(b))); const t = ty(nd[0]); if (!['battle', 'elite', 'boss'].includes(t)) log.push({n: nd[0].dataset.n, ty: t}); nd[0].click(); for (let q = 0; q < 200 && ['battle', 'elite', 'boss'].includes(t) && !(Battle.B && Battle.B.ready); q++) await wait(20); await wait(10); continue; }
    const cards = [...document.querySelectorAll('.card')].filter(vis); if (cards.length && !$('#screen .npc[src*=merchant]')) { if ($('.card.curse')) window.__cu = (window.__cu || 0) + 1; const s = $('.card.curse') || (o.many && r && r.balls.length < C.SLOTS && cards.find(c => /あたらしい玉/.test(c.innerText))) || cards.find(c => /進化玉|Lv\d → /.test(c.innerText)) || cards[0]; s.click(); await wait(0); continue; } if (cards.length) { cards[0].click(); await wait(0); continue; }
    const ev = [...document.querySelectorAll('.cards .btn')].filter(vis); if (ev.length) { ev[0].click(); await wait(0); continue; }
    if ($('#a') && $('#b') && r) { (r.hp < C.derive(r, UI.perm()).maxHp * .7 || !vis($('#b')) ? $('#a') : $('#b')).click(); await wait(0); const m = $('#modal .ball:not(:disabled)'); if (m) m.click(); await wait(0); continue; }
    if ($('#nx')) { $('#nx').click(); await wait(0); continue; } await wait(20);
  } return {log, iters: 2000, win: false, stuck: true, html: $('#screen').innerText.slice(0, 200)};
};
