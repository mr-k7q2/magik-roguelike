/* タイトルの儀式（構図C・神聖な鏡と嵐。ti-yo 2026-12-27 14:06〜14:48 春さんの修正）
   門は宝石のない神聖な楕円の鏡（光は原画に描き込み済み）。外側に穏やかな光芒と光の粒。門の向こうの人影は出さない。
   嵐: 暗い雲が速さのちがう層で横へ流れる・遠くの稲光は短く穏やか（全画面の白い点滅はしない）・砂粒と埃の風の線（手前ほど速い）。
   6人は3つの組で待つ（主人公ひとり／炎と氷が肩を貸しあう2人／モカとネコが倒れたキノコを介抱する3人）。
   遠近: 背景の階段の段ごとに、足の高さで大きさが決まる（同じ段なら原画どうしの体格の比のまま、奥の段ほど小さい）。
   風: 体・足・顔は動かさず、マフラー・マント・髪・帽子の先だけを局所マスク（wind_<絵>.webp）でたなびかせる。風向きは同じ、位相と強さは人ごとにちがう。
   「はじめる」で 2人と3人の組が立ち上がり、3組がそれぞれひとかたまりのまま、別の弧で鏡へ飛び込む（縮み方は奥行きと鏡までの距離に合わせる）。
   動きを減らす設定は0.35秒、嵐も風も止める。 */
