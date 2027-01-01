'use strict';
// 曲。音のファイルは使わず、その場で組み立てて鳴らす（容量ゼロ・規約なし）。設計: ika
// fusionの仕掛け（変拍子・テンションコード・うねるベース・ゴースト）の上に、ハイパーポップの音色（グリッチ・歪んだ808・ハードスタイルのキック・ウィッチハウスのリード）を乗せる。
// MUS.play('battle_forest') などで鳴る。MUS.stop() でフェードして止まる。MUS.heat(コンボ数) で、コンボが上がるほど曲に層が増える。
// 仕掛け: ①コンボで層が増える ②ボス戦は4小節ごとに拍子が変わる ③鏡はフレーズが左右で反転して返ってくる ④8小節で1巡、巡ごとに少しずつ変わる（寄り道して戻ってくる）
(() => {
  const note = n => 440 * 2 ** ((n - 69) / 12);
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // 異世界の外側: 同じ肉体が葦・金属・胞子へ変化するような新しい合成音色。
  // 実機もオフライン試聴も、以下の決定的なPCM音色と譜面を共有する。波形や音源の引用はない。
  const OW_SR=24000, OW_KINDS=['owReed','owMycelium','owShell','owMembrane','owBloom','owTendon','owRoot','owPressure','owImpact','owBreath','owRuin','owShard','owGrit'];
  const owPCM = (kind,m,d) => {
    d=Math.max(.035,Math.min(6,d));const f=note(m), tau=2*Math.PI, k=OW_KINDS.indexOf(kind), R=rng(8301+Math.round(m*79)+k*9127);
    const perc=['owShell','owMembrane','owImpact'].includes(kind), tail=kind==='owPressure'?.02:perc?.34:.42, N=Math.ceil((d+tail)*OW_SR), x=new Float32Array(N);
    let lp=0,lp2=0,phase=0,held=0,smooth=0;
    for(let j=0;j<N;j++){
      const t=j/OW_SR, z=Math.min(1,t/d), rem=Math.max(0,t-d), noise=R()*2-1;lp+=.13*(noise-lp);lp2+=.014*(noise-lp2);
      const vibr=.007*Math.sin(tau*(4.2+(.08*m%1))*t), gl=kind==='owBloom'?.13*Math.exp(-t*12):kind==='owReed'?.022*Math.exp(-t*18):0;
      phase+=tau*f*(1+vibr-gl)/OW_SR;const p=phase;
      let v=0,e=0;
      switch(kind){
        case 'owReed': v=.50*Math.sin(p+.62*Math.sin(2.003*p)*(1-z*.55))+.14*Math.sin(3*p)+.09*Math.sin(5*p)+.07*(lp-lp2);e=Math.min(1,t/.045)*(.74+.26*Math.exp(-t*2))*Math.exp(-rem*18);break;
        case 'owMycelium': v=.31*Math.sin(p)+.20*Math.sin(p*1.006)+.12*Math.sin(2.002*p+.4*Math.sin(tau*.63*t))+.12*Math.sin(3.001*p)*(.45+.55*Math.sin(tau*.41*t)**2)+.045*lp2;e=Math.min(1,t/.22)*Math.exp(-rem*9);break;
        case 'owShell': v=.40*Math.sin(p)*Math.exp(-t*13)+.28*Math.sin(2.63*p)*Math.exp(-t*24)+.12*Math.sin(4.18*p)*Math.exp(-t*38)+.11*(noise-lp)*Math.exp(-t*90);e=Math.min(1,t/.003)*Math.exp(-rem*28);break;
        case 'owMembrane': {const u=tau*(f*.78*t+(f*.88/28)*(1-Math.exp(-t*28)));v=.64*Math.sin(u)*Math.exp(-t*12)+.22*Math.sin(u*1.72)*Math.exp(-t*26)+.09*(lp-lp2)*Math.exp(-t*36);e=Math.min(1,t/.003)*Math.exp(-rem*18);break;}
        case 'owBloom': v=.44*Math.sin(p+1.7*Math.sin(p*1.5)*Math.exp(-t*2.4))+.18*Math.sin(p*2.001)+.08*Math.sin(p*4.006);e=Math.min(1,t/.036)*(.77+.23*Math.exp(-t*1.5))*Math.exp(-rem*15);break;
        case 'owTendon': v=Math.tanh((.62*Math.sin(p)+.35*Math.sin(p*2)+.22*Math.sin(p*3.006)+.08*Math.sin(p*5)+.035*(noise-lp))*(1.6-.55*z))*.75;e=Math.min(1,t/.02)*(.82+.18*Math.exp(-t*6))*Math.exp(-rem*14);break;
        case 'owRoot': v=.78*Math.sin(p)+.19*Math.sin(p*2);e=Math.min(1,t/.025)*Math.exp(-rem*13);break;
        case 'owPressure': v=.75*Math.sin(p)+.12*Math.sin(p*2);e=t<d?Math.sin(Math.PI*z)**1.5:0;break;
        case 'owImpact': {const u=tau*(46*t+108/16*(1-Math.exp(-t*16)));v=.84*Math.sin(u)*Math.exp(-t*7.5)+.15*Math.sin(u*2.4)*Math.exp(-t*26)+.19*(lp-lp2)*Math.exp(-t*34);e=Math.min(1,t/.004)*Math.exp(-rem*13);break;}
        case 'owBreath': v=.25*lp+.18*lp2+.08*Math.sin(p*.501)*(.6+.4*Math.sin(tau*.75*t));e=Math.min(1,t/.17)*Math.exp(-rem*9);break;
        // 第3層だけの崩壊音。金属共鳴・サンプルホールド・緩い量子化を音程のある素材へ適用。
        // 白いノイズだけを重ねず、帯域の中心と包絡を異ならせる。
        case 'owRuin': {
          const w=Math.sin(p+.94*Math.sin(2.47*p)*(1-.55*z))+.57*Math.sin(1.49*p)+.28*Math.sin(3.61*p)+.12*(lp-lp2);
          const period=5+Math.floor(3*(.5+.5*Math.sin(tau*7.3*t)));
          if(j%period===0)held=Math.round(Math.tanh(w*(2.9+1.2*Math.sin(tau*3.9*t)))*15)/15;
          smooth+=.41*(held-smooth);
          v=.77*smooth+.10*Math.sin(p*2.1);
          e=Math.min(1,t/.009)*(.56+.44*Math.sin(tau*13.6*t)**2)*Math.exp(-rem*15);break;
        }
        case 'owShard': {
          const w=.51*Math.sin(p*1.001+2.1*Math.sin(2.72*p))+.29*Math.sin(3.15*p)+.15*(noise-lp);
          if(j%4===0)held=Math.round(Math.tanh(w*2.5)*10)/10;
          smooth+=.57*(held-smooth);v=.73*smooth;
          const g=.34+.66*(Math.sin(tau*(17.3+z*4)*t)>.05?1:.05);
          e=Math.min(1,t/.004)*g*Math.exp(-t*6)*Math.exp(-rem*28);break;
        }
        case 'owGrit': {
          const w=(.45*Math.sin(p*.83)+.24*Math.sin(p*1.73)+.19*Math.sin(p*3.19))*(.5+1.2*(lp-lp2))+.30*(lp-lp2);
          v=.52*Math.tanh(w*(3.1+z*2))+.10*Math.sin(p*5.03)*Math.exp(-t*7);
          e=Math.min(1,t/.025)*(.49+.51*Math.sin(tau*8.2*t)**2)*Math.exp(-t*.7)*Math.exp(-rem*17);break;
        }
      }
      x[j]=v*e;
    }
    // 素材に短い奥行き。各音に焼き込むのでブラウザと試聴ファイルでも同じ。
    if(!['owRoot','owPressure','owImpact'].includes(kind)) {
      const d1=Math.round(.043*OW_SR),d2=Math.round(.087*OW_SR);for(let j=N-1;j>=d1;j--)x[j]+=.14*x[j-d1]+(j>=d2?.07*x[j-d2]:0);
    }
    const end=Math.min(N,Math.round(.018*OW_SR));for(let j=0;j<end;j++)x[N-end+j]*=1-j/(end-1);
    return x;
  };
  // ---- コード。名前から、ルートの低音と、テンションを入れた上の音（54〜72のあたり）を作る
  const PC = {C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11};
  const Q = {maj9: [4, 7, 11, 14], m9: [3, 7, 10, 14], m11: [3, 10, 14, 17], mM9: [3, 7, 11, 14], '13': [4, 10, 14, 21], sus13: [5, 10, 14, 21], maj7s11: [4, 11, 14, 18], '7s11': [4, 10, 14, 18], '7b9': [4, 10, 13, 7], '7s9': [4, 10, 15, 7], '7alt': [4, 10, 15, 20], m7b5: [3, 6, 10, 14], add9: [4, 7, 14, 16]};
  const chord = (name, lo = 54) => { const m = name.match(/^([A-G][#b]?)(.*)$/), pc = PC[m[1]], q = Q[m[2]]; const v = q.map(x => { let n = pc + x; while (n < lo) n += 12; while (n >= lo + 12) n -= 12; return n; }).sort((a, b) => a - b); return {r: 33 + (pc - 9 + 12) % 12, v}; };

  // ---- 部屋の響き・ディレイ・ノイズ
  function graph(a, dest, step){
    const m = a.createGain(), comp = a.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; const lim = a.createDynamicsCompressor(); lim.threshold.value = MUS.form ? -6 : -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .1; if (MUS.form) { const tg = a.createGain(); tg.gain.value = .78; comp.connect(lim); lim.connect(tg); tg.connect(dest); } else { comp.connect(lim); lim.connect(dest); } // 最後に割れ止め
    if (MUS.form) { const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1800; pk.Q.value = .8; pk.gain.value = 2.5; m.connect(pk); pk.connect(comp); } else m.connect(comp); /* 長い形式の試作: 低域は一律に削らない（キックのパンチを残す）。キックの瞬間だけベースを引き、メロディの帯を少し上げる。SEと合わせても割れないよう上限を下げる */
    const cv = a.createConvolver(), len = Math.floor(a.sampleRate * 1.8), ir = a.createBuffer(2, len, a.sampleRate);
    for (let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    cv.buffer = ir; const vg = a.createGain(); vg.gain.value = .3; cv.connect(vg); vg.connect(m);
    const dl = a.createDelay(2), fb = a.createGain(), dg = a.createGain(), lp = a.createBiquadFilter(); dl.delayTime.value = step * 3; fb.gain.value = .34; dg.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 3200;
    dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(dg); dg.connect(m);
    const nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const curve = k => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * k); return c; };
    return {m, verb: cv, dly: dl, nbuf: nb, hard: curve(9), soft: curve(3)};
  }

  // ---- 楽器。kit(a, G) で、その場の音につないだ楽器のセットを作る
  function kit(a, G){
    const buses = new Map(); // 左右・響き・ディレイの行き先は、組み合わせごとに1つだけ作って使い回す（軽くするため）
    const bus = (pan, wet, echo) => { pan = Math.round(Math.max(-1, Math.min(1, pan)) * 4) / 4; wet = Math.round(wet * 10) / 10; echo = Math.round(echo * 10) / 10; const key = pan + '|' + wet + '|' + echo; let b = buses.get(key); if (b) return b;
      b = a.createGain(); let last = b; if (pan && a.createStereoPanner){ const p = a.createStereoPanner(); p.pan.value = pan; b.connect(p); last = p; }
      last.connect(G.m); if (wet) { const w = a.createGain(); w.gain.value = wet; last.connect(w); w.connect(G.verb); } if (echo) { const e = a.createGain(); e.gain.value = echo; last.connect(e); e.connect(G.dly); } buses.set(key, b); return b; };
    const out = (node, {pan = 0, wet = 0, echo = 0} = {}) => node.connect(bus(pan, wet, echo));
    const env = (t, v, at, d, hold = 0) => { const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); if (hold) g.gain.setValueAtTime(v, t + at + hold); g.gain.exponentialRampToValueAtTime(.0004, t + at + hold + d); return g; };
    const osc = (type, f, t, end) => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end); return o; };
    const noise = (t, d) => { const s = a.createBufferSource(); s.buffer = G.nbuf; s.start(t, Math.random() * .5); s.stop(t + d); return s; };
    const filt = (type, f, q = 1) => { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
    const shape = c => { const w = a.createWaveShaper(); w.curve = c; return w; };
    const K = {
      kick(t, v = 1){ const o = osc('sine', 150, t, t + .4), g = env(t, .9 * v, .002, .3); o.frequency.exponentialRampToValueAtTime(42, t + .12); o.connect(g); out(g); },
      hardKick(t, v = 1){ // ハードスタイル: つぶして、音程のある長い尾を残す
        const o = osc('sine', 260, t, t + .5), g = env(t, .32 * v, .002, .26, .05), w = shape(G.hard), lp = filt('lowpass', 2600); o.frequency.exponentialRampToValueAtTime(55, t + .09); o.connect(w); w.connect(lp); lp.connect(g); out(g);
        const c = noise(t, .02), cg = env(t, .3 * v, .001, .015), hp = filt('highpass', 3000); c.connect(hp); hp.connect(cg); out(cg); },
      snare(t, v = 1, ghost){ const s = noise(t, .3), f = filt('bandpass', ghost ? 2400 : 1800, .8), g = env(t, .5 * v, .001, ghost ? .06 : .17); s.connect(f); f.connect(g); out(g, {wet: ghost ? 0 : .25, pan: -.1});
        if (!ghost){ const o = osc('triangle', 220, t, t + .12), g2 = env(t, .28 * v, .001, .08); o.frequency.exponentialRampToValueAtTime(160, t + .08); o.connect(g2); out(g2); } },
      clap(t, v = 1){ [0, .011, .023].forEach(d => { const s = noise(t + d, .2), f = filt('bandpass', 1500, 1.4), g = env(t + d, .38 * v, .001, d > .02 ? .16 : .02); s.connect(f); f.connect(g); out(g, {wet: .3}); }); },
      rim(t, v = 1){ const o = osc('square', 1700, t, t + .05), f = filt('bandpass', 1800, 4), g = env(t, .12 * v, .001, .03); o.connect(f); f.connect(g); out(g, {pan: .3, echo: .2}); },
      hat(t, v = 1, open){ const s = noise(t, .4), f = filt('highpass', 7600), g = env(t, .2 * v, .001, open ? .26 : .035); s.connect(f); f.connect(g); out(g, {pan: .25, wet: open ? .1 : 0}); },
      shaker(t, v = 1){ const s = noise(t, .12), f = filt('bandpass', 6000, 2), g = env(t, .1 * v, .02, .05); s.connect(f); f.connect(g); out(g, {pan: -.3}); },
      tom(t, n, v = 1){ const o = osc('sine', note(n) * 1.5, t, t + .3), g = env(t, .3 * v, .002, .16); o.frequency.exponentialRampToValueAtTime(note(n), t + .05); o.connect(g); out(g, {pan: (n % 7) / 7 - .4, wet: .15}); },
      bass(t, n, d, v = 1, ghost){ const f = note(n), e = t + d + .1, o1 = osc('sawtooth', f, t, e), o2 = osc('square', f / 2, t, e), lp = filt('lowpass', 1300, 4);
        lp.frequency.setValueAtTime(ghost ? 500 : 1300, t); lp.frequency.exponentialRampToValueAtTime(ghost ? 200 : 260, t + Math.min(d, .2)); const g = env(t, (ghost ? .16 : .4) * v, .004, ghost ? .04 : d * .9);
        const g2 = a.createGain(); g2.gain.value = .5; o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); out(g); },
      sub(t, n, d, v = 1){ const o = osc('sine', note(n), t, t + d + .3), g = env(t, .4 * v, .03, .25, Math.max(0, d - .1)); o.connect(g); out(g); },
      riseSub(t, n, d, v = 1){ // ブレイク後半: 重低音はリズムなし、3小節かけて戻る。最後はドロップの余白を残す
        const o = osc('sine', note(n), t, t + d + .02), g = a.createGain();
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.25 * v, t + d * .72);
        g.gain.linearRampToValueAtTime(.0001, t + d); o.connect(g); out(g); },
      b808(t, n, d, v = 1, slide = 0, scoop = 0){ // 強く歪ませた808。scoop=下からすくい上げる（スワッグベース）
        const f = note(n), e = t + d + .15, o = osc('sine', scoop ? f * 2 ** (-scoop / 12) : f * 2.2, t, e), w = shape(G.hard), lp = filt('lowpass', 1800), pre = a.createGain(); pre.gain.value = .9;
        o.frequency.exponentialRampToValueAtTime(f, t + (scoop ? .09 : .05)); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
        const g = env(t, .2 * v, .003, .12, Math.max(0, d - .12)); o.connect(pre); pre.connect(w); w.connect(lp); lp.connect(g); out(g); },
      stab(t, ns, v = 1, pan = 0){ const lp = filt('lowpass', 2600), g = env(t, .07 * v, .003, .14); lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + .12);
        ns.forEach((n, i) => { const o = osc('sawtooth', note(n), t, t + .22); o.detune.value = i % 2 ? 7 : -7; o.connect(lp); }); lp.connect(g); out(g, {pan, wet: .15}); },
      rhodes(t, ns, d, v = 1){ ns.forEach((n, i) => { const f = note(n), c = osc('sine', f, t, t + d + .2), m = osc('sine', f, t, t + d + .2), mi = a.createGain(); // FMで鍵盤の音
        mi.gain.setValueAtTime(f * 1.6, t); mi.gain.exponentialRampToValueAtTime(f * .08, t + .5); m.connect(mi); mi.connect(c.frequency);
        const g = env(t + i * .012, .065 * v, .005, d); c.connect(g); out(g, {pan: i % 2 ? .35 : -.35, wet: .35}); }); },
      pad(t, ns, d, v = 1){ [0, 1].forEach(side => { const lp = filt('lowpass', 500, .5), g = a.createGain(); lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1600, t + d * .6); lp.frequency.linearRampToValueAtTime(600, t + d);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * v, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d + .4);
        ns.forEach((n, i) => { const o = osc('sawtooth', note(n), t, t + d + .5); o.detune.value = (side ? 9 : -9) + i; o.connect(lp); }); lp.connect(g); out(g, {pan: side ? .55 : -.55, wet: .5}); }); },
      lead(t, n, d, v = 1, pan = .1){ const f = note(n), e = t + d + .1, o = osc('triangle', f, t, e), o2 = osc('sine', f * 2, t, e), lf = osc('sine', 5.5, t, e), lg = a.createGain();
        lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .012, t + Math.min(d, .25)); lf.connect(lg); lg.connect(o.frequency);
        const g = env(t, .15 * v, .01, .08, Math.max(0, d - .09)), g2 = a.createGain(); g2.gain.value = .25; o.connect(g); o2.connect(g2); g2.connect(g); out(g, {wet: .3, echo: .35, pan}); },
      witch(t, n, d, v = 1, pan = 0){ // ウィッチハウス: 少し上から沈み込む、くもった重いリード
        const f = note(n), e = t + d + .3, lp = filt('lowpass', 1500, 2), g = env(t, .085 * v, .04, .25, Math.max(0, d - .1));
        [-12, 12].forEach(c => { const o = osc('sawtooth', f * 2 ** (1 / 12), t, e); o.detune.value = c; o.frequency.exponentialRampToValueAtTime(f, t + .12); o.connect(lp); }); lp.connect(g); out(g, {wet: .6, echo: .25, pan}); },
      bell(t, n, d, v = 1, pan = 0){ const f = note(n), c = osc('sine', f, t, t + d + 1), m = osc('sine', f * 3.5, t, t + d + 1), mi = a.createGain(); // 冷たいベル
        mi.gain.setValueAtTime(f * 2.2, t); mi.gain.exponentialRampToValueAtTime(f * .05, t + .8); m.connect(mi); mi.connect(c.frequency); const g = env(t, .09 * v, .002, d + .6); c.connect(g); out(g, {wet: .55, echo: .2, pan}); },
      vox(t, n, d, v = 1, pan = 0, vow = 0){ // 声のチョップ（フォルマント）: ポップの声をレイヴに乗せる
        const f = note(n), e = t + d + .05, o = osc('sawtooth', f, t, e), F = [[800, 1200], [400, 2000], [600, 1000]][vow % 3], g = env(t, .1 * v, .004, .04, Math.max(0, d - .05));
        F.forEach((x, i) => { const b = filt('bandpass', x, 6), bg = a.createGain(); bg.gain.value = i ? .6 : 1; o.connect(b); b.connect(bg); bg.connect(g); }); out(g, {wet: .2, echo: .25, pan}); },
      drop(t, n, v = 1){ const o = osc('sine', note(n) * 1.25, t, t + .3), g = env(t, .1 * v, .001, .12); o.frequency.exponentialRampToValueAtTime(note(n), t + .02); o.frequency.exponentialRampToValueAtTime(note(n) * 1.5, t + .12); o.connect(g); out(g, {pan: Math.random() * 1.6 - .8, echo: .6, wet: .3}); },
      swell(t, d, ns, v = 1){ // 逆再生のように、だんだん大きくなって急に切れる
        ns.forEach((n, i) => { const o = osc('sawtooth', note(n), t, t + d), lp = filt('lowpass', 300), g = a.createGain(); lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(3500, t + d);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05 * v, t + d - .01); g.gain.linearRampToValueAtTime(0, t + d); o.connect(lp); lp.connect(g); out(g, {pan: (i % 2 ? .6 : -.6), wet: .2}); }); },
      glitch(t, ns, d, R, q, v = 1, enabled = true){ // グリッチのアルペジオ。音を出さないコースも乱数の順序は保持（後続キックやベースを変えない）
        const k = Math.floor(d / q), hp = enabled ? filt('highpass', 600) : null; let j = 0; if (hp) out(hp, {echo: .15});
        for (let i = 0; i < k; i++){ const x = R(); if (x < .14) continue; if (x > .3) j++; const m = ns[j % ns.length] + 12 * (1 + (R() < .25)), s = t + i * q, tail = R() < .2 ? .09 : .028, rise = R() < .15;
          if (!enabled) continue; const o = osc('square', note(m), s, s + .06), g = env(s, .042 * v, .001, tail);
          if (rise) o.frequency.exponentialRampToValueAtTime(note(m) * 2, s + .03); o.connect(g); g.connect(hp); } },
      bird(t, v = 1){ const k = 2 + Math.floor(Math.random() * 3), base = 2600 + Math.random() * 1600, pan = Math.random() * 1.4 - .7;
        for (let i = 0; i < k; i++){ const s = t + i * (.06 + Math.random() * .04), o = osc('sine', base, s, s + .08), g = env(s, .05 * v, .004, .05);
          o.frequency.setValueAtTime(base * (1 + Math.random() * .2), s); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * .4), s + .025); o.frequency.exponentialRampToValueAtTime(base * .85, s + .06); o.connect(g); out(g, {pan, wet: .4, echo: .2}); } },
    };

    // ---- コースごとに使い分ける音色
    const pulse = (() => { const re = new Float32Array(32), im = new Float32Array(32); for (let k = 1; k < 32; k++) re[k] = 2 * Math.sin(Math.PI * k * .25) / (Math.PI * k); return a.createPeriodicWave(re, im); })(); // 25%のパルス波（ファミコンのような音）
    const ows = (type, f, t, end) => { const o = osc(type === 'pulse' ? 'sine' : type, f, t, end); if (type === 'pulse') o.setPeriodicWave(pulse); return o; };
    let lastW = 0;
    Object.assign(K, {
      marimba(t, ns, v = 1, pan = 0){ ns.forEach((n, i) => { const f = note(n), g = env(t, .09 * v, .002, .22), g2 = env(t, .05 * v, .001, .05); osc('sine', f, t, t + .3).connect(g); osc('sine', f * 4, t, t + .1).connect(g2); g2.connect(g); out(g, {pan: pan + (i % 2 ? .3 : -.3), wet: .2}); }); }, // 木の鍵盤（森）
      organ(t, ns, v = 1, pan = 0){ const g = env(t, .05 * v, .004, .16), ck = noise(t, .01), cg = env(t, .05 * v, .001, .006); ck.connect(cg); cg.connect(g); ns.forEach(n => [1, 2, 3].forEach((h, k) => { const o = osc('sine', note(n) * h, t, t + .25), hg = a.createGain(); hg.gain.value = [1, .6, .35][k]; o.connect(hg); hg.connect(g); })); out(g, {pan, wet: .2}); }, // UKガレージのオルガン（マップ）
      organHold(t, ns, d, v = 1){ const g = env(t, .04 * v, .02, .2, Math.max(0, d - .2)), lf = osc('sine', 6.2, t, t + d + .3), lg = a.createGain(); lg.gain.value = .015 * v; lf.connect(lg); lg.connect(g.gain); ns.forEach(n => [1, 2, 4].forEach((h, k) => { const o = osc('sine', note(n) * h, t, t + d + .3), hg = a.createGain(); hg.gain.value = [1, .5, .2][k]; o.connect(hg); hg.connect(g); })); out(g, {pan: .2, wet: .3}); },
      clav(t, ns, v = 1, pan = 0){ const bp = filt('bandpass', 2600, 6), hp = filt('highpass', 280), g = env(t, .12 * v, .001, .11); bp.frequency.setValueAtTime(3200, t); bp.frequency.exponentialRampToValueAtTime(900, t + .1); ns.forEach(n => ows('pulse', note(n), t, t + .16).connect(hp)); hp.connect(bp); bp.connect(g); out(g, {pan, wet: .1}); }, // ファンクのクラビネット（砂漠）
      supersaw(t, ns, v = 1, pan = 0){ const lp = filt('lowpass', 5200, 1), g = env(t, .05 * v, .002, .17); ns.forEach(n => [-22, 0, 22].forEach(c => { const o = osc('sawtooth', note(n), t, t + .25); o.detune.value = c; o.connect(lp); })); lp.connect(g); out(g, {pan, wet: .2, echo: .1}); }, // ハイパーポップの分厚いのこぎり（火山）
      glass(t, ns, v = 1, pan = 0){ ns.forEach((n, i) => { const f = note(n), c = osc('sine', f, t, t + .7), m = osc('sine', f * 2.76, t, t + .7), rg = a.createGain(), g = env(t, .07 * v, .002, .5); rg.gain.value = 0; m.connect(rg.gain); c.connect(rg); rg.connect(g); out(g, {pan: i % 2 ? .7 : -.7, wet: .5, echo: .2}); }); }, // ガラスを叩いたような音（鏡）
      chip(t, ns, v = 1, pan = 0){ ns.forEach((n, i) => { const s = t + i * .022, o = ows('pulse', note(n + 12), s, s + .12), g = env(s, .045 * v, .001, .08); o.connect(g); out(g, {pan: i % 2 ? .5 : -.5, echo: .2}); }); }, // ファミコン風の細かい分散和音（氷河）
      vibes(t, ns, d, v = 1){ const g = a.createGain(), lf = osc('sine', 5.5, t, t + d + .8), lg = a.createGain(); g.gain.setValueAtTime(.9, t); lg.gain.value = .35; lf.connect(lg); lg.connect(g.gain); ns.forEach((n, i) => { const e = env(t + i * .015, .06 * v, .002, Math.min(d, 1.6) + .3); osc('sine', note(n), t, t + d + .8).connect(e); const e2 = env(t, .015 * v, .001, .15); osc('sine', note(n) * 4, t, t + .3).connect(e2); e2.connect(g); e.connect(g); }); out(g, {pan: -.15, wet: .45, echo: .25}); }, // ヴィブラフォン（洞窟）
      flute(t, n, d, v = 1, pan = .1){ const f = note(n), e = t + d + .2, o = osc('sine', f, t, e), lf = osc('sine', 5, t, e), lg = a.createGain(), g = env(t, .14 * v, .06, .12, Math.max(0, d - .1)); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .01, t + .3); lf.connect(lg); lg.connect(o.frequency); o.connect(g);
        const b = noise(t, d + .2), bp = filt('bandpass', f * 2, 3), bg = a.createGain(); bg.gain.value = .25; b.connect(bp); bp.connect(bg); bg.connect(g); out(g, {pan, wet: .35, echo: .3}); }, // 息の入った笛（森）
      pitchy(t, n, d, v = 1, pan = 0){ const f = note(n), e = t + d + .1, lp = filt('lowpass', 4200, 2), g = env(t, .06 * v, .005, .08, Math.max(0, d - .08)); [-16, 0, 16].forEach(c => { const o = osc('sawtooth', f * 2, t, e); o.detune.value = c; o.frequency.exponentialRampToValueAtTime(f, t + .045); o.connect(lp); }); lp.connect(g); out(g, {pan, wet: .25, echo: .3}); }, // 上から落ちてくる、ハイパーポップのリード（火山）
      sitar(t, n, d, v = 1, pan = 0){ const f = note(n), e = t + d + .2, o = osc('sawtooth', f * 2 ** (-2 / 12), t, e), w = shape(G.soft), bp = filt('bandpass', f * 3, 7), g = env(t, .12 * v, .003, .2, Math.max(0, d - .15)); o.frequency.exponentialRampToValueAtTime(f, t + .07); bp.frequency.setValueAtTime(f * 5, t); bp.frequency.exponentialRampToValueAtTime(f * 2, t + d + .1); o.connect(w); w.connect(bp); bp.connect(g); out(g, {pan, wet: .4, echo: .25}); }, // しゃりしゃりした弦（砂漠）
      whistle(t, n, d, v = 1, pan = 0){ const f = note(n), e = t + d + .3, o = osc('sine', lastW || f, t, e), lf = osc('sine', 6.5, t, e), lg = a.createGain(), g = env(t, .12 * v, .04, .3, Math.max(0, d - .1)); o.frequency.exponentialRampToValueAtTime(f, t + .18); lastW = f; lg.gain.value = f * .02; lf.connect(lg); lg.connect(o.frequency); o.connect(g); out(g, {pan, wet: .6, echo: .4}); }, // テルミンのように、すべって揺れる（宇宙）
      mirrorLead(t, n, d, v = 1, pan = 0){ // 鏡: 短いパルス波でなく、ガラスの縁がゆっくり共鳴する音。左右反転は旋律側で維持。
        const f = note(n), e = t + d + .4, c = osc('sine', f, t, e), m = osc('sine', f * 2.01, t, e), mi = a.createGain(), lp = filt('lowpass', 2200, .7), g = env(t, .095 * v, Math.min(.12, d * .4), .35, Math.max(0, d - .12));
        mi.gain.setValueAtTime(f * .2, t); mi.gain.exponentialRampToValueAtTime(f * .035, t + Math.max(.12, d * .7)); m.connect(mi); mi.connect(c.frequency); c.connect(lp); lp.connect(g); out(g, {pan, wet: .45, echo: .2}); },
      chipLead(t, n, d, v = 1, pan = 0){ const f = note(n), o = ows('pulse', f, t, t + d + .05), g = env(t, .06 * v, .002, .04, Math.max(0, d - .04)); o.frequency.setValueAtTime(f * 2, t + d * .5); o.frequency.setValueAtTime(f, t + d * .75); o.connect(g); out(g, {pan, echo: .3, wet: .2}); }, // ファミコン風のリード
      reese(t, n, d, v = 1, ghost){ const f = note(n), e = t + d + .1, lp = filt('lowpass', ghost ? 300 : 520, 1), g = env(t, (ghost ? .1 : .3) * v, .01, .06, Math.max(0, d - .05)); [-14, 14].forEach(c => { const o = osc('sawtooth', f, t, e); o.detune.value = c; o.connect(lp); }); lp.connect(g); out(g); }, // うなるリースベース（洞窟）
      fmBass(t, n, d, v = 1, ghost){ const f = note(n), e = t + d + .2, c = osc('sine', f, t, e), m = osc('sine', f, t, e), mi = a.createGain(), g = env(t, (ghost ? .15 : .42) * v, .002, ghost ? .05 : Math.min(d, .3)); mi.gain.setValueAtTime(f * 4, t); mi.gain.exponentialRampToValueAtTime(f * .3, t + .08); m.connect(mi); mi.connect(c.frequency); c.connect(g); out(g); }, // はじくスラップベース（森・マップ）
    });

    // ---- ドラム・パーカッションとベースの作り分け（コースごとに持たせる）
    Object.assign(K, {
      deepKick(t, v = 1){ const o = osc('sine', 120, t, t + .7), g = env(t, .95 * v, .002, .55); o.frequency.exponentialRampToValueAtTime(34, t + .22); o.connect(g); out(g, {wet: .1}); }, // 深くて長いキック（洞窟のダブ）
      taiko(t, v = 1){ const o = osc('sine', 82, t, t + .8), g = env(t, .8 * v, .003, .6); o.frequency.exponentialRampToValueAtTime(46, t + .3); o.connect(g); const nz = noise(t, .12), lp = filt('lowpass', 700), ng = env(t, .35 * v, .002, .09); nz.connect(lp); lp.connect(ng); ng.connect(g); out(g, {wet: .45}); }, // 和太鼓（火山）
      log(t, v = 1, n = 64){ const f = note(n), g = env(t, .22 * v, .001, .12), g2 = env(t, .08 * v, .001, .04); osc('sine', f, t, t + .2).connect(g); osc('sine', f * 2.6, t, t + .08).connect(g2); g2.connect(g); out(g, {pan: (n % 5) / 5 - .4, wet: .25}); }, // 木の打楽器（森）
      tamb(t, v = 1){ for (const d of [0, .012, .024]) { const s = noise(t + d, .1), hp = filt('bandpass', 9200, 3), g = env(t + d, .07 * v, .001, .05); s.connect(hp); hp.connect(g); out(g, {pan: .45}); } }, // タンバリン
      snap(t, v = 1){ const s = noise(t, .06), bp = filt('bandpass', 2100, 2.5), g = env(t, .5 * v, .001, .04); s.connect(bp); bp.connect(g); out(g, {wet: .35, pan: -.2}); }, // 指パッチン
      conga(t, v = 1, n = 57){ const f = note(n), o = osc('sine', f * 1.3, t, t + .25), g = env(t, .3 * v, .001, .14); o.frequency.exponentialRampToValueAtTime(f, t + .03); o.connect(g); const s = noise(t, .02), bp = filt('bandpass', 2200, 2), sg = env(t, .1 * v, .001, .015); s.connect(bp); bp.connect(sg); sg.connect(g); out(g, {pan: .3, echo: .2, wet: .15}); },
      doum(t, v = 1){ const o = osc('sine', 95, t, t + .4), g = env(t, .6 * v, .002, .25); o.frequency.exponentialRampToValueAtTime(62, t + .1); o.connect(g); out(g, {wet: .15}); }, // ダルブッカの低い音（砂漠）
      tek(t, v = 1){ const s = noise(t, .05), bp = filt('bandpass', 3600, 3), g = env(t, .22 * v, .001, .03); s.connect(bp); bp.connect(g); const o = osc('sine', 640, t, t + .05), og = env(t, .1 * v, .001, .02); o.connect(og); og.connect(g); out(g, {pan: .35, wet: .1}); }, // ダルブッカの高い音
      zill(t, v = 1){ const c = osc('sine', 3100, t, t + 1.2), m = osc('sine', 3100 * 1.41, t, t + 1.2), mi = a.createGain(), g = env(t, .05 * v, .001, 1); mi.gain.value = 1800; m.connect(mi); mi.connect(c.frequency); c.connect(g); out(g, {pan: -.5, wet: .4}); }, // 指シンバル
      cowbell(t, v = 1){ const bp = filt('bandpass', 800, 3), g = env(t, .1 * v, .001, .12); [540, 810].forEach(f => osc('square', f, t, t + .2).connect(bp)); bp.connect(g); out(g, {pan: .25, echo: .15}); }, // 808のカウベル
      dustTick(t, v = 1){ // 宇宙/鏡の小さな打音: 音程のある電子ビープでなく、短い息・粒のような質感
        const n = noise(t,.06), bp = filt('bandpass',2800,.8), g = env(t,.055*v,.005,.045); n.connect(bp); bp.connect(g); out(g,{pan:.3,wet:.18}); },
      click(t, v = 1){ const o = osc('square', 4200, t, t + .015), g = env(t, .05 * v, .0005, .008); o.connect(g); out(g, {pan: Math.random() * 1.4 - .7, echo: .3}); },
      roll(t, v = 1, d = .1){ for (let i = 0; i < 4; i++) K.hat(t + i * d / 4, (.35 + i * .15) * v); }, // 細かく刻むハット（氷河）
      revSnare(t, v = 1, d = .25){ const s = noise(t, d + .2), bp = filt('bandpass', 1800, .8), g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4 * v, t + d - .005); g.gain.linearRampToValueAtTime(0, t + d); s.connect(bp); bp.connect(g); out(g, {pan: .5, wet: .3}); K.snare(t + d, .8 * v); }, // 逆再生のスネア（鏡）
      crackle(t, v = 1){ const s = noise(t, .01), hp = filt('highpass', 3000), g = env(t, .04 * v, .0005, .006); s.connect(hp); hp.connect(g); out(g, {pan: Math.random() * 1.6 - .8}); }, // レコードのぷちぷち
      triBass(t, n, d, v = 1, ghost){ const f = note(n), e = t + d + .2, g = env(t, (ghost ? .14 : .45) * v, .002, ghost ? .05 : Math.min(d, .35)); [-8, 8].forEach(c => { const o = osc('triangle', f * 1.06, t, e); o.detune.value = c; o.frequency.exponentialRampToValueAtTime(f, t + .03); o.connect(g); }); out(g); }, // 三角波のはじくベース（氷河）
      acid(t, n, d, v = 1, ghost){ const f = note(n), e = t + d + .1, o = osc('sawtooth', f, t, e), lp = filt('lowpass', 300, 14), w = shape(G.soft), g = env(t, (ghost ? .08 : .18) * v, .003, .05, Math.max(0, d - .05)); lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(ghost ? 600 : 1500 + Math.random() * 1300, t + .02); lp.frequency.exponentialRampToValueAtTime(240, t + .18); o.connect(lp); lp.connect(w); w.connect(g); out(g); }, // びよびよ鳴るアシッドベース（鏡）
      ukgSub(t, n, d, v = 1, ghost){ const f = note(n), e = t + d + .2, o = osc('sine', f * 1.5, t, e), w = shape(G.soft), g = env(t, (ghost ? .15 : .5) * v, .004, .1, Math.max(0, d - .1)); o.frequency.exponentialRampToValueAtTime(f, t + .04); o.connect(w); w.connect(g); out(g); }, // ガラージのサブベース
      swag(t, n, d, v = 1, slide = 0, scoop = 0){ const f = note(n), e = t + d + .15, o = osc('sine', scoop ? f * 2 ** (-scoop / 12) : f * 1.6, t, e), w = shape(G.soft), g = env(t, .3 * v, .003, .12, Math.max(0, d - .12)); o.frequency.exponentialRampToValueAtTime(f, t + (scoop ? .1 : .05)); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d); o.connect(w); w.connect(g); out(g); }, // 軽く歪ませて、すくい上げる808（砂漠）
    });
    /* オーケストラの楽器（2026-12-27 3層の曲のため。ステージごとに使い分ける）。どれも短い減衰で、効果音より前に出すぎないように */
    Object.assign(K, {
      strings(t, ns, d, v = 1, pan = 0){ for (const [k, n] of ns.entries()) for (const det of [-6, 6]) { const o = osc('sawtooth', note(n) * 2 ** (det / 1200), t, t + d + .6), lp = filt('lowpass', 1800 + 400 * v), g = env(t, .045 * v, .25, .5, Math.max(0, d - .25)); o.connect(lp); lp.connect(g); out(g, {pan: pan + (k % 2 ? .3 : -.3), wet: .45}); } }, // 弦: ゆっくり立ち上がる合奏
      pizz(t, n, v = 1, pan = 0){ const o = osc('triangle', note(n), t, t + .3), lp = filt('lowpass', 2400), g = env(t, .22 * v, .002, .16); o.connect(lp); lp.connect(g); out(g, {pan, wet: .25}); }, // 弦のピチカート
      wind(t, n, d, v = 1, pan = 0){ const f = note(n), o = osc('triangle', f, t, t + d + .2), lfo = osc('sine', 5.2, t, t + d + .2), lg = a.createGain(); lg.gain.value = f * .006; lfo.connect(lg); lg.connect(o.frequency);
        const g = env(t, .16 * v, .05, .15, Math.max(0, d - .05)); o.connect(g); out(g, {pan, wet: .35, echo: .15}); const b = noise(t, d), bf = filt('bandpass', f * 2, 3), bg = env(t, .03 * v, .03, d * .8); b.connect(bf); bf.connect(bg); out(bg, {pan}); }, // 木管: 息の音つき
      brass(t, ns, d, v = 1){ for (const n of ns) { const o = osc('sawtooth', note(n), t, t + d + .3), lp = filt('lowpass', 300, 2), g = env(t, .1 * v, .06, .3, Math.max(0, d - .1)); lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(900 + 700 * v, t + .12); lp.frequency.exponentialRampToValueAtTime(500, t + d + .2); o.connect(lp); lp.connect(g); out(g, {wet: .3}); } }, // 低い金管
      choir(t, ns, d, v = 1){ for (const n of ns) for (const fm of [700, 1150]) { const o = osc('sawtooth', note(n), t, t + d + .9), bp = filt('bandpass', fm, 6), g = env(t, .05 * v, .4, .8, Math.max(0, d - .4)); o.connect(bp); bp.connect(g); out(g, {wet: .6}); } }, // 合唱風のパッド
      taiko(t, v = 1){ const o = osc('sine', 95, t, t + .9), g = env(t, .7 * v, .003, .6); o.frequency.exponentialRampToValueAtTime(48, t + .3); o.connect(g); out(g, {wet: .35}); const s2 = noise(t, .08), f = filt('lowpass', 900), g2 = env(t, .25 * v, .001, .06); s2.connect(f); f.connect(g2); out(g2); }, // 大太鼓
      dist(t, n, d, v = 1){ const f = note(n), e = t + d + .05, w = shape(G.hard), lp = filt('lowpass', 2600, 1.5), g = env(t, .07 * v, .004, .08, Math.max(0, d - .06)); for (const m of [1, 1.5, 2]) { const o = osc('sawtooth', f * m, t, e); o.connect(w); } w.connect(lp); lp.connect(g); out(g, {pan: -.2}); }, // 歪んだ短いリフ
      shimmer(t, ns, d, v = 1){ for (const [k, n] of ns.entries()) { const o = osc('sine', note(n + 12), t, t + d + 1.5), g = env(t, .05 * v, .6, 1.4, Math.max(0, d - .6)); o.connect(g); out(g, {pan: k % 2 ? .7 : -.7, wet: .8, echo: .4}); } }, // 宇宙: 広がるきらめき
    });
    // 最終世界専用PCM音色: 生成済みバッファを再利用。スマホの同時発音負荷とメモリを制限。
    const owCache=new Map();
    for(const kind of OW_KINDS)K[kind]=(t,m,d,v=1,pan=0)=>{
      const q=Math.round(d*OW_SR),key=kind+'|'+m+'|'+q;let b=owCache.get(key);
      if(!b){const x=owPCM(kind,m,q/OW_SR);b=a.createBuffer(1,x.length,OW_SR);b.getChannelData(0).set(x);if(owCache.size>=120)owCache.delete(owCache.keys().next().value);owCache.set(key,b);}
      const src=a.createBufferSource(),g=a.createGain();src.buffer=b;g.gain.value=v*.70;src.connect(g);out(g,{pan});src.start(t);src.onended=()=>{src.disconnect();g.disconnect();};
    };
    return K;
  }

  // ---- 曲の型。S = 曲の設計。1コマ（16分音符）ごとに呼ばれる
  // K: キック 'x'強 'o'弱 / S: スネア 'x' / G: ゴースト 'g' / H: ハット 'x'強 'o'弱 'O'開き / B: ベース [コマ, ルートからの半音, 長さ, 'g'ゴースト・'s'すくい上げ]、半音のかわりに 'ap'=次のコードへ寄る
  const at = (arr, k) => Array.isArray(arr) ? arr[k % arr.length] : arr;
  // 低域は常時ではなく展開を作るために使う。洞窟の深い響きと火山の重いリズムは個性として維持。
  const LOW_MIX = {
    battle_forest: [.58, .43], battle_cave: [.88, .83], battle_desert: [.68, .50],
    battle_glacier: [.55, .40], battle_volcano: [.82, .70], battle_space: [.52, .45], battle_mirror: [.60, .50]
  };
  const LOW_DRUM = new Set(['kick','deepKick','hardKick','taiko','doum']);
  const LOW_BASS = new Set(['bass','sub','b808','fmBass','reese','triBass','acid','ukgSub','swag','dist']);
  function lowMix(K, S, F, c) {
    if (!F || !LOW_MIX[S.id] || F.s === 'chorus' || F.s === 'break') return K; // サビは従来の太さ
    const [kick,bass] = LOW_MIX[S.id], soft = F.s === 'intro' || F.s === 'rest';
    const step = F.s === 'B' ? .20 : 0;
    const k = soft ? kick * .72 : Math.min(1, kick + step * .6);
    const b = soft ? bass * .65 : Math.min(1, bass + step);
    const punct = c.heat >= 2 && c.i === 0 && F.bi % 4 === 0;
    return new Proxy(K, {get(target, key) {
      const fn = target[key]; if (typeof fn !== 'function') return fn;
      const ix = LOW_DRUM.has(key) ? 1 : LOW_BASS.has(key) ? 3 : -1;
      if (ix < 0) return fn;
      return (...args) => {
        // コンボの大きい区切りだけ太いキックを一発。常時ハードキックで埋めない。
        const g = LOW_DRUM.has(key) ? (punct ? 1 : k) : b;
        args[ix] = (args[ix] === undefined ? 1 : args[ix]) * g;
        return fn(...args);
      };
    }});
  }
  // 背後でずっと刻む共通音をなくす：曲の拍子・材質と、そのフレーズの役割で余白を設計。
  function textureHit(S,F,c,ins) {
    if (!F || !LOW_MIX[S.id]) return true;
    const {i,n}=c, b=F.bi%4, big=F.s==='chorus', late=big&&F.k>=8;
    // 同じ16分列を敷かない。固有打楽器/水滴/ベルは別に生かす。
    if (F.s==='intro' || F.s==='rest') return b===3 && i>=n-4 && i%2===0;
    if (S.id==='battle_forest') return b!==3 && (i===2||i===6||i===10||(late&&i===12)); // 木のログが主役、シェイカーは合間だけ
    if (S.id==='battle_cave') return (big||b===1) && (i===5||i===15||(late&&i===18)); // 水滴とリムに空間を譲る
    if (S.id==='battle_desert') return big && b%2===0 && (i===3||i===11); // ダルブッカ・指シンバルに刻みを任せる
    if (S.id==='battle_glacier') return b%2===0 && (i===0||i===4||i===8||(late&&i===10)); // 氷晶の点描、3連感
    if (S.id==='battle_volcano') return (b!==3||late) && (i===2||i===6||i===10||i===14||(late&&i%4===3));
    if (S.id==='battle_space') return big && b%2===1 && (i===6||i===14); // 普段の拍を薄く
    if (S.id==='battle_mirror') return (big||b===2) && (b%2===0 ? i===3||i===9 : i===7||i===13); // 左右の返事
    return true;
  }
  // ファミコン的な連続ピコピコは氷河だけ。通常戦・ボス・全コース共通エリートにも適用。タイトル/イベント/ジングルは対象外。
  const isCombat = S => S.id === 'elite' || /^(battle|boss)_/.test(S.id || '');
  const isIceChip = S => /^(battle|boss)_glacier$/.test(S.id || '');
  function groove(S){
    return (K, c) => {
      const {i, n, b8, cyc, t, dt, R} = c, P = S.prog.length, F = MUS.form && !S.boss && S.mel ? formAt(c.bar) : null, tr = F ? F.tr : 0, ch = tr ? shift(c.ch, tr) : c.ch, nx = tr ? shift(c.nx, tr) : c.nx, heat0 = Math.max(c.heat, S.boss ? 1 : 0), heat = F && (F.s === 'break' || F.s === 'intro') ? 0 : heat0, hum = () => .85 + R() * .3;
      K = lowMix(K, S, F, c);
      if (n !== S.n) return brk(S, K, c); // ボス: 拍子がかわる小節
      const O = F && ORCH[S.id] ? ORCH[S.id][Math.max(0, Math.min(2, (MUS.floor || 1) - 1))] : null; if (F) orch(S, K, c, ch, F, O);
      if (F && F.s === 'break') return brkForm(S, K, c, ch, F); // 長い形式: 本当のブレイク（ドラムとベースを抜く）
      const intro = F ? F.s === 'intro' : cyc === 0 && !S.boss, calm = F ? F.s === 'rest' : cyc % 4 === 3 && heat < 2 && !S.boss, chorus = F && F.s === 'chorus', lastBar = b8 === P - 1, half = b8 === P / 2 - 1, fill = lastBar && i >= n - 6 && !S.nodrum;
      // ドラム
      if (!S.nodrum || heat >= 1){
        const kp = S.nodrum ? 'x.....x...x..x..' : at(S.K, b8), k = kp[i], hard = S.hard || heat >= 2;
        if (k && k !== '.' && !(calm && !S.calmKick) && !(O && O.drum < 1 && k !== 'x' && R() > O.drum)) (hard && k === 'x' ? K.hardKick : (K[S.kickT] || K.kick))(t, k === 'x' ? 1 : .75); /* 1層目はキックの飾りを間引く（強いキックはそのまま） */
        if (S.boss && i === 0) K.hardKick(t, .8);
        if (fill) { K.snare(t, .3 + (i - n + 6) * .12); if (i === n - 1) K.snare(t + dt / 2, .9); }
        else { const sp = S.nodrum ? '....x.......x...' : at(S.S, b8); if (sp[i] === 'x') (S.clap ? K.clap : (K[S.snT] || K.snare))(t, hum()); else if (S.G && S.G[i] === 'g' && R() < .55) K.snare(t, .22 + R() * .15, true); }
        if (!fill){ const hp = S.nodrum ? '..o...o...o...o.' : at(S.H, b8), h = hp[i]; if (h && h !== '.' && !(O && O.drum < 1 && h !== 'x' && R() > O.drum) && textureHit(S,F,c,S.hatT||'hat')) (K[S.hatT] || K.hat)(t, (h === 'x' ? .9 : .5) * hum(), h === 'O'); if (heat >= 2 && i % 2 === 1 && R() < .5 && (!F || !LOW_MIX[S.id] || (chorus && F.k>=8 && i>=n-4))) K.hat(t + dt / 2, .35); }
      }
      if (S.shaker && !intro) K.shaker(t, i % 4 === 2 ? 1 : .5);
      const thinA = F && F.s === 'A' && O && O.X && O.X.thinA; /* A は薄く（そのコースの音色を決める打楽器は残し、足しの打楽器と和音の刻みの半分を抜く）。サビとの差を、音量ではなく編成でつける */
      if (S.perc && !(calm && !S.calmKick)) for (const [nm, pat, x] of S.perc){ if (thinA && (thinA.perc || []).includes(nm)) continue; const q = pat[i % pat.length]; if (q !== '.' && (!['click','dustTick'].includes(nm) || textureHit(S,F,c,nm))) K[nm](t, q === 'X' ? 1 : .6, x === 'dt' ? dt * 2 : x); } // コースのパーカッション
      // ベース
      const bp = at(S.B, b8), L = bp.find(x => x[0] === i), r = ch.r, has808 = S.b808 && (cyc >= 1 || S.boss) && !calm;
      if (L && !(intro && i > n / 2 && b8 < 2)){
        const iv = L[1] === 'ap' ? nx.r - r + (nx.r > r ? -1 : 1) : L[1], d = L[2] * dt, gh = L[3] === 'g';
        if (S.bass === '808' && !gh) K[S.b8T || 'b808'](t, r + iv, d, hum(), 0, L[3] === 's' ? 3 : 0);
        else if (S.bass === 'sub') K.sub(t, r + iv + 12, d, S.subV || .45);
        else if (!(has808 && i === 0 && b8 % 2 === 0)) (K[S.bassT] || K.bass)(t, r + iv, d, hum() * (F && at(S.K, b8)[i] === 'x' ? .7 : 1), gh); /* キックと同じ瞬間はベースを少し引いて、キックのアタックを残す */
      }
      if (has808 && S.bass !== '808' && i === 0 && b8 % 2 === 0) K.b808(t, r, dt * Math.min(6, n / 2), 1, b8 === P - 2 ? .5 : 0);
      // コード: 裏拍のスタブと、ローズ／パッド
      const hold = (S.hold || [0, P / 2, P - 1]).includes(b8);
      if ((S.pad || chorus) && i === 0) K.pad(t, ch.v, dt * n, chorus ? .8 : 1); /* サビは和音を厚く */
      if (hold && i === 0 && !intro && S.keys !== 'none') (K[S.keysT] || K.rhodes)(t, ch.v, dt * (n - 1), 1);
      else if (!hold && S.stab && S.stab.includes(i) && (R() < (S.stabP || .8)) && !(thinA && c.bar % 2 === 0)) (K[S.stabT] || K.stab)(t, S.cluster && i === S.stab[S.stab.length - 1] ? [...ch.v, ch.v[0] + 1] : ch.v, hum());
      if (intro && hold && i === 0) (K[S.stabT] || K.stab)(t, ch.v, 1);
      if (S.boss && (lastBar || half) && i === Math.floor(n / 2)) K.stab(t, ch.v.map(x => x + 1), 1.2); // 半音の緊張
      // メロディ: 短いフレーズを、巡ごとに少しずつ変える
      if ((F ? F.s !== 'intro' || F.k >= 4 : (cyc >= 1 || S.boss || S.melFirst)) && !(calm && !S.calmMel)){
        let k = (b8 + (F && F.s === 'B' ? 2 : 0)) % S.mel.length, inv = false;
        if (S.mirror && b8 % 2 === 1){ k = (b8 - 1) % S.mel.length; inv = true; } // 鏡: 前の小節のフレーズを、上下さかさまにして反対側から返す
        const ph = S.mel[k];
        for (const [cc, m, d] of ph) if (cc === i){
          let mm = (inv ? 2 * S.axis - m : m) + tr; if (F ? chorus && F.k >= 8 : cyc % 4 === 2) mm += 12; if (cyc % 2 === 0 && cc === ph[ph.length - 1][0]) mm += 2; if (b8 >= P / 2 && cc === 0) mm -= 2;
          mm = fit(mm, ch, d * dt, cc === ph[ph.length - 1][0], S.tension); // 和音とにごらないように整え、フレーズの終わりは和音の音に着地させる
          const pan = S.mirror ? (inv ? .75 : -.75) : .1, lv = S.lead || 'lead';
          const mv = chorus ? 1.3 : F && F.s === 'intro' ? .7 : (F && LOW_MIX[S.id] ? 1.13 : 1); if (lv === 'vox') K.vox(t, mm, d * dt, mv, pan, cc); else K[lv](t, mm, d * dt, mv, pan);
          if (chorus && O && O.X && O.X.oct) K[O.X.oct](t, [mm - 12], d * dt * 1.15, .6, -pan * .5); /* サビ: メロディを1オクターブ下で重ねて、中域を厚く */
          if (chorus && (!isCombat(S) || isIceChip(S)) && K.bell) K.bell(t + dt * (b8 % 2 ? 2 : 0), mm + 12, d * dt * .8, b8 % 2 ? .4 : .22, -pan); /* サビ: 高い音の応答（奇数小節は返事、偶数小節は重ね） */
          if (heat >= 3) K.witch(t, mm - 12, d * dt, .7, -pan); // コンボ300: 重いリードが重なる
        }
      }
      // コンボの層: 100でグリッチ、200でハードキックと32分のハット、300で重いリード
      if (S.glitch !== false && ((cyc >= 1 && i === Math.floor(n / 2) && lastBar) || (heat >= 1 && i === 0 && b8 % 2 === 1))) K.glitch(t, ch.v, dt * Math.ceil(n / 2), R, dt / 2, heat >= 1 ? 1 : .8, !isCombat(S) || isIceChip(S));
      if (S.color) S.color(K, c, heat);
    };
  }
  /* 3層の編成（2026-12-27 春さん承認・ti-yo の森の3層をもとに）。層（ダンジョンの階）が深いほど、速く・厚く・激しく。コンボの層とは別。
     tf: 速さの倍率、drum: ドラムの密度（.6=間引く）、cm: 対旋律の楽器、pad: 和音の楽器、low: 低音の補強、hit: 区切りの打楽器、riff: 3層目の歪んだリフ */
  const ORCH = {
    battle_forest:  [{tf: .82, drum: .6, cm: 'pizz', pad: 'strings'}, {tf: 1, drum: 1, cm: 'wind', pad: 'strings'}, {tf: 1.17, drum: 1, cm: 'wind', pad: 'strings', low: 'brass', riff: 'dist', hit: 'taiko'}],
    battle_cave:    [{tf: .9, drum: .6, cm: 'pizz', pad: 'choir'}, {tf: 1, drum: 1, cm: 'wind', pad: 'choir'}, {tf: 1.12, drum: 1, cm: 'strings', pad: 'choir', low: 'brass', hit: 'taiko', riff: 'dist'}],
    battle_desert:  [{tf: .9, drum: .6, cm: 'wind', pad: 'strings'}, {tf: 1, drum: 1, cm: 'wind', pad: 'strings', hit: 'taiko'}, {tf: 1.12, drum: 1, cm: 'strings', pad: 'choir', low: 'brass', hit: 'taiko', riff: 'dist'}],
    battle_glacier: [{tf: .9, drum: .6, cm: 'pizz', pad: 'shimmer'}, {tf: 1, drum: 1, cm: 'strings', pad: 'shimmer'}, {tf: 1.12, drum: 1, cm: 'strings', pad: 'choir', low: 'brass', hit: 'taiko'}],
    battle_volcano: [{tf: .92, drum: .7, cm: 'brass', pad: 'choir', hit: 'taiko'}, {tf: 1, drum: 1, cm: 'brass', pad: 'choir', hit: 'taiko', low: 'brass'}, {tf: 1.1, drum: 1, cm: 'brass', pad: 'choir', low: 'brass', hit: 'taiko', riff: 'dist'}],
    battle_space:   [{tf: .9, drum: .5, cm: 'shimmer', pad: 'shimmer'}, {tf: 1, drum: .9, cm: 'wind', pad: 'shimmer'}, {tf: 1.12, drum: 1, cm: 'strings', pad: 'choir', low: 'brass', riff: 'dist'}],
    battle_mirror:  [{tf: .9, drum: .6, cm: 'pizz', pad: 'strings'}, {tf: 1, drum: 1, cm: 'strings', pad: 'choir'}, {tf: 1.12, drum: 1, cm: 'strings', pad: 'choir', low: 'brass', hit: 'taiko', riff: 'dist'}],
  };
  /* サビの展開（2026-12-27 春さん: 一律に上げず、編成・リズム・帯域で）。oct = メロディを下で重ねる楽器、rh = サビだけの打楽器 [楽器, 刻み, 強さ, 音高]、hi = サビ後半の高い和音 */
  const CHX = {
    battle_space:  {oct: 'strings', hi: 'shimmer', rh: [['shaker', 'x.x.x.x.x.x.x.x.', .45], ['deepKick', 'x.......x.......', .6], ['tom', '............x.x.', .45, 43]]},
    battle_cave:   {thinA: {perc: ['conga']}, oct: 'choir', hi: 'strings', mid: 'strings', fill: 'hhmmll', rh: [['conga', 'x.x.x.x.x.x.x.x.x.x.', .35, 64], ['tamb', '........x.......x...', .5]]},
    battle_desert: {thinA: {perc: ['tek', 'zill']}, oct: 'strings', hi: 'strings', mid: 'choir', fill: 'h.ml', rh: [['tamb', '..x...x...x...x.', .45], ['conga', 'x..x..x...x..x..', .4, 60], ['doum', '...........X....', .5]]},
    battle_mirror: {thinA: {perc: []}, oct: 'choir', hi: 'shimmer', mid: 'strings', fill: 'hml', rh: [['shaker', 'x.xx.xx.x.xx.xx.', .4], ['clap', '......x.......x.', .45]]},
  };
  for (const [id, X] of Object.entries(CHX)) for (const o of ORCH[id]) o.X = X;
  // サビの装飾は音数を足し続けない。主旋律の余白に返答、後半に音域を開き、最後に着地。
  const CH_DECOR = {
    battle_forest: ['wind','pizz','strings'],    // 笛と木の刻み、弦で開く
    battle_cave: ['bell','wind','choir'],        // 滴のきらめき、息、空洞に広がる声
    battle_desert: ['pizz','bell','strings'],    // 弦の速い返し、指シンバル
    battle_glacier: ['bell','pizz','shimmer'],   // 氷片のような分散、透明な残響
    battle_volcano: ['brass','pizz','strings'],  // 金管の応答、弦の推進
    battle_space: ['shimmer','wind','choir'],    // すべる浮遊音、遠い応答
    battle_mirror: ['bell','pizz','shimmer']     // 鏡の左右で交互に応答
  };
  function chorusDecor(S,K,c,ch,F) {
    const D=CH_DECOR[S.id]; if (!D || F.s !== 'chorus') return;
    const {i,n,t,dt,b8}=c, late=F.k>=8, phase=F.bi%4, gap=phase===3, start=Math.floor(n*.60), pan=(F.bi%2?-.53:.53);
    const chv=ch.v, upper=chv.map(x=>x+12+(late?12:0)), idx=(F.bi+Math.floor(i/2))%upper.length;
    // 非氷河では共通の細かい返答を廃止。主旋律の実際の休符に4小節に1回だけ、その場所固有の音を置く。
    if (!isIceChip(S)) {
      const ph = S.mel[S.mirror && b8 % 2 ? (b8 - 1) % S.mel.length : b8 % S.mel.length];
      const free = gap ? Array.from({length:n-start}, (_,q)=>start+q).find(q => q <= n-3 && !ph.some(([cc,,d]) => cc <= q+1 && cc+d > q)) : -1;
      const nn = chv[(F.bi+1)%chv.length] + 12, d=dt*Math.min(3,n-i), v=late?.42:.33;
      if (gap && i===free) {
        switch (S.id) {
          case 'battle_forest': K.wind(t,nn,d,v,pan); break;
          case 'battle_cave': K.drop(t,nn,v); break; // 水滴の音だけ
          case 'battle_desert': K.pizz(t,nn,v,pan); break;
          case 'battle_volcano': K.brass(t,[nn-12],d,v); break;
          case 'battle_space': K.shimmer(t,[nn-12],d,v); break;
          case 'battle_mirror': K.glass(t,[nn-12],v,pan); break;
        }
      }
      // 音域を開くのは持続和声（4小節に一度、後半の2小節に一度）。短音連打ではなく厚みで展開する。
      if (i===0 && ((late && phase%2===0) || (!late && phase===2))) K[D[2]](t,chv.slice(1).map(x=>x+12),dt*n*.9,late?.58:.36);
      return;
    }
    // 氷河のファミコン風は維持。4小節ごと：休符を使った2音の返事、後半だけ3音。
    if (gap && (i===start || i===start+2 || (late && i===start+4 && i<n-1))) {
      const ins=phase===3 ? D[late?1:0] : D[0], nn=upper[idx], d=dt*(late?2:3), v=late?.58:.44;
      if(ins==='wind') K.wind(t,nn,d,v,pan);
      else if(ins==='pizz') K.pizz(t,nn,v,pan);
      else if(ins==='bell') K.bell(t,nn,d,v*.7,pan);
      else K[ins](t,[nn],d,v,pan);
    }
    // 前半は2小節に一度、後半は主題の空白裏で上の合奏が開く。低い和音は重ねない。
    if (i===0 && ((late && phase%2===0) || (!late && phase===2))) {
      const ns=chv.slice(1).map(x=>x+(late?24:12));
      K[D[2]](t,ns,dt*n*.9,late?.58:.36);
    }
  }
  function orch(S, K, c, ch, F, O){ const {i, n, t, dt, b8, R} = c; if (!O) return; const sec = F.s, big = sec === 'chorus', soft = sec === 'intro' || sec === 'rest';
    chorusDecor(S, K, c, ch, F);
    if (big && O.X) { const X = O.X; for (const [ins, pat, v, nn] of X.rh || []) { const q = pat[i % pat.length]; if (q === '.' || (ins === 'shaker' && !textureHit(S,F,c,ins))) continue; const vv = v * (q === 'X' ? 1.3 : 1) * Math.max(.7, O.drum || 1); if (ins === 'tom') K.tom(t, nn || 45, vv); else if (ins === 'conga') K.conga(t, vv, nn || 57); else K[ins](t, vv); } /* サビだけのリズム（手で打つ打楽器）。音量ではなく刻みで前へ */
      if (X.hi && F.k >= 8 && i === 0) K[X.hi](t, ch.v.slice(1, 4).map(x => x + 24), dt * n, .5);
      if (X.mid && i === 0) K[X.mid](t, ch.v.map(x => x + 12), dt * n * 1.1, F.k >= 8 ? .55 : .45); /* サビ: 中域にのばす和音 */
      if (X.fill && b8 % 2 === 1 && i >= n - X.fill.length) { const q = X.fill[i - (n - X.fill.length)]; if (q !== '.') K.tom(t, q === 'h' ? 50 : q === 'm' ? 45 : 40, .5); } } /* 2小節ごとのタムの連打で、次へつなぐ */ /* サビ後半: 高い帯域に長い和音。前半より一段厚く */
    if (O.pad && i === 0 && !(sec === 'A' && F.bi % 2)) K[O.pad](t, O.pad === 'choir' || O.pad === 'shimmer' ? ch.v.slice(0, 3) : ch.v, dt * n * (sec === 'break' ? 1.6 : 1), big ? .9 : soft ? .45 : .65); // 和音の楽器
    if (O.cm && (sec === 'B' || big) && S.mel){ const ph = S.mel[(b8 + 1) % S.mel.length], j = Math.floor(n / 2); for (const [cc, m, d] of ph) if ((cc + j) % n === i) { const mm = fit(m - (big && F.k >= 8 ? 0 : 12) + (F.tr || 0), ch, d * dt, false, S.tension); if (O.cm === 'strings' || O.cm === 'brass' || O.cm === 'shimmer') K[O.cm](t, [mm], d * dt * 1.2, .55); else if (O.cm === 'pizz' && !isIceChip(S)) K.pizz(t, mm, big ? .68 : .48, .4); else K[O.cm](t, mm, d * dt, big ? .7 : .55, .4); } } // 対旋律: 次のフレーズを半小節ずらして、1オクターブ下で
    if (O.low && big && i === 0 && b8 % 2 === 0) K[O.low](t, [ch.r + 12, ch.r + 19], dt * n * 1.8, .8); // サビの低い金管
    if (O.hit && (big || F.last) && i === 0 && (b8 % 4 === 0 || F.last)) K[O.hit](t, F.last ? 1 : .8); // 区切りの大太鼓
    if (O.riff && (big || sec === 'B') && S.groups) { for (const g of S.groups) if (g === i) K[O.riff](t, ch.r + 24 + (i === S.groups[S.groups.length - 1] ? 7 : 0), dt * 1.5, .9); } // 3層目: 拍のまとまりの頭に歪んだリフ
  }
  /* 長い形式（2026-12-27 春さん・ti-yo の案。開発メニューで切り替え）: 導入8→A8→B8（4度上へ移る）→ブレイク6→サビ16（前半は元の調、後半は全音上で1オクターブ上）→休み8のあと導入を飛ばしてAからくり返す（初回のみ54小節）。
     音量を上げるだけでサビにしない: サビはメロディを前に出し、高い応答を足し、ドラムを少し引く。ブレイクはドラムとベースを抜いて余白を守る。調が変わるのは区切りの小節の頭だけ */
  const FORM = [['intro', 8, 0], ['A', 8, 0], ['B', 8, 5], ['break', 6, 0], ['chorus', 8, 0], ['chorus', 8, 2], ['rest', 8, 0]], FLEN = FORM.reduce((a, f) => a + f[1], 0);
  const formLogicalBar=bar=>bar<FLEN?Math.max(0,bar):FORM[0][1]+(bar-FLEN)%(FLEN-FORM[0][1]);
  function formAt(bar){ let b = formLogicalBar(bar); for (const [s, len, tr] of FORM) { if (b < len) return {s, k: b + (s === 'chorus' && tr ? 8 : 0), bi: b, len, tr, last: b === len - 1}; b -= len; } return {s: 'A', k: 0, bi: 0, len: 8, tr: 0}; }
  const shift = (ch, tr) => ch && {...ch, r: ch.r + tr, v: ch.v.map(x => x + tr)};
  function brkForm(S, K, c, ch, F){ const {i, n, t, dt, b8} = c; // ブレイク: 和音を長くのばし、主題の切れはしだけ。最後の小節は予兆（スネアの連打とふくらむ音）
    if (i === 0) { K.pad(t, ch.v, dt * n, 1.3); if (K.rhodes && F.bi % 2 === 0) K.rhodes(t, ch.v, dt * n * 1.6, .8); if (K.swell && F.bi === F.len - 2) K.swell(t, dt * n * 2, [ch.v[0], ch.v[2] || ch.v[0]], .7); }
    const ph = S.mel[b8 % S.mel.length]; for (const [cc, m, d] of ph.slice(0, F.bi % 2 ? 1 : 3)) if (cc === i) K[S.lead || 'lead'](t, fit(m, ch, d * dt, true), d * dt * 1.5, .75, .2); /* 主題の最初の数音だけ */
    if (LOW_MIX[S.id] && F.bi >= 3 && i === 0) {
      const root = ch.r < 35 ? ch.r + 12 : ch.r;
      const a = (S.id === 'battle_cave' ? [ .15, .29, .50 ] : [ .10, .25, .48 ])[F.bi - 3];
      K.riseSub(t, root, dt * (n - (F.last ? 2 : .5)), a);
    }
    if (F.last && i >= n - 6) K.snare(t, .25 + (i - n + 6) * .12); }
  // 和音の音（ルート＋上の音）の半音上は、長く鳴らすとにごる。半音下げて和音の音にする。tension の曲は短い音のにごりだけ残す
  function fit(n, ch, sec, end, tension){
    const C = new Set([ch.r % 12, ...ch.v.map(x => x % 12)]), pc = x => ((x % 12) + 12) % 12;
    if (end && !C.has(pc(n))) { for (const d of [-1, 1, -2, 2]) if (C.has(pc(n + d))) return n + d; }
    if (!C.has(pc(n)) && C.has(pc(n - 1)) && sec >= .2 && !(tension && sec < .3)) return n - 1;
    return n;
  }
  function brk(S, K, c){ // ボスの、拍子がかわる小節: 3つずつのまとまりで押し、半音ずつ上がる
    const {i, n, t, dt, R, ch} = c; if (i % 3 === 0) K.hardKick(t, i ? .8 : 1);
    if (i >= n - 5) K.snare(t, .4 + (i - n + 5) * .13); else if (i % 3 === 2) K.snare(t, .3, true);
    K.hat(t, i % 3 === 0 ? .9 : .4); if (i % 2 === 0) K.b808(t, ch.r + i / 2, dt * 2, .9);
    if (i === 0) { K.stab(t, ch.v.map(x => x + 1), 1.2); K.glitch(t, ch.v, dt * n, R, dt / 2, 1, isIceChip(S)); }
  }

  // ---- 曲の設計
  const prog = (l, lo) => l.map(x => chord(x, lo));
  const SONG = {};
  SONG.battle_forest = {name: '森の戦闘', n: 14, step: 60 / 230 / 2, // 7/8（2+2+3）。明るいmaj9系、鳥のさえずり
    prog: prog(['Dmaj9', 'Bm9', 'Gmaj7s11', 'A13', 'Dmaj9', 'F#m9', 'Gmaj7s11', 'Bbmaj7s11']),
    K: ['x.......x.....', 'x.......x..o..', 'x.......x.....', 'x.......x..o.o'], S: '....x.....x...', G: '..g....g.g...g', H: ['xoxoxOxoxoxoxo', 'xoxoxoxoxoxOxo'],
    B: [[[0, 0, 2], [3, 12, 1], [5, 0, 1, 'g'], [6, 7, 1], [8, 0, 2], [10, 12, 1, 'g'], [11, 10, 1], [13, 'ap', 1]], [[0, 0, 2], [3, 12, 1], [5, 0, 1, 'g'], [6, 5, 1], [8, 0, 2], [9, 7, 1, 'g'], [11, 10, 1], [13, 'ap', 1]]],
    stab: [2, 6, 9, 12], b808: true, lens: [14, 14, 14, 16], stabT: 'marimba', bassT: 'fmBass', lead: 'flute', hatT: 'shaker', perc: [['log', 'X..x..x.X..x.x', 64], ['log', '..x.....x.....', 69], ['tamb', '....x.....x...']],
    mel: [[[0, 81, 2], [2, 83, 1], [3, 78, 3], [8, 76, 2], [10, 78, 3]], [[0, 74, 2], [3, 76, 2], [6, 78, 1], [8, 73, 4]], [[0, 81, 2], [2, 83, 1], [3, 78, 3], [8, 80, 2], [11, 83, 2]], []],
    color: (K, c) => { if (c.i === 7 && c.R() < (c.b8 % 4 === 3 ? .7 : .25)) K.bird(c.t + c.R() * c.dt); }};
  SONG.battle_cave = {name: '洞窟の戦闘', n: 20, step: 60 / 112 / 4, // 5/4（3+2）。低音中心、水滴のディレイ
    prog: prog(['Em11', 'Cmaj7s11', 'Am9', 'B7b9', 'Em11', 'Gmaj9', 'Am9', 'Fmaj7s11'], 50),
    K: ['x...........x.......', 'x......o....x...o...'], S: '........x.......x...', G: '..g...g.....g..g...g', H: ['x.o.x.o.x.o.x.o.x.O.', 'x.o.x.o.x.oox.o.x.o.'],
    B: [[[0, 0, 3], [4, 12, 1, 'g'], [6, 7, 2], [10, 0, 1], [12, 0, 2], [15, 12, 1], [16, 10, 2], [19, 'ap', 1]], [[0, 0, 3], [3, 0, 1, 'g'], [6, 5, 2], [9, 7, 1], [12, 0, 2], [14, 3, 1, 'g'], [16, 12, 2], [19, 'ap', 1]]],
    stab: [2, 6, 10, 14, 18], stabP: .55, b808: false, lead: 'witch', lens: [20, 20, 20, 14], keysT: 'vibes', stabT: 'organ', bassT: 'reese', kickT: 'deepKick', snT: 'rim', perc: [['conga', '......x.........x...', 52], ['conga', '...x.........x......', 59]],
    mel: [[[0, 64, 3], [4, 67, 2], [6, 71, 4], [12, 69, 3], [16, 67, 4]], [[0, 66, 2], [2, 64, 2], [6, 62, 6], [16, 59, 4]], [[0, 64, 3], [4, 67, 2], [6, 71, 3], [10, 74, 2], [12, 72, 4]], []],
    color: (K, c) => { // 水滴を間引くが元の乱数列は保持して低域・ドラムの揺らぎを変えない
      if (c.R() < .13) { const nn=[76,79,81,83,86,88][Math.floor(c.R()*6)];
        if ((c.b8%4===1 || c.b8%4===3) && c.i%4===2) K.drop(c.t,nn-12,.65); } }};
  SONG.battle_desert = {name: '砂漠の戦闘', n: 16, step: 60 / 100 / 4, // 4/4。ドリアン＋フリジアン、うねるスワッグベース、手太鼓
    prog: prog(['Dm9', 'Ebmaj7s11', 'C13', 'Dm11', 'Dm9', 'Ebmaj7s11', 'G13', 'A7b9']),
    K: ['x.....x...x.....', 'x..o..x...x..o..'], S: '....x.......x...', G: '..g....g.g....g.', H: ['xoxOxoxoxoxoxoxo', 'xoxoxoxoxoxOxoxo'],
    B: [[[0, 0, 3, 's'], [3, 12, 1], [4, 10, 2, 's'], [6, 7, 2], [8, 1, 2, 's'], [10, 0, 2], [12, 3, 1, 'g'], [13, 5, 1], [14, 7, 2, 's']], [[0, 0, 2, 's'], [2, 12, 1, 'g'], [3, 10, 2], [6, 7, 2, 's'], [8, 5, 1], [9, 3, 1], [10, 1, 2, 's'], [12, 0, 2], [14, 'ap', 2, 's']]],
    bass: '808', b8T: 'swag', stab: [2, 7, 10, 15], stabP: .6, lead: 'sitar', lens: [16, 16, 16, 14], stabT: 'clav', keysT: 'organHold', snT: 'tek', perc: [['doum', 'X.....X...X.....'], ['tek', '..x.x..xx.x.x.xx'], ['zill', '........X.......']],
    mel: [[[0, 74, 2], [2, 75, 1], [3, 74, 1], [4, 72, 2], [6, 69, 4], [12, 71, 2], [14, 72, 2]], [[0, 74, 3], [4, 77, 2], [6, 75, 6], [12, 74, 4]], [[0, 74, 2], [2, 75, 1], [3, 77, 1], [4, 79, 2], [6, 81, 4], [12, 80, 2], [14, 81, 2]], []],
    color: null};
  SONG.battle_glacier = {name: '氷河の戦闘', n: 12, step: .118, // 6/8。冷たいベル、広い響き。ハットは4つずつで、3対2のずれ
    prog: prog(['C#m9', 'Amaj9', 'F#m11', 'G#sus13', 'C#m9', 'Emaj9', 'F#m11', 'Dmaj7s11'], 56),
    K: ['x.....x.....', 'x..o..x.....'], S: '......x.....', G: '...g.....g.g', H: 'x.o.x.o.x.o.',
    B: [[[0, 0, 3], [3, 12, 1, 'g'], [4, 7, 2], [6, 0, 2], [8, 12, 1], [9, 10, 2], [11, 'ap', 1]], [[0, 0, 3], [4, 7, 1], [5, 12, 1, 'g'], [6, 0, 3], [9, 3, 2], [11, 'ap', 1]]],
    stab: [2, 5, 8, 11], stabP: .5, lead: 'bell', b808: false, lens: [12, 12, 12, 16], stabT: 'chip', keysT: 'vibes', bassT: 'triBass', snT: 'snap', perc: [['roll', '.....x.....x', 'dt'], ['click', 'x..x..x..x..']],
    mel: [[[0, 80, 3], [3, 83, 3], [6, 78, 6]], [[0, 76, 3], [3, 78, 3], [6, 73, 6]], [[0, 80, 2], [2, 83, 2], [4, 85, 2], [6, 88, 6]], []],
    color: (K, c) => { if (c.i % 4 === 0 && c.R() < .18) K.bell(c.t, c.ch.v[Math.floor(c.R() * 4)] + 24, 1, .5, c.R() * 1.4 - .7) /* 飾りのベルも和音の音から */; }};
  SONG.battle_volcano = {name: '火山の戦闘', n: 16, step: 60 / 140 / 4, // 4/4のハーフタイム。歪んだ808、重いハードキック、半音の緊張
    prog: prog(['EmM9', 'Fmaj7s11', 'E7s9', 'Bb7s11', 'EmM9', 'Fmaj7s11', 'G13', 'B7alt']),
    K: ['x.....x...x.....', 'x.....x.x.....o.'], S: '........x.......', G: '...g.....g...g.g', H: 'x.o.x.oox.o.x.oO',
    B: [[[0, 0, 6], [6, 0, 2], [8, 1, 2], [10, 0, 4], [14, 12, 2]], [[0, 0, 4], [4, -1, 2], [6, 0, 2], [8, 6, 2], [10, 0, 3], [13, 1, 1], [14, 12, 2]]],
    bass: '808', hard: true, clap: true, stab: [3, 7, 11, 14], cluster: true, lead: 'pitchy', tension: true, lens: [16, 16, 16, 12], stabT: 'supersaw', keysT: 'organHold', perc: [['taiko', 'X.......X.....x.'], ['cowbell', '..x...x....x..x.']],
    mel: [[[0, 76, 2], [2, 77, 2], [4, 76, 4], [8, 71, 4], [12, 70, 4]], [[0, 79, 2], [2, 77, 2], [4, 76, 6], [12, 75, 4]], [[0, 88, 2], [2, 89, 2], [4, 88, 4], [8, 83, 4], [12, 82, 4]], []],
    color: (K, c) => { if (c.i === 0 && c.b8 % 2 === 1) K.swell(c.t + c.dt * 10, c.dt * 6, [c.ch.v[0] + 1, c.ch.v[2] + 1], .8); }};
  SONG.battle_space = {name: '混沌宇宙の戦闘', n: 16, step: 60 / 79 / 4, // 拍子の薄いアンビエント・フュージョン。長いパッドとまばらに揺らぐ宇宙音
    prog: prog(['Fmaj7s11', 'Abmaj9', 'Dbmaj7s11', 'Emaj9', 'Fmaj7s11', 'Amaj9', 'Dbmaj7s11', 'B13'], 58),
    nodrum: true, calmKick: true, pad: true, keys: 'none', bass: 'sub', subV: .3, gain: 1.7, b808: false, lead: 'whistle', perc: [['dustTick', 'x...x..x.x..x...']], melFirst: true, lens: [16, 16, 16, 20],
    B: [[[0, 0, 10], [12, 7, 4]], [[0, 0, 8], [10, 12, 6]]],
    mel: [[[0, 77, 6], [8, 79, 4]], [[4, 84, 8]], [[0, 77, 4], [6, 72, 6]], []],
    color: (K, c, heat) => { // 5コマ周期の連続ベルを廃止。4小節に1度の長い天体の揺らぎ（音色は宇宙のまま）。
      if (c.b8 % 4 === 3 && c.i === 0) K.shimmer(c.t, [c.ch.v[1]], c.dt * c.n * .9, .36);
      if (heat === 0 && c.i === 8 && c.R() < .3) K.rim(c.t); }};
  SONG.battle_mirror = {name: '鏡の大迷宮の戦闘', n: 16, step: .125, // 3+3+2。フレーズが左で鳴り、次の小節で上下さかさまになって右から返る。逆再生のうねり
    prog: prog(['CmM9', 'Abmaj7s11', 'Fm9', 'G7b9', 'CmM9', 'Ebmaj7s11', 'Dbmaj7s11', 'G7alt']),
    K: ['x.....x...x.....', 'x.....x...x.x...'], S: '................', G: '.g....g..g....g.', H: 'x..x..x.x..x..x.',
    B: [[[0, 0, 3], [3, 12, 1], [6, 0, 2], [8, 6, 1, 'g'], [10, 7, 2], [12, 0, 2], [14, 'ap', 2]], [[0, 0, 2], [3, -1, 1], [6, 0, 3], [10, 12, 1], [11, 10, 1], [12, 8, 2], [14, 'ap', 2]]],
    stab: [3, 6, 11, 14], stabP: .6, b808: false, mirror: true, axis: 72, tension: true, lens: [16, 16, 16, 10], stabT: 'glass', lead: 'mirrorLead', keysT: 'vibes', bassT: 'acid', hatT: 'dustTick', perc: [['revSnare', '..r.......r.....', 'dt']],
    mel: [[[0, 72, 2], [2, 75, 2], [4, 79, 3], [8, 78, 2], [10, 74, 4]], [], [[0, 71, 2], [3, 74, 2], [6, 80, 4], [12, 79, 3]], []],
    color: (K, c) => { if (c.i === c.n - 6 && c.b8 % 2 === 1) K.swell(c.t, c.dt * 6, [c.nx.v[1], c.nx.v[3]], 1); }};
  SONG.map = {name: 'マップ', n: 16, step: 60 / 132 / 4, swing: .28, // UKガレージの2ステップ。声のチョップ
    prog: prog(['Gmaj9', 'Em9', 'Cmaj7s11', 'Dsus13', 'Gmaj9', 'Bm9', 'Cmaj7s11', 'Ebmaj7s11']),
    K: ['x.........x.....', 'x......x...x....'], S: '....x.......x...', G: '.g.....g.....g..', H: '..x...x...x...xo', clap: true,
    B: [[[0, 0, 2], [3, 0, 1, 'g'], [6, 12, 1], [7, 10, 1], [10, 0, 2], [14, 7, 1], [15, 'ap', 1]]], bass: 'synth',
    stab: [2, 6, 11, 14], stabP: .5, lead: 'vox', glitch: false, stabT: 'organ', bassT: 'ukgSub', hatT: 'shaker', perc: [['tamb', '....x.......x...'], ['conga', '.......x......x.', 60]],
    mel: [[[0, 79, 1], [2, 79, 1], [3, 81, 2], [6, 78, 2], [10, 76, 1], [11, 74, 2]], [[0, 74, 1], [2, 76, 1], [3, 79, 3], [10, 78, 2]], [[0, 79, 1], [2, 79, 1], [3, 83, 2], [6, 81, 2], [10, 79, 1], [11, 76, 2]], []]};
  SONG.title = {name: 'タイトル', n: 16, step: 60 / 72 / 4, // 静かなパッドと短いフレーズ
    prog: prog(['Dmaj9', 'Bm11', 'Gmaj7s11', 'Asus13', 'Dmaj9', 'F#m11', 'Gmaj7s11', 'Bbmaj7s11']),
    nodrum: true, pad: true, hold: [0, 1, 2, 3, 4, 5, 6, 7], bass: 'sub', subV: .3, shaker: true, lead: 'bell', melFirst: true, glitch: false, calmMel: true,
    B: [[[0, 0, 14]]],
    mel: [[[0, 81, 2], [2, 78, 2], [4, 76, 4]], [[8, 74, 6]], [[0, 81, 2], [2, 83, 2], [4, 78, 4]], []],
    color: (K, c) => { if (c.b8 === 3 && c.i === 8) K.glitch(c.t, c.ch.v, c.dt * 8, c.R, c.dt / 2, .5); }};

  SONG.event = {name: 'イベント', n: 16, step: 60 / 118 / 4, // 明るいポップ。四つ打ち、手拍子、声のチョップ、きらきらした分散和音
    prog: prog(['Fmaj9', 'Am9', 'Bbmaj9', 'Csus13', 'Fmaj9', 'Dm9', 'Gm9', 'C13']),
    K: 'x...x...x...x...', S: '....x.......x...', H: '..O...O...O...O.', clap: true, bassT: 'bass', stab: [2, 6, 10, 14], stabP: .7, stabT: 'chip', lead: 'vox', glitch: false, melFirst: true, perc: [['tamb', '..x...x...x...x.']],
    B: [[[0, 0, 1], [2, 12, 1], [4, 0, 1], [6, 12, 1], [8, 0, 1], [10, 12, 1], [12, 7, 1], [14, 12, 1]]],
    mel: [[[0, 81, 1], [2, 81, 1], [3, 84, 2], [6, 81, 1], [8, 79, 2], [11, 77, 2]], [[0, 76, 1], [2, 77, 1], [3, 79, 3], [8, 81, 2], [12, 79, 3]], [[0, 81, 1], [2, 84, 1], [3, 86, 2], [6, 84, 1], [8, 81, 2], [11, 84, 3]], []]};
  SONG.event_amb = {name: 'ふしぎなイベント', n: 16, step: 60 / 60 / 4, // アンビエント。拍のない長いパッド、遠くのベル、風、低いうなり
    prog: prog(['Dmaj7s11', 'Bm11', 'Gmaj9', 'F#m11', 'Dmaj7s11', 'Emaj9', 'Cmaj7s11', 'Asus13'], 57),
    nodrum: true, pad: true, keys: 'none', bass: 'sub', subV: .25, lead: 'bell', melFirst: true, glitch: false, calmMel: true, gain: 1.5,
    B: [[[0, 0, 16]]],
    mel: [[[4, 81, 8]], [], [[8, 78, 6]], []],
    color: (K, c) => { if (c.i % 2 === 0 && c.R() < .16) K.bell(c.t, c.ch.v[Math.floor(c.R() * 4)] + 24, 1.5, .35, c.R() * 1.6 - .8); if (c.i === 10 && c.b8 % 2 === 1) K.swell(c.t, c.dt * 6, [c.nx.v[0] + 12, c.nx.v[2] + 12], .5); }};
  SONG.shop = {name: 'ショップ', n: 16, step: 60 / 104 / 4, swing: .12, // シティポップ風のファンク。スラップベース、クラビネット、ローズ
    prog: prog(['Fmaj9', 'E7b9', 'Am9', 'Gm9', 'Fmaj9', 'E7s9', 'Am9', 'Dsus13']),
    K: 'x......x..x.....', S: '....x.......x...', G: '..g..g.g...g..g.', H: 'xoxoxoxoxoxoxoxo', bassT: 'fmBass', stab: [2, 7, 10, 14], stabT: 'clav', lead: 'lead', glitch: false, perc: [['conga', '.....x.....x..x.', 62]],
    B: [[[0, 0, 2], [3, 12, 1], [4, 12, 1, 'g'], [6, 10, 1], [7, 7, 1], [10, 0, 1], [11, 12, 1], [13, 'ap', 2]], [[0, 0, 2], [2, 0, 1, 'g'], [3, 7, 1], [6, 12, 1], [8, 10, 2], [11, 7, 1], [14, 'ap', 2]]],
    mel: [[[0, 76, 2], [3, 79, 1], [4, 81, 3], [10, 79, 2], [12, 76, 3]], [[0, 75, 2], [3, 77, 2], [6, 80, 4]], [[0, 76, 2], [3, 79, 1], [4, 84, 3], [10, 83, 2], [12, 81, 3]], []]};
  SONG.rest = {name: '休憩', n: 16, step: 60 / 72 / 4, swing: .33, // ローファイ寄りのR&B。はねたハット、ローズ、指パッチン、深いサブベース、レコードのぷちぷち
    prog: prog(['Ebmaj9', 'Cm11', 'Fm9', 'Bb13', 'Ebmaj9', 'Abmaj7s11', 'Gm11', 'Csus13']),
    K: 'x.....x...x.....', S: '....x.......x...', G: '...g......g..g..', H: 'x.x.x.x.x.x.x.xo', snT: 'snap', bassT: 'ukgSub', hold: [0, 1, 2, 3, 4, 5, 6, 7], lead: 'vox', glitch: false, melFirst: true, gain: .62,
    B: [[[0, 0, 5], [6, 7, 2], [10, 12, 1, 'g'], [11, 10, 3], [14, 'ap', 2]]],
    mel: [[[2, 75, 2], [4, 77, 2], [6, 79, 4]], [[8, 82, 3], [12, 79, 3]], [[2, 75, 2], [4, 79, 2], [6, 82, 4]], []],
    color: (K, c) => { if (c.R() < .35) K.crackle(c.t + c.R() * c.dt, .8); }};
  SONG.elite = {name: 'エリート戦', n: 16, step: 60 / 124 / 4, // ハウス。四つ打ち、裏打ちのハット、ハウスのオルガン、声のチョップ。コンボで層が増える
    prog: prog(['Am9', 'Dm9', 'Gsus13', 'Cmaj9', 'Am9', 'Fmaj7s11', 'Dm9', 'E7s9']),
    K: 'x...x...x...x...', S: '....x.......x...', H: 'o.O.o.O.o.O.o.O.', clap: true, bassT: 'triBass', stab: [3, 6, 11, 14], stabT: 'organ', lead: 'vox', perc: [['tamb', '..x...x...x...x.'], ['conga', '...x......x....x', 57]],
    B: [[[2, 0, 1], [6, 0, 1], [10, 0, 1], [14, 12, 1]], [[2, 0, 1], [6, 12, 1], [10, 0, 1], [13, 7, 1], [14, 12, 1]]],
    mel: [[[0, 76, 1], [2, 76, 1], [3, 79, 2], [8, 81, 1], [10, 79, 2]], [[0, 77, 2], [4, 74, 2], [8, 72, 4]], [[0, 76, 1], [2, 79, 1], [3, 83, 2], [8, 84, 1], [10, 83, 2]], []]};
  // ボス: コースの曲を速く・密にし、4小節ごとに拍子がかわる（森7/8→4/4、洞窟5/4→7/8 など）
  for (const k of Object.keys(SONG).filter(k => k.startsWith('battle_'))){ const S = SONG[k]; SONG['boss_' + k.slice(7)] = {...S, name: S.name.replace('の戦闘', 'のボス'), step: S.step / 1.12, boss: true, nodrum: false, K: S.K || ['x.....x...x.....'], S: S.S || '....x.......x...', H: S.H || 'xoxoxoxoxoxoxoxo', G: S.G || '..g....g.g....g.'}; }
  for (const S of Object.values(SONG)) S.play = groove(S);
  // オーバーワールドは通常の四つ打ちを離れ、拍子も生態も混ざる独自の譜面。
  const OW_METERS=[[14,14,18,14,20,14,18,12],[14,18,14,20,14,22,18,12],[18,14,22,14,20,18,22,12]];
  const OW_BPM=[102,142,166], OW_GAIN=[3.25,2.43,1.98];
  const OW_SECTIONS=[['intro',4],['A',8],['B',8],['break',6],['chorus',12],['rest',6],['coda',4]];
  const owLogicalBar=b=>b<48?Math.max(0,b):4+(b-48)%44;
  const owSection=b=>{const cycle=b<48?0:1+Math.floor((b-48)/44);let x=owLogicalBar(b);for(const [s,n] of OW_SECTIONS){if(x<n)return {s,bi:x,len:n,last:x===n-1,cycle};x-=n;}};
  const OW_PROG=prog(['EbmM9','Amaj7s11','Fm11','B7alt','Dmaj7s11','AmM9','Gbmaj7s11','E7b9'],54);
  // 生物とデジタルの境界が壊れる第3層の対旋律。分数ステップの破片・不規則な左右の応答。
  function owChaos(K,c,F,accents){
    const {i,n,t,dt,bar,ch,heat}=c,b=F.bi,phase=(bar+F.cycle)%4,v=ch.v;
    const odd=[.19,.61,.31,.77][phase],side=phase%2?-1:1;
    const play=(kind,at,offset,nn,len,vol,pan)=>{if(i===at&&at>=0&&at<n&&at+offset<n)K[kind](t+dt*offset,nn,dt*Math.max(.28,Math.min(len,n-at-offset)),vol,pan);};
    const pitch=(j,oct=12)=>v[(j+phase+F.cycle)%v.length]+oct;
    if(F.s==='intro'){
      if(b===3)play('owGrit',n-3,.35,pitch(1),2.2,.29,-.73*side);return;
    }
    if(F.s==='break'){
      if(b===4)play('owGrit',n-5,.21,pitch(2),2.2,.21,-.67*side);
      if(b===5){play('owRuin',n-5,.15,pitch(0),2.4,.34,side*.62);play('owShard',n-2,.59,pitch(3,24),.8,.27,-side*.86);}return;
    }
    if(F.s==='rest'||F.s==='coda'){
      // 末尾に向けて崩壊音が遠のく。周回の頭に余白を戻す。
      if((F.s==='rest'&&b<3)||(F.s==='coda'&&b<3)){
        play('owGrit',Math.floor(n*.36),odd,pitch(2),2.0,.24+(F.s==='coda'?.09:0),side*.71);
        if(b%2===0)play('owShard',n-4,.23,pitch(1,24),.7,.23,-side*.86);
      }
      return;
    }
    if(F.s==='A'){
      if(phase!==0)play('owRuin',Math.floor(n*.39),odd,pitch(1),1.8,.32,-side*.72);
      if(phase===2)play('owShard',n-3,.43,pitch(2,24),.65,.33,side*.86);return;
    }
    if(F.s==='B'){
      const a=Math.floor(n*.30),last=n-3,g=.29+b*.023;
      play('owRuin',a,.16+odd*.3,pitch(0),2.2,g,side*.72);
      play('owGrit',Math.floor(n*.63),.47,pitch(2),2.7,g*.83,-side*.66);
      play('owShard',last,.21,pitch(3,24),.84,g*.86,side*.92);
      if(b>=4)play('owShard',last,.68,pitch(1,12),.72,g*.78,-side*.92);
      if(b>=6)play('owRuin',0,.55,pitch(2,0),3.4,g*.95,-side*.33);
      return;
    }
    // サビ：元のグルーヴは残し、隙間を裂く金属片と歪んだ別の声を編み込む。
    const late=b>=8,volume=.50+(late?.12:0)+Math.min(3,heat||0)*.025,mid=Math.floor(n*.49),last=n-3;
    play('owRuin',0,.28,pitch(1),3.4,volume,side*.75);
    play('owShard',Math.max(1,accents[1]-1),odd,pitch(2,24),.73,volume*.88,-side*.94);
    play('owShard',Math.max(1,accents[1]-1),.91,pitch(0),.62,volume*.77,side*.86);
    play('owGrit',mid,.13,pitch(3),2.9,volume*.86,-side*.67);
    play('owRuin',Math.min(n-2,mid+2),.48,pitch(2),2.5,volume*.91,side*.80);
    play('owShard',last,.15,pitch(0,24),.67,volume*.82,side*.92);
    play('owShard',last,.66,pitch(3),.65,volume*.75,-side*.88);
    if(phase%2||late)play('owGrit',Math.max(1,last-2),.29,pitch(1),1.9,volume*.73,side*.5);
    if(late){
      play('owRuin',Math.max(1,accents[1]+1),.32,pitch(3,0),2.9,volume*.81,-side*.44);
      play('owShard',Math.floor(n*.71),.53,pitch(1,24),.8,volume*.81,side*.96);
    }
    if(b%4===3)play('owGrit',n-2,.32,pitch(2),1.5,volume*.94,-side*.79);
  }
  const owPlay=(K,c)=>{
    const {i,n,t,dt,bar,ch,heat,R,floor=1,boss=false}=c,l=floor-1,F=owSection(bar),s=F.s,b=F.bi,
      intro=s==='intro',br=s==='break',chor=s==='chorus',rest=s==='rest'||s==='coda',build=s==='B',
      strength=l+1,phase=(bar+F.cycle)%4,part=F.cycle%3,
      v=ch.v, root=ch.r+(ch.r<34?12:0), lowRoot=root-12<31?root:root-12, both=(name,at,nn,d,a,p=0)=>{if(i===at&&at<n)K[name](t,nn,dt*Math.min(d,n-at),a,p);},
      h=(name,at,nn,d,a,p=0)=>both(name,at,nn,d,a*(.95+R()*.1),p),
      chordAt=(name,at,ns,d,a,pan=.30)=>{if(i===at)ns.forEach((nn,j)=>K[name](t,nn,dt*Math.min(d,n-at),a/Math.sqrt(ns.length),j%2?pan:-pan));};
    // まとまりの末尾を増減させるので、14・18・20・22・12の拍子が実際に切り替わる。
    const accents=n===14?[0,4,8]:n===18?[0,6,10,14]:n===20?[0,6,12,16]:n===22?[0,6,12,16]:[0,4,8];
    const end=n-2;
    if(l===2)owChaos(K,c,F,accents);
    // 生物の息、長い胞子和音。休符は残す。階を下るほど密度を増す。
    if(i===0){
      const ns=chor?v:[v[0],v[2]];
      chordAt('owMycelium',0,ns,n*.86,(chor?.42:br?.20:intro?.24:.30)*(1+l*.18),.48);
      if(intro||br||rest)K.owBreath(t,v[(phase+part)%v.length],dt*n*.8,.26+l*.06,.08);
    }
    if(br){
      // 真のブレイク: ドラムは抜き、前半は低域もゼロ。後半の持続音だけ3段階で立ち上げる。
      h('owReed',2,v[(b+1)%v.length]+12,Math.min(6,n-3),.24+l*.06,.26);
      if(b>=3)h('owPressure',0,lowRoot,n-(b===5?4:1),[.14,.30,.54][b-3]*(1+l*.13),0);
      if(b===5&&i===n-2)K.owBreath(t,v[2]+12,dt,.26,.3);
      return;
    }
    if(intro||rest){
      h('owReed',Math.floor(n*.38),v[(part+phase)%v.length]+12,4,.32,.29);
      if(phase===3)h('owShell',n-3,v[2]+12,1,.25,-.48);
      // 深層は次の展開の気配を早める。第1層の音符・速度・音色は完全に保持。
      if(l>0&&intro&&b>=2){
        h('owBloom',n-5,v[(phase+2)%v.length]+12,2,.30+l*.07,-.30);
        if(l===2&&b===3)h('owMembrane',n-2,49,1.8,.42,.35);
      }
      if(l===2&&rest&&b%3===2)h('owReed',n-4,v[1]+12,2,.29,.22);
      return;
    }
    // 原案にない新しい器官のリズム。厚い拍の間に有機的な偏りを置き、同一の高域連打は使わない。
    const hitA=chor? .65:build?.43:.30;
    for(const [j,a] of accents.entries()){
      if(j===0 || (chor? j!==2 : build?j===2 : (phase+j)%3===0))h('owMembrane',a,43+(j%2?5:0),2.4,hitA*(1+l*.16),j%2?-.24:.24);
      if(j>0 && (phase+j)%3!==0 && (chor||l>0||phase!==1))h('owShell',a+1,v[(j+phase)%v.length]+12,1.6,chor?.34:.22,(j%2?.52:-.52));
    }
    if(chor&&phase===0)h('owImpact',0,34,Math.min(4,n-1),.85+l*.18,0);
    if(chor&&(l>=1||phase%2===0))h('owRoot',0,lowRoot,Math.min(5,n-2),.62+l*.08,0);
    if(chor&&l>=2&&phase===2)h('owRoot',accents.at(-1),lowRoot+7,2.6,.48,0);
    if(build&&b>=6&&phase===3)h('owRoot',n-4,lowRoot,2,.19,0);
    if(!chor&&phase===1)h('owRoot',0,root,2,.12,0);
    // 一曲を通る原創主題。拍子・和音に沿う9音のモチーフを変奏させ、深い層で対位旋律を開く。
    const shape=[[0,2,1,3],[1,3,2,0],[2,0,3,1],[0,3,2,1]][phase], times=[1,Math.floor(n*.33),Math.floor(n*.57),n-3];
    times.forEach((at,j)=>{
      if(!chor&&((j===3&&phase!==2)||(l===0&&j===1&&phase%2)))return;
      const nn=v[(shape[j]+(build?1:part))%v.length]+12+(chor&&b>=8&&j===2?12:0),d=j===2?3.2:1.9;
      h(j%2===0?'owReed':'owBloom',at,nn,d,(chor?.57:build?.43:.34)*(1+l*.1),j%2?-.36:.34);
      if(chor&&l>=1&&j!==1)h('owBloom',at,nn-12,d+.8,.35+l*.06,j%2?.45:-.45);
      if(l>=2&&chor&&j%2===0)h('owTendon',at,nn-12,d+1,.43,.02);
      if(heat>=1&&chor&&j===3)h('owMycelium',at,nn+12,2,.28+.05*heat,.52);
    });
    if(l>=1&&build&&phase%2===1)h('owBloom',n-2,v[(phase+1)%v.length]+12,1.6,.34,-.40);
    if(l>=2&&chor)h('owShell',end,v[0]+12,1,.46,.57);
    // 第2・3層ではリズムをもっと急き立て、サビの解放を明確にする。
    // 同じハイハットの連打には頼らず、膜の強拍、殻の合いの手、撥弦の変奏を掛け合わせる。
    if(l>0){
      const mid=accents[Math.min(2,accents.length-1)], tail=accents.at(-1);
      if(build||chor){
        // 拍の頭の間を縫う短い生体打楽器。3層はアクセントの前後にも切り込む。
        h('owMembrane',Math.max(1,mid-1),48+(phase%2)*5,1.6,chor?.57+l*.10:.33+l*.08,-.38);
        if(phase%2===1||l===2)h('owShell',Math.min(n-2,tail+1),v[(phase+2)%v.length]+12,1.3,chor?.43:.27,.55);
        if(l===2)h('owMembrane',Math.min(n-2,accents[1]+2),55,1.2,chor?.55:.30,.31);
        if(build&&b>=4){
          const at=Math.floor(n*.46);
          h('owBloom',at,v[(phase+b)%v.length]+12,1.8,.40+l*.055,-.44);
          if(l===2)h('owTendon',Math.min(n-2,at+2),v[(phase+2)%v.length],1.6,.32,.11);
        }
      }
      if(chor){
        // サビ後半に入口と同じ主題を高い音域・異なる拍で返す。アタックは別の位置に。
        const at=Math.floor(n*.46),nn=v[(phase+2+b)%v.length]+12+(b>=8?12:0);
        h('owReed',at,nn,2.5,.48+l*.06,.48);
        h('owBloom',Math.min(n-2,at+2),nn-12,1.6,.39+l*.08,-.48);
        if(l===2){
          // 強い変形弦は細切れの対旋律。第3層のみ、低音を敷かず中域で押す。
          h('owTendon',Math.max(1,accents[1]-1),v[(phase+1)%v.length]+12,2.2,.55,-.08);
          h('owTendon',Math.max(2,n-4),v[(phase+3)%v.length],1.6,.48,.09);
          if(phase===1||phase===3)h('owMembrane',n-3,51,1.4,.55,.30);
        }
        // 4小節の区切りは本当に大きく。ただし持続するサブベースは追加しない。
        if(b%4===3){
          h('owImpact',Math.max(1,n-4),34,2.1,.65+l*.16,0);
          h('owMembrane',n-2,54,1.0,.51+l*.09,-.34);
          if(l===2)h('owBloom',n-2,v[2]+24,1.8,.48,.36);
        }
      } else if(!build&&l===2&&phase===2){
        h('owMembrane',Math.max(1,mid-1),53,1.5,.31,-.30);
      }
    }
    if(boss){
      if(chor&&phase%2===1)h('owTendon',accents[1],v[0],3,.46,-.2);
      if(!rest&&build&&phase===0)h('owMembrane',n-3,46,2,.56,.1);
    }
    // 覚醒の段階も音楽を巻き戻さない。ブレイクは上書きしない。
    if(heat>=1)h('owBloom',accents.at(-1),v[0]+12,1.4,.27,.2);
    if(heat>=2&&phase%2===1)chordAt('owMycelium',0,[v[0]+12,v[3]+12],n*.8,.26,.53);
    if(heat>=3&&chor)h('owImpact',accents.at(-1),34,2.4,.64,0);
  };
  SONG.battle_overworld={name:'オーバーワールドの戦闘',ow:true,n:14,step:60/OW_BPM[0]/4,prog:OW_PROG,gain:1.45,play:owPlay};
  SONG.boss_overworld={...SONG.battle_overworld,name:'オーバーワールドのボス',boss:true,gain:1.50};
  // ジングル（1回だけ）
  /* コースクリア専用、オリジナルの祝典曲。3拍子の勝利宣言から仲間の掛け合い、
     4小節目の上昇、5小節目から全合奏、最後の主和音へ。低域は4つの山場だけ。
     演出側と小節頭の時刻を共有し、戦闘で上がった再生速度の影響も受けない。 */
  const CLEAR_DT=.144,CLEAR_METER=12,CLEAR_MARKS=Array.from({length:8},(_,i)=>Math.round(80+i*CLEAR_DT*CLEAR_METER*1000));
  const CLEAR_CH=prog(['Dmaj9','Gmaj7s11','Bm9','A13','Dmaj9','Gmaj9','A13','Dmaj9']);
  // 八小節の各旋律は和音に沿うオリジナルの短い句。中声部の掛け合いと終盤のオクターブのユニゾンで厚くする。
  const CLEAR_MELODY=[
    [[0,78,2.5],[3,81,1.8],[5,86,3.4],[9,88,2.1]],
    [[0,83,3],[4,81,1.6],[6,78,2],[9,85,2]],
    [[0,78,2.7],[3,81,2],[6,83,3],[10,85,1.5]],
    [[0,88,2.2],[3,85,1.8],[6,83,2.3],[9,85,1.6],[11,88,.9]],
    [[0,90,3.2],[4,86,1.8],[6,88,1.8],[8,93,3.4]],
    [[0,91,2.8],[3,86,2],[6,83,2],[9,90,2.4]],
    [[0,88,2],[2,85,2],[4,83,2],[6,88,2],[9,93,2]],
    [[0,90,3],[4,88,1.5],[6,86,7]]
  ];
  SONG.clear={name:'クリア',n:CLEAR_METER,step:CLEAR_DT,once:8,gain:.98,prog:CLEAR_CH,play:(K,c)=>{
    const {i,bar,t,dt}=c;if(bar>7)return;const h=CLEAR_CH[bar],end=bar===7,rise=bar>=4;
    const hi=h.v.map(n=>n+12),root=h.r+24,v=rise?.92:.68;
    if(i===0){
      K.brass(t,[root,...hi],dt*(end?13:3.6),end?1.02:.76*v+.21);
      K.strings(t,[...h.v,root+7,...hi],dt*(end?16:11),end?1.02:rise?.86:.57);
      if(bar===0||rise)K.choir(t,[root,...hi],dt*(end?16:11),end?1.03:rise?.85:.55);
      K.rhodes(t,h.v,dt*(end?15:8),rise?.68:.42);
      if([0,4,6,7].includes(bar)){K.taiko(t,end?1:.82);K.sub(t,h.r+12,dt*(end?8:3.6),end?.78:.65);K.hat(t,.54,true);}
      if(bar===0||bar===4||end)K.glass(t,[hi[0]+12,hi[2]+12],rise?.78:.58);
    }
    for(const [at,n,len] of CLEAR_MELODY[bar])if(i===at){
      K.lead(t,n,dt*len,.76*v,.08);
      if(bar===0||rise)K.brass(t,[n-12,n],dt*Math.min(len,3.2),rise?.66:.58);else K.wind(t,n-12,dt*len,.54,-.32);
      if(rise)K.wind(t,n,dt*len,.52,.34);
      if(i===0||i===6||i===9||end)K.bell(t,n+12,dt*1.4,rise?.58:.45);
    }
    // 2・3小節目はいったん低い音を引き、手拍子・ピチカートで大合奏を際立たせる。
    if(bar>0&&!end&&i%3===0){
      K.pizz(t,hi[(i/3)%hi.length],rise?.62:.72,i%2?.35:-.35);
      if(rise&&i!==0)K.brass(t,[...hi.slice(1,3)],dt*1.55,.56);
    }
    if(!end && (i===4||i===8))K.snare(t,rise?.83:.49,!rise);
    if((bar===3||bar===6)&&i>=8){K.tom(t,45+(i-8)*4,.43+(i-8)*.12);if(i===11)K.hat(t,.43,true);}
    if(bar===3&&i===9)K.swell(t,dt*3.2,[hi[0]+12,hi[2]+12],.68);
    if(rise&&!end&&i===10)K.glass(t,[hi[1]+12,hi[3]+12],.5);
    if(end&&i===6){K.taiko(t,.7);K.hat(t,.6,true);K.choir(t,[root,...hi],dt*12,.9);K.glass(t,[86,90,93],.8);}
  }};
  SONG.over = {name: 'ゲームオーバー', n: 8, step: .2, once: 4, play: (K, c) => { const {i, b8, t, dt} = c, C2 = prog(['Bm9', 'Gmaj7s11', 'Em9', 'F#7b9'])[b8];
    if (i === 0) { K.pad(t, C2.v, dt * (b8 === 3 ? 14 : 8), 1.2); K.sub(t, C2.r + 12, dt * 7, .8); if (b8 === 3) K.rhodes(t, C2.v, 2.8, .9); }
    if (i === 0 || i === 4) K.witch(t, [78, 76, 74, 73][b8] - (i ? 2 : 0), dt * 3.5, 1.1, b8 % 2 ? .3 : -.3);
    if (b8 === 2 && i === 2) K.swell(t, dt * 6, [C2.v[0], C2.v[3]], 1); }};

  for (const [k, v] of Object.entries(SONG)) v.id = k;
  Object.assign(SONG.battle_forest, {groups: [0, 4, 8]}); Object.assign(SONG.battle_cave, {groups: [0, 12]}); Object.assign(SONG.battle_desert, {groups: [0, 8]}); Object.assign(SONG.battle_glacier, {groups: [0, 6]});
  Object.assign(SONG.battle_volcano, {groups: [0, 8]}); Object.assign(SONG.battle_space, {groups: [0, 8]}); Object.assign(SONG.battle_mirror, {groups: [0, 6, 12]}); // 拍のまとまりの頭（森は2+2+3、鏡は3+3+2…）
  const floorOf = S => S.ow ? {...S,floor:Math.max(1,Math.min(3,MUS.floor||1)),step:60/OW_BPM[Math.max(0,Math.min(2,(MUS.floor||1)-1))]/4/(S.boss?1.10:1),gain:OW_GAIN[Math.max(0,Math.min(2,(MUS.floor||1)-1))]*(S.boss?1.035:1),lens:OW_METERS[Math.max(0,Math.min(2,(MUS.floor||1)-1))]} : MUS.form && ORCH[S.id] ? {...S, step: S.step / ORCH[S.id][Math.max(0, Math.min(2, (MUS.floor || 1) - 1))].tf} : S; // 層ごとの速さ
  // ---- 再生のしくみ。小節の長さ（拍子）がかわっても、コマを順に進める
  function cursor(S){ return {p: 0, bar: 0, i: 0, n: S.lens && (S.boss||S.ow) ? S.lens[0] : S.n}; }
  const logicalBar=(S,b)=>S.ow?owLogicalBar(b):MUS.form&&!S.boss&&S.mel?formLogicalBar(b):b;
  function stepOnce(S, K, cur, t, R, heat){
    const P = S.prog ? S.prog.length : 4, b8 = logicalBar(S,cur.bar) % P, cyc = Math.floor(cur.bar / P), dt = S.step;
    const tt = t + (S.swing && cur.i % 2 ? S.swing * dt : 0);
    S.play(K, {p: cur.p, bar: cur.bar, i: cur.i, n: cur.n, floor:S.floor||1,boss:!!S.boss,b8, cyc, t: tt, dt, R, heat, ch: S.prog ? S.prog[b8] : null, nx: S.prog ? S.prog[(b8 + 1) % P] : null});
    if (isCombat(S) && !S.ow && heat > 0 && S.prog) {
      const F = MUS.form && !S.boss && S.mel ? formAt(cur.bar) : null;
      if (!F || (F.s !== 'break' && F.s !== 'intro')) {
        const ch = S.prog[b8], v = ch.v.map(a=>a+(F?.tr||0)), i=cur.i, n=cur.n;
        if (i===0) K.strings(tt,[v[0]+12,v[2]+12],dt*n*.84,.30);
        if (heat>=2 && i===Math.floor(n/2)) K.brass(tt,[v[1]+12,v[2]+12],dt*3,.40);
        if (heat>=3 && i===0) K.choir(tt,[v[0]+12,v[1]+12,v[2]+12],dt*n*.9,.50);
        if (heat>=3 && i===n-3 && cur.bar%2===1) K.taiko(tt,.52);
      }
    }
    cur.p++; cur.i++; if (cur.i >= cur.n){ cur.i = 0; cur.bar++; cur.n = S.lens && (S.boss||S.ow) ? S.lens[logicalBar(S,cur.bar) % S.lens.length] : S.n; }
    return cur.bar >= (S.once || Infinity);
  }
  let clk = null, ac = null, master = null, timer = null, cur = null, vol = .6, heat = 0, gain = 1;
  let rate = 1, rateT = 1; // 曲の速さの倍率（1 = ふつう）
  const LOOK = .35; /* 何秒先まで音を予約するか。タイトルの動きが重いスマホでも間に合うように（.15 → .35） */
  function start(id){
    const A = window.SFX && SFX.ctx ? SFX.ctx() : null, S = SONG[id] && floorOf(SONG[id]); if (!A || !S) return; ac = A; const key = id + (MUS.form||S.ow ? '@' + (MUS.floor || 1) : '');
    if (cur === key && timer) return; stopSynth(true); if(id==='clear')rate=rateT=1;
    const G = graph(ac, window.SFX?.mixDestination?.(ac)||ac.destination, S.step), K = kit(ac, G), m = G.m; master = m; m.gain.setValueAtTime(0, ac.currentTime); m.gain.linearRampToValueAtTime(vol * .32 * (S.gain || 1), ac.currentTime + (S.once ? .05 : 1.2)); gain = S.gain || 1;
    cur = key; MUS.cur = id; if (MUS.heard) MUS.heard(id,MUS.floor); const c = cursor(S), R = rng(7); let next = ac.currentTime + .08, done = false; clk = {t0: next, step: S.step};
    const tick = () => { if (!ac || master !== m) return; while (!done && next < ac.currentTime + LOOK){ done = stepOnce(S, K, c, next, R, heat); rate += (rateT - rate) * .02; next += S.step / rate; } /* rate: 体力が減ると少し速くなる */ if (done && ac.currentTime > next + 3) stopSynth(true); };
    tick(); timer = setInterval(tick, 25);
  }
  function stopSynth(now){
    if (timer) clearInterval(timer); timer = null; if (master && ac){ const m = master; m.gain.cancelScheduledValues(ac.currentTime); m.gain.setValueAtTime(m.gain.value, ac.currentTime); m.gain.linearRampToValueAtTime(0, ac.currentTime + (now ? .05 : .8)); setTimeout(() => m.disconnect(), now ? 100 : 900); }
    master = null; cur = null; clk = null; MUS.cur = null;
  }
  // 確かめ用: 曲を音のデータにする。hf(秒) でコンボの層を時間で変えられる
  async function render(id, sec, hf, from = 0){
    const S = floorOf(SONG[id]), A = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = new A(2, Math.ceil(44100 * sec), 44100), G = graph(a, a.destination, S.step), K = kit(a, G), R = rng(7), c = cursor(S);
    if (from) { const Kn = new Proxy({}, {get: () => () => {}}); for (let q = 0; c.bar < from && q < 1e5; q++) stepOnce(S, Kn, c, 0, R, 0); } /* 確かめ用: from 小節目から書き出す（区間ごとに同じ条件で測る） */
    G.m.gain.value = .32 * (S.gain || 1); for (let t = .05; t < sec - (S.once ? 0 : .6); t += S.step) if (stepOnce(S, K, c, t, R, hf ? hf(t) : 0)) break;
    if (!S.once) { G.m.gain.setValueAtTime(.32 * (S.gain || 1), sec - .8); G.m.gain.linearRampToValueAtTime(0, sec - .05); }
    return a.startRendering();
  }
  // 確かめ用: 鳴らさずに、どの楽器がいつどの音を出すかを書き出す（音符のデータで、和音とのぶつかりを調べる）
  function trace(id, bars, h = 0){
    const S = floorOf(SONG[id]), ev = [], R = rng(7), c = cursor(S), K = new Proxy({}, {get: (_, name) => (t, x, d, v, q, vel, enabled) => { if (name === 'glitch' && enabled === false) return; const notes = Array.isArray(x) ? x : typeof x === 'number' ? [x] : []; ev.push({k: name, t: +t.toFixed(4), ...(name.startsWith('ow')?{velocity:v,pan:q||0,meter:c.n,exactT:t,exactD:d}:{}), ...(LOW_DRUM.has(name) ? {velocity: x} : (LOW_BASS.has(name) || name === 'riseSub') ? {velocity: v} : {}), notes, d: typeof d === 'number' ? +d.toFixed(4) : 0, bar: c.bar, b8: S.prog ? logicalBar(S,c.bar) % S.prog.length : 0, i: c.i, ch: S.prog ? S.prog[logicalBar(S,c.bar) % S.prog.length] : null}); }});
    for (let t = 0; c.bar < bars; t += S.step) stepOnce(S, K, c, t, R, h);
    return ev;
  }
  const lv = n => n >= 300 ? 3 : n >= 200 ? 2 : n >= 100 ? 1 : 0;
  /* 3層それぞれの曲名（ti-yo 案・図鑑に出す候補）。同じ主題が層ごとに変わる */
  const TITLES = {battle_forest: ['木漏れ日の悪戯', '梢の追走', '森が牙をむく'], battle_cave: ['雫の下で眠るもの', '地底の心臓', '暗闇の鼓動'], battle_desert: ['砂に消える足跡', '砂嵐の踊り', '陽炎の王冠'], battle_glacier: ['氷晶の子守歌', '凍る風を裂いて', '白い嵐の舞踏'], battle_volcano: ['灰の予兆', '熾火の行進', '世界が燃える日'], battle_space: ['星屑の呼吸', '無重力の庭', '星がほどける瞬間'], battle_mirror: ['もう一人の影', '逆さまの舞踏会', '割れた無限回廊'],battle_overworld:['境界の発芽','骨は森を夢見る','あらゆるものの臨界']};
  const BASE_NAMES=Object.fromEntries(Object.entries(SONG).map(([k,s])=>[k,s.name]));
  const R=()=>window.RECORDEDBGM;
  let recordedRequest=null, transportGeneration=0, musicOn=true, transport={phase:'idle'};
  const notifyTransport=(phase,id=null,floor=null,key=null)=>{transport={phase,id,floor,key};MUS.onTransport?.(transport);};
  // All routing passes through one transport. Synth is heard while a master decodes;
  // when the actual recorded source is running it replaces, rather than layers over, it.
  const clampFloor=n=>Math.max(1,Math.min(3,Math.floor(+n||1)));
  const oldRoute=(co,layer,node)=>{
    const id=node==='elite'&&co==='ruins'?'battle_ruins':node==='elite'&&co!=='overworld'?'elite':(node==='boss'?'boss_':'battle_')+co;
    return {id,floor:clampFloor(layer),fallback:id,recorded:false};
  };
  function legacy(id,floor){
    if(typeof id==='string'&&id.startsWith('elite_'))return id==='elite_overworld'?'battle_overworld':'elite';
    if(id==='battle_overworld'&&floor===4)return 'boss_overworld';
    return id;
  }
  function fallback(id,floor){
    const selected=MUS.floor;
    MUS.floor=clampFloor(floor);
    try{if(id==='battle_ruins'||id==='boss_ruins'){stopSynth(true);MUS.cur=null;}else start(id);}finally{MUS.floor=selected;}
  }
  function stop(now=false){
    transportGeneration++;recordedRequest=null;
    // Mute is immediate. Scene changes retain the old synth's original fade.
    R()?.stop?.(now||!musicOn);stopSynth(now||!musicOn);notifyTransport('idle');
  }
  function play(id,{floor=MUS.floor,fallbackId=legacy(id,floor),onNaturalEnd,onUnavailable}={}){
    if(!musicOn){stop(true);return;}
    if(typeof id!=='string')return;
    const r=R(), key=r?.keyFor(id,floor),entry=r?.resolve(id,floor);
    if(entry){
      if(recordedRequest?.key===key&&(r.active===key||r.pending===key))return;
      const token=++transportGeneration;
      recordedRequest={key,token,id,floor,fallbackId};notifyTransport('loading',id,floor,key);
      // Do not let a synth from a different scene survive while loading a recording.
      // If the loader succeeds the ready callback fades this temporary fallback.
      if(entry.scene)stopSynth(true);else fallback(fallbackId,floor);
      const valid=()=>recordedRequest?.token===token&&token===transportGeneration&&musicOn&&r.enabled;
      const accepted=r.play(id,floor,{
        onReady:()=>{if(!valid())return;stopSynth(true);MUS.cur=id;MUS.heard?.(id,floor);notifyTransport('recorded',id,floor,key);},
        onFail:()=>{if(!valid())return;recordedRequest=null;if(onUnavailable){notifyTransport('idle');onUnavailable();}else{fallback(fallbackId,floor);notifyTransport('fallback',id,floor,key);}},
        onEnd:()=>{if(!valid())return;recordedRequest=null;MUS.cur=null;notifyTransport('idle');onNaturalEnd?.();}
      });
      if(!accepted&&valid()){recordedRequest=null;if(onUnavailable){notifyTransport('idle');onUnavailable();}else{fallback(fallbackId,floor);notifyTransport('fallback',id,floor,key);}}
      return;
    }
    transportGeneration++;recordedRequest=null;r?.stop?.(false);fallback(fallbackId,floor);notifyTransport('legacy',id,floor);
  }
  const availableKeys=()=>R()?.enabled?R().keys():[];
  function names(){
    const out={...BASE_NAMES};
    const eliteTitles={forest:'七つの根',cave:'地底の五歩',desert:'蛇の舞',glacier:'氷の亀裂',volcano:'揺らぐ炉',space:'壊れた軌道',mirror:'五重の鏡像',overworld:'交錯する世界'};
    if(availableKeys().some(k=>k.startsWith('battle_ruins@')))out.battle_ruins='海底都市の戦闘';
    for(const k of availableKeys())if(k.startsWith('victory_'))out[k]=R().entry(k).name;
    for(const k of availableKeys())if(k.startsWith('elite_'))out[k]=(eliteTitles[k.slice(6)]||'強敵の調べ')+'（'+({forest:'森',cave:'洞窟',desert:'砂漠',glacier:'氷河',volcano:'火山',ruins:'海底都市',space:'混沌宇宙',mirror:'鏡',overworld:'オーバーワールド'}[k.slice(6)]||'')+'）';
    return out;
  }
  function titles(){
    const out={...TITLES};
    for(const k of availableKeys()){
      const [id,layer]=k.split('@');if(!layer)continue;
      if(!out[id]||out[id]===TITLES[id])out[id]=[...(TITLES[id]||[])];
      out[id][+layer-1]=id==='boss_forest'?R().entry(k).name:TITLES[id]?.[+layer-1]||R()?.entry(k)?.name||'世界の終着点';
    }
    return out;
  }
  const MUS = {clearMarks:CLEAR_MARKS,owPCM,owSampleRate:OW_SR,owSection,owBpm:OW_BPM,owGain:OW_GAIN,owMeter:OW_METERS,form: false, floor: 1,
    get transport(){return {...transport};},get titles(){return titles();},get songs(){return Object.keys(names());},get names(){return names();},
    ORCH: () => ORCH, formAt: bar => formAt(bar), pace: v => { rateT = Math.max(.8, Math.min(1.3, +v || 1)); },
    get on(){return musicOn;},set on(v){musicOn=!!v;if(!musicOn)stop(true);},cur:null,
    setRecorded(v){const r=R();if(!r)return;const before=r.enabled;r.enabled=!!v;if(before&&!r.enabled){const old=recordedRequest;transportGeneration++;recordedRequest=null;if(old&&musicOn){fallback(old.fallbackId,old.floor);notifyTransport('legacy',old.fallbackId,old.floor);}}},get recordedEnabled(){return !!R()?.enabled;},
    playBattle(course,layer,node){const route=R()?.route(course,layer,node)||oldRoute(course,layer,node);MUS.floor=route.floor;play(route.id,{floor:route.floor,fallbackId:route.fallback});},
    play,stop:()=>stop(false),pause:()=>R()?.pause(),resume:()=>R()?.resume(),
    render, trace, heat(n){ heat = lv(n); }, level: () => heat,
    vol(v){ vol = v; R()?.setVol(v); if (master && ac) master.gain.setTargetAtTime(v * .32 * gain, ac.currentTime, .05); },
    playing: () => !!(timer||R()?.active), step: () => R()?.active ? (R().clock()?.step??null) : (clk ? clk.step : null),
    pos: () => R()?.active ? (R().clock()?.pos??null) : (timer && clk && ac && ac.state === 'running' ? Math.max(0, (ac.currentTime - clk.t0) / clk.step) : null)}; /* 曲の時計（16分音符の数）: タイトルの絵を拍に合わせる */
  window.MUS = MUS;
})();
