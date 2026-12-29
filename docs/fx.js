'use strict';
// 画面全体の演出（光・粒子・紙吹雪）。操作は受け取らず、動く物がなくなれば描画も止まる
window.FX = (() => {
const cv = document.getElementById('fx'), g = cv.getContext('2d'), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const CONF = ['#ff5a5a', '#ffb52e', '#ffe45a', '#7ed957', '#5ac8ff', '#a77bff', '#ff8ad0', '#ffffff'], RC = [['#fff1d0', '#e0b98a'], ['#8ec5ff', '#ffffff', '#4a90ff'], ['#d08bff', '#ffffff', '#8a44ff'], ['#ffd84a', '#fff6c8', '#ff9a2e', '#ffffff'], ['#a8d83a', '#1c1a1a', '#5d7d1c', '#8a1c2a']], IM = {};
const star = new Path2D(); for (let i = 0; i < 10; i++){ const r = i % 2 ? .46 : 1, a = -Math.PI / 2 + i * Math.PI / 5; star.lineTo(Math.cos(a) * r, Math.sin(a) * r); } star.closePath();
let P = [], L = [], soft = false, raf = 0, last = 0, W = 0, H = 0, timers = [];
function size(){ const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); } size(); addEventListener('resize', size);
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
const n_ = n => Math.ceil(n * (soft ? .22 : 1)), put = o => { if (P.length < (soft ? 90 : 520)) P.push(Object.assign({t: 0, d: 0, g: 900, f: .6, a: rnd(0, TAU), va: rnd(-9, 9), k: 'star', s: 7, l: .8}, o)); wake(); };
function burst(x, y, o = {}){ const n = n_(o.n || 16), v = o.v || 330; for (let i = 0; i < n; i++){ const a = o.up ? rnd(-Math.PI * .95, -Math.PI * .05) : rnd(0, TAU), q = v * rnd(.35, 1); put({x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, c: any(o.c || RC[3]), k: any(o.k || ['star', 'dot']), s: rnd(.5, 1.2) * (o.s || 8), l: rnd(.45, 1) * (o.l || .8), g: o.g === undefined ? 520 : o.g, f: 1.6}); } }
// 左右の下から打ち上げて、上からも降らせる
function confetti(n = 160, o = {}){ const m = n_(n); for (let i = 0; i < m; i++){ const side = i % 3, c = any(CONF), k = Math.random() < .22 ? 'star' : 'conf'; if (side < 2) put({x: side ? W + 8 : -8, y: H * rnd(.55, .8), vx: (side ? -1 : 1) * rnd(120, 620), vy: -rnd(520, 1150), c, k, s: rnd(5, 10), l: rnd(1.9, 3), g: 760, f: .9, d: rnd(0, .35), w: 1}); else put({x: rnd(0, W), y: -20, vx: rnd(-50, 50), vy: rnd(90, 260), c, k, s: rnd(5, 10), l: rnd(2.4, 3.6), g: 90, f: .2, d: rnd(.2, o.rain || 1.6), w: 1}); } }
function hearts(x, y, n = 9){ for (let i = 0; i < n_(n); i++) put({x: x + rnd(-46, 46), y: y + rnd(-10, 20), vx: rnd(-14, 14), vy: -rnd(70, 150), k: 'img', im: 'ic_heart', s: rnd(13, 25), l: rnd(.9, 1.5), g: -30, f: .2, a: rnd(-.3, .3), va: rnd(-.5, .5), d: i * .05, w: 1}); }
function coins(x, y, n = 10){ for (let i = 0; i < n_(n); i++) put({x, y, vx: rnd(-190, 190), vy: -rnd(260, 520), k: 'img', im: 'ic_coin', s: rnd(11, 16), l: rnd(.6, .9), g: 1300, f: .3, va: rnd(-4, 4)}); }
const light = o => { L.push(Object.assign({t: 0, d: 0}, o)); wake(); };
let lastFlash = -9; function flash(c = '#fff', a = .5, l = .3){ if (soft) return; const n = performance.now() / 1000; if (n - lastFlash < .36) return; lastFlash = n; light({k: 'flash', c, a: Math.min(.75, a), l}); } // 目にやさしいよう、光るのは1秒に3回まで
const pillar = (x, c, w = 70, l = .8, d = 0) => light({k: 'pillar', x, c, w, l, d, a: soft ? .22 : .85}), rays = (x, y, c, r, l = .9) => light({k: 'rays', x, y, c, r, l, a: soft ? .2 : .6}), ring = (x, y, c, r, l = .45) => light({k: 'ring', x, y, c, r, l, a: soft ? .4 : 1});
function quake(){ const e = document.querySelector('#screen'); if (soft || !UI.set.shake) return; e.classList.remove('quake'); void e.offsetWidth; e.classList.add('quake'); }
const mid = e => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width, q.height]; };
// レアリティが高いほど強い
function reveal(e, r){ const [x, y] = mid(e), c = RC[r]; burst(x, y, {n: [7, 18, 34, 70, 54][r], c, v: [180, 290, 400, 620, 460][r], s: [5, 7, 9, 12, 10][r]}); if (r) ring(x, y, c[0], 70 + r * 60);
  if (r === 4) { flash('#0c1204', .62, .45); for (let i = 0; i < 3; i++) pillar(x + (i - 1) * 90, '#6f9a1c', 80, .9, i * .06); rays(x, y, '#9ad02a', 300, 1.1); ring(x, y, '#8a1c2a', 260, .6); quake(); }
  if (r === 2) { flash('#c890ff', .26, .25); rays(x, y, c[0], 240, .7); pillar(x, c[0], 90, .55); } if (r === 3) { flash('#fff3c0', .7, .42); rays(x, y, '#ffe27a', Math.max(W, H) * .8, 1.3); for (let i = 0; i < 5; i++) pillar(W * (.1 + i * .2), i % 2 ? '#ffb52e' : '#fff0a0', W * .17, 1.1, i * .05); confetti(150, {rain: .7}); quake(); } }