const RIT = (() => {
  /* 画面に対する割合。depth = [足の y, 大きさ] の点（3人組の床を1）。足が下（手前）ほど大きく、上の段（奥）ほど小さい。点のあいだは直線でつなぐ。
     mr = 鏡の奥行きでの大きさ。基準の大きさ k0 = min(kw×幅, kh×高さ) ÷ 3人の絵の幅（725）。組は [x, 足の y]。
     主人公はいちばん手前、3人組は少し奥の床、2人組は上の段（横の画面では鏡に重ならないよう左寄り） */
  const ART = {
    tall: {gate: [.80, .215], gw: .40, gmaxH: .30, kw: .60, kh: .40, depth: [[.535, .74], [.775, 1], [.825, 1.14]], mr: .42, groups: {blue: [.20, .825], trio: [.645, .775], pair: [.71, .535]}},
    wide: {gate: [.81, .225], gw: .18, gmaxH: .40, kw: .37, kh: .66, depth: [[.51, .72], [.78, 1], [.86, 1.16]], mr: .42, groups: {blue: [.19, .86], trio: [.47, .78], pair: [.64, .51]}},
  };
  /* 組。members はゲームのキャラの id（主人公は ''）。size は待つ絵の画素。heads は人ごとの頭の幅（原画の画素・目安）。
     leapK: 飛ぶ絵の倍率（主人公の元の飛び込み絵は、元の立ち絵と同じ高さで同じ頭の大きさになるよう描かれている） */
  const GROUPS = [
    {id: 'blue', members: [''], wait: 'hero_ground', lift: null, leap: 'hero_title_c_title_dive', leapK: 476 / 402, lag: 480, size: [393, 476], heads: {'': 145}, wind: 'wind_hero_ground', ws: 1.0, wp: 0},
    {id: 'pair', members: ['goggle', 'yuki'], wait: 'c_pair_wait', lift: 'c_pair_lift', leap: 'c_pair_leap', leapK: 1, lag: 590, size: [539, 483], heads: {goggle: 167, yuki: 135}, wind: 'wind_c_pair_wait', ws: .8, wp: 1.9},
    {id: 'trio', members: ['mocha', 'kinoko', 'neko'], wait: 'c_trio_wait', lift: 'c_trio_lift', leap: 'c_trio_leap', leapK: 1, lag: 700, size: [725, 441], heads: {mocha: 167, kinoko: 138, neko: 145}, wind: 'wind_c_trio_wait', ws: .9, wp: 3.7},
  ];
  const MIRROR = 'c_mirror_sacred', MR = 1384 / 1016;
  const MIR = {cx: .47, cy: .495, rx: .335, ry: .35, rot: .03}; // 鏡の絵の中の、鏡面の楕円（絵の幅・高さに対する割合と傾き）
  const LIFT = 180, DUR = 820, D = 1950, D_SOFT = 350;
  let floorMax = 1, floorX = 0; // 足の高さの上限（ボタンの上端）と、それをかける横の範囲（ボタンの左端より右に体がかかる組だけ）。castOn が決める
  let cv = null, g = null, fg = null, gf = null, raf = 0, t0 = 0, last = 0, first = true, soft = false, A = null, dust = [], fore = [], motes = [], go = null, lastBar = -1, flash = 0, beatK = 0, bolt = null, nextBolt = 0, winds = [], windT = 0;
  const BPM = 72; // タイトル曲（SONG.title）の速さ
  /* 風の強さ（全員・全部の砂粒で同じ）: 強い風 ＋ 不規則な突風（いくつもの波を重ね、ときどき強い突風が来る） */
  let gusts = [], gustNext = 1.2;
  function windAt(t){ if (t > gustNext) { gusts.push({t, a: .6 + Math.random() * .7, d: .7 + Math.random() * 1.1}); gustNext = t + 1.4 + Math.random() * 3.2; gusts = gusts.filter(q => t - q.t < 4); }
    let g = .78 + .14 * Math.sin(t * .63) + .09 * Math.sin(t * 1.71 + 1.3) + .05 * Math.sin(t * 3.9 + .4);
    for (const q of gusts) { const u = (t - q.t) / q.d; if (u > 0 && u < 1) g += q.a * Math.sin(Math.PI * u) ** 2; } return g; }
  const clamp01 = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a);
  /* 組ごとの弧。進み u で鏡の中心へ。大きさは遠近どおり（endScale は鏡の奥行きでの大きさ÷その組の大きさ）、最後に鏡の中へ吸いこまれて消える。テストのため純粋な関数 */
  function flightPoint(start, target, progress, index, width, endScale = .45){
    const u = clamp01(progress), q = u * u * (3 - 2 * u), wave = Math.sin(Math.PI * u), inn = Math.pow(clamp01((u - .78) / .22), 1.5);
    return {x: start.x + (target.x - start.x) * q + (index - 1) * width * .07 * wave,
      y: start.y + (target.y - start.y) * q - Math.max(30, width * (.10 + index * .035)) * wave,
      scale: 1 / (1 + q * (1 / endScale - 1)) * (1 - .9 * inn), tilt: (target.x >= start.x ? 1 : -1) * (10 + index * 6) * wave,
      opacity: u < .80 ? 1 : Math.max(0, (1 - u) / .20)};
  }
  /* 段の大きさ: 足の高さ y での倍率（3人組の床が1） */
  const depthAt = (b, y) => { const P = b.depth; if (y <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return P[i - 1][1] + (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]) * (P[i][1] - P[i - 1][1]); const [a, b2] = P.slice(-2); return b2[1] + (y - b2[0]) / (b2[0] - a[0]) * (b2[1] - a[1]); };
  /* 鏡と組の位置と大きさ（画面の px）。groups[id] = [x割合, 足のy割合, k（原画1画素あたりの px）] */
  function geometry(w, h){
    const b = ART[w > h ? 'wide' : 'tall'];
    let gw = w * b.gw; if (gw * MR > h * b.gmaxH) gw = h * b.gmaxH / MR;
    const gh = gw * MR, cx = w * b.gate[0], cy = h * b.gate[1], k0 = Math.min(b.kw * w, b.kh * h) / 725;
    const groups = Object.fromEntries(Object.entries(b.groups).map(([id, [x, y0]]) => { const y = x + .14 > floorX ? Math.min(y0, floorMax) : y0; return [id, [x, y, k0 * depthAt(b, y)]]; }));
    return {W: w, H: h, s: gw / 250, gate: [cx, cy], gw, gh, c: [cx + (MIR.cx - .5) * gw, cy + (MIR.cy - .5) * gh], rx: MIR.rx * gw, ry: MIR.ry * gh, rot: MIR.rot, r: Math.min(MIR.rx * gw, MIR.ry * gh), k0, mr: b.mr, depth: y => depthAt(b, y), groups};
  }
  function fit(){ const d = Math.min(1.5, devicePixelRatio || 1); for (const [c, x] of [[cv, g], [fg, gf]]) { if (!c) continue; const r = c.getBoundingClientRect(); c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); x.setTransform(d, 0, 0, d, 0, 0); } const r = cv.getBoundingClientRect(); A = geometry(r.width, r.height); }
  // 拍: 曲が鳴っていれば曲の時計、鳴っていなければ同じ速さの自前の時計
  function beat(now){ const m = window.MUS && MUS.pos ? MUS.pos() : null; if (m !== null && m !== undefined) return m / 4; return (now - t0) / 1000 * BPM / 60; }
  function glow(c, x, y, r, col, a){ if (a <= 0 || r <= 0) return; const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = Math.min(1, a); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  /* 鏡面の波紋: 鏡の絵に光は描いてあるので、ふだんはごく薄く。押すと入口が動き出す（速い波紋と渦） */
  function ripples(t, open, rush){
    const [cx, cy] = A.c; g.save(); g.translate(cx, cy); g.rotate(A.rot); g.beginPath(); g.ellipse(0, 0, A.rx, A.ry, 0, 0, Math.PI * 2); g.clip();
    const sp = .22 + rush * 1.6, n = 4;
    for (let k = 0; k < n; k++){ const ph = (((t * sp + k / n) % 1) + 1) % 1; g.beginPath(); g.ellipse(0, A.ry * .12, A.rx * ph, A.ry * ph * .45, 0, 0, Math.PI * 2);
      g.strokeStyle = k % 2 ? '#fff1cf' : '#f4f6fb'; g.lineWidth = Math.max(1, A.rx * .03 * (1 - ph)); g.globalAlpha = open * (1 - ph) * (.05 + .04 * beatK + .05 * flash + .3 * rush); g.stroke(); }
    if (rush > 0){ const rot = t * 2.2; for (let k = 0; k < 3; k++){ g.beginPath(); for (let i = 0; i <= 36; i++){ const u = i / 36, a = rot + k * 2.09 + u * 3.6, x = Math.cos(a) * A.rx * u, y = Math.sin(a) * A.ry * u; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = '#fffaf0'; g.lineWidth = A.rx * .03; g.globalAlpha = .2 * rush; g.stroke(); } }
    g.restore();
  }
  /* 遠くの稲光: 空の奥で短く2回、やわらかく光る。鏡のそばと画面全体には出さない */
  function lightning(t){
    if (soft) return;
    if (!bolt && t > nextBolt){ const x = rnd(.08, .55) * A.W, y = rnd(.04, .22) * A.H, p = [[x, y]]; let px = x, py = y; for (let i = 0; i < 7; i++){ px += rnd(-14, 14) * A.s; py += rnd(8, 16) * A.s; p.push([px, py]); } bolt = {t, x, y, p}; nextBolt = t + rnd(3.5, 8); }
    if (!bolt) return; const e = t - bolt.t; if (e > .36){ bolt = null; return; }
    const a = Math.max(0, 1 - e / .12) * .9 + (e > .16 ? Math.max(0, 1 - (e - .16) / .2) * .6 : 0);
    g.globalCompositeOperation = 'lighter'; glow(g, bolt.x, bolt.y + 30 * A.s, Math.min(A.W, A.H) * .32, '#c9c2ea', a * .16);
    g.beginPath(); bolt.p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = '#f0ecff'; g.lineWidth = 1.3 * Math.max(.6, A.s); g.globalAlpha = a * .45; g.stroke();
  }
  // 風の粒: 奥の埃はゆっくり、中の砂粒、手前（キャラの前）の砂塵と小石は速い。すべて右（鏡）から左へ
  /* 風の粒（大暴風）。奥の埃はゆっくり、中の砂粒、手前の砂礫と小石と雨筋は速く、すべて右上から左下への対角線。
     smoke = 地を這う砂煙（低いところを横に流れる、やわらかいかたまり） */
  const mkDust = (any, layer, kind) => { const near = layer === 2, mid = layer === 1, sk = Math.max(.6, A.W / 600);
    if (kind === 'rain') { const v = (near ? rnd(900, 1300) : rnd(600, 900)) * sk; return {L: layer, rain: true, x: any ? rnd(0, A.W * 1.2) : A.W + rnd(0, A.W * .5), y: any ? rnd(-.1, 1) * A.H : rnd(-.3, .4) * A.H, v, vy: v * .42, len: (near ? rnd(26, 46) : rnd(14, 26)) * sk, a: near ? rnd(.38, .6) : rnd(.2, .34), w: near ? 2.2 : 1.3}; }
    if (kind === 'smoke') { const v = (near ? rnd(260, 420) : rnd(110, 200)) * sk; return {L: layer, smoke: true, x: any ? rnd(-.1, 1.1) * A.W : A.W + rnd(40, 200), y: rnd(near ? .5 : .62, near ? 1.02 : .86) * A.H, v, vy: rnd(-6, 6), r: (near ? rnd(50, 110) : rnd(30, 70)) * sk, a: near ? rnd(.2, .32) : rnd(.12, .2), c: Math.random() < .5 ? '216,190,150' : '180,150,120'}; }
    const v = (near ? rnd(520, 860) : mid ? rnd(160, 300) : rnd(50, 95)) * sk;
    return {L: layer, x: any ? rnd(0, A.W) : A.W + rnd(5, 60), y: any ? (near ? rnd(.3, 1) : mid ? rnd(.25, .95) : rnd(.1, .7)) * A.H : (near ? rnd(.1, .9) : rnd(.05, .8)) * A.H, v, vy: v * (near ? .32 : .18), w: rnd(0, 6), r: near ? rnd(1.8, 4.2) : rnd(.7, 1.8), a: near ? rnd(.28, .5) : mid ? rnd(.18, .32) : rnd(.08, .16), streak: Math.random() < (near ? .4 : .25), rock: near && Math.random() < .45, rot: rnd(0, 6), c: Math.random() < .5 ? '#d8c3a0' : '#b9a58a'}; };
  function drawDust(c, list, dt, t){ const gw = windAt(t); for (const p of list){ const k = .55 + .45 * gw; p.x -= p.v * dt * k; p.y += (p.vy || 0) * dt * k + (p.rain || p.smoke ? 0 : Math.sin(t * 2 + p.w) * .3); p.rot += dt * 6;
      if (p.rain){ c.globalAlpha = p.a; c.strokeStyle = '#e2e7f2'; c.lineWidth = p.w; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.len, p.y - p.len * .42); c.stroke(); continue; }
      if (p.smoke){ const q = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); q.addColorStop(0, `rgba(${p.c},${p.a})`); q.addColorStop(1, `rgba(${p.c},0)`); c.globalAlpha = 1; c.fillStyle = q; c.beginPath(); c.ellipse(p.x, p.y, p.r * 1.6, p.r * .55, 0, 0, Math.PI * 2); c.fill(); continue; }
      c.globalAlpha = p.a; if (p.streak){ c.strokeStyle = p.c; c.lineWidth = p.r * .6; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.v * .07, p.y - (p.vy || 0) * .07); c.stroke(); }
      else if (p.rock){ c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#4a3a33'; c.fillRect(-p.r, -p.r * .7, p.r * 2, p.r * 1.4); c.restore(); }
      else { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); } } }
  function frame(now){
    if (!cv || !cv.isConnected) { stop(); return; } raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    const t = Math.max(0, (now - t0) / 1000), T1 = first ? 1.0 : .2, b = beat(now), bar = Math.floor(b / 4), bf = b - Math.floor(b); if (bar !== lastBar) { lastBar = bar; if (t > T1) flash = 1; } flash = Math.max(0, flash - dt * 1.6); beatK = Math.pow(1 - bf, 3);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, A.W, A.H); if (gf) { gf.globalAlpha = 1; gf.clearRect(0, 0, A.W, A.H); }
    const dark = first ? Math.max(0, 1 - Math.max(0, t - .2) / 1.1) : Math.max(0, 1 - t / .25); if (dark > 0) { g.fillStyle = '#0c0418'; g.globalAlpha = dark * .88; g.fillRect(0, 0, A.W, A.H); }
    const open = clamp01((t - T1 * .6) / .6), el = go ? now - go.t : 0, rush = go ? clamp01(el / 500) : 0;
    lightning(t);
    g.globalCompositeOperation = 'source-over';
    if (!soft){ const want = [30, 40]; for (let L = 0; L < 2; L++){ let n = dust.filter(p => p.L === L && !p.rain && !p.smoke).length; while (n++ < want[L]) dust.push(mkDust(t < .1, L)); } { let n = dust.filter(p => p.rain).length; while (n++ < 22) dust.push(mkDust(t < .1, 1, 'rain')); n = dust.filter(p => p.smoke).length; while (n++ < 8) dust.push(mkDust(t < .1, 1, 'smoke')); } dust = dust.filter(p => p.x > -260 && p.y < A.H + 120); drawDust(g, dust, dt, t);
      if (gf){ { let n = fore.filter(p => !p.rain && !p.smoke).length; while (n++ < 46) fore.push(mkDust(t < .1, 2)); n = fore.filter(p => p.rain).length; while (n++ < 42) fore.push(mkDust(t < .1, 2, 'rain')); n = fore.filter(p => p.smoke).length; while (n++ < 10) fore.push(mkDust(t < .1, 2, 'smoke')); } fore = fore.filter(p => p.x > -260 && p.y < A.H + 120); gf.globalCompositeOperation = 'source-over'; drawDust(gf, fore, dt, t); } }
    g.globalCompositeOperation = 'lighter';
    ripples(t, open, rush);
    // 鏡のまわりの光の粒: 白金色で、ゆっくり昇って消える
    const wantM = soft ? 8 : 22; while (motes.length < wantM) motes.push({x: A.c[0] + rnd(-1.3, 1.3) * A.gw * .7, y: A.c[1] + rnd(-.4, 1.1) * A.gh * .6, v: rnd(6, 16), l: rnd(2, 5), r: rnd(1.2, 2.8) * Math.max(.7, A.s), a: rnd(.25, .5), ph: rnd(0, 6)});
    for (const p of motes){ p.y -= p.v * dt; p.x += Math.sin(t + p.ph) * .15; p.l -= dt; glow(g, p.x, p.y, p.r * 2.6, '#fff3cf', Math.min(1, p.l) * p.a * open); } motes = motes.filter(p => p.l > 0);
    if (!go && !soft && winds.length && now - windT > 33){ windT = now; for (const w of winds) if (w.el.isConnected) w.step(t); }
    if (go){
      const k = clamp01(el / go.d), sc = cv.parentNode, [cx, cy] = A.c;
      if (!soft){
        for (const f of go.cast){
          if (el >= LIFT && !f.lifted && f.lift){ f.lifted = true; swap(f, f.lift, 1); } // 2人・3人の組が立ち上がる（足はそのまま、頭の大きさも同じ倍率）
          const u = clamp01((el - f.lag) / DUR); if (u <= 0) { const pr = clamp01((el - (f.lag - 230)) / 230), dir = cx >= f.x ? 1 : -1; if (pr > 0) f.el.style.transform = `translate(-50%,-100%) rotate(${(dir * 7 * pr).toFixed(2)}deg) scale(${(1 + .05 * pr).toFixed(3)},${(1 - .08 * pr).toFixed(3)})`; continue; } /* ふみきりの前に、鏡の方へ体をかたむけて沈む（向きの絵が届くまでの代わり） */
          if (!f.leapt){ f.leapt = true; swap(f, f.leap, f.leapK); f.el.classList.add('launched'); }
          const p = flightPoint(f, {x: cx, y: cy}, u, f.i, A.W, f.end);
          f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; f.el.style.transform = `translate(-50%,-100%) rotate(${p.tilt}deg) scale(${p.scale})`; f.el.style.opacity = String(p.opacity);
          if (u < 1){ for (let h = 1; h < 4; h++){ const v = flightPoint(f, {x: cx, y: cy}, Math.max(0, u - h * .03), f.i, A.W, f.end); glow(g, v.x, v.y - f.h * .5 * v.scale, (6 + h * 3) * A.s, '#fff4dc', .16 * (1 - u)); } }
          if (u >= .95 && !f.hit){ f.hit = true; if (window.SFX) SFX.play('gateStep', {n: f.i * 3}); } // 組ごとに1回（3組で6人）
        }
      }
      if (el >= go.d - (soft ? 100 : 170) && !go.finalHit){ go.finalHit = true; if (window.SFX) SFX.play('gateFinal'); }
      const e = soft ? k : clamp01((el - 1560) / (go.d - 1560)), R = A.r;
      g.globalCompositeOperation = 'source-over';
      if (e > 0){ const RR = R * (1 + e * 6), q = g.createRadialGradient(cx, cy, RR * .1, cx, cy, RR); q.addColorStop(0, 'rgba(255,248,226,' + (.55 * e) + ')'); q.addColorStop(1, 'rgba(255,240,210,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, A.W, A.H); } /* 鏡の光（暗くしない） */
      /* 同じカメラで連続ズーム: 景色・雲・キャラ・砂ぼこりを、鏡の中心を軸に同じ倍率で寄せる（2026-12-27 春さん「一瞬もとの景色に戻る・消える」） */
      if (sc && !soft){ const pre = clamp01((el - 450) / 1150), sm = pre * pre * (3 - 2 * pre), e2 = clamp01((el - 1150) / (go.d - 1150)), cam = 1 + .2 * sm + Math.pow(e2, 2.2) * 1.05; /* 寄るのは2.25倍まで（大きくしすぎると、スマホで絵の表示が崩れる） */ /* 飛び立つころから、ゆっくり寄りはじめ、鏡に入るところで速める（急に寄らない。2026-12-28 春さん） */ sc.style.setProperty('--suck', e.toFixed(3)); sc.style.setProperty('--cam', cam.toFixed(4)); sc.style.setProperty('--fade', (1 - clamp01(e2 * 1.6)).toFixed(3)); /* 寄るにつれて、雲の渦・光の筋・手前の雨を消す（大きくなって画面を暗くおおわないように） */ sc.style.setProperty('--mx', cx.toFixed(1) + 'px'); sc.style.setProperty('--my', cy.toFixed(1) + 'px'); sc.style.setProperty('--rush', Math.min(1, k * 1.4).toFixed(3)); }
      if (!soft) { const wf = flashEl(), w0 = go.d - 520; wf.style.opacity = Math.max(+wf.style.opacity || 0, clamp01((el - w0) / 520)).toFixed(3); } /* 光は明るくなる一方（途中で暗く戻らない） */ /* 最後は光で満たしてから次の画面へ（次の画面で光が引く） */
      if (k >= 1 && !go.done){ go.done = true; const G = go; setTimeout(() => { G.cb(); flashOut(); }, 0); }
      if (go && go.done && el > go.d + 400 && cv.isConnected) restore(sc); // 窓を閉じて戻ったときは、待機にもどす
    }
    const host = cv.parentNode; if (host) host.style.setProperty('--pulse', (beatK * .5 + flash * .5).toFixed(3));
  }
  /* 絵を替える。倍率（px ÷ 元の絵の高さ）× m を保つので、人物の頭の大きさは変わらない。足の位置（下のまん中）もそのまま */
  function swap(f, name, m){ const im = f.im, pre = f.pre[name]; if (!im || !pre) return;
    /* 前の姿を重ねたまま、新しい絵の準備（デコード）ができてから入れかえる。スマホで一瞬なにも映らない（表示と非表示が高速で切りかわる）のを防ぐ。2026-12-28 実機の動画で確認 */
    if (f.sw) f.sw.forEach(x => x.remove()); const gh = im.cloneNode(); gh.className = 'ghost'; gh.style.height = f.el.offsetHeight + 'px'; f.el.appendChild(gh); f.sw = [gh];
    const dec = x => (x && x.decode ? x.decode() : Promise.resolve()).catch(() => {});
    dec(pre).then(() => { im.style.transition = 'none'; im.style.opacity = '0'; im.src = pre.src; f.el.style.height = ((pre.naturalHeight || f.h / f.k) * f.k * m) + 'px'; return dec(im); }).then(() => requestAnimationFrame(() => { im.style.transition = 'opacity .14s linear'; im.style.opacity = '1'; gh.style.transition = 'opacity .18s linear'; gh.style.opacity = '0'; setTimeout(() => gh.remove(), 240); })); }
  function restore(sc){ const box = sc.querySelector('#cast'); if (box) box.classList.remove('diving');
    for (const f of go.cast){ if (f.sw) f.sw.forEach(x => x.remove()); if (f.im) { f.im.style.opacity = ''; f.im.style.transition = ''; } f.el.classList.remove('launched'); f.el.classList.toggle('windy', !!f.el._wind && !soft); f.el.style.removeProperty('transform'); f.el.style.removeProperty('opacity'); if (f.im) f.im.src = f.src; }
    sc.style.removeProperty('--suck'); sc.style.removeProperty('--rush'); sc.style.removeProperty('--cam'); sc.style.removeProperty('--fade'); { const w = document.getElementById('wflash'); if (w) w.remove(); } go = null; dispatchEvent(new Event('resize')); }
  function collectCast(){ const box = cv.parentNode.querySelector('#cast'); if (!box) return []; box.classList.add('diving');
    return [...box.querySelectorAll('span[data-g]')].map((el, i) => { const gr = GROUPS.find(q => q.id === el.dataset.g), im = el.querySelector('img'), pre = {};
      el.classList.remove('windy');
      if (gr.lift){ const p = new Image(); p.src = el.dataset.lift; pre[gr.lift] = p; } { const p = new Image(); p.src = el.dataset.leap; pre[gr.leap] = p; }
      const k = el.offsetHeight / (im.naturalHeight || gr.size[1]), d = A.groups[gr.id] ? A.depth(A.groups[gr.id][1]) : 1;
      return {el, im, src: im.src, i, x: el.offsetLeft, y: el.offsetTop, h: el.offsetHeight, k, lag: gr.lag, lift: gr.lift, leap: gr.leap, leapK: gr.leapK, end: A.mr / d, pre, lifted: false, leapt: false, hit: false}; }); }
  /* 風でたなびく局所アニメ。待つ絵を canvas に写し、マスクのある画素だけを風下へずらして描きなおす（逆写像なので穴はあかない）。
     マスクのない画素（顔・胴・足）は元の絵のまま一切動かない */
  function wind(el, maskUrl, ws, wp){
    const im = el.querySelector('img'), cvs = document.createElement('canvas'); cvs.className = 'wind'; el.appendChild(cvs);
    const mask = new Image(); mask.src = maskUrl; let src = null, out = null, list = null, W = 0, H = 0; const ctx = cvs.getContext('2d');
    const build = () => { if (!im.complete || !im.naturalWidth || !mask.complete || !mask.naturalWidth) return false; const d = Math.min(1.5, devicePixelRatio || 1), w = Math.round(el.offsetWidth * d), h = Math.round(el.offsetHeight * d); if (w < 4 || h < 4) return false; if (w === W && h === H && src) return true;
      W = w; H = h; cvs.width = w; cvs.height = h; const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d', {willReadFrequently: true});
      x.drawImage(im, 0, 0, w, h); src = x.getImageData(0, 0, w, h); x.clearRect(0, 0, w, h); x.drawImage(mask, 0, 0, w, h); const m = x.getImageData(0, 0, w, h).data;
      out = new ImageData(new Uint8ClampedArray(src.data), w, h); const L = []; for (let i = 0; i < w * h; i++){ const r = m[i * 4]; if (r > 6) L.push(i, r / 255, m[i * 4 + 1] / 255 * Math.PI * 2, m[i * 4 + 2] / 255); } list = Float32Array.from(L); return true; };
    const step = t => { if (!build()) return; const s = src.data, o = out.data, A0 = W * .042 * ws, gust = windAt(t), om = 5.2 + gust * 2.2; /* 突風のときは強く速くはためく */
      for (let n = 0; n < list.length; n += 4){ const i = list[n], wv = list[n + 1], ph = list[n + 2] + wp, st = list[n + 3], x = i % W, y = (i - x) / W, a = A0 * wv * st * gust;
        const dx = a * (.62 + .38 * Math.sin(om * t + ph + x * .045)), dy = a * .32 * Math.sin(om * 1.35 * t + ph * 1.3 + y * .05);
        const sx = Math.round(x + dx), sy = Math.round(y + dy), j = i * 4; if (sx < 0 || sy < 0 || sx >= W || sy >= H){ o[j + 3] = 0; continue; } const k = (sy * W + sx) * 4; o[j] = s[k]; o[j + 1] = s[k + 1]; o[j + 2] = s[k + 2]; o[j + 3] = s[k + 3]; }
      ctx.putImageData(out, 0, 0); };
    const w = {el, step, reset: () => { W = 0; H = 0; }}; el._wind = w; winds.push(w); return w;
  }
  function start(c, o = {}){ stop(); cv = c; g = cv.getContext('2d'); fg = o.fg || null; gf = fg ? fg.getContext('2d') : null; soft = !!o.soft || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); first = o.first !== false; fit(); t0 = performance.now(); last = 0; dust = []; fore = []; motes = []; bolt = null; nextBolt = first ? 2.2 : 1.2; go = null; lastBar = -1; winds = winds.filter(w => w.el.isConnected); addEventListener('resize', fit); raf = requestAnimationFrame(frame); }
  /* 鏡に入ったあとの光。画面の外（body）に置くので、次の画面に切りかわっても残る */
  function flashEl(){ let w = document.getElementById('wflash'); if (!w) { w = document.createElement('div'); w.id = 'wflash'; w.setAttribute('aria-hidden', 'true'); document.body.appendChild(w); } w.style.transition = 'none'; return w; }
  function flashOut(){ const w = document.getElementById('wflash'); if (!w) return; setTimeout(() => requestAnimationFrame(() => { w.style.transition = 'opacity .7s ease-in-out'; w.style.opacity = '0'; setTimeout(() => { if (w.style.opacity === '0') w.remove(); }, 800); }), 260); } /* 次の画面が出きってから、ゆっくり引く */
  function stop(){ if (raf) cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', fit); }
  /* 3組が鏡へ入ってから cb。動きを減らす設定は短い暗転だけ。二重タップは無視 */
  function enter(cb){ if (!cv || !raf){ cb(); return; } if (go) return;
    const reduce = soft || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); if (reduce) soft = true;
    go = {t: performance.now(), d: soft ? D_SOFT : D, cb, done: false, cast: soft ? [] : collectCast(), finalHit: false};
    if (window.SFX) SFX.play('gateLift');
    const thisGo = go; setTimeout(() => { if (go === thisGo && !go.done){ go.done = true; cb(); flashOut(); } }, go.d + 250);
  }
  return {start, stop, enter, wind, windAt: t => windAt(t), setFloor: (v, x = 0) => { floorMax = v > .3 && v <= 1 ? v : 1; floorX = x; }, ART, GROUPS, MIR, MIRROR, geometry, flightPoint, get winds(){ return winds.filter(w => w.el.isConnected).length; }, get state(){ return {t: cv ? (performance.now() - t0) / 1000 : 0, first, go: !!go, bar: lastBar, beat: beat(performance.now()), bolt: !!bolt, soft}; }};
})();
window.RIT = RIT;
