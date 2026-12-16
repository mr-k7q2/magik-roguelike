'use strict';
// 画面（タイトル・マップ・報酬・お店など）と保存
const UI = (() => {
const $ = id => document.getElementById(id), scr = $('screen'), modal = $('modal'), url = n => `assets/${n}.webp`, img = (n, c = '') => `<img src="assets/${n}.webp" alt=""${c ? ` class="${c}"` : ''}>`;
const K = {run: 'mahoudama.run', meta: 'mahoudama.meta', set: 'mahoudama.set'};
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let run = read(K.run, null), meta = Object.assign({c: {}, tut: false}, read(K.meta, {})), set = Object.assign({auto: true, perm: true, hard: false, shake: true, soft: matchMedia('(prefers-reduced-motion:reduce)').matches}, read(K.set, {}));
if (run && run.v !== 1) run = null;
const save = () => write(K.run, run), saveMeta = () => write(K.meta, meta), perm = () => C.permanent(meta, set.perm), P = () => C.derive(run, perm());
const luck = () => P().luck, R = salt => C.rng(C.hash(run.seed, run.node, salt));
let busy = false; FX.soft = !!set.soft;
function page(html, cls = 'page'){ FX.stop(); busy = false; scr.classList.remove('busy', 'hard'); scr.innerHTML = `<div class="${cls}">${html}</div>`; scr.scrollTop = 0; }
function on(sel, f, root = document){ root.querySelectorAll(sel).forEach((e, i) => e.addEventListener('click', () => f(e, i))); }
function open(html){ modal.innerHTML = `<div class="box">${html}</div>`; modal.hidden = false; } function close(){ modal.hidden = true; modal.innerHTML = ''; }
const head = (t, id = 'mClose') => `<div class="top"><h1>${t}</h1><button class="round" id="${id}" aria-label="閉じる">${img('bt_close')}</button></div>`;
function say(t){ const d = document.createElement('div'); d.className = 'say1'; d.textContent = t; $('toasts').append(d); setTimeout(() => d.remove(), 2000); }
// 実績。got に残しておき、クリア・ゲームオーバー画面でまとめて見せる（quiet のときは上からの知らせは出さない）
function ach(k, n = 1, quiet){ const r = C.count(meta, k, n); saveMeta(); if (!r) return; if (run) (run.got = run.got || []).push([k, r.tier]); if (quiet) return; const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `${img('ui_ach')}${img('md_' + D.ACH.indexOf(r.a), 'tm')}<div><b>${r.a.name} ${'★'.repeat(r.tier)}</b>${r.a.t(r.a.per * r.tier)}</div>`; toastQ.push(d); if (toastQ.length === 1) nextToast(); }
const toastQ = []; function nextToast(){ const d = toastQ[0]; if (!d) return; $('toasts').append(d); setTimeout(() => { if (d.isConnected) FX.burst(innerWidth / 2 - 90, 62, {n: 14, v: 260}); }, 260); setTimeout(() => { d.remove(); toastQ.shift(); nextToast(); }, 2200); } // 1枚ずつ順に出す
// カードを選んだ: 中身はもう保存ずみ。弾けて、行き先へ吸い込まれてから次へ（約0.45秒）
function pick(el, r, go){
  if (set.instant) return go(); if (busy) return; busy = true; FX.stop(); scr.classList.add('busy'); const [x, y] = FX.mid(el), to = $('bb') || scr.querySelector('[data-bag]'), [tx, ty] = to ? FX.mid(to) : [innerWidth / 2, innerHeight + 60];
  el.style.setProperty('--tx', tx - x + 'px'); el.style.setProperty('--ty', Math.max(-y - 40, Math.min(innerHeight + 40 - y, ty - y)) + 'px'); el.classList.add('took'); el.parentNode.querySelectorAll('.card').forEach(c => c !== el && c.classList.add('lost')); FX.burst(x, y, {n: 16 + r * 14, c: FX.RC[r], v: 360 + r * 90}); FX.ring(x, y, FX.RC[r][0], 150 + r * 40); if (r > 1) FX.flash(r === 4 ? '#1a2408' : r > 2 ? '#fff0b0' : '#e0b8ff', r > 2 ? .5 : .25, .25);
  setTimeout(() => { FX.burst(Math.max(20, Math.min(innerWidth - 20, tx)), Math.max(20, Math.min(innerHeight - 20, ty)), {n: 10, c: FX.RC[r], v: 220, s: 6}); go(); }, FX.soft ? 240 : 450);
}
// カードを順に登場させる
const deal = (rs, from = 120) => { scr.querySelectorAll('.cards .card').forEach((e, i) => { const t = from + i * 130; e.classList.add('in', 'r' + rs[i]); e.style.setProperty('--d', t + 'ms'); FX.at(t + 190, () => FX.reveal(e.querySelector('.frame') || e, rs[i])); }); };
addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled) { b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing'); } });

// ---------- タイトル ----------
function title(){
  page(`<div class="art"><div class="sky"><h1 class="logo">まほう玉<br>ローグ<small>${D.SUB}</small></h1></div><picture class="kv"><source media="(orientation:portrait)" srcset="${url('keyvisual_tall')}">${img('keyvisual')}</picture></div><div class="menu"><div class="go">
    ${run ? `<button class="btn main" id="go">つづきから<small>${C.course(run.course).name}${run.hard ? '（高難易度）' : ''}　${run.path.length}マス目　HP ${run.hp}</small></button><button class="btn" id="nw">あたらしくはじめる</button>` : `<button class="btn main" id="nw">はじめる</button>`}</div>
    <div class="row"><button class="btn" id="ac">実績</button><button class="btn" id="se">設定</button><button class="btn" id="tu">あそびかた</button></div><p class="ver">v${D.VERSION}</p></div>`, 'title');
  if (run) $('go').onclick = resume; $('nw').onclick = () => { if (run) confirmBox('いまの冒険は消えます。新しくはじめますか？', 'はじめる', courses); else if (!meta.tut) tutorial(courses); else courses(); };
  $('ac').onclick = achievements; $('se').onclick = settings; $('tu').onclick = () => tutorial();
}
function confirmBox(t, yes, f){ open(`${head('かくにん')}<p class="say">${t}</p><div class="row grow"><button class="btn" id="no">やめる</button><button class="btn main" id="yes">${yes}</button></div>`); $('mClose').onclick = $('no').onclick = close; $('yes').onclick = () => { close(); f(); }; }
function resume(){ if (run.phase === 'start') return startBall(); if (run.phase === 'reward') return reward(true); if (run.phase === 'node' && !['battle', 'elite', 'boss'].includes(C.node(run, run.node).type)) return room(); map(); }
function courses(){
  const n = C.opened(meta), ho = C.hardOpen(meta), hard = ho && set.hard;
  page(`<div class="top"><h1>コースをえらぶ</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>${ho ? `<div class="diff"><div class="seg"><button data-h="0" aria-pressed="${!hard}">通常</button><button data-h="1" aria-pressed="${hard}">高難易度</button></div><p>${hard ? '敵が強くて多い<br>お金1.5倍・レア増・<b>カース</b>' : 'いつもの強さ'}</p></div>` : ''}<div class="courses">${D.COURSES.slice(0, Math.max(6, n)).map((c, i) => i < n ? `<button class="course ${c.id}" data-c="${c.id}">${img('card_' + c.id, 'c')}<span class="lab"><b>${c.name}</b><span>むずかしさ ${hard ? c.lv + 6 : c.lv}</span></span>${meta.c[(hard ? 'h_' : 'w_') + c.id] ? img('ic_trophy', 'win') : ''}</button>` : `<button class="course lock" disabled aria-label="まだ遊べないコース">${img('card_' + D.COURSES[0].id, 'c')}<span class="q">？</span><span class="lab"><b>？</b>${i === n ? `<span>${D.COURSES[i - 1].name}をクリアで開く</span>` : ''}</span></button>`).join('')}</div>`);
  scr.classList.toggle('hard', hard); on('.diff .seg button', e => { const h = e.dataset.h === '1'; if (h === hard) return; set.hard = h; write(K.set, set); courses(); if (h) { FX.flash('#3a0a14', .5, .35); FX.quake(); } });
  $('bk').onclick = title; on('.course:not(.lock)', e => { run = C.newRun(e.dataset.c, (Math.random() * 2 ** 31) | 0, hard); const p = perm(); run.gold += p.gold0 || 0; run.hp = P().maxHp; save(); startBall(); });
}
function startBall(){
  const r = C.rng(C.hash(run.seed, 'start')), pool = ['moon', 'fire', 'ice', 'thunder', 'split', 'bomb', 'poison', 'star', 'rainbow', 'pierce'], cs = []; while (cs.length < 3) cs.push({k: 'ball', b: pool.splice(Math.floor(r() * pool.length), 1)[0], n: 1, r: 0});
  page(`<div class="top"><h1>さいしょの玉をえらぶ</h1><button class="round" id="bk" aria-label="タイトルへ">${img('bt_home')}</button></div><div class="cards">${cs.map(c => card(c)).join('')}</div><div class="scene">${img('sc_event', 'bg')}${img('hero', 'npc l')}</div>`);
  $('bk').onclick = title; on('.card', (e, i) => { if (busy) return; C.apply(run, cs[i], perm()); run.phase = 'map'; save(); pick(e, 0, map); }); deal([0, 0, 0], 60);
}
function card(c, o = {}){ const i = C.cardInfo(run, c), q = D.RAR[c.r]; return `<button class="card ${c.k === 'curse' ? 'curse' : ''}" style="--c:${q.col}" ${o.dis ? 'disabled' : ''}><span class="frame">${img('frame_' + q.k)}<span>${img(i.img)}</span></span><span class="tx"><span class="tg">${q.name}</span><br><span class="nm">${i.name}</span><br><span class="ds">${i.bad ? `<span class="gb good">${i.good}</span><span class="gb bad">${i.bad}</span>` : `${i.tag}<br>${i.desc}`}</span></span>${o.price !== undefined ? `<span class="pr">${o.sold ? 'うりきれ' : img('ic_coin') + o.price}</span>` : ''}</button>`; }
const curses = () => run.curses || [], chips = () => `<button class="stat" data-bag aria-label="もちものを見る"><span class="chip">${img('ic_heart')}${run.hp}/${P().maxHp}</span><span class="chip">${img('ic_coin')}${run.gold}</span>${run.arts.map(a => `<span class="chip" title="${D.ARTS[a].name}">${img(D.ARTS[a].img)}</span>`).join('')}${curses().map(c => `<span class="chip cu">${img('cu_' + c)}</span>`).join('')}${run.hard ? '<span class="chip hd">高難易度</span>' : ''}</button>`;
const fusable = () => run.balls.some((a, i) => run.balls.some((b, j) => i < j && C.canFuse(run, a, b)));
function bag(){ const p = P(), n = [['最大HP', p.maxHp], ['玉の威力', D.pct(p.atk)], ['玉の速さ', D.pct(p.bspd)], ['会心', D.pct(p.crit)], ['小玉', p.small], ['はねる回数', p.bounce], ['移動', D.pct(p.spd / 3.5)], ['ダメージ減', D.pct(p.def)], ['戦闘後の回復', p.regen], ['爆弾', p.bombs]];
  open(`${head('もちもの')}<div class="nums">${n.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}</div><div class="items">${run.arts.map(a => `<div class="item">${img(D.ARTS[a].img)}<div>${D.ARTS[a].name}<small>${D.ARTS[a].desc}${a === 'charm' && run.revived ? '（使用ずみ）' : ''}</small></div></div>`).join('') || '<p class="say">アーティファクトは まだない</p>'}${curses().map(c => `<div class="item cu">${img('cu_' + c)}<div>${D.CURSES[c].name}<small><span class="gb good">${D.CURSES[c].good}</span><span class="gb bad">${D.CURSES[c].bad}</span></small></div></div>`).join('')}</div>`); $('mClose').onclick = close; }
scr.addEventListener('click', e => { if (run && e.target.closest('[data-bag]')) bag(); });
const ballBtn = () => `<button class="btn ${fusable() ? 'gold' : ''}" id="bb">玉・合成${fusable() ? '<small>合成できるよ</small>' : ''}</button>`;

// ---------- マップ ----------
function map(){
  const co = C.course(run.course), can = C.choices(run), H = 96, top = 110, N = C.ROWS, total = top + N * H + 70, x = n => n.type === 'boss' ? 50 : 11 + n.c * 19.5 + (C.hash(run.seed, n.id) % 5 - 2) * .6, y = n => n.type === 'boss' ? top - 20 : top + (N - n.r) * H - 10 + (C.hash(run.seed, n.id, 'y') % 21 - 10), all = run.map.flat(), id = Object.fromEntries(all.map(n => [n.id, n])), cur = run.pos ? id[run.pos] : null, went = [...run.path];
  let reach = new Set(), q = [...can]; while (q.length) { const i = q.pop(); if (!reach.has(i)) { reach.add(i); q.push(...id[i].next); } }
  const lines = all.flatMap(n => n.next.map(i => { const m = id[i], done = went.includes(n.id) && went[went.indexOf(n.id) + 1] === i, go = cur === n && can.includes(i); return `<line x1="${x(n)}%" y1="${y(n)}" x2="${x(m)}%" y2="${y(m)}" stroke="${done ? '#ffd34a' : go ? '#fff8d8' : '#fff3dc'}" stroke-opacity="${done || go ? 1 : reach.has(n.id) ? .8 : .3}" stroke-width="${done || go ? 6 : 4}" stroke-dasharray="${done ? '' : '2 10'}" stroke-linecap="round"/>`; })).join('');
  const isles = []; for (let k = 0, s = 246; k * s < total; k++) isles.push(`<img class="isle" src="assets/map_${co.id}.webp" alt="" style="top:calc(${k} * min(66vw, 370px));${k % 2 ? `transform:scale${co.mirror ? 'Y' : 'X'}(-1)` : ''}">`);
  page(`<div class="maphead"><div class="top"><h1>${co.name.length > 3 ? co.name : co.name + 'のマップ'}</h1>${ballBtn()}<button class="round" id="hm" aria-label="タイトルへ">${img('bt_home')}</button><button class="round" id="se" aria-label="設定">${img('bt_gear')}</button></div>${chips()}</div>
   <div class="mapscroll ${co.id}"><div class="board" style="height:${total}px;overflow:hidden">${isles.join('')}<svg aria-hidden="true">${lines}</svg>${all.map(n => `<button class="nd ${n.type === 'boss' ? 'boss' : ''} ${can.includes(n.id) ? 'can' : 'off'} ${went.includes(n.id) ? 'was' : ''} ${!reach.has(n.id) && !went.includes(n.id) ? 'gone' : ''}" data-n="${n.id}" style="left:${x(n)}%;top:${y(n)}px" aria-label="${D.NODES[n.type]}" ${can.includes(n.id) ? '' : 'disabled'}>${img('node_' + n.type)}</button>`).join('')}${cur ? `<span class="me" style="left:${x(cur)}%;top:${y(cur) + 20}px">${img('hero')}</span>` : ''}</div></div>
   <div class="legend">${Object.entries(D.NODES).map(([k, v]) => `<span>${img('node_' + k)}${v}</span>`).join('')}</div>`, 'mapwrap');
  scr.firstChild.style.setProperty('--mb', co.bg); const sc = scr.querySelector('.mapscroll'), t = y(id[can[0]]); sc.scrollTop = t - sc.clientHeight * .6;
  $('hm').onclick = title; $('se').onclick = settings; $('bb').onclick = () => balls(map); on('.nd.can', e => enter(e.dataset.n));
}
function enter(id){ C.enter(run, id); save(); room(); }
function room(){ const t = C.node(run, run.node).type; ({battle: fight, elite: fight, boss: fight, rest, chest, shop, event})[t](); }

// ---------- 戦闘 ----------
function fight(){
  const n = C.node(run, run.node); $('tray').innerHTML = run.balls.map(b => `<span class="slot">${img(C.ballImg(b))}<em>${b.lv}</em></span>`).join(''); page('<p class="say" style="margin:auto">じゅんびちゅう…</p>');
  Battle.start({run, node: n, P: P(), seed: C.hash(run.seed, run.node, 'arena'), set, onEnd: ended}).catch(e => { Battle.stop(); page(`<p class="say" style="margin:auto">読みこめませんでした。通信をたしかめて、もう一度ためしてください。</p><button class="btn main" id="re">もう一度</button>`); $('re').onclick = fight; console.error(e); });
}
function ended(r){
  Battle.stop(); run.time += r.time; run.kills += r.kills; const end = !r.win || r.boss; if (r.kills) ach('kill', r.kills, end); if (r.bombK) ach('bombk', r.bombK, end);
  if (!r.win) { const s = run; run = null; save(); return over(s, r); }
  run.hp = r.hp; if (r.nodmg) ach('nodmg', 1, end); if (r.big) ach('big', 1, end);
  const n = C.node(run, run.node), p = P();
  if (r.boss) { const o = C.opened(meta), ho = C.hardOpen(meta); ach('w_' + run.course, 1, true); if (run.hard) ach('h_' + run.course, 1, true); const s = run; run = null; save(); return cleared(s, r, C.opened(meta) > o ? D.COURSES[o] : null, C.hardOpen(meta) && !ho); }
  const rr = R('reward'), gold = Math.round((10 + n.r * 1.5 + rr() * 8 + r.coins + (n.type === 'elite' ? 35 : 0)) * p.gold * (run.hard ? D.HARD.gold : 1)), h = p.regen ? C.heal(run, p.regen, perm()) : 0; run.gold += gold;
  run.phase = 'reward'; run.reward = {gold, h, elite: n.type === 'elite', nodmg: r.nodmg, cards: C.cards(run, rr, 3, {luck: p.luck + (run.hard ? D.HARD.luck : 0), min: n.type === 'elite' ? 1 : 0, boost: n.type === 'elite' ? 1 : 0, curse: n.type === 'elite' ? D.HARD.curseElite : D.HARD.curse})}; if (n.type === 'elite') { const a = C.artCard(run, rr, new Set(run.reward.cards.filter(c => c.k === 'art').map(c => c.a))); if (a) run.reward.art = a.a; } save(); reward(true);
}
function reward(show){
  const w = run.reward, lose = w.art && !run.arts.includes(w.art); if (lose) { C.apply(run, {k: 'art', a: w.art, r: 1}, perm()); save(); }
  page(`<div class="plate">${img('ui_clear')}<b>${w.nodmg ? '無傷で勝利！' : '勝利！'}</b></div><div class="row"><span class="chip">${img('ic_coin')}+${w.gold}</span>${w.h ? `<span class="chip">${img('fx_heal')}HP +${w.h}</span>` : ''}${w.art ? `<span class="chip">${img(D.ARTS[w.art].img)}${D.ARTS[w.art].name}　${D.ARTS[w.art].desc}</span>` : ''}</div><p class="say">ひとつ えらぼう</p><div class="cards">${w.cards.map(c => card(c)).join('')}</div><div class="row">${ballBtn()}<button class="btn" id="sk">もらわない<small>+15金</small></button></div>${chips()}`);
  if (show) { scr.firstChild.classList.add('show'); deal(w.cards.map(c => c.r), 260); FX.at(130, () => { const [x, y] = FX.mid(scr.querySelector('.plate')); FX.burst(x, y, {n: 26, v: 420}); FX.ring(x, y, '#ffe27a', 190); }); FX.at(330, () => { const c = scr.querySelector('.chip'); if (c) FX.coins(...FX.mid(c).slice(0, 2), 10); }); }
  on('.card', (e, i) => { if (busy) return; const c = w.cards[i]; C.apply(run, c, perm()); C.leave(run); save(); pick(e, c.r, map); }); $('sk').onclick = () => { if (busy) return; run.gold += 15; C.leave(run); save(); map(); }; $('bb').onclick = () => balls(() => { fixCards(w.cards); reward(); });
}
// 合成で玉の並びが変わったあと、使えなくなった強化カードを入れかえる
function fixCards(cs){ cs.forEach((c, i) => { if ((c.k === 'up' && (!run.balls[c.i] || (run.balls[c.i].c === null && run.balls[c.i].e === null) || c.img !== C.ballImg(run.balls[c.i])))) cs[i] = {k: 'stat', s: 'atk', r: c.r}; }); save(); }

// ---------- 部屋 ----------
const scene = (bg, npc, cls = '') => `<div class="scene">${img(bg, 'bg')}${npc ? img(npc, 'npc ' + cls) : ''}</div>`;
function done(text, pic, how){ if (run.phase === 'node') C.leave(run); save(); page(`${scene(pic ? pic[0] : 'sc_event', pic ? pic[1] : 'hero_cheer', 'l')}<p class="say">${text}</p>${chips()}<div class="row"><button class="btn main" id="nx">マップへ</button></div>`); $('nx').onclick = map; scr.firstChild.classList.add('show'); FX.at(60, () => { const n = scr.querySelector('.npc'), [x, y] = FX.mid(n); if (how === 'heal') { FX.hearts(x, y - 10, 14); FX.ring(x, y, '#ffb0c0', 130); } else if (/hurt/.test(n.src)) { FX.quake(); FX.burst(x, y, {n: 10, c: ['#8a7a6a', '#c8b8a0'], v: 200}); } else { FX.burst(x, y, {n: 26, v: 400}); FX.ring(x, y, '#ffe27a', 150); } }); }
function rest(){
  const p = P(), n = Math.round(p.maxHp * .4), up = run.balls.some(b => b.lv < C.MAXLV);
  page(`<div class="top"><h1>休憩</h1></div>${scene('sc_rest', 'npc_granny')}<p class="say">「あったまって いきなさいな」</p><div class="row grow"><button class="btn main" id="a">休む<small>HP +${n}</small></button><button class="btn gold" id="b" ${up ? '' : 'disabled'}>玉をみがく<small>玉ひとつ Lv+1</small></button></div><div class="row">${ballBtn()}</div>${chips()}`);
  $('a').onclick = () => { const h = C.heal(run, n, perm()); done(`ぐっすり休んだ。HP +${h}`, ['sc_rest', 'hero_heal'], 'heal'); }; $('bb').onclick = () => balls(rest);
  $('b').onclick = () => { open(`${head('どの玉をみがく？')}<div class="balls">${run.balls.map(b => ballTile(b, b.lv >= C.MAXLV)).join('')}</div>`); $('mClose').onclick = close; on('#modal .ball', (e, i) => { const b = run.balls[i]; b.lv++; close(); done(`${C.ballName(b)}が Lv${b.lv} になった！`, ['sc_rest', 'hero_cheer']); }); };
}
function chest(){
  const fresh = !run.st.cs; if (fresh) { const r = R('chest'), u = new Set(), cs = []; for (let i = 0; i < 3; i++) { const c = C.artCard(run, r, u) || {k: 'stat', s: ['atk', 'hp', 'small'][i], r: 2}; cs.push(c); } run.st = {cs, left: run.arts.includes('key') ? 2 : 1}; ach('chest'); save(); }
  const s = run.st; page(`<div class="top"><h1>宝箱</h1></div><div class="scene">${img('sc_event', 'bg')}${img('npc_keeper', 'npc l')}<img src="assets/node_chest.webp" alt="" class="npc box1" style="height:62%;bottom:12%"></div><p class="say">「どれでも ${s.left === 2 ? 'ふたつ' : 'ひとつ'}、開けていいよ」</p><div class="cards">${s.cs.map(c => card(c)).join('')}</div>${chips()}`);
  if (fresh) { const b = scr.querySelector('.box1'); b.classList.add('opening'); FX.at(360, () => { const [x, y] = FX.mid(b); FX.flash('#fff2b8', .6, .4); FX.rays(x, y, '#ffe27a', 320, 1.1); FX.pillar(x, '#ffe27a', 90, .9); FX.burst(x, y, {n: 46, up: 1, v: 620, s: 9}); FX.coins(x, y, 12); }); deal(s.cs.map(c => c.r), 460); }
  on('.card', (e, i) => { if (busy) return; const c = s.cs.splice(i, 1)[0], nm = C.cardInfo(run, c).name; C.apply(run, c, perm()); const more = --s.left > 0; if (more) save(); else { C.leave(run); save(); } pick(e, c.r, () => more ? chest() : done(`${nm}を手に入れた！`)); });
}
function shop(){
  if (!run.st.cs) { const r = R('shop'), cs = C.cards(run, r, 3, {luck: luck() + .3}), u = new Set(cs.filter(c => c.k === 'art').map(c => c.a)), a = C.artCard(run, r, u); if (a) cs[2] = a; run.st = {cs, sold: [], healed: false, sm: false}; save(); }
  const s = run.st, p = P(), hn = Math.round(p.maxHp * .3); page(`<div class="top"><h1>ショップ</h1>${ballBtn()}</div>${scene('sc_shop', 'npc_merchant')}${chips()}<div class="cards">${s.cs.map((c, i) => card(c, {price: C.price(c), sold: s.sold.includes(i), dis: s.sold.includes(i) || run.gold < C.price(c)})).join('')}</div><div class="row grow"><button class="btn" id="h" ${s.healed || run.gold < 35 || run.hp >= p.maxHp ? 'disabled' : ''}>おくすり　35金<small>HP +${hn}</small></button><button class="btn main" id="nx">店を出る</button></div>`);
  on('.card', (e, i) => { const c = s.cs[i]; run.gold -= C.price(c); C.apply(run, c, perm()); s.sold.push(i); save(); { const [x, y] = FX.mid(e.querySelector('.frame')); FX.burst(x, y, {n: 14 + c.r * 10, c: FX.RC[c.r]}); FX.coins(...FX.mid(e.querySelector('.pr')).slice(0, 2), 7); } say(`${C.cardInfo(run, c).name}を買った`); shop(); }); $('h').onclick = () => { run.gold -= 35; s.healed = true; C.heal(run, hn, perm()); save(); FX.hearts(...FX.mid($('h')).slice(0, 2), 10); shop(); }; $('nx').onclick = () => { C.leave(run); save(); map(); }; $('bb').onclick = () => balls(() => { fixCards(s.cs); shop(); });
}
function event(){
  const r = R('event'), ev = D.EVENTS[Math.floor(r() * D.EVENTS.length)], low = ev.ops.map(o => (o.cost && run.gold < o.cost) || (o.hp && run.hp <= o.hp));
  page(`<div class="top"><h1>${ev.name}</h1></div>${scene('sc_event', ev.npc, 'mid')}<p class="say">${ev.text}</p><div class="cards" style="flex-direction:column">${ev.ops.map((o, i) => `<button class="btn" ${low[i] ? 'disabled' : ''}>${o.t}${o.s ? `<small>${o.s}</small>` : ''}</button>`).join('')}</div>${chips()}`);
  on('.cards .btn', (e, i) => { const o = ev.ops[i], pm = perm(); if (o.cost) run.gold -= o.cost; if (o.hp) run.hp -= o.hp; const ball = () => { const c = run.balls.filter(b => b.lv < C.MAXLV); return c.length ? C.pick(r, c) : null; }, art = () => { const a = C.artCard(run, r, new Set()); if (!a) { run.gold += 80; return 'かわりに 80金'; } C.apply(run, a, pm); return `${D.ARTS[a.a].name}（${D.ARTS[a.a].desc}）`; }; let b, t = '';
    switch (o.go){
      case 'leave': C.leave(run); save(); return map();
      case 'gamble': if (r() < .5) { run.gold += 70; t = '大あたり！ 70金もらった'; } else { run.hp = Math.max(1, run.hp - 10); t = 'はずれ… HP -10'; } break;
      case 'draw': { const c = C.cards(run, r, 1, {min: 1, luck: pm.luck || 0})[0], i2 = C.cardInfo(run, c); C.apply(run, c, pm); t = `${D.RAR[c.r].name}「${i2.name}」を引いた！<br>${i2.desc}`; break; }
      case 'tune': b = ball(); if (b) { b.lv++; t = `${C.ballName(b)}が Lv${b.lv} になった！`; } else { run.gold += 40; t = '改造できる玉がない。かわりに 40金もらった'; } break;
      case 'parts': run.stats.small += 2; t = '小玉が 2つ ふえた！'; break;
      case 'swap': { const c = run.balls.filter(x => x.c === null && x.e === null); if (!c.length) { run.gold += 50; t = '鏡は くもったまま。足もとに 50金'; break; } b = C.pick(r, c); const old = C.ballName(b), no = run.balls.filter(x => x.c === null && x.e === null).map(x => x.b); b.b = C.pick(r, D.ELS.filter(x => !no.includes(x))); b.lv = Math.min(C.MAXLV, b.lv + 1); t = `${old}が ${C.ballName(b)} Lv${b.lv} になった！`; break; }
      case 'polish': run.gold += 60; t = 'ぴかぴかになった。60金もらった'; break;
      case 'heal20': t = `近道で ひと息。HP +${C.heal(run, 20, pm)}`; break;
      case 'mapart': run.stats.hp -= 8; run.hp = Math.min(run.hp, C.derive(run, pm).maxHp); t = art() + 'を手に入れた！'; break;
      case 'pray': C.apply(run, {k: 'stat', s: 'hp', r: 0}, pm); t = '体が 軽くなった。最大HP +10'; break;
      case 'offer': t = art() + 'を手に入れた！'; break;
      case 'tea': t = `からだが ぽかぽか。HP +${C.heal(run, C.derive(run, pm).maxHp * .3, pm)}`; break;
      case 'blanket': run.stats.def += .06; t = 'ふかふかの毛布。受けるダメージ -6%'; break;
    } const hl = /HP \+\d/.test(t) && !/最大HP/.test(t); done(t, ['sc_event', /はずれ/.test(t) ? 'hero_hurt' : hl ? 'hero_heal' : 'hero_cheer'], hl ? 'heal' : ''); });
}

// ---------- 玉と合成 ----------
const ballTile = (b, dis, o = {}) => `<button class="ball ${o.sel ? 'sel' : ''}" ${dis ? 'disabled' : ''}><span class="lv">Lv${b.lv}</span>${o.sel ? `<span class="mk">${o.sel}</span>` : ''}${img(C.ballImg(b))}<b>${C.ballName(b)}</b><small>${C.ballDesc(b)}</small></button>`;
function balls(back, sel = []){
  const need = run.arts.includes('scroll') ? 1 : 2, [i, j] = sel, z = j !== undefined ? C.fused(run.balls[i], run.balls[j]) : null;
  open(`${head('玉と合成')}<div class="balls">${run.balls.map((b, k) => ballTile(b, false, {sel: k === i ? '形' : k === j ? '色' : ''})).join('')}${Array.from({length: C.SLOTS - run.balls.length}, () => '<span class="ball none">あき</span>').join('')}</div>
   <div class="mix">${i === undefined ? `<span class="say">Lv${need}以上の玉を 2つ選ぶと合成できる<br><small>1つめが形、2つめが色になる</small></span>` : `${img(C.ballImg(run.balls[i]))}<b>＋</b>${j === undefined ? '<span class="say">もうひとつ選ぶ</span>' : `${img(C.ballImg(run.balls[j]))}<b>→</b><span class="out">${img(C.ballImg(z))}${C.ballName(z)} Lv${z.lv}${z.e !== null ? '<br><b style="font-size:13px;color:#b87a10">レジェンド進化！</b>' : ''}</span>`}`}</div>
   ${z ? `<p class="say" style="font-size:14px">${C.ballDesc(z)}</p><button class="btn main" id="fu">合成する</button>` : ''}`);
  $('mClose').onclick = () => { close(); back(); };
  on('#modal button.ball', (e, k) => { if (sel.includes(k)) return balls(back, sel.filter(x => x !== k)); const b = run.balls[k]; if (!C.canMat(run, b)) return say(b.c || b.e !== null ? 'この玉は もう合成ずみ' : `Lv${need}から合成できる`); balls(back, sel.length === 2 ? [k] : [...sel, k]); });
  if (z) $('fu').onclick = () => { const ma = {...run.balls[i]}, mb = {...run.balls[j]}, q = C.fuse(run, i, j); save(); ach('fuse'); const lg = q.e !== null; open(`${head(lg ? 'レジェンド進化！' : '合成できた！')}<div class="forge ${lg ? 'lg' : ''}"><i></i>${img(C.ballImg(ma), 'm1')}${img(C.ballImg(mb), 'm2')}${img(C.ballImg(q), 'mz')}</div><p class="say"><b style="font-size:22px">${C.ballName(q)} Lv${q.lv}</b><br>${C.ballDesc(q)}</p><button class="btn main" id="ok">OK</button>`); FX.at(300, () => { const f = document.querySelector('.forge'); if (!f) return; const [x, y] = FX.mid(f); if (lg) FX.reveal(f, 3); else { FX.flash('#fff', .6, .3); FX.rays(x, y, '#ffe9a8', 260, .9); FX.burst(x, y, {n: 44, c: [C.ballCol(q), '#fff', '#ffe27a'], v: 520, s: 10}); FX.ring(x, y, C.ballCol(q), 210); } }); $('mClose').onclick = $('ok').onclick = () => { close(); back(); }; };
}

// ---------- おわり ----------
// 結果を順にドンと出す。ボタンは最初から押せる
const slam = (big, label, i) => `<div class="slam" style="--d:${i}ms"><span>${label}</span><b>${big}</b></div>`;
const results = (s, t0) => `<div class="slams">${slam(`${s.path.length + 1}<small>/${C.ROWS + 1}マス</small>`, '到達', t0)}${slam(`${s.kills}<small>人</small>`, '倒した敵', t0 + 170)}${slam(`${Math.floor(s.time / 60)}<small>分</small>${Math.floor(s.time % 60)}<small>秒</small>`, '戦った時間', t0 + 340)}</div>`;
const medals = (s, t0) => { const m = new Map(); (s.got || []).forEach(([k, t]) => m.set(k, t)); return m.size ? `<p class="say gott">手に入れた実績</p><div class="gots">${[...m].map(([k, t], i) => { const a = D.ACH.findIndex(x => x.k === k); return `<div class="gmd" style="--d:${t0 + Math.min(i, 8) * 160}ms">${img('md_' + a)}<b>${'★'.repeat(t)}</b><span>${D.ACH[a].name}</span><small>${D.ACH[a].t(D.ACH[a].per * t)}</small></div>`; }).join('')}</div>` : ''; };
const ballRow = s => `<div class="row">${s.balls.map(b => `<span class="slot">${img(C.ballImg(b))}<em>${b.lv}</em></span>`).join('')}</div>`;
const boom = win => { // それぞれの「ドン」に火花を合わせる
  scr.querySelectorAll('.slam').forEach(e => FX.at(parseInt(e.style.getPropertyValue('--d')) + 130, () => { const [x, y] = FX.mid(e); FX.burst(x, y, {n: 12, v: 300, c: win ? FX.RC[3] : FX.RC[0]}); FX.quake(); })); scr.querySelectorAll('.gmd').forEach(e => FX.at(parseInt(e.style.getPropertyValue('--d')) + 330, () => { const [x, y] = FX.mid(e.firstChild); if (y < innerHeight + 40) { FX.burst(x, y, {n: 18, v: 330}); FX.ring(x, y, '#ffe27a', 90); } })); };
function over(s, r){
  page(`<div class="plate">${img('ui_clear')}<b>ゲームオーバー</b></div>${img('sc_over', 'end lose')}${r.name ? `<p class="say">${s.hard ? '<b class="hdt">高難易度</b>　' : ''}${r.name}に やられた…</p>` : ''}${results(s, 300)}${medals(s, 800)}${ballRow(s)}<p class="say" style="font-size:14px">実績でたまった強さは 次の冒険にも残るよ</p><div class="row ends"><button class="btn main" id="a">もう一度</button><button class="btn" id="b">タイトルへ</button></div>`, 'page show fin');
  $('a').onclick = courses; $('b').onclick = title; boom(false);
}
function cleared(s, r, nw, nh){
  page(`<div class="plate">${img('ui_clear')}<b>${C.course(s.course).name} クリア！</b></div><div class="party"><i class="sun"></i>${img('sc_clear', 'end')}${img('hero_cheer', 'hop')}</div><p class="say">${s.hard ? '<b class="hdt">高難易度</b>　' : ''}${r.name}を 倒した！</p>${nw ? `<div class="unlock"><span class="uc">${img('card_' + nw.id, 'c')}<em class="${nw.name.length > 3 ? 'ln' : ''}">${nw.name}</em><i>？</i>${img('ar_key', 'ukey')}</span><p class="say new">あたらしいコース<br><b>「${nw.name}」${nw.name.length > 3 ? '<br>' : ''}が開いた！</b></p></div>` : ''}${nh ? '<p class="say new nh">全コースで <b>高難易度</b> が選べる！</p>' : ''}${medals(s, nw ? 1350 : 600)}${results(s, 450)}${ballRow(s)}<div class="row ends"><button class="btn main" id="a">つぎのコースへ</button><button class="btn" id="b">タイトルへ</button></div>`, 'page show win fin');
  $('a').onclick = courses; $('b').onclick = title; FX.at(120, () => { FX.flash('#fff6d0', .6, .4); FX.confetti(230, {rain: 2.2}); for (let i = 0; i < 3; i++) FX.pillar(innerWidth * (.2 + i * .3), '#ffe27a', innerWidth * .16, 1, i * .07); }); FX.at(420, () => { const [x, y] = FX.mid(scr.querySelector('.hop')); FX.burst(x, y, {n: 50, v: 560, s: 11}); FX.ring(x, y, '#ffe27a', 220); }); FX.at(1700, () => FX.confetti(90, {rain: 1.4})); boom(true);
  if (nw) FX.at(1150, () => { const [x, y] = FX.mid(scr.querySelector('.uc')); FX.flash('#e8f4ff', .45, .3); FX.rays(x, y, '#ffe9a8', 240, 1); FX.burst(x, y, {n: 44, v: 480, c: ['#ffe27a', '#fff', '#9fdcff'], s: 9}); FX.ring(x, y, '#fff3c8', 170); });
}

// ---------- 実績・設定・あそびかた ----------
function achievements(){
  page(`<div class="top"><h1>実績</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div><p class="say" style="font-size:14px">★が増えるほど ずっと強くなる${set.perm ? '' : '（いまは設定で切っている）'}</p><div class="ach">${D.ACH.map((a, i) => { const t = C.tier(meta, a), n = meta.c[a.k] || 0, nx = a.need[Math.min(t, 2)]; return `<div class="md ${t ? '' : 'no'}">${img('md_' + i)}<b>${a.name}</b><span class="st">${'★'.repeat(t)}<i>${'★'.repeat(3 - t)}</i></span><span>${a.cond}　${Math.min(n, nx)}/${nx}</span><span class="meter"><i style="width:${Math.min(100, n / nx * 100)}%"></i></span><span class="bn">${a.t(a.per * Math.max(1, t))}</span></div>`; }).join('')}</div>`); $('bk').onclick = title;
}
function settings(){
  const sw = (k, t, s) => `<div class="set"><div>${t}<small>${s}</small></div><button class="sw2" role="switch" data-k="${k}" aria-checked="${set[k]}" aria-label="${t}"></button></div>`;
  open(`${head('設定')}<div class="set"><div>発射<small>${set.auto ? 'かってに撃ち続ける。タップでねらいを変える' : 'タップするたびに、その方向へ撃つ'}</small></div><div class="seg"><button data-a="1" aria-pressed="${set.auto}">自動</button><button data-a="0" aria-pressed="${!set.auto}">手動</button></div></div>${sw('perm', '永続強化', '実績の強さを使う')}${sw('shake', '画面のゆれ', '爆発や被弾でゆれる')}${sw('soft', '演出をひかえめに', '光・粒子・ゆれ・スローを減らす')}${run && !Battle.active ? '<button class="btn" id="qt">この冒険をあきらめる</button>' : ''}`);
  const inB = Battle.active; $('mClose').onclick = () => { close(); if (inB) pause(); }; on('.seg button', e => { set.auto = e.dataset.a === '1'; write(K.set, set); settings(); });
  on('.sw2', e => { set[e.dataset.k] = !set[e.dataset.k]; write(K.set, set); FX.soft = !!set.soft; if (run && !inB) { run.hp = Math.min(run.hp, P().maxHp); save(); if (run.phase === 'map' && scr.querySelector('.mapwrap')) map(); } settings(); }); if ($('qt')) $('qt').onclick = () => confirmBox('いまの冒険を終わりにしますか？', 'あきらめる', () => { run = null; save(); title(); });
}
function tutorial(then){
  const T = [['tu_move', 'ドラッグで うごく', 'パソコンは WASD'], ['tu_fire', 'タップした方へ 玉を撃つ', '玉は壁や敵ではねて、手もとに戻る。パソコンはマウス'], ['tu_fuse', '玉と玉を 合成', 'Lv2以上の玉 2つで、新しい玉になる'], ['tu_map', '道をえらんで ボスをめざす', 'とちゅうでやめても、そのマスから再開できる']]; let i = 0;
  const show = () => { open(`${head('あそびかた')}<img class="tut" src="assets/${T[i][0]}.webp" alt=""><p class="say"><b>${T[i][1]}</b><br><small>${T[i][2]}</small></p><div class="dots">${T.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><button class="btn main" id="nx">${i < 3 ? 'つぎへ' : 'OK'}</button>`); const end = () => { close(); meta.tut = true; saveMeta(); if (then) then(); }; $('mClose').onclick = end; $('nx').onclick = () => { if (++i < 4) show(); else end(); }; }; show();
}
function pause(){ if (!Battle.active) return; Battle.paused = true; open(`${head('ひとやすみ')}<button class="btn main" id="a">つづける</button><button class="btn" id="b">設定</button><button class="btn" id="c">マップにもどる<small>このマスの最初からやりなおせる</small></button>`); $('mClose').onclick = $('a').onclick = () => { close(); Battle.paused = false; }; $('b').onclick = settings; $('c').onclick = () => { close(); Battle.stop(); run = read(K.run, run); map(); }; }
$('btnPause').onclick = pause; title();
return {pause, title, map, get run(){ return run; }, set run(v){ run = v; save(); }, get meta(){ return meta; }, get set(){ return set; }, perm, enter, resume};
})();
if (/[?&]debug/.test(location.search)) window.__g = {UI, Battle, C, D};
