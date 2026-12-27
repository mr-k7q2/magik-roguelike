/* タイトルの儀式（構図C・鏡の門。ti-yo 2026-12-27 14:06〜14:11 春さんの修正）
   門は宝石のない古い楕円の鏡。鏡面にだけ、銀と淡い金の波紋。門の向こうの人影は出さない。
   6人は3つの組で待つ（主人公ひとり／炎と氷が肩を貸しあう2人／モカとネコが倒れたキノコを介抱する3人）。
   「はじめる」で 2人と3人の組が立ち上がり、3組がそれぞれひとかたまりのまま、別の弧で鏡へ飛び込む。組はばらけない。
   最後の組のあとだけ鏡へ寄る。動きを減らす設定は0.35秒。白い点滅は使わない。 */
const RIT = (() => {
  // 画面に対する割合。組は [x, 足の y, 大きさ, 'h'=画面の高さに対する高さ / 'w'=画面の幅に対する幅]
  const ART = {
    tall: {gate: [.81, .22], gw: .34, gmaxH: .26, groups: {blue: [.19, .785, .27, 'h'], trio: [.66, .785, .60, 'w'], pair: [.71, .535, .18, 'h']}},
    wide: {gate: [.81, .22], gw: .15, gmaxH: .34, groups: {blue: [.17, .80, .40, 'h'], trio: [.49, .79, .37, 'w'], pair: [.70, .51, .27, 'h']}},
  };
  /* 組。members はゲームのキャラの id（主人公は ''）。lift は立ち上がる絵（主人公はなし） */
  const GROUPS = [
    {id: 'blue', members: [''], wait: 'c_blue_wait', lift: null, leap: 'c_blue_leap', lag: 480},
    {id: 'pair', members: ['goggle', 'yuki'], wait: 'c_pair_wait', lift: 'c_pair_lift', leap: 'c_pair_leap', lag: 590},
    {id: 'trio', members: ['mocha', 'kinoko', 'neko'], wait: 'c_trio_wait', lift: 'c_trio_lift', leap: 'c_trio_leap', lag: 700},
  ];
  const MIR = {cx: .445, cy: .515, rx: .315, ry: .37, rot: .14}; // 鏡の絵の中の、鏡面の楕円（絵の幅・高さに対する割合と傾き）
  const LIFT = 180, DUR = 820, D = 1950, D_SOFT = 350;
  let cv = null, g = null, raf = 0, t0 = 0, first = true, soft = false, A = null, pts = [], go = null, lastBar = -1, flash = 0, beatK = 0;
  const BPM = 72; // タイトル曲（SONG.title）の速さ
  const clamp01 = v => Math.max(0, Math.min(1, v));
  /* 組ごとの弧。進み u で、鏡の中心へ近づきながら小さくなる。テストのため純粋な関数 */
  function flightPoint(start, target, progress, index, width){
    const u = clamp01(progress), q = u * u * (3 - 2 * u), wave = Math.sin(Math.PI * u);
    return {x: start.x + (target.x - start.x) * q + (index - 1) * width * .07 * wave,
      y: start.y + (target.y - start.y) * q - Math.max(30, width * (.10 + index * .035)) * wave,
      scale: 1 - .93 * q, tilt: (target.x >= start.x ? 1 : -1) * (10 + index * 6) * wave,
      opacity: u < .80 ? 1 : Math.max(0, (1 - u) / .20)};
  }
  /* 鏡の位置と大きさ（画面の px）。鏡は縦長なので、高さに上限 */
  function geometry(w, h){
    const base = ART[w > h ? 'wide' : 'tall'], ratio = 1377 / 1012;
    let gw = w * base.gw; if (gw * ratio > h * base.gmaxH) gw = h * base.gmaxH / ratio;
    const gh = gw * ratio, cx = w * base.gate[0], cy = h * base.gate[1];
    const mc = [cx + (MIR.cx - .5) * gw, cy + (MIR.cy - .5) * gh];
    return {W: w, H: h, s: gw / 250, gate: [cx, cy], gw, gh, c: mc, rx: MIR.rx * gw, ry: MIR.ry * gh, rot: MIR.rot, r: Math.min(MIR.rx * gw, MIR.ry * gh), groups: base.groups};
  }
  function fit(){ const r = cv.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); g.setTransform(d, 0, 0, d, 0, 0); A = geometry(r.width, r.height); }
  // 拍: 曲が鳴っていれば曲の時計、鳴っていなければ同じ速さの自前の時計
  function beat(now){ const m = window.MUS && MUS.pos ? MUS.pos() : null; if (m !== null && m !== undefined) return m / 4; return (now - t0) / 1000 * BPM / 60; }
  function glow(x, y, r, col, a){ if (a <= 0) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = Math.min(1, a); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  /* 鏡面の波紋: 楕円で切り抜いて、その内側だけに銀と淡い金の輪。枠は照らさない。押すと入口が動き出す（速い波紋と渦） */
  function ripples(t, open, rush){
    const [cx, cy] = A.c; g.save(); g.translate(cx, cy); g.rotate(A.rot); g.beginPath(); g.ellipse(0, 0, A.rx, A.ry, 0, 0, Math.PI * 2); g.clip();
    const sp = .28 + rush * 1.6, n = 5;
    for (let k = 0; k < n; k++){ const ph = (((t * sp + k / n) % 1) + 1) % 1; g.beginPath(); g.ellipse(0, A.ry * .05, A.rx * ph, A.ry * ph * .82, 0, 0, Math.PI * 2);
      g.strokeStyle = k % 2 ? '#f6e7c2' : '#dfe8f2'; g.lineWidth = Math.max(1, A.rx * .035 * (1 - ph)); g.globalAlpha = open * (1 - ph) * (.10 + .05 * beatK + .07 * flash + .25 * rush); g.stroke(); }
    if (rush > 0){ const rot = t * 2.2; for (let k = 0; k < 3; k++){ g.beginPath(); for (let i = 0; i <= 36; i++){ const u = i / 36, a = rot + k * 2.09 + u * 3.6, x = Math.cos(a) * A.rx * u, y = Math.sin(a) * A.ry * u; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = '#eef2f8'; g.lineWidth = A.rx * .03; g.globalAlpha = .18 * rush; g.stroke(); } }
    g.restore(); glow(cx, cy, A.r * (.55 + .1 * flash), '#f3efe2', open * (.05 + .05 * beatK + .06 * flash + .18 * rush));
  }
  function frame(now){
    if (!cv || !cv.isConnected) { stop(); return; } raf = requestAnimationFrame(frame);
    const t = Math.max(0, (now - t0) / 1000), T1 = first ? 1.0 : .2, b = beat(now), bar = Math.floor(b / 4), bf = b - Math.floor(b); if (bar !== lastBar) { lastBar = bar; if (t > T1) flash = 1; } flash = Math.max(0, flash - 1 / 60 * 1.6); beatK = Math.pow(1 - bf, 3);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, A.W, A.H);
    const dark = first ? Math.max(0, 1 - Math.max(0, t - .2) / 1.1) : Math.max(0, 1 - t / .25); if (dark > 0) { g.fillStyle = '#0c0418'; g.globalAlpha = dark * .88; g.fillRect(0, 0, A.W, A.H); }
    g.globalCompositeOperation = 'lighter';
    const open = clamp01((t - T1 * .6) / .6), el = go ? now - go.t : 0, rush = go ? clamp01(el / 500) : 0;
    ripples(t, open, rush);
    // 粒: 下から上へ。色は銀と淡い金だけ（宝石に見えないように）
    const want = soft ? 24 : 50; while (pts.length < want) pts.push(spawn(true)); for (const p of pts) { p.y -= p.v / 60; p.x += Math.sin(t * p.w + p.ph) * .25 + (A.c[0] - p.x) * .0008 * open; p.l -= 1 / 60; } pts = pts.filter(p => p.l > 0 && p.y > -10);
    for (const p of pts) glow(p.x, p.y, p.r * (1 + .4 * beatK), p.c, Math.min(1, p.l) * p.a);
    if (go){
      const k = clamp01(el / go.d), sc = cv.parentNode, [cx, cy] = A.c;
      if (!soft){
        for (const f of go.cast){
          if (el >= LIFT && !f.lifted && f.lift){ f.lifted = true; swap(f, f.lift); } // 2人・3人の組が立ち上がる（足はそのまま、頭の大きさも同じ倍率）
          const u = clamp01((el - f.lag) / DUR); if (u <= 0) continue;
          if (!f.leapt){ f.leapt = true; swap(f, f.leap); f.el.classList.add('launched'); }
          const p = flightPoint(f, {x: cx, y: cy}, u, f.i, A.W);
          f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; f.el.style.transform = `translate(-50%,-100%) rotate(${p.tilt}deg) scale(${p.scale})`; f.el.style.opacity = String(p.opacity);
          if (u < 1){ for (let h = 1; h < 4; h++){ const v = flightPoint(f, {x: cx, y: cy}, Math.max(0, u - h * .03), f.i, A.W); glow(v.x, v.y - f.h * .5 * v.scale, (6 + h * 3) * A.s, '#e9eef5', .16 * (1 - u)); } }
          if (u >= .95 && !f.hit){ f.hit = true; if (window.SFX) SFX.play('gateStep', {n: f.i * 3}); } // 組ごとに1回（3組で6人）
        }
      }
      if (el >= go.d - (soft ? 100 : 170) && !go.finalHit){ go.finalHit = true; if (window.SFX) SFX.play('gateFinal'); }
      const e = soft ? k : clamp01((el - 1560) / (go.d - 1560)), R = A.r;
      g.globalCompositeOperation = 'source-over';
      if (e > 0){ const RR = R * (1 + e * 9), q = g.createRadialGradient(cx, cy, RR * .1, cx, cy, RR); q.addColorStop(0, 'rgba(240,236,224,' + (.4 * e) + ')'); q.addColorStop(.5, 'rgba(96,84,120,' + (.65 * e) + ')'); q.addColorStop(1, 'rgba(18,10,28,' + e + ')'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, A.W, A.H); g.fillStyle = '#120a1c'; g.globalAlpha = Math.max(0, e - .6) * 2.5; g.fillRect(0, 0, A.W, A.H); }
      if (sc && !soft){ sc.style.setProperty('--suck', e.toFixed(3)); sc.style.setProperty('--rush', Math.sin(Math.PI * k).toFixed(3)); }
      if (k >= 1 && !go.done){ go.done = true; setTimeout(go.cb, 0); }
      if (go && go.done && el > go.d + 400 && cv.isConnected) restore(sc); // 窓を閉じて戻ったときは、待機にもどす
    }
    const host = cv.parentNode; if (host) host.style.setProperty('--pulse', (beatK * .5 + flash * .5).toFixed(3));
  }
  /* 絵を替える。表示の倍率（px ÷ 元の絵の高さ）を保つので、人物の頭の大きさは変わらない。足の位置（下のまん中）もそのまま */
  function swap(f, name){ const im = f.im, pre = f.pre[name]; if (!im || !pre) return; im.src = pre.src; if (pre.naturalHeight) f.el.style.height = (pre.naturalHeight * f.k) + 'px'; }
  function restore(sc){ const box = sc.querySelector('#cast'); if (box) box.classList.remove('diving');
    for (const f of go.cast){ f.el.classList.remove('launched'); f.el.style.removeProperty('transform'); f.el.style.removeProperty('opacity'); if (f.im) f.im.src = f.src; }
    sc.style.removeProperty('--suck'); sc.style.removeProperty('--rush'); go = null; dispatchEvent(new Event('resize')); }
  function collectCast(){ const box = cv.parentNode.querySelector('#cast'); if (!box) return []; box.classList.add('diving');
    return [...box.querySelectorAll('span[data-g]')].map((el, i) => { const gr = GROUPS.find(q => q.id === el.dataset.g), im = el.querySelector('img'), pre = {};
      if (gr.lift){ const p = new Image(); p.src = el.dataset.lift; pre[gr.lift] = p; } { const p = new Image(); p.src = el.dataset.leap; pre[gr.leap] = p; }
      const k = el.offsetHeight / (im.naturalHeight || el.offsetHeight || 1);
      return {el, im, src: im.src, i, x: el.offsetLeft, y: el.offsetTop, h: el.offsetHeight, k, lag: gr.lag, lift: gr.lift, leap: gr.leap, pre, lifted: false, leapt: false, hit: false}; }); }
  function spawn(any){ const cols = ['#f1e6c8', '#dde6ef', '#e8dcc0']; return {x: Math.random() * A.W, y: any ? Math.random() * A.H : A.H + 5, v: 10 + Math.random() * 22, w: .6 + Math.random(), ph: Math.random() * 6, r: 2 + Math.random() * 3.5, a: .18 + Math.random() * .25, c: cols[Math.floor(Math.random() * cols.length)], l: 3 + Math.random() * 5}; }
  function start(c, o = {}){ stop(); cv = c; g = cv.getContext('2d'); soft = !!o.soft; first = o.first !== false; fit(); t0 = performance.now(); pts = []; go = null; lastBar = -1; addEventListener('resize', fit); raf = requestAnimationFrame(frame); }
  function stop(){ if (raf) cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', fit); }
  /* 3組が鏡へ入ってから cb。動きを減らす設定は短い暗転だけ。二重タップは無視 */
  function enter(cb){ if (!cv || !raf){ cb(); return; } if (go) return;
    const reduce = soft || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); if (reduce) soft = true;
    go = {t: performance.now(), d: soft ? D_SOFT : D, cb, done: false, cast: soft ? [] : collectCast(), finalHit: false};
    if (window.SFX) SFX.play('gateLift');
    const thisGo = go; setTimeout(() => { if (go === thisGo && !go.done){ go.done = true; cb(); } }, go.d + 250);
  }
  return {start, stop, enter, ART, GROUPS, MIR, geometry, flightPoint, get state(){ return {t: cv ? (performance.now() - t0) / 1000 : 0, first, go: !!go, bar: lastBar, beat: beat(performance.now())}; }};
})();
window.RIT = RIT;
