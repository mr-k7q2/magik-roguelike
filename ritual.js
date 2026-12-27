/* タイトルの儀式（ti-yo 2026-12-27・春さんの注文）: 魔法門の背景に、粒・宝石の点灯・門の渦・ロゴを重ねる。
   最初の0.5秒は暗い粒 → 0.5〜1.3秒で宝石が円に沿って順に光る → 門が開く。曲の拍で宝石が脈打ち、小節の頭で門が光る。
   「はじめる」で門へ吸いこまれる（0.6秒）。2回目からは短く。白い点滅は使わない。 */
const RIT = (() => {
  // 絵の中の宝石と渦の位置（元の絵の画素）。縦 1024x1536、横 1536x1024
  const ART={
    tall:{gate:[.80,.19],slots:[[.26,.785,.29],[.72,.758,.255],[.29,.477,.16],[.64,.532,.172],[.51,.393,.135],[.76,.532,.168]],mushroom:[.29,.477,.32,'w'],couple:[.70,.532,.180,'h']},
    wide:{gate:[.795,.195],slots:[[.21,.80,.40],[.56,.79,.33],[.39,.589,.22],[.696,.506,.168],[.61,.488,.14],[.765,.506,.164]],mushroom:[.43,.578,.19,'w'],couple:[.728,.506,.176,'h']} /* 横: キノコが主人公の頭に重なっていたので、少し小さく右の段へ。主人公は少し左（Claude） */
  };
  const GEMS=[[.49,.12,'#c9a2ff'],[.75,.22,'#ffcc66'],[.87,.46,'#9ff0a8'],[.73,.75,'#d6f0ff'],[.43,.87,'#ffe6a2'],[.19,.70,'#7fb0ff'],[.11,.46,'#ff6a6a'],[.26,.22,'#c9a2ff']];
  let cv = null, g = null, raf = 0, t0 = 0, first = true, soft = false, A = null, pts = [], go = null, lastBar = -1, flash = 0, beatK = 0;
  const BPM = 72;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  // Bezier-like individual path with a curved leap and a diminishing scale. Pure for deterministic tests.
  function flightPoint(start, target, progress, index, width) {
    const u=clamp01(progress), q=u*u*(3-2*u), wave=Math.sin(Math.PI*u);
    return {x:start.x+(target.x-start.x)*q+(index%3-1)*width*.075*wave,
      y:start.y+(target.y-start.y)*q-Math.max(24,width*(.07+index%3*.025))*wave,
      scale:1-.92*q, tilt:(target.x>=start.x?1:-1)*(18+index%3*8)*wave,
      opacity:u<.80?1:Math.max(0,(1-u)/.20)};
  }
  function collectCast(){ const box=cv.parentNode.querySelector('#cast'); if(!box)return [];
    const r=box.getBoundingClientRect();box.querySelectorAll('.rest-hidden').forEach(e=>e.style.opacity='0');box.classList.add('diving');
    return [...box.querySelectorAll('span')].map((el,i)=>{const x=el.offsetLeft,y=el.offsetTop;el.classList.add('on');const im=el.querySelector('img');return {el,x,y,i,lag:[690,640,580,510,400,530][i],dur:820,hit:false,im,src:im&&im.src,swapped:false}; });
  } // タイトル曲（SONG.title）の速さ
  function geometry(w,h){const base=ART[w>h?'wide':'tall'],gw=Math.min(w*(w>h?.20:.37),h*.38),cx=w*base.gate[0],cy=h*base.gate[1];return {W:w,H:h,s:gw/250,gate:[cx,cy],c:[cx,cy+gw*.04],r:gw*.28,slots:base.slots,mushroom:base.mushroom,couple:base.couple,gems:GEMS.map(([x,y,c])=>[cx+(x-.5)*gw,cy+(y-.5)*gw,c])};}
  function fit(){ const r=cv.getBoundingClientRect(),d=Math.min(1.5,devicePixelRatio||1); cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);g.setTransform(d,0,0,d,0,0);A=geometry(r.width,r.height);}
  const P=(x,y)=>[x,y];
  // 拍: 曲が鳴っていれば曲の時計、鳴っていなければ同じ速さの自前の時計
  function beat(now){ const m = window.MUS && MUS.pos ? MUS.pos() : null; if (m !== null && m !== undefined) return m / 4; return (now - t0) / 1000 * BPM / 60; }
  function glow(x, y, r, col, a){ if (a <= 0) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = Math.min(1, a); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function frame(now){
    if (!cv || !cv.isConnected) { stop(); return; } raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000, T0 = first ? [.5, 1.3] : [0, .25], b = beat(now), bar = Math.floor(b / 4), bf = b - Math.floor(b); if (bar !== lastBar) { lastBar = bar; if (t > T0[1]) flash = 1; } flash = Math.max(0, flash - 1 / 60 * 1.6); beatK = Math.pow(1 - bf, 3);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, A.W, A.H);
    // 最初の暗さ
    const dark = first ? Math.max(0, 1 - Math.max(0, t - .2) / 1.1) : Math.max(0, 1 - t / .25); if (dark > 0) { g.fillStyle = '#0c0418'; g.globalAlpha = dark * .88; g.fillRect(0, 0, A.W, A.H); }
    g.globalCompositeOperation = 'lighter';
    const [cx, cy] = P(...A.c), R = A.r * A.s, open = clamp01((t - T0[1]) / .5);
    // 門の渦: ゆっくり回る光の腕（拍で少し明るく、小節の頭でふくらむ）
    if (open > 0) { g.save(); g.beginPath(); g.arc(cx, cy, R * 1.02, 0, Math.PI * 2); g.clip(); const rot = t * .55 + b * .02; for (let k = 0; k < 4; k++) { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, a = rot + k * Math.PI / 2 + u * 4.2, rr = R * (.08 + u * .95); i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.strokeStyle = k % 2 ? '#ffe9a0' : '#a8ffd8'; g.lineWidth = R * .07; g.lineCap = 'round'; g.globalAlpha = open * (.16 + .08 * beatK + .18 * flash); g.stroke(); } g.restore();
      glow(cx, cy, R * (.55 + .12 * flash), '#fff1b8', open * (.35 + .15 * beatK + .3 * flash)); }
    // 宝石: 円に沿って順に点灯。拍ごとに1つずつ強く光る
    A.gems.forEach(([x, y, col], i) => { const on = clamp01((t - T0[0] - (T0[1] - T0[0]) * i / A.gems.length) / .18); if (on <= 0) return; const [X, Y] = P(x, y), hot = (Math.floor(b) % A.gems.length) === i ? beatK : 0; glow(X, Y, 34 * A.s * (2.6 + hot * 1.4 + flash * .6), col, on * (.7 + .3 * hot + .25 * flash)); glow(X, Y, 34 * A.s * 1.1, col, on * (.55 + .35 * hot)); glow(X, Y, 12 * A.s * 2.2, '#fff8e0', on * (.45 + .45 * hot)); });
    // 粒: 下から上へ漂う。門に近いほど吸いよせられる
    const want = soft ? 28 : 60; while (pts.length < want) pts.push(spawn(true)); for (const p of pts) { p.y -= p.v / 60; p.x += Math.sin(t * p.w + p.ph) * .25 + (cx - p.x) * .0008 * open; p.l -= 1 / 60; } pts = pts.filter(p => p.l > 0 && p.y > -10);
    for (const p of pts) glow(p.x, p.y, p.r * (1 + .5 * beatK), p.c, Math.min(1, p.l) * p.a);
    // 6人は一人ずつ、弧を描きながら門の中に遠ざかる。最後の一人が入った後だけ画面を門へ寄せる。
    if(go){
      const elapsed=now-go.t, k=clamp01(elapsed/go.d), sc=cv.parentNode;
      if(!soft){
        // For 0.14s rests stay exactly planted; then sit/straighten; separate into the six standing bodies at .37s, before takeoff.
        const rests=[...sc.querySelectorAll('.crest')];
        rests.forEach(el=>{if(!el.dataset.original)el.dataset.original=el.src;if(elapsed>=140&&elapsed<370){if(el.getAttribute('src')!==el.dataset.rise)el.src=el.dataset.rise;if(el.classList.contains('crest-kinoko')){el.style.width='auto';el.style.height=(A.H*.14)+'px';}}if(elapsed>=370)el.style.visibility='hidden';});
        for(const f of go.cast){
          if(elapsed<370&&['kinoko','goggle','yuki'].includes(f.el.dataset.ch)){f.el.style.opacity='0';continue;}

          const u=clamp01((elapsed-f.lag)/f.dur);if(u>0.02)f.el.classList.add('launched');const p=flightPoint(f,{x:cx,y:cy},u,f.i,A.W);
          f.el.style.left=p.x+'px';f.el.style.top=p.y+'px';f.el.style.transform='translate(-50%,-50%) rotate('+p.tilt+'deg) scale('+p.scale+')';
          f.el.style.opacity=String(p.opacity);
          if(u>0.09&&!f.swapped&&f.im&&f.el._dive&&f.el._dive.complete&&f.el._dive.naturalWidth>0){f.swapped=true;f.im.src=f.el._dive.src;}

          if(u>0&&u<1){g.globalCompositeOperation='lighter';const c=A.gems[f.i%A.gems.length][2];for(let h=1;h<5;h++){const v=flightPoint(f,{x:cx,y:cy},Math.max(0,u-h*.025),f.i,A.W);glow(v.x,v.y,(5+h*2)*A.s,c,.24*(1-u));}}
          if(u>=.95&&!f.hit){f.hit=true; if(window.SFX)SFX.play('gateStep',{n:f.i});}
        }
      }
      if(elapsed>=go.d-(soft?100:170)&&!go.finalHit){go.finalHit=true;if(window.SFX)SFX.play('gateFinal');}
      const e=soft?k:clamp01((elapsed-1540)/(go.d-1540));
      g.globalCompositeOperation='source-over';
      if(e>0){const RR=R*(1+e*9),q=g.createRadialGradient(cx,cy,RR*.1,cx,cy,RR);q.addColorStop(0,'rgba(255,236,170,'+(.4*e)+')');q.addColorStop(.5,'rgba(120,60,170,'+(.65*e)+')');q.addColorStop(1,'rgba(18,6,30,'+e+')');g.globalAlpha=1;g.fillStyle=q;g.fillRect(0,0,A.W,A.H);g.fillStyle='#12061e';g.globalAlpha=Math.max(0,e-.6)*2.5;g.fillRect(0,0,A.W,A.H);}
      if(sc&&!soft){sc.style.setProperty('--suck',e.toFixed(3));sc.style.setProperty('--rush',Math.sin(Math.PI*k).toFixed(3));}
      if(k>=1&&!go.done){go.done=true;setTimeout(go.cb,0);}
      if(go.done&&elapsed>go.d+400&&cv.isConnected){ // if a modal was opened and cancelled, restore title.
        const box=sc.querySelector('#cast');if(box)box.classList.remove('diving');
        for(const f of go.cast){f.el.classList.remove('launched');f.el.style.removeProperty('transform');f.el.style.removeProperty('opacity');if(f.im&&f.src)f.im.src=f.src;}
        sc.querySelectorAll('.crest').forEach(el=>{if(el.dataset.original)el.src=el.dataset.original;el.style.removeProperty('visibility');});sc.style.removeProperty('--suck');sc.style.removeProperty('--rush');go=null;dispatchEvent(new Event('resize'));
      }

    }
    // ロゴの呼吸（CSS の --pulse）
    const host = cv.parentNode; if (host) host.style.setProperty('--pulse', (beatK * .5 + flash * .5).toFixed(3));
  }
  function spawn(any){ const cols = ['#ffd58a', '#c7a0ff', '#9ff0d0', '#ff9ad0']; return {x: Math.random() * A.W, y: any ? Math.random() * A.H : A.H + 5, v: 12 + Math.random() * 26, w: .6 + Math.random(), ph: Math.random() * 6, r: 2 + Math.random() * 4, a: .25 + Math.random() * .35, c: cols[Math.floor(Math.random() * cols.length)], l: 3 + Math.random() * 5}; }
  function start(c, o = {}){ stop(); cv = c; g = cv.getContext('2d'); soft = !!o.soft; first = o.first !== false; fit(); t0 = performance.now(); pts = []; go = null; lastBar = -1; addEventListener('resize', fit); raf = requestAnimationFrame(frame); }
  function stop(){ if (raf) cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', fit); }
  /* 6体の個別の飛び込みの後にcb。軽減モードは短いフェード、二重タップは無視。 */
  function enter(cb){ if(!cv||!raf){cb();return;}if(go)return;
    const reduce=soft||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if(reduce)soft=true;
    go={t:performance.now(),d:soft?350:1950,cb,done:false,cast:soft?[]:collectCast(),finalHit:false};
    if(window.SFX)SFX.play('gateLift');
    const thisGo=go;setTimeout(()=>{if(go===thisGo&&!go.done){go.done=true;cb();}},go.d+250);
  }
  return {start, stop, enter, ART, geometry, flightPoint, get state(){ return {t: cv ? (performance.now() - t0) / 1000 : 0, first, go: !!go, lit: A ? A.gems.length : 0, bar: lastBar, beat: beat(performance.now())}; }};
})();
window.RIT = RIT;
