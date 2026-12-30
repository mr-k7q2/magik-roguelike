'use strict';
// 試作: 層が重なる音楽（ti-yo の森の試作、2026-12-27）。開発メニューの「新しい森の音（試作）」で切り替える。今の曲は上書きしない。
// 4つの層（forest・pulse・spark・surge）を同じ時刻から一緒にくり返し、戦いの様子で次の小節の頭から音量を変える。
// 入力や命中の効果音は遅らせない。拍と小節は ADAPT.phase() で演出に渡す。
(function(){
  const BPM = 144, BEAT = 60 / BPM, BAR = BEAT * 4, LAYERS = ['forest', 'pulse', 'spark', 'surge'];
  const MIX = {explore: [1, .10, 0, 0], battle: [1, .68, .10, 0], combo: [.90, .94, .65, .12], awaken2: [.88, .98, .88, .55], awaken3: [.88, 1, 1, 1], boss: [.92, .92, .58, .12], danger: [.85, .9, .3, .4]};
  const SE = ['hit_wood', 'critical', 'combo_8', 'combo_32', 'bomb', 'dodge', 'ultimate', 'rare_reward', 'curse', 'shatter'];
  const MAP = {crit: 'critical', bomb: 'bomb', dodge: 'dodge', shatter: 'shatter', curse: 'curse'}; // いまの効果音のうち、試作の音に替えるもの
  let ac = null, out = null, buf = {}, sb = {}, src = [], t0 = 0, song = null, mode = 'explore', want = 'explore', wantT = 0, lastSw = -99, duckG = null, lastSe = {};
  const ext = () => { const a = document.createElement('audio'); return a.canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a'; };
  function ctx(){ if (ac) return ac; ac = window.SFX && SFX.ctx ? SFX.ctx() : new (window.AudioContext || window.webkitAudioContext)(); if (!ac) return null;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .15; lim.connect(window.SFX?.mixDestination?.(ac)||ac.destination);
    duckG = ac.createGain(); duckG.connect(lim); out = ac.createGain(); out.gain.value = ADAPT.vol * .7; out.connect(duckG); return ac; }
  async function load(url){ const r = await fetch(url); if (!r.ok) throw new Error(url); return ac.decodeAudioData(await r.arrayBuffer()); }
  async function get(path){ const e = ext(); try { return await load(`${path}.${e}`); } catch (_) { return load(`${path}.${e === 'ogg' ? 'm4a' : 'ogg'}`); } }
  async function start(id){ if (!ADAPT.on) return; const a = ctx(); if (!a) return; if (song === id && src.length) return; stop(); song = id; ADAPT.ready = false;
    try { const bs = await Promise.all(LAYERS.map(k => buf[id + k] || get(`audio/${id}/${k}`).then(b => (buf[id + k] = b)))); if (song !== id) return;
      if (!Object.keys(sb).length) Promise.all(SE.map(k => get('audio/se/se_' + k).then(b => (sb[k] = b)).catch(() => null)));
      t0 = a.currentTime + .08; mode = want = 'explore'; lastSw = -99;
      src = bs.map((b, i) => { const s = a.createBufferSource(); s.buffer = b; s.loop = true; const g = a.createGain(); g.gain.value = MIX.explore[i]; s.connect(g); g.connect(out); s.__gain = g; s.start(t0); return s; }); // 同じ時刻に始めるので、4つはずっとそろう
      ADAPT.ready = true; ADAPT.started = t0;
    } catch (e) { song = null; console.warn('ADAPT', e); } }
  function stop(){ for (const s of src) { try { s.stop(); } catch (_) {} } src = []; song = null; ADAPT.ready = false; }
  // 戦いの様子を毎フレーム受け取り、次の小節の頭で切り替える（行ったり来たりしないよう、4秒あけて、同じ様子が1秒続いたら）
  function feed(o){ if (!src.length || !ac) return; let m = 'explore'; if (o.combo >= 300) m = 'awaken3'; else if (o.combo >= 200) m = 'awaken2'; else if (o.combo >= 100) m = 'combo'; else if (o.boss) m = 'boss'; else if (o.hp < .3) m = 'danger'; else if (o.en > 0) m = 'battle';
    const now = ac.currentTime, rank = s => ['combo','awaken2','awaken3'].indexOf(s)+1, rising = rank(m)>rank(mode);
    if (m !== want) { want = m; wantT = now; if (!rising) return; } if (m === mode || (!rising && (now - wantT < 1 || now - lastSw < 4))) return;
    const k = Math.ceil((now - t0) / BAR + .001), at = t0 + k * BAR, len = BAR * (m === 'boss' || m === 'combo' || m.startsWith('awaken') ? .5 : 1); mode = m; lastSw = now; ADAPT.switches = (ADAPT.switches || 0) + 1;
    src.forEach((s, i) => { const g = s.__gain; if (!g) return; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(MIX[m][i], at + len); }); }
  function se(k, o = {}){ const a = ac || ctx(); if (!a || !sb[k] || !(window.SFX && SFX.on)) return false; const now = a.currentTime; if (now - (lastSe[k] || 0) < .045) return true; lastSe[k] = now;
    const s = a.createBufferSource(); s.buffer = sb[k]; s.playbackRate.value = 1 + (Math.random() * 2 - 1) * .02; const g = a.createGain(); g.gain.value = (o.v || 1) * (window.SFX ? SFX.volume : .8); s.connect(g); g.connect(window.SFX?.mixDestination?.(a)||a.destination); s.start(now); /* 効果音はダッキングの外。すぐ鳴らす */ if (o.duck) duck(o.duck); return true; }
  function duck(sec){ if (!duckG || !ac) return; const g = duckG.gain, now = ac.currentTime; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(.62, now + .03); g.linearRampToValueAtTime(1, now + .03 + sec); } // 約-4dB
  // 演出用の拍: beat=何拍目, bar=何小節目, f=拍の中の位置(0〜1)
  function phase(){ if (!src.length || !ac || ac.currentTime < t0) return null; const t = ac.currentTime - t0, b = t / BEAT; return {beat: Math.floor(b), bar: Math.floor(b / 4), f: b % 1, bf: (b / 4) % 1, mode}; }
  const ADAPT = {on: false, vol: .6, ready: false, start, stop, feed, se, duck, phase, MAP, MIX, get mode(){ return mode; }, setVol(v){ ADAPT.vol = v; if (out) out.gain.value = v * .7; }};
  window.ADAPT = ADAPT;
})();
