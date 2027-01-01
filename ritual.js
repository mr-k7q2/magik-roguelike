/* タイトルの儀式（構図C・神聖な鏡と嵐。ti-yo 2026-12-27 14:06〜14:48 春さんの修正）
   門は宝石のない神聖な楕円の鏡（光は原画に描き込み済み）。外側に穏やかな光芒と光の粒。門の向こうの人影は出さない。
   嵐: 暗い雲が速さのちがう層で横へ流れる・遠くの稲光は短く穏やか（全画面の白い点滅はしない）・砂粒と埃の風の線（手前ほど速い）。
   6人は3つの組で待つ（主人公ひとり／炎と氷が肩を貸しあう2人／モカとネコが倒れたキノコを介抱する3人）。
   遠近: 背景の階段の段ごとに、足の高さで大きさが決まる（同じ段なら原画どうしの体格の比のまま、奥の段ほど小さい）。
   風: 描き下ろし8枚から主人公は穏やかな3コマだけを使い、他の2組は8枚の風を維持。足と頭を合わせる。
   「はじめる」で 2人と3人の組が立ち上がり、3組がそれぞれひとかたまりのまま、別の弧でネヴラ界の空の裂け目へ飛び込む（縮み方は奥行きと鏡までの距離に合わせる）。
   動きを減らす設定は0.35秒、嵐も風も止める。 */
