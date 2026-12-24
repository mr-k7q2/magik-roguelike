'use strict';
// 効果音。音のファイルは使わず、その場で波形を組み立てて鳴らす（軽い・著作権の心配がない）
// SFX.play('名前', {n: コンボ数など}) で鳴る。SFX.on = false で止まる。
(() => {
  let ac = null, out = null; const last = {}, GAP = {shoot: .05, hit: .03, wall: .07, kill: .04, coin: .06, click: .04, chain: .06};
  const PENTA = [0, 2, 4, 7, 9]; // コンボで上がっていく音階（どこで止まっても気持ちよく聞こえる）
  const note = n => 440 * 2 ** ((n - 69) / 12), step = i => 72 + PENTA[i % 5] + 12 * Math.floor(i / 5);
  function ctx(){
    if (ac) return ac; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ac = new A(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out = ac.createGain(); out.gain.value = .8; out.connect(c); c.connect(ac.destination); return ac;
  }
  // 音の部品。a=AudioContext, o=つなぐ先, t=鳴らす時刻
  function tone(a, o, t, f, d, {type = 'sine', v = .3, to = 0, at = .004, q = 0} = {}){
    const s = a.createOscillator(), g = a.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    if (q) { const f2 = a.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = q; s.connect(f2); f2.connect(g); } else s.connect(g);
    g.connect(o); s.start(t); s.stop(t + d + .02);
  }
  let nb = null; const noiseBuf = a => { if (nb && nb.sampleRate === a.sampleRate) return nb; nb = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; };
  function noise(a, o, t, d, {v = .3, f = 2000, to = 0, type = 'lowpass', Q = 1} = {}){
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = noiseBuf(a); fl.type = type; fl.Q.value = Q; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(fl); fl.connect(g); g.connect(o); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  }
  const arp = (a, o, t, ns, gap, d, opt) => ns.forEach((n, i) => tone(a, o, t + i * gap, note(n), d, opt));
  const S = {
    shoot: (a, o, t) => tone(a, o, t, 1250, .07, {type: 'triangle', v: .09, to: 560}),
    hit: (a, o, t, p) => { const f = note(step(Math.min(p.n || 0, 24))); tone(a, o, t, f, .11, {type: 'triangle', v: .2}); tone(a, o, t, f * 2, .05, {type: 'sine', v: .06}); noise(a, o, t, .03, {v: .1, f: 3800, type: 'bandpass', Q: 1.2}); },
    crit: (a, o, t, p) => { const f = note(step(Math.min(p.n || 0, 24)) + 5); tone(a, o, t, f, .2, {type: 'square', v: .09, q: 3400}); tone(a, o, t + .04, f * 1.5, .22, {type: 'triangle', v: .17}); noise(a, o, t, .07, {v: .2, f: 5200, type: 'highpass'}); },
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
    elite: (a, o, t) => { tone(a, o, t, 98, .6, {type: 'sawtooth', v: .1, q: 600, at: .04}); tone(a, o, t + .12, 146.8, .5, {type: 'triangle', v: .14}); },
    win: (a, o, t) => { arp(a, o, t, [72, 76, 79], .09, .2, {type: 'square', v: .06, q: 3000}); tone(a, o, t + .27, note(84), .6, {type: 'square', v: .07, q: 3000}); tone(a, o, t + .27, note(76), .6, {type: 'triangle', v: .12}); },
    lose: (a, o, t) => arp(a, o, t, [67, 63, 60, 55], .16, .32, {type: 'triangle', v: .26}),
    clear: (a, o, t) => { arp(a, o, t, [60, 64, 67, 72, 76, 79], .075, .3, {type: 'square', v: .1, q: 3200}); [72, 76, 79, 84].forEach(n => tone(a, o, t + .5, note(n), 1.1, {type: 'triangle', v: .15, at: .02})); noise(a, o, t + .5, .5, {v: .06, f: 7000, type: 'highpass'}); },
    hitmax: (a, o, t, p) => { const f = note([96, 100, 103][(p.n || 0) % 3]); tone(a, o, t, f, .3, {type: 'sine', v: .14}); tone(a, o, t, f * 2.76, .14, {type: 'sine', v: .05}); tone(a, o, t, f / 2, .12, {type: 'triangle', v: .1}); noise(a, o, t, .05, {v: .08, f: 7000, type: 'highpass'}); }, // 当たりのあと: 鈴のような音
    jackpot: (a, o, t, p) => { const big = (p.n || 25) >= 50; for (let i = 0; i < 14; i++) tone(a, o, t + i * .028, note(step(i + 3)), .09, {type: 'square', v: .07, q: 4200}); [72, 76, 79, 84, 88].forEach(n => { tone(a, o, t + .42, note(n + (big ? 2 : 0)), 1.3, {type: 'sine', v: .1, at: .01}); tone(a, o, t + .42, note(n + 12 + (big ? 2 : 0)) * 1.003, .9, {type: 'triangle', v: .04}); }); noise(a, o, t + .42, .9, {v: .1, f: 8000, type: 'highpass'}); for (let i = 0; i < 7; i++) { const q = t + .5 + i * .085; tone(a, o, q, note(95), .06, {type: 'square', v: .045, q: 4500}); tone(a, o, q + .05, note(100), .14, {type: 'square', v: .045, q: 4500}); } tone(a, o, t + .42, 65.4, .8, {type: 'sine', v: .3, to: 50}); }, // コンボ25・50・100の当たり
    fever: (a, o, t, p) => { const k = (p.n || 0) % 8, f = note([84, 88, 91, 96, 100, 103, 108, 103][k]); tone(a, o, t, f, .09, {type: 'square', v: .05, q: 4200}); tone(a, o, t + .05, f * 1.5, .16, {type: 'sine', v: .12}); tone(a, o, t, f * 2.76, .1, {type: 'sine', v: .04}); noise(a, o, t, .04, {v: .06, f: 8000, type: 'highpass'}); if (k === 7) [0, 4, 7].forEach((d, i) => tone(a, o, t + .08 + i * .04, note(91 + d), .3, {type: 'triangle', v: .09})); }, // コンボ25より先: 当たるたびに当たりの音
    grow: (a, o, t) => { noise(a, o, t, .14, {v: .16, f: 500, to: 160}); tone(a, o, t, 180, .14, {type: 'triangle', v: .12, to: 120}); },
    click: (a, o, t) => tone(a, o, t, 880, .06, {type: 'triangle', v: .16, to: 1320}),
    pick: (a, o, t, p) => { const r = p.n || 0; arp(a, o, t, [79, 84, 88, 91, 96].slice(0, 2 + r), .05, .22, {type: 'triangle', v: .13}); if (r >= 3) noise(a, o, t + .1, .4, {v: .06, f: 8000, type: 'highpass'}); },
    reveal: (a, o, t, p) => tone(a, o, t, note(84 + (p.n || 0) * 3), .16, {type: 'sine', v: .07}),
    fuse: (a, o, t) => { tone(a, o, t, 220, .5, {type: 'sawtooth', v: .15, to: 880, q: 2200}); arp(a, o, t + .45, [84, 88, 91, 96], .06, .35, {type: 'triangle', v: .24}); },
    chest: (a, o, t) => { noise(a, o, t, .12, {v: .12, f: 700}); arp(a, o, t + .1, [79, 83, 86, 91, 95], .05, .3, {type: 'sine', v: .12}); },
    ach: (a, o, t) => { arp(a, o, t, [84, 88], .08, .3, {type: 'sine', v: .13}); tone(a, o, t + .16, note(91), .5, {type: 'triangle', v: .1}); },
  };
  const play = (k, p = {}) => {
    if (!SFX.on || !S[k]) return; const a = ctx(); if (!a || a.state !== 'running') return; const now = a.currentTime; if (last[k] && now - last[k] < (GAP[k] || .02)) return; last[k] = now; SFX.n++; if (SFX.heard) SFX.heard(k);
    try { S[k](a, out, now + .005, p); } catch (e) { /* 鳴らせないときは黙る */ }
  };
  // スマホは、最初に画面にさわったときまで音を出せない。そのときに起こす
  const wake = () => { const a = ctx(); if (a && a.state !== 'running') a.resume(); };
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wake, true); // 指で触るときは、指を離したときでないと音を起こせない
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (SFX.on) ac.resume(); });
  // 音の見本を1本のwavにする（確認用）。list = [[名前, 秒, {n}], ...]
  async function render(list){ const L = list.reduce((s, x) => Math.max(s, x[1] + 1.4), 0), A = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = new A(1, Math.ceil(44100 * L), 44100), o = a.createGain(); o.gain.value = .8; const c = a.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; o.connect(c); c.connect(a.destination); for (const [k, t, p] of list) S[k](a, o, t, p || {}); return (await a.startRendering()).getChannelData(0); }
  window.SFX = {on: true, n: 0, play, render, ctx, names: Object.keys(S)};
})();