function loop(now){
  const dt = Math.max(0, Math.min(.04, (now - last) / 1000)); /* 最初の1コマは時刻が前後することがある */ last = now; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  for (const o of L){ if (o.d > 0) { o.d -= dt; continue; } o.t += dt; const k = Math.min(1, o.t / o.l), fade = o.a * (k < .18 ? k / .18 : 1 - (k - .18) / .82);
    if (o.k === 'flash') { g.globalCompositeOperation = 'source-over'; g.globalAlpha = o.a * (1 - k) * (1 - k); g.fillStyle = o.c; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; }
    else if (o.k === 'pillar') { const w = o.w * (.3 + .7 * Math.min(1, k * 5)) * (1 - k * .5), q = g.createLinearGradient(o.x - w, 0, o.x + w, 0); q.addColorStop(0, o.c + '00'); q.addColorStop(.38, o.c + '88'); q.addColorStop(.5, '#ffffff'); q.addColorStop(.62, o.c + '88'); q.addColorStop(1, o.c + '00'); g.globalAlpha = fade * .75; g.fillStyle = q; g.fillRect(o.x - w, 0, w * 2, H); }
    else if (o.k === 'rays') { const R = o.r * (.4 + .6 * Math.min(1, k * 3)), q = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, R); q.addColorStop(0, o.c); q.addColorStop(1, o.c + '00'); g.globalAlpha = fade; g.fillStyle = q; g.beginPath(); for (let i = 0; i < 14; i++){ const a = i / 14 * TAU + k * .9; g.moveTo(o.x, o.y); g.lineTo(o.x + Math.cos(a) * R, o.y + Math.sin(a) * R); g.lineTo(o.x + Math.cos(a + .2) * R, o.y + Math.sin(a + .2) * R); } g.fill(); }
    else { g.globalAlpha = o.a * (1 - k); g.strokeStyle = o.c; g.lineWidth = 9 * (1 - k) + 1; g.beginPath(); g.arc(o.x, o.y, o.r * (1 - (1 - k) * (1 - k)), 0, TAU); g.stroke(); } }
  g.globalCompositeOperation = 'source-over';
  for (const p of P){ if (p.d > 0) { p.d -= dt; continue; } p.t += dt; const dr = Math.exp(-p.f * dt); p.vx *= dr; p.vy = p.vy * dr + p.g * dt; if (p.w) p.vx += Math.sin(p.t * 6 + p.a) * 60 * dt; if (p.k === 'conf' && p.vy > 260) p.vy = 260; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; const k = p.t / p.l; if (k >= 1 || p.y > H + 60) { p.x = NaN; continue; }
    g.globalAlpha = Math.min(1, (1 - k) * 2.6); g.save(); g.translate(p.x, p.y); g.rotate(p.k === 'img' ? Math.sin(p.a) * .4 : p.a); g.fillStyle = p.c;
    if (p.k === 'conf') { g.scale(1, Math.cos(p.t * 11 + p.s)); g.fillRect(-p.s * .6, -p.s * .9, p.s * 1.2, p.s * 1.8); } else if (p.k === 'star') { g.scale(p.s, p.s); g.fill(star); } else if (p.k === 'img') { const s = p.s * Math.min(1.1, p.t * 8); if (IM[p.im] && IM[p.im].naturalWidth) g.drawImage(IM[p.im], -s, -s, s * 2, s * 2); } else { g.beginPath(); g.arc(0, 0, p.s * .5 * (1 - k * .6), 0, TAU); g.fill(); } g.restore(); }
  g.globalAlpha = 1; P = P.filter(p => p.x === p.x); L = L.filter(o => o.t < o.l); raf = P.length || L.length ? requestAnimationFrame(loop) : 0; if (!raf) g.clearRect(0, 0, W, H);
}
for (const n of ['ic_heart', 'ic_coin']) { IM[n] = new Image(); IM[n].src = `assets/${n}.webp`; }
// 画面が変わったら、まだ始まっていない演出は取りやめる
const at = (ms, f) => timers.push(setTimeout(f, ms)), stop = () => { timers.forEach(clearTimeout); timers = []; };
// クリア画面のボタンで演出を飛ばす場合だけ、発生済みの紙吹雪も止める。
const clear=()=>{P=[];L=[];if(raf)cancelAnimationFrame(raf);raf=0;g.clearRect(0,0,W,H);};
return {RC, burst, confetti, hearts, coins, flash, pillar, rays, ring, quake, mid, reveal, at, stop, clear, get n(){ return P.length + L.length; }, get soft(){ return soft; }, set soft(v){ soft = v; document.body.classList.toggle('soft', v); }};
})();