const RIT = (() => {
  /* 画面に対する割合。depth = [足の y, 大きさ] の点（3人組の床を1）。足が下（手前）ほど大きく、上の段（奥）ほど小さい。点のあいだは直線でつなぐ。
     mr = 裂け目の奥行きでの大きさ。基準の大きさ k0 = min(kw×幅, kh×高さ) ÷ 3人の絵の幅（725）。組は [x, 足の y]。
     主人公はいちばん手前、3人組は少し奥の床、2人組は上の段（横の画面では鏡に重ならないよう左寄り） */
  const INTEGRATED_RIFT = !!(window.D?.ASSET_REVISIONS?.ground_bg_nevra_tall && window.D?.ASSET_REVISIONS?.ground_bg_nevra_wide);
  const ART = {
    tall: {gate: INTEGRATED_RIFT ? [.735,.223] : [.80, .215], gw: .40, gmaxH: .30, kw: .60, kh: .40, depth: [[.539, .74], [.770, 1], [.801, 1.14]], mr: .42, groups: {blue: [.26, .801], trio: [.67, .770], pair: [.54, .539]}},
    wide: {gate: INTEGRATED_RIFT ? [.754,.238] : [.81, .225], gw: .18, gmaxH: .40, kw: .37, kh: .66, depth: [[.64, .58], [.78, 1], [.86, 1.16]], mr: .42, groups: {blue: [.19, .86], trio: [.47, .78], pair: [.65, .64]}},
  };
  /* 各組は同じ原画キャンバスと足のアンカー。既存の奥行きと飛び込み時刻を維持する。
     画像名は新しい版の専用ディレクトリで解決（更新前のブラウザキャッシュを使わない）。
     poses: ボタンを押してからの時刻[ms]。主人公は地面に立ったまま箒を掴み、他の組は肩を貸したままゆっくり裂け目へ向く。 */
  const GROUPS = [
    // 主人公だけは風に踏ん張る。箒を地上でキャッチしてから騎乗する。顔まで左右に動く強い風の3〜5コマを出さず、緩い髪・服の揺れを選ぶ。
    // windFitは元の待機絵と風原画の足・頭の差を測って合わせる定数（毎コマ揺らす拡縮ではない）。
    {id: 'blue', members: [''], wait: 'hero_ground', lift: 'hero_title_rise', leap: 'hero_title_c_title_dive', leapK: 1, lag: 1050, dur: 820, size: [560, 480], heads: {'': 145}, wind: 'hero_ground_wind_sheet', period: 2.15, phase: 0, windOrder: [0,0,1,1,7,7,1,0], windFit: [1.045,-3.2,-11.8], broomStart: 70, broomReach: 770, broomTarget: {x:30,y:242,w:322,tilt:7}, poses: [[350,'hero_title_ground_reach'], [770,'hero_title_ground_catch'], [995,'hero_title_mount_broom'], [1160,'hero_title_c_title_dive']]},
    // 炎と氷の肩を貸し合う組は自動中割りで顔・肩・杖がにじむため、原画だけを使う。
    {id: 'pair', authoredOnly: true, members: ['goggle', 'yuki'], wait: 'c_pair_wait', lift: 'c_pair_rise', leap: 'c_pair_leap', leapK: 1, lag: 590, size: [660, 500], heads: {goggle: 167, yuki: 135}, wind: 'c_pair_wait_wind_sheet', period: 1.22, phase: .31, windFit: [1.08,-49,-30], poses: [[120,'c_pair_rise'], [280,'c_pair_turn'], [480,'c_pair_push'], [590,'c_pair_leap']]},
    {id: 'trio', members: ['mocha', 'kinoko', 'neko'], wait: 'c_trio_wait', lift: 'c_trio_rise', leap: 'c_trio_leap', leapK: 1, lag: 700, size: [730, 480], heads: {mocha: 167, kinoko: 138, neko: 145}, wind: 'c_trio_wait_wind_sheet', period: 1.13, phase: .67, windFit: [1.03,-24,-4], poses: [[160,'c_trio_rise'], [330,'c_trio_turn'], [560,'c_trio_push'], [700,'c_trio_leap']]},
  ];
  const ASSET = n => window.D?.assetUrl ? window.D.assetUrl('title-motion-v2/'+n) : `assets/title-motion-v2/${n}.webp`;
  const poseAt = (q, el) => q.poses.reduce((name, [at, pose]) => el >= at ? pose : name, q.wait);
  const windFrame = (q, t) => { const n = Math.floor((t / q.period + q.phase) * 8) % 8; return q.windOrder ? q.windOrder[n] : n; };
  const windSample = (q,t) => { const n=(t/q.period+q.phase)*8, i=Math.floor(n)%8, k=q.windOrder?q.windOrder[i]:i, next=q.windOrder?q.windOrder[(i+1)%8]:(i+1)%8,j=q.authoredOnly||k===next?0:Math.floor((n-Math.floor(n))*3);return {i,j,n:k}; };
  const betweenName=(q,i,j)=>'inbetween/'+q.id+'_pose'+i+'_'+j;
  // Keep the original keyframe times, insert two real raster in-betweens in every interval.
  // The keyframe name remains independently visible for debugging and delayed decode fallback.
  function poseSample(q,el){
    if(q.authoredOnly){const pose=poseAt(q,el);return {pose,frame:pose};}
    let prev=0,pose=q.wait;
    for(let i=0;i<q.poses.length;i++){
      const [at,next]=q.poses[i];
      if(el<at){const j=Math.min(2,Math.floor(3*Math.max(0,el-prev)/(at-prev)));return {pose,next,frame:j?betweenName(q,i,j):pose};}
      prev=at;pose=next;
    }
    return {pose,frame:pose};
  }
  const TITLE_GATE = window.D?.ASSET_REVISIONS?.title_nevra_gate ? 'title_nevra_gate' : 'c_mirror_sacred';
  const MIRROR = TITLE_GATE, MR = TITLE_GATE==='title_nevra_gate'?1384/1021:1384/1016; // compatibility alias only
  const MIR = {cx: .47, cy: .495, rx: .335, ry: .35, rot: .03}; // 鏡の絵の中の、鏡面の楕円（絵の幅・高さに対する割合と傾き）
  const DUR = 820, D = 1950, D_SOFT = 350;
  let floorMax = 1, floorX = 0; // 足の高さの上限（ボタンの上端）と、それをかける横の範囲（ボタンの左端より右に体がかかる組だけ）。castOn が決める
  let cv = null, g = null, fg = null, gf = null, raf = 0, t0 = 0, last = 0, first = true, soft = false, A = null, dust = [], fore = [], motes = [], go = null, lastBar = -1, flash = 0, beatK = 0, bolt = null, nextBolt = 0, winds = [], windT = 0;
  const BPM = 72; // タイトル曲（SONG.title）の速さ
  /* 風の強さ（全員・全部の砂粒で同じ）: 強い風 ＋ 不規則な突風（いくつもの波を重ね、ときどき強い突風が来る） */
  let gusts = [], gustNext = 1.2;
  function windAt(t){ if (t > gustNext) { gusts.push({t, a: .6 + Math.random() * .7, d: .7 + Math.random() * 1.1}); gustNext = t + 1.4 + Math.random() * 3.2; gusts = gusts.filter(q => t - q.t < 4); }
    let g = .78 + .14 * Math.sin(t * .63) + .09 * Math.sin(t * 1.71 + 1.3) + .05 * Math.sin(t * 3.9 + .4);
    for (const q of gusts) { const u = (t - q.t) / q.d; if (u > 0 && u < 1) g += q.a * Math.sin(Math.PI * u) ** 2; } return g; }
  const clamp01 = v => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a);
  /* 組ごとの弧。進み u で裂け目の開口中心へ。大きさは遠近どおり（endScale は裂け目の奥行きでの大きさ÷その組の大きさ）、最後に裂け目の向こうへ消える。テストのため純粋な関数 */
  function flightPoint(start, target, progress, index, width, endScale = .45){
    const u = clamp01(progress), q = u * u * (3 - 2 * u), wave = Math.sin(Math.PI * u), inn = Math.pow(clamp01((u - .78) / .22), 1.5);
    // 主人公は後ろへ振りかぶらず、箒の方へまっすぐ進む。体を大きく傾けない。
    // 2人・3人組の元の弧と傾きはそのまま。
    const hero=index===0, lift=hero?Math.max(20,width*.062)*wave*wave:Math.max(30,width*(.10+index*.035))*wave;
    return {x: start.x + (target.x - start.x) * q + (hero ? 0 : (index - 1) * width * .07 * wave),
      y: start.y + (target.y - start.y) * q - lift,
      scale: 1 / (1 + q * (1 / endScale - 1)) * (1 - .9 * inn), tilt: (target.x >= start.x ? 1 : -1) * (hero ? 3.5*wave*wave : (10 + index * 6) * wave),
      opacity: u < .80 ? 1 : Math.max(0, (1 - u) / .20)};
  }
  /* 段の大きさ: 足の高さ y での倍率（3人組の床が1） */
  const depthAt = (b, y) => { const P = b.depth; if (y <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return P[i - 1][1] + (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]) * (P[i][1] - P[i - 1][1]); const [a, b2] = P.slice(-2); return b2[1] + (y - b2[0]) / (b2[0] - a[0]) * (b2[1] - a[1]); };
  /* 鏡と組の位置と大きさ（画面の px）。groups[id] = [x割合, 足のy割合, k（原画1画素あたりの px）] */
  function geometry(w, h){
    const portrait = w <= h, b = ART[portrait ? 'tall' : 'wide'];
    // Fit the entire painted city into the available space, rather than
    // lifting individual characters away from their painted ground.
    const groundFit = portrait ? Math.min(1, floorMax/b.groups.blue[1]) : 1;
    let gw = w * b.gw; if (gw * MR > h * b.gmaxH) gw = h * b.gmaxH / MR;
    const gh = gw * MR, cx = w * b.gate[0], cy = h * b.gate[1] * groundFit, k0 = Math.min(b.kw * w, b.kh * h * groundFit) / 725 * Math.sqrt(groundFit);
    // Use the visible width of each sprite, not a universal 14% padding. On
    // a short landscape screen that padding incorrectly lifted the pair into
    // the sky above the ruined-city terrace even though neither touched the menu.
    const rightPx={blue:200,pair:280,trio:360};
    const groups = Object.fromEntries(Object.entries(b.groups).map(([id, [anchorX, y0]]) => {
      // A taller landscape keeps the menu below the terrace, leaving extra
      // space on its right side; a short landscape preserves the menu gap.
      const x = !portrait && id === "pair" && floorMax >= y0 + .02 ? .69 : anchorX;
      const right=x+rightPx[id]*k0*depthAt(b,y0)/w;
      const y = portrait ? y0 * groundFit : right > floorX ? Math.min(y0, floorMax) : y0;
      return [id, [x, y, k0 * depthAt(b, y/groundFit)]];
    }));
    return {W: w, H: h, s: gw / 250, gate: [cx, cy], gw, gh, c: INTEGRATED_RIFT ? [cx,cy] : [cx + (MIR.cx - .5) * gw, cy + (MIR.cy - .5) * gh], rx: MIR.rx * gw, ry: MIR.ry * gh, rot: MIR.rot, r: Math.min(MIR.rx * gw, MIR.ry * gh), k0, groundFit, mr: b.mr, depth: y => depthAt(b, y/groundFit), groups};
  }
  function fit(){ const d = Math.min(1.5, devicePixelRatio || 1); for (const [c, x] of [[cv, g], [fg, gf]]) { if (!c) continue; const r = c.getBoundingClientRect(), w=Math.round(r.width*d), h=Math.round(r.height*d); // 初期読み込み時の同一寸法の resize で canvas を消さない。
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;} x.setTransform(d, 0, 0, d, 0, 0); } const r = cv.getBoundingClientRect(); A = geometry(r.width, r.height); }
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
    if(!INTEGRATED_RIFT&&TITLE_GATE==='c_mirror_sacred')ripples(t, open, rush); // the asymmetric Nevra fissure never has mirror ripples
    // 鏡のまわりの光の粒: 白金色で、ゆっくり昇って消える
    const wantM = soft ? 8 : 22; while (motes.length < wantM) motes.push({x: A.c[0] + rnd(-1.3, 1.3) * A.gw * .7, y: A.c[1] + rnd(-.4, 1.1) * A.gh * .6, v: rnd(6, 16), l: rnd(2, 5), r: rnd(1.2, 2.8) * Math.max(.7, A.s), a: rnd(.25, .5), ph: rnd(0, 6)});
    for (const p of motes){ p.y -= p.v * dt; p.x += Math.sin(t + p.ph) * .15; p.l -= dt; glow(g, p.x, p.y, p.r * 2.6, '#fff3cf', Math.min(1, p.l) * p.a * open); } motes = motes.filter(p => p.l > 0);
    if (!go && !soft && winds.length && now - windT > 15){ windT = now; for (const w of winds) if (w.el.isConnected) w.step(now/1000); }
    if (go){
      const k = clamp01(el / go.d), sc = cv.parentNode, [cx, cy] = A.c;
      if (!soft){
        for (const f of go.cast){
          // 画素から事前補間した中割りのみを表示。元の決め絵を飛ばさず、未読込なら直前の表示を維持。
          const sample=poseSample(f.gr,el);
          if(sample.frame!==f.frame){
            if(sample.frame!==sample.pose&&f.pre[sample.pose]?.ready&&f.pre[sample.next]?.ready&&f.pre[sample.frame]?.ready)swap(f,sample.frame,sample.pose);
            else if(sample.pose!==f.pose)swap(f,sample.pose);
          }
          if (f.gr.id === 'blue') flyBroom(f, el);
          const u = clamp01((el - f.lag) / (f.gr.dur || DUR));
          if (u <= 0 || (f.gr.id==='blue' && !['hero_title_mount_broom','hero_title_c_title_dive'].includes(f.pose))) continue;
          if (!f.leapt){ f.leapt = true; f.el.classList.add('launched'); }
          const p = flightPoint(f, {x: cx, y: cy}, u, f.i, A.W, f.end);
          f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; f.el.style.transform = `translate(-50%,-100%) rotate(${p.tilt}deg) scale(${p.scale})`; f.el.style.opacity = String(p.opacity); f.el.style.zIndex=String(10+Math.round(p.y/A.H*100));
          if (u < 1){ for (let h = 1; h < 4; h++){ const v = flightPoint(f, {x: cx, y: cy}, Math.max(0, u - h * .03), f.i, A.W, f.end); glow(g, v.x, v.y - f.h * .5 * v.scale, (6 + h * 3) * A.s, '#fff4dc', .16 * (1 - u)); } }
          if (u >= .95 && !f.hit){ f.hit = true; if (window.SFX) SFX.play('gateStep', {n: f.i * 3}); } // 組ごとに1回（3組で6人）
        }
      }
      if (el >= go.d - (soft ? 100 : 75) && !go.finalHit){ go.finalHit = true; if (window.SFX) SFX.play('gateFinal'); }
      const e = soft ? k : clamp01((el - 1560) / (go.d - 1560)), R = A.r;
      g.globalCompositeOperation = 'source-over';
      if (e > 0){ const RR = R * (1 + e * 6), q = g.createRadialGradient(cx, cy, RR * .1, cx, cy, RR); q.addColorStop(0, 'rgba(255,248,226,' + (.55 * e) + ')'); q.addColorStop(1, 'rgba(255,240,210,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, A.W, A.H); } /* 鏡の光（暗くしない） */
      /* 同じカメラで連続ズーム: 景色・雲・キャラ・砂ぼこりを、裂け目の開口中心を軸に同じ倍率で寄せる（2026-12-27 春さん「一瞬もとの景色に戻る・消える」） */
      if (sc && !soft){ const pre = clamp01((el - 450) / 1150), sm = pre * pre * (3 - 2 * pre), e2 = clamp01((el - 1150) / (go.d - 1150)), cam = 1 + .2 * sm + Math.pow(e2, 2.2) * 1.05; /* 寄るのは2.25倍まで（大きくしすぎると、スマホで絵の表示が崩れる） */ /* 飛び立つころから、ゆっくり寄りはじめ、裂け目を越えるところで速める（急に寄らない。2026-12-28 春さん） */ sc.style.setProperty('--suck', e.toFixed(3)); sc.style.setProperty('--cam', cam.toFixed(4)); sc.style.setProperty('--fade', (1 - clamp01(e2 * 1.6)).toFixed(3)); /* 寄るにつれて、雲の渦・光の筋・手前の雨を消す（大きくなって画面を暗くおおわないように） */ sc.style.setProperty('--mx', cx.toFixed(1) + 'px'); sc.style.setProperty('--my', cy.toFixed(1) + 'px'); sc.style.setProperty('--rush', Math.min(1, k * 1.4).toFixed(3)); }
      if (!soft) { const wf = flashEl(go), w0 = go.d - 620, u = clamp01((el - w0) / 620), ease = u*u*(3-2*u); wf.style.opacity = Math.max(+wf.style.opacity || 0, ease).toFixed(3); } /* 光は明るくなる一方（途中で暗く戻らない） */ /* 最後は光で満たしてから次の画面へ（次の画面で光が引く） */
      if (k >= 1 && !go.done) finishEntry(go);
      if (go && go.done && el > go.d + 400 && cv.isConnected) restore(sc); // 窓を閉じて戻ったときは、待機にもどす
    }
    const host = cv.parentNode; if (host) host.style.setProperty('--pulse', (beatK * .5 + flash * .5).toFixed(3));
  }
  /* Image要素そのものを先読み/デコード。古いsrcを上書きして空白になる経路をなくす。
     未接続のImageのdecodeは描画の前に済ませ、読み込み失敗時は古い絵を維持する。 */
  function preload(name, im = new Image(), priority='low'){
    const a = {im, ready: false};
    im.alt = '';if(!im.getAttribute('src')){im.fetchPriority=priority;im.decoding='async';}
    const loaded = () => {
      if (!im.naturalWidth) return;
      if (im.decode) im.decode().then(() => a.ready = true, () => {/* 次のロードで再試行 */});
      else a.ready = true;
    };
    im.addEventListener('load', loaded);
    if (!im.getAttribute('src')) im.src = ASSET(name);
    if (im.complete) loaded();
    return a;
  }
  function prepare(el, q){
    const base = el.querySelector('img');
    el._pre = {[q.wait]: preload(q.wait, base)};
    if (soft) return;
    wind(el,q); // 静止画・風シートを優先。入場用の中割りはその後、低優先度で先読み。
    for (const [, name] of q.poses) el._pre[name] ||= preload(name);
    if(!q.authoredOnly)for(let i=0;i<q.poses.length;i++)for(const j of [1,2]){const n=betweenName(q,i,j);el._pre[n]=preload(n);}
    if (q.id === 'blue') el._pre.hero_title_broom = preload('hero_title_broom');
  }
  /* 次の絵への入れ替えは、デコード済みImageのDOM交換を同一フレームで行う。
     準備ができるまでは今の画像（もしくは風のコマ）がそのまま見える。
     長いクロスフェードや別倍率のゴーストは人物を二重に見せるので使わない。 */
  function swap(f, name, pose=name){
    const a = f.pre[name]; if (!f.im || !a || !a.ready || !a.im.naturalWidth) return false;
    const im = a.im;
    if (im !== f.im) f.im.replaceWith(im);
    f.im = im; f.frame = name; f.pose = pose;
    f.el.dataset.pose = pose; f.el.dataset.frame = name;
    f.el.classList.remove('windy');
    return true;
  }
  /* 左手（手前）は全姿で杖を保持。接地したまま右手（奥）を後ろに伸ばすreachまでは箒を別に飛ばす。catchの中割り2枚目で初めて絵に箒が入る。
     実際に描画できた絵を境界にするので、デコードが遅れても箒が瞬間消失したり二重にならない。 */
  function hasCaughtBroom(f){
    return ['hero_title_ground_catch','hero_title_mount_broom','hero_title_c_title_dive'].includes(f.pose)||f.frame==='inbetween/blue_pose1_2';
  }
  function broomArrival(q){const i=q.poses.findIndex(([,n])=>n==='hero_title_ground_catch');const a=q.poses[i-1][0],b=q.poses[i][0];return a+(b-a)*2/3;}
  function broomPoint(q,el,k,x){
    const u=clamp01((el-q.broomStart)/(broomArrival(q)-q.broomStart)),sm=1-Math.pow(1-u,1.7),dest=q.broomTarget;
    const startX=-x-340*k;
    return {u,w:k*(300+(dest.w-300)*sm),x:startX+(dest.x*k-startX)*sm,y:k*(40+(dest.y-40)*sm-32*Math.sin(Math.PI*u)),tilt:-14+(dest.tilt+14)*sm};
  }
  function flyBroom(f, el){
    if (hasCaughtBroom(f)) { if (f.broom) f.broom.remove(); f.broom = null; return; }
    if (el < f.gr.broomStart) return;
    const a = f.pre.hero_title_broom;
    if (!f.broom && a && a.ready) { f.broom = a.im; f.broom.className = 'broom'; f.el.appendChild(f.broom); }
    if (!f.broom) return;
    const p=broomPoint(f.gr,el,f.k,f.x);
    f.broom.style.width = p.w+'px';f.broom.style.left = p.x+'px';f.broom.style.top=p.y+'px';f.broom.style.transform = `rotate(${p.tilt.toFixed(2)}deg)`;
    f.broom.style.opacity='1';f.broom.style.zIndex=p.u<.78?'3':'0';
  }
  function restore(sc){ const box = sc.querySelector('#cast'); if (box) box.classList.remove('diving');
    for (const f of go.cast){ if (f.broom) f.broom.remove(); swap(f, f.gr.wait); f.el.classList.remove('launched'); f.el.dataset.titleRelayout='1'; f.el.style.removeProperty('transform'); f.el.style.removeProperty('opacity');
      if (f.el._wind && !soft) { f.el._wind.reset(true); f.el._wind.step(performance.now()/1000); } }
    sc.style.removeProperty('--suck'); sc.style.removeProperty('--rush'); sc.style.removeProperty('--cam'); sc.style.removeProperty('--fade'); { const w = document.getElementById('wflash'); if (w) w.remove(); } go = null; dispatchEvent(new Event('resize')); }
  function collectCast(){ const box = cv.parentNode.querySelector('#cast'); if (!box) return []; box.classList.add('diving');
    return [...box.querySelectorAll('span[data-g]')].map((el, i) => { const gr = GROUPS.find(q => q.id === el.dataset.g), im = el.querySelector('img'), d = A.groups[gr.id] ? A.depth(A.groups[gr.id][1]) : 1;
      return {el, im, pose: gr.wait, frame: gr.wait, gr, i, x: el.offsetLeft, y: el.offsetTop, h: el.offsetHeight, k: el.offsetHeight / gr.size[1], lag: gr.lag, end: A.mr / d, pre: el._pre || {}, leapt: false, hit: false, broom: null}; }); }
  /* 描き下ろした風コマと事前に作成した中割りを正確に切り出すだけ。主人公の足元を固定し、実行中の画素warpや全体の揺れは使わない。
     初めて描画できたフレームと同時に画像からcanvasへ切り替え、待機終了まで同じアンカーを使う。
     4480/5280/5840pxのシートを巨大DOMレイヤーにせず、小さい表示サイズに直接描く。 */
  function wind(el, q){
    const cvs = document.createElement('canvas'); cvs.className = 'wind'; cvs.setAttribute('aria-hidden', 'true'); el.appendChild(cvs);
    const a = preload(q.wind,new Image(),'auto'), between=q.authoredOnly?[null]:[null,preload('inbetween/'+q.id+'_wind_1'),preload('inbetween/'+q.id+'_wind_2')], ctx = cvs.getContext('2d'); let ix = -1, beganAt=null;
    const step = t => {
      if (!a.ready || a.im.naturalWidth !== q.size[0] * 8 || a.im.naturalHeight !== q.size[1]) return;
      const d = Math.min(1.5, devicePixelRatio || 1), w = Math.round(el.offsetWidth * d), h = Math.round(el.offsetHeight * d); if (w < 4 || h < 4) return;
      if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h; ix = -1; }
      // デコードの早さやタップによる演出時計リセットに関係なく、最初は
      // 待機画に最も近い0コマから始める。位相差は0.8秒で滑らかに導入。
      if(beganAt===null)beganAt=t;
      const elapsed=Math.max(0,t-beganAt), phase=q.phase*Math.min(1,elapsed/.8);
      const {i,j,n}=windSample({...q,phase},elapsed), mid=between[j], use=mid?.ready&&Math.abs(mid.im.naturalWidth/8-q.size[0]*.65)<=1&&Math.abs(mid.im.naturalHeight-q.size[1]*.65)<=1, im=use?mid.im:a.im, cell=use?i:n, key=use?8*j+i:n;
      if (ix !== key){ const [scale,dx,dy]=q.windFit||[1,0,0]; ctx.clearRect(0, 0, w, h); const sw=im.naturalWidth/8,sh=im.naturalHeight; ctx.drawImage(im, cell * sw, 0, sw,sh, dx*w/q.size[0], dy*h/q.size[1], w*scale, h*scale); ix = key; cvs.dataset.frame = String(n);cvs.dataset.inbetween=String(use?j:0); }
      el.classList.add('windy');
    };
    const w = {el, step, reset: (restart=false) => { ix = -1;if(restart)beganAt=null; }}; el._wind = w; winds.push(w); return w;
  }
  function start(c, o = {}){ if(go&&!go.done)go.cover?.remove();stop(); cv = c; g = cv.getContext('2d'); fg = o.fg || null; gf = fg ? fg.getContext('2d') : null; soft = !!o.soft || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); first = o.first !== false; fit(); t0 = performance.now(); last = 0; windT=0; dust = []; fore = []; motes = []; bolt = null; nextBolt = first ? 2.2 : 1.2; go = null; lastBar = -1; winds = winds.filter(w => w.el.isConnected); addEventListener('resize', fit); raf = requestAnimationFrame(frame); }
  /* 裂け目を越えたあとの光。画面の外（body）に置くので、次の画面に切りかわっても残る */
  function flashEl(G){ if(G.cover?.isConnected)return G.cover; document.getElementById('wflash')?.remove(); const w=document.createElement('div'); w.id='wflash';w.setAttribute('aria-hidden','true');document.body.appendChild(w);w.style.transition='none';w.style.pointerEvents='auto';G.cover=w;return w; }
  function flashOut(G){ const w=G.cover;if(!w?.isConnected)return;
    // 新しい画面の初回レイアウトを待つだけ。白い画面で長く止まらない。
    setTimeout(() => { if (!w.isConnected) return; w.style.transition = 'opacity .56s cubic-bezier(.22,.61,.36,1)'; w.style.opacity = '0';
      setTimeout(() => { if (w.isConnected && w.style.opacity === '0') w.remove(); }, 590);
    }, 48);
  }
  function finishEntry(G){ if (go !== G || G.done) return; G.done = true;
    // フレームが落ちても必ず鏡の光が画面を完全に覆ってからDOMを交換する。
    if (!soft) flashEl(G).style.opacity = '1';
    if (!G.finalHit){ G.finalHit = true; if (window.SFX) SFX.play('gateFinal'); }
    setTimeout(() => { if (go !== G) {G.cover?.remove();return;} try { G.cb(); } finally { flashOut(G); } }, 0);
  }
  function stop(){ if (raf) cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', fit); }
  /* 3組がネヴラ界への裂け目を越えてから cb。動きを減らす設定は短い暗転だけ。二重タップは無視 */
  function enter(cb){ if (!cv || !raf){ cb(); return; } if (go) return;
    const reduce = soft || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); if (reduce) soft = true;
    go = {t: performance.now(), d: soft ? D_SOFT : D, cb, done: false, cast: soft ? [] : collectCast(), finalHit: false, cover:null};
    if (window.SFX) SFX.play('gateLift');
    const thisGo = go; setTimeout(() => { if (go === thisGo && !go.done) finishEntry(thisGo); }, go.d + 250);
  }
  return {start, stop, enter, prepare, wind, asset: ASSET, poseAt, poseSample, hasCaughtBroom, broomArrival, broomPoint, windFrame, windSample, windAt: t => windAt(t), setFloor: (v, x = 0) => { floorMax = v > .3 && v <= 1 ? v : 1; floorX = x; if(cv&&!go) fit() }, ART, GROUPS, MIR, MIRROR, TITLE_GATE, INTEGRATED_RIFT, geometry, flightPoint, get winds(){ return winds.filter(w => w.el.isConnected).length; }, get state(){ return {t: cv ? (performance.now() - t0) / 1000 : 0, first, go: !!go, bar: lastBar, beat: beat(performance.now()), bolt: !!bolt, soft}; }};
})();
window.RIT = RIT;
