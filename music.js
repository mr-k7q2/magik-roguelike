'use strict';
// 曲。音のファイルは使わず、その場で組み立てて鳴らす（容量ゼロ・規約なし）。設計: ika
// MUS.play('forest_battle') で鳴る。MUS.stop() でフェードして止まる。MUS.on = false で鳴らさない。
// 森の戦闘曲: 7/8拍子（2+2+3）。16分音符で1小節14コマ。8小節で1巡。巡ごとに少しずつ変わる。
(() => {
  const note = n => 440 * 2 ** ((n - 69) / 12);
  // 小さな乱数（同じ種なら同じ曲になる）
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---- 曲のデータ
  // コード: 低音のルートと、上に重ねる4音（テンションを入れた形）
  const CH = {
    Dmaj9:   {r: 38, v: [54, 57, 61, 64]},       // F# A C# E
    Bm9:     {r: 35, v: [57, 61, 62, 66]},       // A C# D F#
    Gmaj9s11:{r: 43, v: [59, 61, 66, 69]},       // B C# F# A
    A13:     {r: 45, v: [55, 61, 66, 71]},       // G C# F# B
    Fsm9:    {r: 42, v: [57, 61, 64, 68]},       // A C# E G#
    Bbmaj7s11:{r: 46, v: [57, 62, 64, 69]},      // A D E A（#11=E）
  };
  const FOREST = {
    step: 60 / 230 / 2, n: 14, // 8分=230 の 7/8。16分1コマの秒数
    bars: ['Dmaj9', 'Bm9', 'Gmaj9s11', 'A13', 'Dmaj9', 'Fsm9', 'Gmaj9s11', 'Bbmaj7s11'],
    // メロディの短いフレーズ [コマ, 音, 長さ]。巡ごとに少しずつ変える
    mel: [
      [[0, 81, 2], [2, 83, 1], [3, 78, 3], [8, 76, 2], [10, 78, 3]],
      [[0, 74, 2], [3, 76, 2], [6, 78, 1], [8, 73, 4]],
      [[0, 81, 2], [2, 83, 1], [3, 78, 3], [8, 80, 2], [11, 83, 2]],
      [],
    ],
  };

  // ---- 音の部品
  let ac = null, bus = null, master = null, verb = null, dly = null, nbuf = null, timer = null, cur = null, pos = 0, next = 0, R = rng(7), vol = .6;
  function graph(a, dest){ // 部屋の響きとディレイを作る
    const m = a.createGain(), comp = a.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; m.connect(comp); comp.connect(dest);
    const cv = a.createConvolver(), len = a.sampleRate * 2.2, ir = a.createBuffer(2, len, a.sampleRate);
    for (let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    cv.buffer = ir; const vg = a.createGain(); vg.gain.value = .28; cv.connect(vg); vg.connect(m);
    const dl = a.createDelay(1), fb = a.createGain(), dg = a.createGain(), lp = a.createBiquadFilter(); dl.delayTime.value = FOREST.step * 3; fb.gain.value = .32; dg.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 3200;
    dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(dg); dg.connect(m);
    const nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return {m, verb: cv, dly: dl, nbuf: nb};
  }
  // 1音を鳴らす。dry=そのまま、wet=響きへ、echo=ディレイへ、pan=左右
  function out(a, G, node, {pan = 0, wet = 0, echo = 0, v = 1} = {}){
    const g = a.createGain(); g.gain.value = v; node.connect(g); let last = g;
    if (pan && a.createStereoPanner){ const p = a.createStereoPanner(); p.pan.value = pan; g.connect(p); last = p; }
    last.connect(G.m); if (wet) { const w = a.createGain(); w.gain.value = wet; last.connect(w); w.connect(G.verb); } if (echo) { const e = a.createGain(); e.gain.value = echo; last.connect(e); e.connect(G.dly); }
  }
  const env = (a, t, v, at, d, hold = 0) => { const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); if (hold) g.gain.setValueAtTime(v, t + at + hold); g.gain.exponentialRampToValueAtTime(.0004, t + at + hold + d); return g; };
  const osc = (a, type, f, t, end) => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end); return o; };

  const I = { // 楽器
    kick(a, G, t, v){ const o = osc(a, 'sine', 150, t, t + .4), g = env(a, t, .95 * v, .002, .32); o.frequency.exponentialRampToValueAtTime(42, t + .12); o.connect(g); out(a, G, g); },
    snare(a, G, t, v, ghost){ const s = a.createBufferSource(); s.buffer = G.nbuf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = ghost ? 2400 : 1800; f.Q.value = .8; const g = env(a, t, .55 * v, .001, ghost ? .06 : .17); s.connect(f); f.connect(g); s.start(t, Math.random() * .5); s.stop(t + .3); out(a, G, g, {wet: ghost ? 0 : .25, pan: -.1});
      if (!ghost){ const o = osc(a, 'triangle', 220, t, t + .12), g2 = env(a, t, .3 * v, .001, .08); o.frequency.exponentialRampToValueAtTime(160, t + .08); o.connect(g2); out(a, G, g2); } },
    hat(a, G, t, v, open){ const s = a.createBufferSource(); s.buffer = G.nbuf; const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7600; const g = env(a, t, .2 * v, .001, open ? .26 : .035); s.connect(f); f.connect(g); s.start(t, Math.random() * .5); s.stop(t + .4); out(a, G, g, {pan: .25, wet: open ? .1 : 0}); },
    bass(a, G, t, n, d, v, ghost){ const f = note(n), e = t + d + .1, o1 = osc(a, 'sawtooth', f, t, e), o2 = osc(a, 'square', f / 2, t, e), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4;
      lp.frequency.setValueAtTime(ghost ? 500 : 1300, t); lp.frequency.exponentialRampToValueAtTime(ghost ? 200 : 260, t + Math.min(d, .2)); const g = env(a, t, (ghost ? .16 : .42) * v, .004, ghost ? .04 : d * .9);
      const g2 = a.createGain(); g2.gain.value = .5; o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); out(a, G, g); },
    stab(a, G, t, ns, v){ ns.forEach((n, i) => { const f = note(n), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + .12);
      const g = env(a, t, .055 * v, .003, .14); [-6, 6].forEach(c => { const o = osc(a, 'sawtooth', f, t, t + .25); o.detune.value = c; o.connect(lp); }); lp.connect(g); out(a, G, g, {pan: (i - 1.5) * .25, wet: .15}); }); },
    rhodes(a, G, t, ns, d, v){ ns.forEach((n, i) => { const f = note(n), c = osc(a, 'sine', f, t, t + d + .2), m = osc(a, 'sine', f, t, t + d + .2), mi = a.createGain(); // FMで鍵盤のような音
      mi.gain.setValueAtTime(f * 1.6, t); mi.gain.exponentialRampToValueAtTime(f * .08, t + .5); m.connect(mi); mi.connect(c.frequency);
      const g = env(a, t + i * .012, .07 * v, .005, d); c.connect(g); out(a, G, g, {pan: Math.sin(i * 1.7) * .4, wet: .35}); }); },
    lead(a, G, t, n, d, v){ const f = note(n), e = t + d + .1, o = osc(a, 'triangle', f, t, e), o2 = osc(a, 'sine', f * 2, t, e), lf = osc(a, 'sine', 5.5, t, e), lg = a.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .012, t + Math.min(d, .25)); lf.connect(lg); lg.connect(o.frequency); // 遅れてかかるビブラート
      const g = env(a, t, .16 * v, .01, .08, Math.max(0, d - .09)), g2 = a.createGain(); g2.gain.value = .25; o.connect(g); o2.connect(g2); g2.connect(g); out(a, G, g, {wet: .3, echo: .35, pan: .1}); },
    b808(a, G, t, n, d, v, slide){ // 強く歪ませた808: 低いサイン波をつぶして、太くする
      const f = note(n), e = t + d + .15, o = osc(a, 'sine', f * 2.2, t, e), ws = a.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++){ const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 9); } ws.curve = cv;
      o.frequency.exponentialRampToValueAtTime(f, t + .05); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; const pre = a.createGain(); pre.gain.value = .9; const g = env(a, t, .2 * v, .003, .12, Math.max(0, d - .12));
      o.connect(pre); pre.connect(ws); ws.connect(lp); lp.connect(g); out(a, G, g); },
    glitch(a, G, t, ns, d, R, v){ // グリッチのアルペジオ: 32分で細かく刻み、同じ音のくり返し・とび・音の抜けをまぜる
      const q = FOREST.step / 2, k = Math.floor(d / q); let j = 0;
      for (let i = 0; i < k; i++){ const x = R(); if (x < .14) continue; if (x > .3) j++; const m = ns[j % ns.length] + 12 * (1 + (R() < .25)), s2 = t + i * q, o = osc(a, 'square', note(m), s2, s2 + .06), g = env(a, s2, .045 * v, .001, R() < .2 ? .09 : .028);
        if (R() < .15) o.frequency.exponentialRampToValueAtTime(note(m) * 2, s2 + .03); const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600; o.connect(hp); hp.connect(g); out(a, G, g, {pan: i % 2 ? .6 : -.6, echo: .15}); } },
    bird(a, G, t, v){ // 鳥のさえずり: 高い音が速く上下する
      const k = 2 + Math.floor(Math.random() * 3), base = 2600 + Math.random() * 1600, pan = Math.random() * 1.4 - .7;
      for (let i = 0; i < k; i++){ const s = t + i * (.06 + Math.random() * .04), o = osc(a, 'sine', base, s, s + .08), g = env(a, s, .05 * v, .004, .05);
        o.frequency.setValueAtTime(base * (1 + Math.random() * .2), s); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * .4), s + .025); o.frequency.exponentialRampToValueAtTime(base * .85, s + .06); o.connect(g); out(a, G, g, {pan, wet: .4, echo: .2}); } },
  };

  // ---- 1コマ分の楽譜を鳴らす。p=全体のコマ番号
  function forestStep(a, G, p, t, R){
    const S = FOREST, n = S.n, i = p % n, bar = Math.floor(p / n), b8 = bar % 8, cyc = Math.floor(bar / 8), ch = CH[S.bars[b8]], nx = CH[S.bars[(b8 + 1) % 8]], last = b8 === 3 || b8 === 7, hum = () => .85 + R() * .3;
    const dt = S.step, intro = cyc === 0;
    // ドラム: 2+2+3 のまとまり。キックはベースと同じところ
    const fill = b8 === 7 && i >= 8;
    if (i === 0 || i === 8 || (i === 11 && (b8 % 2 === 1)) || (i === 13 && b8 === 3)) I.kick(a, G, t, i === 0 ? 1 : .8);
    if (fill) { I.snare(a, G, t, .35 + (i - 8) * .12, false); if (i === 13) I.snare(a, G, t + dt / 2, .9, false); }
    else if (i === 4 || i === 10) I.snare(a, G, t, hum(), false);
    else if ([2, 7, 9, 13].includes(i) && R() < .55) I.snare(a, G, t, .22 + R() * .15, true); // ゴースト
    if (!fill){ const open = (i === 6 && b8 % 2 === 0) || (i === 12 && b8 % 4 === 1); I.hat(a, G, t, (i % 2 ? .45 : .9) * hum(), open); }
    // ベース: オクターブ跳躍・ゴースト・16分裏の食い込み
    const r = ch.r, line = {0: [r, 2], 3: [r + 12, 1], 5: [r, 1, 'g'], 6: [r + 7, 1], 8: [r, 2], 10: [r + 12, 1, 'g'], 11: [r + 10, 1], 13: [nx.r + (nx.r > r ? -1 : 1), 1]};
    if (b8 % 2 === 1) { line[6] = [r + 5, 1]; line[9] = [r + 7, 1, 'g']; }
    if (cyc % 2 === 1 && b8 === 2) line[3] = [r + 19, 1];
    const L = line[i]; if (L && !(intro && bar < 2 && i > 8) && !(cyc >= 1 && cyc % 4 !== 3 && i === 0 && b8 % 2 === 0)) I.bass(a, G, t, L[0], L[1] * dt, hum(), L[2] === 'g');
    // コード: 裏拍のスタブ。ときどきローズで伸ばす
    const hold = b8 === 0 || b8 === 4 || b8 === 7;
    if (hold && i === 0 && !intro) I.rhodes(a, G, t, ch.v, dt * (b8 === 7 ? 13 : 12), 1);
    else if (!hold && [2, 6, 9, 12].includes(i) && (i !== 9 || R() < .6)) I.stab(a, G, t, ch.v, hum());
    if (intro && hold && i === 0) I.stab(a, G, t, ch.v, 1);
    // メロディ: 短いフレーズ。巡ごとに1音ずつ変える
    if (cyc >= 1 && cyc % 4 !== 3){
      const ph = S.mel[b8 % 4]; for (const [c, m, d] of ph) if (c === i){
        let mm = m + (cyc % 4 === 2 ? 12 : 0); if (cyc % 2 === 0 && c === ph[ph.length - 1][0]) mm += 2; if (b8 >= 4 && c === 0) mm -= 2;
        I.lead(a, G, t, mm, d * dt, 1);
      }
    }
    if (cyc % 4 === 3 && i === 0 && b8 % 2 === 0) I.rhodes(a, G, t + dt * 7, ch.v.map(x => x + 12), dt * 6, .6); // 静かな巡: 高い鍵盤だけ
    // ハイパーポップの色: 歪んだ808（2巡目から、2小節ごと）と、グリッチのアルペジオ（区切りの小節の後半）
    const has808 = cyc >= 1 && cyc % 4 !== 3;
    if (has808 && i === 0 && b8 % 2 === 0) I.b808(a, G, t, ch.r, dt * 6, 1, b8 === 6 ? .5 : 0);
    if (has808 && i === 8 && b8 === 7) I.b808(a, G, t, ch.r + 12, dt * 6, .9, .5);
    if (cyc >= 1 && i === 7 && last) I.glitch(a, G, t, ch.v.slice().sort((x, y) => x - y), dt * 7, R, 1);
    if (cyc % 4 === 2 && i === 0 && b8 % 4 === 1) I.glitch(a, G, t, ch.v, dt * 6, R, .7);
    // 鳥: 高い装飾
    if (i === 7 && R() < (last ? .7 : .25)) I.bird(a, G, t + R() * dt, 1);
  }
  const SONGS = {forest_battle: {step: FOREST.step, play: forestStep}};

  // ---- 再生
  function start(id){
    const A = window.SFX && SFX.ctx ? SFX.ctx() : null; if (!A || !SONGS[id]) return; ac = A;
    if (cur === id && timer) return; stop(true);
    const G = graph(ac, ac.destination); master = G.m; master.gain.setValueAtTime(0, ac.currentTime); master.gain.linearRampToValueAtTime(vol * .32, ac.currentTime + 1.2);
    cur = id; pos = 0; next = ac.currentTime + .08; R = rng(7); const s = SONGS[id];
    const tick = () => { if (!ac) return; while (next < ac.currentTime + .15){ s.play(ac, G, pos, next, R); pos++; next += s.step; } };
    tick(); timer = setInterval(tick, 25); MUS.cur = id;
  }
  function stop(now){
    if (timer) clearInterval(timer); timer = null; if (master && ac){ const m = master; m.gain.cancelScheduledValues(ac.currentTime); m.gain.setValueAtTime(m.gain.value, ac.currentTime); m.gain.linearRampToValueAtTime(0, ac.currentTime + (now ? .05 : .8)); setTimeout(() => m.disconnect(), now ? 100 : 900); }
    master = null; cur = null; MUS.cur = null;
  }
  // 確かめ用: 曲を音のデータにする（秒）
  async function render(id, sec){
    const A = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = new A(2, Math.ceil(44100 * sec), 44100), G = graph(a, a.destination), s = SONGS[id], r = rng(7);
    G.m.gain.value = .32; for (let p = 0, t = .05; t < sec - .5; p++, t += s.step) s.play(a, G, p, t, r);
    return a.startRendering();
  }
  const MUS = {on: true, cur: null, songs: Object.keys(SONGS),
    play(id){ if (MUS.on) start(id); else stop(); }, stop: () => stop(false), render,
    vol(v){ vol = v; if (master && ac) master.gain.setTargetAtTime(v * .32, ac.currentTime, .05); }, playing: () => !!timer};
  window.MUS = MUS;
})();
