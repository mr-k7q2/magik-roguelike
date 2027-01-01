'use strict';
// 効果音。既存の合成音と、魔力注入専用のライセンス確認済み素材を使用。
// SFX.play('名前', {n: コンボ数など}) で鳴る。SFX.on = false で止まる。
(() => {
  let ac = null, out = null, sm = null, liveLimiter = null, VOL = .8; /* sm: こまかい音（撃つ・当てる…）の通り道。大きな音のとき少しだけ下げて、大事な音を聞かせる */
  const SMALL = new Set(['shoot', 'hit', 'crit', 'wall', 'kill', 'chain', 'coin', 'pick', 'click', 'step', 'rx', 'burst', 'pop', 'tel']), DUCK = new Set(['mikiri', 'backstab', 'sp_go', 'bomb', 'brk', 'boss', 'descend2', 'descend3', 'elite', 'punish', 'dodge', 'confirm', 'lunge', 'ultimate', 'hurt']);
  let ac0 = null; const out0 = () => out; const last = {}, GAP = {growl: 1, wobble: 1, shoot: .05, hit: .03, wall: .07, kill: .04, coin: .06, click: .04, chain: .06, crumble: .09, trap: .18, rx: .08, burst: .05, pop: .05, thorn: .2, step: .1, gulp: .2, steal: .3, roll: .12, danger: 1.2, vanish: .4, tel: .22, lunge: .18, opening: .25, punish: .3, dodge: .5, confirm: .4, beat: .38, armorhit: .25, deflect: .14, appear: .5, regen: 2, backstab: .4, mikiri: 1, clank: .1, payoff_impact:.32, payoff_roll:.035, payoff_lock:.16, payoff_tick:.12, payoff_combo:.28, payoff_payout:.35, payoff_final:.8,cascade:.20,rebound_hit:.18,retaliation:.35,limit_end:.5};
  let voices = []; // 同時に鳴る数を数える（多すぎると耳が痛く、重くなる）
  const PENTA = [0, 2, 4, 7, 9]; // コンボで上がっていく音階（どこで止まっても気持ちよく聞こえる）
  const note = n => 440 * 2 ** ((n - 69) / 12), step = i => 72 + PENTA[i % 5] + 12 * Math.floor(i / 5);
  // 最後の守り: 0.8までは何もしない。それをこえた分だけ、なめらかに曲げて 1.0 に届かないようにする（圧縮器とちがって、大きさを持ち上げない）
  let CURVE = null; const lim = a => { if (!CURVE) { CURVE = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, m = Math.abs(x); CURVE[i] = m <= .8 ? x : Math.sign(x) * (.8 + .18 * Math.tanh((m - .8) / .18)); } } const w = a.createWaveShaper(); w.curve = CURVE; w.connect(a.destination); return w; };
  function ctx(){
    if (ac) return ac; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ac = new A(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out = ac.createGain(); out.gain.value = .8 * VOL; out.connect(c); c.connect(liveLimiter=lim(ac)); sm = ac.createGain(); sm.gain.value = 1; sm.connect(out); return ac;
  }
  // 音の部品。a=AudioContext, o=つなぐ先, t=鳴らす時刻
  function tone(a, o, t, f, d, {type = 'sine', v = .3, to = 0, at = .004, q = 0} = {}){
    const s = a.createOscillator(), g = a.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    if (q) { const f2 = a.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = q; s.connect(f2); f2.connect(g); } else s.connect(g);
    g.connect(o); s.start(t); s.stop(t + d + .02);
  }
  /* 心音の波形（1回だけ作る）: 胸に響く低い「どくん」（S1）と、少し短い「とん」（S2）。
     低音を強く、そのうえで少しだけひずませて倍音を足し、スマホの小さなスピーカーでも聞こえるようにする。ファイルは使わない */
  let hb = null; function heartBuf(a){ if (hb && hb.sampleRate === a.sampleRate) return hb; const sr = a.sampleRate, n = Math.round(sr * .62), b = a.createBuffer(1, n, sr), d = b.getChannelData(0); let ns = 0, lp = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
    const thump = (t0, f0, f1, dec, v) => { let ph = 0, ph2 = 0; for (let i = Math.round(t0 * sr); i < n; i++) { const t = i / sr - t0; if (t > dec * 7) break; const env = (1 - Math.exp(-t / .006)) * Math.exp(-t / dec), f = f1 + (f0 - f1) * Math.exp(-t / .045); ph += f / sr; ph2 += f * 2.02 / sr; d[i] += v * env * (Math.sin(ph * 6.2832) + .34 * Math.sin(ph2 * 6.2832)); } };
    thump(.0, 78, 44, .085, 1); thump(.012, 160, 96, .03, .22); thump(.215, 92, 56, .06, .78); thump(.223, 190, 120, .022, .18);
    for (let i = 0; i < n; i++) { const t = i / sr, e = Math.exp(-t / .03) + .7 * (t > .215 ? Math.exp(-(t - .215) / .02) : 0); ns = ns * .93 + rnd() * .07; d[i] += ns * e * .55; } /* 胸の中のこもった音 */
    let pk = 0; for (let i = 0; i < n; i++) { const x = Math.tanh(d[i] * 2.1) / Math.tanh(2.1); lp += (x - lp) * .22; d[i] = lp; pk = Math.max(pk, Math.abs(lp)); } for (let i = 0; i < n; i++) d[i] *= .9 / (pk || 1); /* 少しひずませて倍音を足し、こもらせる */
    return hb = b; }
  let nb = null; const noiseBuf = a => { if (nb && nb.sampleRate === a.sampleRate) return nb; nb = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; };
  function noise(a, o, t, d, {v = .3, f = 2000, to = 0, type = 'lowpass', Q = 1} = {}){
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = noiseBuf(a); fl.type = type; fl.Q.value = Q; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(fl); fl.connect(g); g.connect(o); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  }
  const arp = (a, o, t, ns, gap, d, opt) => ns.forEach((n, i) => tone(a, o, t + i * gap, note(n), d, opt));
  // 玉の種類ごとの、当たる音の上の一層（短く小さく。進化した玉は少し豊かに）
  const EL = {
    fire: (a, o, t, m) => noise(a, o, t, .09, {v: .08 * m, f: 1400, to: 260}),
    ice: (a, o, t, m) => { tone(a, o, t, 2600, .09, {type: 'sine', v: .035 * m}); tone(a, o, t + .02, 3470, .07, {type: 'sine', v: .025 * m}); },
    thunder: (a, o, t, m) => tone(a, o, t, 1900, .05, {type: 'square', v: .03 * m, to: 380, q: 3200}),
    pierce: (a, o, t, m) => noise(a, o, t, .06, {v: .06 * m, f: 5000, to: 2500, type: 'highpass'}),
    split: (a, o, t, m) => { tone(a, o, t, 1300, .03, {type: 'triangle', v: .04 * m}); tone(a, o, t + .04, 1500, .03, {type: 'triangle', v: .04 * m}); },
    bomb: (a, o, t, m) => tone(a, o, t, 95, .09, {type: 'sine', v: .09 * m, to: 55}),
    poison: (a, o, t, m) => { tone(a, o, t, 300, .05, {type: 'triangle', v: .04 * m, to: 520}); tone(a, o, t + .05, 380, .05, {type: 'triangle', v: .03 * m, to: 620}); },
    star: (a, o, t, m) => tone(a, o, t, note(103), .16, {type: 'sine', v: .04 * m}),
    rainbow: (a, o, t, m) => arp(a, o, t, [96, 100, 103], .025, .1, {type: 'sine', v: .025 * m}),
    moon: (a, o, t, m) => tone(a, o, t, note(91), .22, {type: 'sine', v: .04 * m, at: .02}),
    vamp: (a, o, t, m) => tone(a, o, t, 170, .14, {type: 'sawtooth', v: .03 * m, to: 110, q: 700, at: .05}),
    accel: (a, o, t, m) => tone(a, o, t, 620, .06, {type: 'triangle', v: .04 * m, to: 1500}),
    laser: (a, o, t, m) => tone(a, o, t, 3200, .06, {type: 'sine', v: .03 * m, to: 1500}),
    bug: (a, o, t, m) => tone(a, o, t, 230, .07, {type: 'sawtooth', v: .03 * m, q: 900}),
    rang: (a, o, t, m) => tone(a, o, t, 420, .05, {type: 'triangle', v: .05 * m, to: 330}),
    blade: (a, o, t, m) => noise(a, o, t, .07, {v: .07 * m, f: 4200, type: 'bandpass', Q: 3}),
    grav: (a, o, t, m) => tone(a, o, t, 62, .14, {type: 'sine', v: .08 * m, to: 44}),
    wind: (a, o, t, m) => noise(a, o, t, .11, {v: .05 * m, f: 800, to: 2600, type: 'bandpass', Q: 2}),
    mirror: (a, o, t, m) => { tone(a, o, t, note(98), .12, {type: 'sine', v: .03 * m}); tone(a, o, t + .03, note(105), .1, {type: 'sine', v: .025 * m}); },
    seed: (a, o, t, m) => tone(a, o, t, 720, .045, {type: 'triangle', v: .05 * m, to: 300}),
    wave: (a, o, t, m) => noise(a, o, t, .1, {v: .05 * m, f: 600, to: 1800, type: 'bandpass', Q: 1.5}),
    aura: (a, o, t, m) => tone(a, o, t, 330, .08, {type: 'sine', v: .03 * m, to: 280}),
    bolt: (a, o, t, m) => { noise(a, o, t, .05, {v: .07 * m, f: 5000, type: 'highpass'}); tone(a, o, t, 1600, .05, {type: 'square', v: .025 * m, to: 300, q: 3000}); },
    tornado: (a, o, t, m) => noise(a, o, t, .09, {v: .04 * m, f: 900, to: 400, type: 'bandpass', Q: 3}),
    sat: (a, o, t, m) => tone(a, o, t, note(100), .06, {type: 'triangle', v: .035 * m}),
    quake: (a, o, t, m) => tone(a, o, t, 80, .1, {type: 'sine', v: .08 * m, to: 50}),
    // 追加属性は一発ずつ聞き分けられる短い固有音。
    barrier: (a,o,t,m) => tone(a,o,t,1180,.12,{type:'sine',v:.04*m,to:1740}),
    echo: (a,o,t,m) => {tone(a,o,t,760,.07,{type:'sine',v:.039*m});tone(a,o,t+.055,760,.08,{type:'sine',v:.018*m});},
    clock: (a,o,t,m) => {tone(a,o,t,1700,.025,{type:'triangle',v:.027*m});tone(a,o,t+.043,1050,.03,{type:'triangle',v:.025*m});},
    deflect: (a,o,t,m) => tone(a,o,t,940,.09,{type:'triangle',v:.044*m,to:430}),
    comet: (a,o,t,m) => {noise(a,o,t,.10,{v:.04*m,f:2700,to:700,type:'bandpass',Q:2});tone(a,o,t,1100,.12,{type:'sine',v:.028*m,to:480});},
    seal: (a,o,t,m) => tone(a,o,t,190,.12,{type:'triangle',v:.04*m,to:70}),
    resonance: (a,o,t,m) => {tone(a,o,t,620,.12,{type:'sine',v:.04*m});tone(a,o,t+.03,930,.11,{type:'sine',v:.025*m});},
    egg: (a,o,t,m) => {tone(a,o,t,480,.10,{type:'triangle',v:.055*m,to:140});noise(a,o,t,.04,{v:.026*m,f:800,to:400});},
    virus: (a,o,t,m) => {tone(a,o,t,280,.07,{type:'triangle',v:.04*m,to:540});tone(a,o,t+.04,460,.08,{type:'sine',v:.033*m,to:210});},
    chain: (a, o, t, m) => { tone(a, o, t, 1900, .04, {type: 'square', v: .02 * m, q: 2500}); tone(a, o, t + .03, 2300, .04, {type: 'square', v: .018 * m, q: 2500}); },
  };
  const layer = (a, o, t, p) => { const f = p && EL[p.el]; if (!f) return; const m = p.evo ? 1.4 : 1; f(a, o, t + .004, m); if (p.evo) tone(a, o, t + .03, note(108), .08, {type: 'sine', v: .02}); }; /* 進化した玉は、上に小さなきらめき */
  // CC0の短いUI素材。ゲーム開始時の追加通信が不要で、オンライン/オフラインレンダーとも同じPCMを使う。
  const workshopBuffers = new WeakMap();
  function workshopSample(a,o,t,k,volume,rate=1){
    const asset=window.KENNEY_WORKSHOP_PCM?.[k];
    if(!asset||typeof atob!=='function')return false;
    try{
      let cache=workshopBuffers.get(a);if(!cache){cache={};workshopBuffers.set(a,cache);}
      if(!cache[k]){
        const raw=atob(asset.pcm), n=raw.length>>>1,b=a.createBuffer(1,n,asset.rate),d=b.getChannelData(0);
        for(let i=0;i<n;i++){const x=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);d[i]=((x<<16)>>16)/32768;}
        cache[k]=b;
      }
      const s=a.createBufferSource(),g=a.createGain();s.buffer=cache[k];s.playbackRate.value=rate;
      g.gain.value=volume;s.connect(g);g.connect(o);s.start(t);return true;
    }catch(_){return false;}
  }
  const S = {
    // エリートとボス: 防がれた（にぶい）／はじかれた（ガラス）／あらわれる気配／再生の合図／背中を突いた／見切った（いちばん気持ちいい）
    armorhit: (a, o, t) => { tone(a, o, t, 240, .09, {type: 'square', v: .05, to: 160, q: 900}); noise(a, o, t, .05, {v: .07, f: 1800}); },
    deflect: (a, o, t) => { tone(a, o, t, note(100), .18, {type: 'sine', v: .07}); tone(a, o, t, note(107), .12, {type: 'sine', v: .04}); },
    appear: (a, o, t) => { noise(a, o, t, .34, {v: .08, f: 400, to: 3000, type: 'bandpass', Q: 4}); tone(a, o, t + .1, note(66), .3, {type: 'triangle', v: .06, to: note(78)}); },
    regen: (a, o, t) => { arp(a, o, t, [79, 83, 86], .07, .3, {type: 'sine', v: .05}); },
    backstab: (a, o, t) => { noise(a, o, t, .1, {v: .2, f: 3200, to: 800}); tone(a, o, t, 130, .2, {type: 'triangle', v: .16, to: 60}); tone(a, o, t + .06, note(91), .25, {type: 'triangle', v: .1}); },
    mikiri: (a, o, t) => { noise(a, o, t, .45, {v: .12, f: 600, to: 7000, type: 'bandpass', Q: 1.5}); arp(a, o, t + .05, [79, 86, 91, 98], .06, .5, {type: 'triangle', v: .14}); tone(a, o, t + .3, note(103), .7, {type: 'sine', v: .07}); },
    beat: (a, o, t) => { const s = a.createBufferSource(), g = a.createGain(); s.buffer = heartBuf(a); g.gain.value = .95; s.connect(g); g.connect(o); s.start(t); }, // 心音（どくん、どくん）。録音のような心音を、その場で波形から作る（2026-12-28 春さん）
    // 雑魚の攻撃の4段: 構え（細く上がるうなり）→ 発動（風を切る音）→ すき（明るい鈴）→ 成功（重い手ごたえ）
    tel: (a, o, t) => { tone(a, o, t, 220, .32, {type: 'sawtooth', v: .045, to: 520, q: 1400, at: .08}); noise(a, o, t, .3, {v: .035, f: 900, to: 3200, type: 'bandpass', Q: 6}); },
    lunge: (a, o, t) => { noise(a, o, t, .22, {v: .22, f: 3800, to: 500, type: 'bandpass', Q: 1.2}); tone(a, o, t, 180, .18, {type: 'triangle', v: .12, to: 70}); },
    opening: (a, o, t) => { tone(a, o, t, note(88), .35, {type: 'sine', v: .12}); tone(a, o, t + .07, note(95), .45, {type: 'sine', v: .1}); },
    punish: (a, o, t) => { tone(a, o, t, 95, .3, {type: 'square', v: .16, to: 45, q: 900}); noise(a, o, t, .18, {v: .3, f: 2600, to: 400}); arp(a, o, t + .05, [84, 91, 96], .045, .3, {type: 'triangle', v: .13}); },
    dodge: (a, o, t) => { noise(a, o, t, .28, {v: .16, f: 1200, to: 6000, type: 'bandpass', Q: 2}); arp(a, o, t + .08, [91, 98, 103], .05, .35, {type: 'sine', v: .09}); },
    growl: (a, o, t) => { noise(a, o, t, .55, {v: .07, f: 240, to: 160, type: 'lowpass'}); tone(a, o, t, 58, .55, {type: 'sawtooth', v: .07, to: 70, q: 260, at: .12}); }, // 怒りの予告: 低いうなり（怒りの叫びより小さく短い）
    wobble: (a, o, t) => { for (let i = 0; i < 4; i++) tone(a, o, t + i * .07, i % 2 ? 360 : 290, .07, {type: 'sine', v: .06}); }, // 分裂の予告: ぷるぷる
    gateLift: (a,o,t) => { noise(a,o,t,.75,{v:.07,f:700,to:5000,type:'bandpass',Q:1.8}); tone(a,o,t,note(53),.75,{type:'triangle',v:.075,to:note(65),at:.20}); },
    gateStep: (a,o,t,p) => { const n=[72,76,79,81,84,88,91,93,96][Math.min(8,Math.max(0,p.n||0))]; noise(a,o,t,.09,{v:.052,f:3500,to:1100,type:'bandpass'}); tone(a,o,t,note(n),.19,{type:'triangle',v:.10,to:note(n+4)}); },
    gateFinal: (a,o,t) => { tone(a,o,t,78,.60,{type:'sine',v:.26,to:39}); noise(a,o,t,.22,{v:.13,f:2200,to:380}); [72,79,84,88].forEach((n,i)=>tone(a,o,t+i*.035,note(n),.85,{type:'triangle',v:.065,at:.012})); },
    gate: (a, o, t) => { noise(a, o, t, .42, {v: .1, f: 900, to: 5200, type: 'bandpass', Q: 2}); tone(a, o, t, note(55), .5, {type: 'sawtooth', v: .05, to: note(67), q: 900, at: .25}); tone(a, o, t + .4, 62, .55, {type: 'sine', v: .32, to: 38}); noise(a, o, t + .4, .14, {v: .2, f: 1800, to: 300}); [74, 79, 86].forEach((n, i) => tone(a, o, t + .42 + i * .03, note(n), 1.3, {type: 'triangle', v: .08, at: .01})); }, /* タイトルの決定: 立ち上がり → 質感のある打撃 → 余韻 */
    confirm: (a, o, t) => { tone(a, o, t, note(79), .18, {type: 'triangle', v: .14}); tone(a, o, t + .09, note(86), .4, {type: 'triangle', v: .16}); tone(a, o, t + .09, note(98), .3, {type: 'sine', v: .05}); },
    shoot: (a, o, t) => tone(a, o, t, 1250, .07, {type: 'triangle', v: .09, to: 560}),
    hit: (a, o, t, p) => { layer(a, o, t, p); const f = note(step(Math.min(p.n || 0, 24))); tone(a, o, t, f, .11, {type: 'triangle', v: .2}); tone(a, o, t, f * 2, .05, {type: 'sine', v: .06}); noise(a, o, t, .03, {v: .1, f: 3800, type: 'bandpass', Q: 1.2}); },
    crit: (a, o, t, p) => { layer(a, o, t, p); const f = note(step(Math.min(p.n || 0, 24)) + 5); tone(a, o, t, f, .2, {type: 'square', v: .09, q: 3400}); tone(a, o, t + .04, f * 1.5, .22, {type: 'triangle', v: .17}); noise(a, o, t, .07, {v: .2, f: 5200, type: 'highpass'}); },
    wall: (a, o, t) => tone(a, o, t, 2100, .03, {type: 'sine', v: .045}),
    kill: (a, o, t) => { tone(a, o, t, 230, .17, {type: 'sine', v: .32, to: 55}); noise(a, o, t, .11, {v: .22, f: 2600, to: 380}); tone(a, o, t + .02, 1480, .09, {type: 'triangle', v: .07, to: 2300}); },
    chain: (a, o, t, p) => { const k = Math.min(p.n || 1, 5); tone(a, o, t, 160, .22, {type: 'sine', v: .3, to: 50}); noise(a, o, t, .18, {v: .2, f: 1800, to: 260}); tone(a, o, t + .03, note(76 + k * 3), .14, {type: 'square', v: .05, q: 2600}); },
    combo: (a, o, t, p) => { const k = [10, 25, 50, 100].indexOf(p.n), b = 72 + Math.max(0, k) * 2; arp(a, o, t, [b, b + 4, b + 7, b + 12, b + 16].slice(0, 3 + Math.max(0, k)), .055, .24, {type: 'triangle', v: .17}); tone(a, o, t + .26, note(b + 24), .4, {type: 'sine', v: .06}); },
    hurt: (a, o, t) => { tone(a, o, t, 300, .24, {type: 'square', v: .22, to: 90, q: 1500}); noise(a, o, t, .16, {v: .38, f: 900}); },
    shield: (a, o, t) => tone(a, o, t, 980, .26, {type: 'sine', v: .16, to: 1600}),
    bomb: (a, o, t) => { tone(a, o, t, 120, .6, {type: 'sine', v: .45, to: 30}); noise(a, o, t, .55, {v: .42, f: 3200, to: 140}); noise(a, o, t + .04, .3, {v: .12, f: 6000, type: 'highpass'}); },
    place: (a, o, t) => tone(a, o, t, 520, .08, {type: 'triangle', v: .12, to: 360}),
    coin: (a, o, t) => { tone(a, o, t, note(95), .07, {type: 'square', v: .04, q: 4000}); tone(a, o, t + .06, note(100), .22, {type: 'square', v: .04, q: 4000}); },
    heal: (a, o, t) => arp(a, o, t, [72, 76, 79, 84], .07, .3, {type: 'sine', v: .22}),
    warn: (a, o, t) => { tone(a, o, t, 700, .1, {type: 'square', v: .05, q: 1800}); tone(a, o, t + .14, 700, .1, {type: 'square', v: .05, q: 1800}); },
    boss: (a, o, t) => { tone(a, o, t, 55, 1.1, {type: 'sawtooth', v: .14, q: 420, at: .08}); tone(a, o, t, 82.4, 1.1, {type: 'sawtooth', v: .1, q: 420, at: .08}); noise(a, o, t + .05, .9, {v: .14, f: 300, to: 90}); tone(a, o, t + .35, 110, .7, {type: 'triangle', v: .16}); },
    // 層の移動。勝利やボス登場とは別、深く降りる風と地鳴り。
    descend2: (a, o, t) => { noise(a,o,t,.8,{v:.21,f:1700,to:240,type:'bandpass',Q:.8}); tone(a,o,t,240,.66,{type:'triangle',v:.13,to:100,at:.12}); tone(a,o,t+.34,105,.55,{type:'sine',v:.23,to:46,at:.03}); },
    descend3: (a, o, t) => { noise(a,o,t,.95,{v:.25,f:2200,to:170,type:'bandpass',Q:1.1}); tone(a,o,t,290,.9,{type:'triangle',v:.12,to:76,at:.12}); tone(a,o,t+.14,192,.8,{type:'triangle',v:.08,to:58,at:.1}); tone(a,o,t+.43,135,.56,{type:'sine',v:.28,to:40,at:.025}); noise(a,o,t+.43,.48,{v:.13,f:750,to:100}); },
    elite: (a, o, t) => { tone(a, o, t, 98, .6, {type: 'sawtooth', v: .1, q: 600, at: .04}); tone(a, o, t + .12, 146.8, .5, {type: 'triangle', v: .14}); },
    // 報酬の確定した一段だけに同期する。数値の毎桁では鳴らさない。
    // 低い衝撃 → 陶器の刻み → 明るい連鎖 → 報酬の着地。音圧でなく瞬間の落差を作る。
    // Combat reward sounds follow actual successful effects rather than firing every frame.
    cascade: (a,o,t,p) => {
      const k=Math.max(2,Math.min(6,Number(p.n)||2));
      // Two to four quick alternating ceramic pops, last one brighter and heavier.
      const count=Math.min(4,k);
      for(let i=0;i<count;i++){
        const z=t+i*.044,f=620+i*155+(k-2)*32;
        noise(a,o,z,.035,{v:.14,f:1900+i*260,type:'bandpass',Q:1.2});
        tone(a,o,z,f,.105,{type:'triangle',v:.14+i*.022,to:f*1.08,at:.002});
      }
      tone(a,o,t+.044*(count-1),175,.17,{type:'sine',v:.13,to:96,at:.003});
    },
    rebound_hit: (a,o,t,p) => {
      const k=Math.max(1,Math.min(8,Number(p.n)||1)),f=480+Math.min(600,k*65);
      // A successful rebound is a hard ping, not another coin chime.
      noise(a,o,t,.035,{v:.13,f:2600,type:'bandpass',Q:2});
      tone(a,o,t,f,.10,{type:'triangle',v:.14+k*.006,to:f*1.19});
      tone(a,o,t+.026,f*1.86,.09,{type:'sine',v:.065});
    },
    retaliation: (a,o,t) => {
      tone(a,o,t,180,.15,{type:'sine',v:.18,to:100});
      noise(a,o,t,.085,{v:.17,f:1450,to:3500,type:'bandpass',Q:1.25});
      tone(a,o,t+.018,860,.14,{type:'triangle',v:.14,to:1240,at:.003});
      tone(a,o,t+.05,1720,.095,{type:'sine',v:.065});
    },
    limit_end: (a,o,t) => {
      // Gentle downward settling, not a punishing failure buzzer.
      tone(a,o,t,660,.19,{type:'triangle',v:.10,to:440,at:.009});
      tone(a,o,t+.045,330,.24,{type:'sine',v:.11,to:220,at:.01});
      noise(a,o,t,.09,{v:.055,f:1600,to:500,type:'bandpass',Q:1});
    },
    payoff_impact: (a,o,t) => {
      tone(a,o,t,155,.21,{type:'sine',v:.33,to:72,at:.003});
      tone(a,o,t,347,.16,{type:'triangle',v:.17,to:148,at:.003});
      noise(a,o,t,.063,{v:.27,f:2400,to:900,type:'bandpass',Q:.9});
      tone(a,o,t+.012,880,.065,{type:'sine',v:.09,to:560});
    },
    // Rapid ceramic/electronic reel chatter, designed to be light under the melody.
    payoff_roll: (a,o,t,p) => {
      const i=Math.max(0,Math.floor(Number(p.n)||0)),ns=[74,76,78,81,83,81,78,76],f=note(ns[i%ns.length]+(i>=16?12:0));
      tone(a,o,t,f,.046,{type:'triangle',v:.092,at:.002});
      tone(a,o,t,f*2.01,.032,{type:'sine',v:.035,at:.002});
      noise(a,o,t,.019,{v:.042,f:3200+(i%4)*270,type:'bandpass',Q:2});
    },
    // Three increasingly satisfying lock hits. Shared D-major tonal center with the existing victory fanfare.
    payoff_lock: (a,o,t,p) => {
      const k=Math.max(0,Math.min(2,Math.floor(Number(p.n)||0))),f=note([62,66,69][k]),g=1+k*.10,d=.46+k*.04;
      // A broad resonant, brass-like "deeenn", not a short coin click.
      tone(a,o,t,f/2,d,{type:'sine',v:.29*g,to:f/2*.94,at:.008});
      tone(a,o,t,f,d,{type:'triangle',v:.27*g,at:.014});
      tone(a,o,t+.006,f*1.003,d-.025,{type:'sawtooth',v:.105*g,q:1450,at:.025});
      tone(a,o,t+.011,f*1.5,d-.06,{type:'triangle',v:.095*g,at:.022});
      tone(a,o,t,f*2,.34,{type:'triangle',v:.13*g,at:.008});
      tone(a,o,t+.025,f*2.997,.29,{type:'sine',v:.068*g,at:.018});
      tone(a,o,t+.045,f*.999,d+.10,{type:'sine',v:.065*g,at:.028});
      noise(a,o,t,.096,{v:.14*g,f:1800+k*350,to:690,type:'bandpass',Q:1.0});
    },
    payoff_tick: (a,o,t,p) => {
      const k=Math.max(0,Math.min(2,Number(p.n)||0)),f=[620,740,988][k];
      tone(a,o,t,f,.09,{type:'triangle',v:.22,at:.002,to:f*1.17});
      tone(a,o,t,f*2.04,.072,{type:'sine',v:.075,at:.002});
      noise(a,o,t,.038,{v:.11,f:1950+k*420,type:'bandpass',Q:1.45});
    },
    payoff_combo: (a,o,t,p) => {
      const lv=Math.max(0,Math.min(3,Math.floor(Number(p.n)||0)));
      // Three ceramic chimes. Moderate pitches remain audible on small speakers.
      [740,988,1175].forEach((f,i)=>{
        const z=t+i*.052;
        tone(a,o,z,f*(1+lv*.025),.15,{type:'triangle',v:.15+i*.026,at:.003});
        tone(a,o,z,f*2.08,.08,{type:'sine',v:.038,at:.002});
        noise(a,o,z,.024,{v:.055,f:2700+i*300,type:'bandpass',Q:2});
      });
      tone(a,o,t+.102,294,.16,{type:'sine',v:.12,to:196,at:.004});
    },
    payoff_payout: (a,o,t) => {
      tone(a,o,t,173,.27,{type:'sine',v:.30,to:82,at:.003});
      tone(a,o,t,392,.21,{type:'triangle',v:.18,to:220,at:.003});
      noise(a,o,t,.074,{v:.24,f:2800,to:1150,type:'bandpass',Q:1.2});
      // Brief, not a second fanfare. Chimes complete the real acquisition.
      [587,880,1175].forEach((f,i)=>tone(a,o,t+.025+i*.019,f,.24-i*.02,{type:i===0?'triangle':'sine',v:.16-i*.025,at:.003}));
      tone(a,o,t+.075,1760,.16,{type:'sine',v:.055,at:.003});
      noise(a,o,t+.055,.19,{v:.075,f:4200,to:2500,type:'bandpass',Q:1.2});
    },
    payoff_final: (a,o,t) => {
      tone(a,o,t,184,.37,{type:'sine',v:.34,to:84,at:.003});
      tone(a,o,t,440,.29,{type:'triangle',v:.20,to:196,at:.004});
      noise(a,o,t,.10,{v:.24,f:2700,to:700,type:'bandpass',Q:1.0});
      [587,740,1175,1480].forEach((f,i)=>tone(a,o,t+.018+i*.018,f,.36+i*.025,{type:i<2?'triangle':'sine',v:.14-i*.012,at:.005}));
      tone(a,o,t+.10,2093,.39,{type:'sine',v:.048,at:.007});
      noise(a,o,t+.065,.31,{v:.09,f:3600,to:1600,type:'bandpass',Q:1.2});
    },
    win: (a, o, t) => { arp(a, o, t, [72, 76, 79], .09, .2, {type: 'square', v: .06, q: 3000}); tone(a, o, t + .27, note(84), .6, {type: 'square', v: .07, q: 3000}); tone(a, o, t + .27, note(76), .6, {type: 'triangle', v: .12}); },
    lose: (a, o, t) => arp(a, o, t, [67, 63, 60, 55], .16, .32, {type: 'triangle', v: .26}),
    clear: (a, o, t) => { // ファンファーレと喧嘩しない、短い金色の光とトロフィーのきらめき（Dの和音）
      noise(a,o,t,.38,{v:.095,f:3600,type:'highpass'});[74,81,86].forEach((n,i)=>tone(a,o,t+.027*i,note(n),.43-i*.06,{type:'triangle',v:.085,at:.014}));tone(a,o,t+.17,note(98),.3,{type:'sine',v:.05,at:.01});
    },
    hitmax: (a, o, t, p) => { const f = note([96, 100, 103][(p.n || 0) % 3]); tone(a, o, t, f, .3, {type: 'sine', v: .14}); tone(a, o, t, f * 2.76, .14, {type: 'sine', v: .05}); tone(a, o, t, f / 2, .12, {type: 'triangle', v: .1}); noise(a, o, t, .05, {v: .08, f: 7000, type: 'highpass'}); }, // 当たりのあと: 鈴のような音
    awakening: (a,o,t,p) => { const n=p.n||100,lv=n>=1000?5:n>=500?4:n>=300?3:n>=200?2:1, ns=[72,79,84,88,91,96,100,103].slice(0,2+lv); arp(a,o,t,ns,.085,.22,{type:'triangle',v:.15}); const end=t+ns.length*.085; [72,79,84,88,91,96].slice(0,lv+1).forEach(n=>tone(a,o,end,note(n),.45+lv*.17,{type:'sine',v:.12,at:.018})); if(lv>=3){noise(a,o,end,.4,{v:.06,f:7000,type:'highpass'});tone(a,o,end,82,.6,{type:'sine',v:.14,to:55});} },
    limitbreak: (a,o,t) => { arp(a,o,t,[57,64,69,76,81],.06,.25,{type:'triangle',v:.18}); tone(a,o,t+.3,note(81),.65,{type:'sine',v:.2}); },
    jackpot: (a, o, t, p) => { const big = (p.n || 25) >= 50; for (let i = 0; i < 14; i++) tone(a, o, t + i * .028, note(step(i + 3)), .09, {type: 'square', v: .07, q: 4200}); [72, 76, 79, 84, 88].forEach(n => { tone(a, o, t + .42, note(n + (big ? 2 : 0)), 1.3, {type: 'sine', v: .1, at: .01}); tone(a, o, t + .42, note(n + 12 + (big ? 2 : 0)) * 1.003, .9, {type: 'triangle', v: .04}); }); noise(a, o, t + .42, .9, {v: .1, f: 8000, type: 'highpass'}); for (let i = 0; i < 7; i++) { const q = t + .5 + i * .085; tone(a, o, q, note(95), .06, {type: 'square', v: .045, q: 4500}); tone(a, o, q + .05, note(100), .14, {type: 'square', v: .045, q: 4500}); } tone(a, o, t + .42, 65.4, .8, {type: 'sine', v: .3, to: 50}); }, // コンボ25・50・100の当たり
    fever: (a, o, t, p) => { layer(a, o, t, p); const k = (p.n || 0) % 8, f = note([84, 88, 91, 96, 100, 103, 108, 103][k]); tone(a, o, t, f, .09, {type: 'square', v: .05, q: 4200}); tone(a, o, t + .05, f * 1.5, .16, {type: 'sine', v: .12}); tone(a, o, t, f * 2.76, .1, {type: 'sine', v: .04}); noise(a, o, t, .04, {v: .06, f: 8000, type: 'highpass'}); if (k === 7) [0, 4, 7].forEach((d, i) => tone(a, o, t + .08 + i * .04, note(91 + d), .3, {type: 'triangle', v: .09})); }, // コンボ25より先: 当たるたびに当たりの音
    grow: (a, o, t) => { noise(a, o, t, .14, {v: .16, f: 500, to: 160}); tone(a, o, t, 180, .14, {type: 'triangle', v: .12, to: 120}); },
    click: (a, o, t) => tone(a, o, t, 880, .06, {type: 'triangle', v: .16, to: 1320}),
    pick: (a, o, t, p) => { const r = p.n || 0; arp(a, o, t, [79, 84, 88, 91, 96].slice(0, 2 + r), .05, .22, {type: 'triangle', v: .13}); if (r >= 3) noise(a, o, t + .1, .4, {v: .06, f: 8000, type: 'highpass'}); },
    reveal: (a, o, t, p) => tone(a, o, t, note(84 + (p.n || 0) * 3), .16, {type: 'sine', v: .07}),
    // 魔力定着のみ新素材。その他の既存効果音は変更しない。
    infuse_bank: (a,o,t) => {
      tone(a,o,t,118,.32,{type:'sine',v:.18,to:77,at:.008});
      if(!workshopSample(a,o,t+.015,'bank',.26,.92))tone(a,o,t+.015,245,.15,{type:'triangle',v:.13});
      arp(a,o,t+.09,[72,76,79,84],.06,.30,{type:'triangle',v:.13});
    },
    fuse: (a, o, t) => { tone(a, o, t, 220, .5, {type: 'sawtooth', v: .15, to: 880, q: 2200}); arp(a, o, t + .45, [84, 88, 91, 96], .06, .35, {type: 'triangle', v: .24}); },
    chest: (a, o, t) => { noise(a, o, t, .12, {v: .12, f: 700}); arp(a, o, t + .1, [79, 83, 86, 91, 95], .05, .3, {type: 'sine', v: .12}); },
    // ---- 2026-12-26 追加。前兆（ためる・暗い）と解放（はじける・明るい）の差をつける ----
    brk: (a, o, t) => { tone(a, o, t, 90, .5, {type: 'sawtooth', v: .2, to: 40, q: 700}); noise(a, o, t, .35, {v: .35, f: 4200, to: 300}); [0, 4, 7, 12, 16].forEach((d, i) => tone(a, o, t + .06 + i * .035, note(79 + d), .4, {type: 'triangle', v: .12})); tone(a, o, t + .25, note(103), .7, {type: 'sine', v: .06}); noise(a, o, t + .2, .5, {v: .07, f: 9000, type: 'highpass'}); }, // ブレイク: 割れる低音のあとに、明るい和音
    down: (a, o, t) => { for (let i = 0; i < 3; i++) tone(a, o, t + i * .11, note(96 - i * 2), .12, {type: 'sine', v: .07}); }, // ダウン中の星
    crumble: (a, o, t) => { noise(a, o, t, .18, {v: .24, f: 1400, to: 200}); tone(a, o, t, 150 + Math.random() * 40, .14, {type: 'triangle', v: .14, to: 70}); }, // 柱がくずれる
    burst: (a, o, t, p) => { const f = note(88 + (p.n || 0) % 5 * 2); tone(a, o, t, f, .08, {type: 'sine', v: .07, to: f * 1.5}); }, // かけらが飛ぶ
    sp_warn: (a, o, t) => { tone(a, o, t, 46, 1.2, {type: 'sawtooth', v: .16, to: 92, q: 500, at: .3}); tone(a, o, t, 49, 1.2, {type: 'sawtooth', v: .1, to: 98, q: 500, at: .3}); noise(a, o, t, 1.1, {v: .1, f: 200, to: 2600, type: 'bandpass', Q: 3}); }, // 必殺技の前兆: 低くうなって、せり上がる
    sp_go: (a, o, t) => { tone(a, o, t, 70, .7, {type: 'sine', v: .45, to: 28}); noise(a, o, t, .5, {v: .4, f: 5000, to: 200}); tone(a, o, t, note(74), .5, {type: 'square', v: .06, q: 2400}); tone(a, o, t, note(81), .5, {type: 'square', v: .05, q: 2400}); }, // 必殺技の発動: どんと解き放つ
    sp_hit: (a, o, t) => { tone(a, o, t, 110, .25, {type: 'sine', v: .22, to: 50}); noise(a, o, t, .2, {v: .18, f: 2400, to: 300}); },
    trap: (a, o, t) => { tone(a, o, t, 340, .16, {type: 'square', v: .04, to: 260, q: 1400}); tone(a, o, t + .08, 300, .12, {type: 'square', v: .035, q: 1400}); }, // 危ない床が出る（ひかえめに）
    danger: (a, o, t) => { tone(a, o, t, 62, .16, {type: 'sine', v: .3}); tone(a, o, t + .22, 58, .2, {type: 'sine', v: .24}); }, // HPが少ない: 心臓の音
    roll: (a, o, t) => { noise(a, o, t, .22, {v: .9, f: 700, to: 3200, type: 'bandpass', Q: .9}); tone(a, o, t + .05, 520, .12, {type: 'triangle', v: .12, to: 900}); tone(a, o, t, 160, .1, {type: 'sine', v: .12, to: 90}); }, // ころがる: 風を切る
    blank: (a, o, t) => { noise(a, o, t, .4, {v: .18, f: 8000, to: 1200, type: 'highpass'}); tone(a, o, t, note(91), .35, {type: 'sine', v: .1, to: note(103)}); }, // ボムで弾が消える
    rx: (a, o, t, p) => { const k = p.k || 'shock'; if (k === 'shock') { noise(a, o, t, .18, {v: .42, f: 5000, type: 'bandpass', Q: 3}); tone(a, o, t, 1800, .1, {type: 'square', v: .1, to: 600, q: 5000}); tone(a, o, t, 90, .16, {type: 'sine', v: .15}); } else if (k === 'shatter') { for (let i = 0; i < 5; i++) tone(a, o, t + i * .02, note(96 + i * 3), .12, {type: 'sine', v: .07}); noise(a, o, t, .1, {v: .15, f: 7000, type: 'highpass'}); } else if (k === 'steam') noise(a, o, t, .35, {v: .2, f: 4000, to: 900, type: 'bandpass', Q: .8}); else if (k === 'melt') tone(a, o, t, 900, .25, {type: 'sine', v: .12, to: 300}); else { tone(a, o, t, 140, .35, {type: 'sine', v: .3, to: 50}); noise(a, o, t, .3, {v: .3, f: 3000, to: 200}); } }, // 属性の組み合わせ
    item: (a, o, t) => arp(a, o, t, [84, 91], .05, .16, {type: 'triangle', v: .12}),
    drink: (a, o, t) => { for (let i = 0; i < 3; i++) tone(a, o, t + i * .07, 300 + i * 90, .08, {type: 'sine', v: .12, to: 500 + i * 90}); }, // ごくごく
    throw: (a, o, t) => { noise(a, o, t, .14, {v: .12, f: 1500, to: 4000, type: 'bandpass', Q: 2}); noise(a, o, t + .16, .12, {v: .2, f: 5000, type: 'highpass'}); }, // ひゅっ、ぱりん
    curse: (a, o, t) => { [43, 46, 49, 50].forEach((n, i) => tone(a, o, t + i * .05, note(n), 1.4, {type: 'sawtooth', v: .07, q: 600, at: .2})); tone(a, o, t + .6, note(86), .9, {type: 'sine', v: .05}); }, // カース: くぐもった不穏な和音の奥に、かすかな光
    dark: (a, o, t) => { tone(a, o, t, 73, .8, {type: 'sawtooth', v: .12, q: 400, at: .1}); noise(a, o, t, .6, {v: .08, f: 300, to: 80}); tone(a, o, t + .3, note(80), .5, {type: 'sine', v: .05}); }, // 不穏な品
    evolve: (a, o, t, p = {}) => { (p.els || []).forEach((el, i) => EL[el] && EL[el](a, o, t + .35 + i * .12, 2.2)); tone(a, o, t, 220, .5, {type: 'sawtooth', v: .15, to: 880, q: 2200}); arp(a, o, t + .45, [84, 88, 91, 96, 100], .05, .4, {type: 'triangle', v: .22}); noise(a, o, t + .45, .6, {v: .08, f: 9000, type: 'highpass'}); },
    ultimate: (a, o, t, p = {}) => { (p.els || []).forEach((el, i) => EL[el] && EL[el](a, o, t + .35 + i * .12, 2.2)); tone(a, o, t, 110, .9, {type: 'sawtooth', v: .14, to: 880, q: 1800, at: .05}); [72, 76, 79, 83, 86, 91].forEach((n, i) => tone(a, o, t + .6 + i * .04, note(n + 12), 1.2, {type: 'triangle', v: .1})); tone(a, o, t + .6, 55, .9, {type: 'sine', v: .3}); },
    pickup: (a, o, t) => arp(a, o, t, [88, 95], .04, .12, {type: 'sine', v: .1}),
    steal: (a, o, t) => { arp(a, o, t, [91, 88, 84, 79], .05, .12, {type: 'square', v: .1, q: 3000}); }, // お金を盗まれる（下がる）
    gulp: (a, o, t) => tone(a, o, t, 420, .2, {type: 'sine', v: .2, to: 120}),
    pop: (a, o, t) => { noise(a, o, t, .08, {v: .2, f: 3000}); arp(a, o, t + .02, [84, 88, 91], .03, .1, {type: 'triangle', v: .09}); }, // くす玉が割れる
    roar: (a, o, t) => { tone(a, o, t, 80, .7, {type: 'sawtooth', v: .18, to: 140, q: 900, at: .05}); noise(a, o, t, .6, {v: .18, f: 600, to: 1800, type: 'bandpass', Q: 1}); }, // 怒り
    vanish: (a, o, t) => { tone(a, o, t, 900, .4, {type: 'sine', v: .07, to: 200}); noise(a, o, t, .35, {v: .07, f: 2000, to: 400, type: 'bandpass', Q: 2}); }, // 透明・ワープ
    squish: (a, o, t) => { tone(a, o, t, 260, .18, {type: 'sine', v: .2, to: 520}); tone(a, o, t + .08, 320, .14, {type: 'sine', v: .14, to: 160}); }, // 分裂
    clank: (a, o, t) => { tone(a, o, t, 1300, .18, {type: 'square', v: .09, q: 5000}); tone(a, o, t, 1970, .14, {type: 'sine', v: .1}); }, // 盾・鎧
    thorn: (a, o, t) => { noise(a, o, t, .12, {v: .4, f: 4200, type: 'bandpass', Q: 3}); tone(a, o, t, 1500, .08, {type: 'square', v: .05, to: 900, q: 4000}); },
    ach: (a, o, t) => { arp(a, o, t, [84, 88], .08, .3, {type: 'sine', v: .13}); tone(a, o, t + .16, note(91), .5, {type: 'triangle', v: .1}); },
  };
  const play = (k, p = {}) => {
    if (SFX.log) SFX.log(k); if (!SFX.on || !S[k]) return; const a = ctx(); if (!a || a.state !== 'running') return; const now = a.currentTime; if (last[k] && now - last[k] < (GAP[k] || .02)) return; voices = voices.filter(v => now - v < .12); if (voices.length > 14 && !['boss', 'descend2', 'descend3', 'elite', 'brk', 'sp_warn', 'sp_go', 'win', 'lose', 'clear', 'jackpot', 'hurt', 'curse','payoff_impact','payoff_roll','payoff_lock','payoff_tick','payoff_combo','payoff_payout','payoff_final','cascade','retaliation','limit_end'].includes(k)) return; /* 0.12秒に14こまで。大事な音は落とさない */ voices.push(now); last[k] = now; SFX.n++; if (SFX.heard) SFX.heard(k);
    if (DUCK.has(k) && sm) { const g = sm.gain; g.cancelScheduledValues(now); g.setValueAtTime(Math.min(g.value, 1), now); g.linearRampToValueAtTime(.4, now + .03); g.linearRampToValueAtTime(1, now + .45); } /* 大事な音の0.45秒だけ、こまかい音を下げる */
    try { S[k](a, SMALL.has(k) ? sm : out, now + .005, p); } catch (e) { /* 鳴らせないときは黙る */ }
  };
  // スマホは、最初に画面にさわったときまで音を出せない。そのときに起こす
  const wake = () => { const a = ctx(); if (a && a.state !== 'running') a.resume(); };
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wake, true); // 指で触るときは、指を離したときでないと音を起こせない
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (SFX.on) ac.resume(); });
  // 音の見本を1本のwavにする（確認用）。list = [[名前, 秒, {n}], ...]
  async function render(list,options={}){ const L = list.reduce((s, x) => Math.max(s, x[1] + 1.4), 0), A = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = new A(1, Math.ceil(44100 * L), 44100), o = a.createGain(); o.gain.value = .8*(options.volume??1); const c = a.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; if(options.raw)o.connect(a.destination);else{o.connect(c);c.connect(lim(a));} for (const [k, t, p] of list) S[k](a, o, t, p || {}); return (await a.startRendering()).getChannelData(0); }
  const vol = v => { VOL = Math.max(0, Math.min(1, +v || 0)); if (out) out.gain.value = .8 * VOL; }; // 効果音の音量（0〜1）
  // Separate BGM and SE volume chains meet here only for the final peak safety ceiling.
  const mixDestination=a=>a===ac&&liveLimiter?liveLimiter:a.destination;
  window.SFX = {mixDestination,on: true, n: 0, play, render, ctx, vol, elNames: Object.keys(EL), get volume(){ return VOL; }, names: Object.keys(S)};
})();
