'use strict';
// 画面（タイトル・マップ・報酬・お店など）と保存
const UI = (() => {
const $ = id => document.getElementById(id), scr = $('screen'), modal = $('modal'), url = n => `assets/${n}.webp`, img = (n, c = '') => `<img src="assets/${n}.webp" alt=""${c ? ` class="${c}"` : ''}>`;
// 電波が弱くて絵が届かなかったときは、間をあけて取り直す（1・2・4・8秒後と、通信がもどったとき）
const again = im => { if (!im.isConnected) return; const s = im.getAttribute('src').split('?')[0]; im.dataset.r = +(im.dataset.r || 0) + 1; im.src = `${s}?r=${im.dataset.r}`; };
document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG' || !/^assets\//.test(im.getAttribute('src') || '')) return; im.dataset.bad = 1; const n = +(im.dataset.r || 0); if (n < 4) setTimeout(() => again(im), 1000 * 2 ** n); }, true);
document.addEventListener('load', e => { if (e.target.tagName === 'IMG') delete e.target.dataset.bad; }, true);
addEventListener('online', () => document.querySelectorAll('img[data-bad]').forEach(im => { im.dataset.r = 0; again(im); }));
// つぎの画面で使う絵を、先に1枚ずつ取っておく
const ahead = async () => { for (const n of ['bt_back', 'bt_home', 'bt_gear', 'bt_close', ...D.COURSES.slice(0, Math.max(1, C.opened(meta))).map(c => 'card_' + c.id), ...Object.keys(D.NODES).map(k => 'node_' + k)]) await new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = url(n); }); };
addEventListener('load', () => setTimeout(ahead, 600));
// ?dev=1 で開いたときだけ開発者モード。保存場所を丸ごと分けるので、ふつうのセーブには触らない
const DEV = /[?&]dev=1(&|$)/.test(location.search), KP = DEV ? 'mahoudama.dev.' : 'mahoudama.', K = {run: KP + 'run', meta: KP + 'meta', set: KP + 'set', dev: 'mahoudama.dev.opt'};
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let run = read(K.run, null), meta = Object.assign(DEV ? {c: Object.fromEntries(D.COURSES.map(c => ['w_' + c.id, 1])), tut: true} : {c: {}, tut: false}, read(K.meta, {})), set = Object.assign({auto: true, perm: true, hard: false, shake: true, sound: true, music: true, mvol: .6, soft: matchMedia('(prefers-reduced-motion:reduce)').matches}, read(K.set, {}));
if (run && run.v !== 1) run = null;
const dev = Object.assign({god: true, pow: false, rar: -1, el: -1, bo: -1, dex: true, co: 'mirror', hard: false}, DEV ? read(K.dev, {}) : {god: false, dex: false}), saveDev = () => write(K.dev, dev);
const save = () => { write(K.run, run); if (run) seen([...run.balls.map(C.dexKey), ...run.arts.map(a => 'art_' + a), ...(run.curses || []).map(c => 'cu_' + c), ...(run.bomb ? ['bo_' + run.bomb] : [])]); }, saveMeta = () => write(K.meta, meta), perm = () => C.permanent(meta, set.perm), P = () => C.derive(run, perm());
const luck = () => P().luck, R = salt => C.rng(C.hash(run.seed, run.node, salt));
// 図鑑に載ったもの（z）と、まだ図鑑で見ていないもの（zn）。meta と一緒に保存される
// BGMと効果音は、ゲームの中で一度鳴ったら図鑑で聴ける（開発者モードは全部）
const heard = k => { meta.snd = meta.snd || {}; if (!meta.snd[k]) { meta.snd[k] = 1; saveMeta(); } }, canHear = k => DEV || !!(meta.snd || {})[k];
SFX.heard = k => heard('se_' + k); MUS.heard = k => heard('bgm_' + k);
function seen(keys){ meta.z = meta.z || {}; meta.zn = meta.zn || []; let n = 0; for (const k of keys) if (!meta.z[k]) { meta.z[k] = 1; meta.zn.push(k); n++; } if (n) saveMeta(); }
for (const c of D.COURSES) if (!DEV && meta.c['w_' + c.id]) seen([`en_${c.id}_shot`, `en_${c.id}_rush`]); // 図鑑ができる前にクリアしたコースの敵は、会ったことにする
if (run) seen([...run.balls.map(C.dexKey), ...run.arts.map(a => 'art_' + a), ...(run.curses || []).map(c => 'cu_' + c), ...(run.bomb ? ['bo_' + run.bomb] : [])]);
SFX.on = set.sound !== false; MUS.on = set.music !== false; MUS.vol(set.mvol ?? .6);
let busy = false; FX.soft = !!set.soft;
function page(html, cls = 'page'){ FX.stop(); busy = false; scr.classList.remove('busy', 'hard'); scr.innerHTML = `<div class="${cls}">${html}</div>`; scr.scrollTop = 0; }
function on(sel, f, root = document){ root.querySelectorAll(sel).forEach((e, i) => e.addEventListener('click', () => f(e, i))); }
function open(html){ modal.innerHTML = `<div class="box">${html}</div>`; modal.hidden = false; } function close(){ modal.hidden = true; modal.innerHTML = ''; }
const head = (t, id = 'mClose') => `<div class="top"><h1>${t}</h1><button class="round" id="${id}" aria-label="閉じる">${img('bt_close')}</button></div>`;
function say(t){ const d = document.createElement('div'); d.className = 'say1'; d.textContent = t; $('toasts').append(d); setTimeout(() => d.remove(), 2000); }
// 実績。got に残しておき、クリア・ゲームオーバー画面でまとめて見せる（quiet のときは上からの知らせは出さない）
function ach(k, n = 1, quiet){ const r = C.count(meta, k, n); saveMeta(); if (!r) return; if (run) (run.got = run.got || []).push([k, r.tier]); if (!quiet) toast(r); }
function toast(r){ SFX.play('ach'); const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `${img('ui_ach')}${img('md_' + D.ACH.indexOf(r.a), 'tm')}<div><b>${r.a.name} ${'★'.repeat(r.tier)}</b>${r.a.t(r.a.per * r.tier)}</div>`; toastQ.push(d); if (toastQ.length === 1) nextToast(); }
const toastQ = []; function nextToast(){ const d = toastQ[0]; if (!d) return; $('toasts').append(d); setTimeout(() => { if (d.isConnected) FX.burst(innerWidth / 2 - 90, 62, {n: 14, v: 260}); }, 260); setTimeout(() => { d.remove(); toastQ.shift(); nextToast(); }, 2200); } // 1枚ずつ順に出す
// カードを選んだ: 中身はもう保存ずみ。弾けて、行き先へ吸い込まれてから次へ（約0.45秒）
function pick(el, r, go){
  if (set.instant) return go(); if (busy) return; busy = true; FX.stop(); scr.classList.add('busy'); const [x, y] = FX.mid(el), to = $('bb') || scr.querySelector('[data-bag]'), [tx, ty] = to ? FX.mid(to) : [innerWidth / 2, innerHeight + 60];
  el.style.setProperty('--tx', tx - x + 'px'); el.style.setProperty('--ty', Math.max(-y - 40, Math.min(innerHeight + 40 - y, ty - y)) + 'px'); el.classList.add('took'); el.parentNode.querySelectorAll('.card').forEach(c => c !== el && c.classList.add('lost')); FX.burst(x, y, {n: 16 + r * 14, c: FX.RC[r], v: 360 + r * 90}); FX.ring(x, y, FX.RC[r][0], 150 + r * 40); if (r > 1) FX.flash(r === 4 ? '#1a2408' : r > 2 ? '#fff0b0' : '#e0b8ff', r > 2 ? .5 : .25, .25);
  setTimeout(() => { FX.burst(Math.max(20, Math.min(innerWidth - 20, tx)), Math.max(20, Math.min(innerHeight - 20, ty)), {n: 10, c: FX.RC[r], v: 220, s: 6}); go(); }, FX.soft ? 240 : 450);
}
// カードを順に登場させる
const deal = (rs, from = 120) => { scr.querySelectorAll('.cards .card').forEach((e, i) => { const t = from + i * 130; e.classList.add('in', 'r' + rs[i]); e.style.setProperty('--d', t + 'ms'); FX.at(t + 190, () => { FX.reveal(e.querySelector('.frame') || e, rs[i]); SFX.play('reveal', {n: i + rs[i]}); }); }); };
addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled) { if (b.classList.contains('card')) SFX.play('pick', {n: +((b.className.match(/\br(\d)\b/) || [])[1] || 0)}); else if (!b.closest('#cv')) SFX.play('click'); b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing'); } });

// ---------- タイトル ----------
function title(){ MUS.play('title');
  page(`<div class="art"><div class="sky"><h1 class="logo">まほう玉<br>ローグ<small>${D.SUB}</small></h1></div><picture class="kv"><source media="(orientation:portrait)" srcset="${url('keyvisual_tall')}">${img('keyvisual')}</picture></div><div class="menu"><div class="go">
    ${run ? `<button class="btn main" id="go">つづきから<small>${C.course(run.course).name}${run.hard ? '（高難易度）' : ''}　${run.path.length}マス目　HP ${run.hp}</small></button><button class="btn" id="nw">あたらしくはじめる</button>` : `<button class="btn main" id="nw">はじめる</button>`}</div>
    <div class="row"><button class="btn" id="zu">図鑑${(meta.zn || []).length ? '<i class="dot"></i>' : ''}</button><button class="btn" id="ac">実績</button><button class="btn" id="se">設定</button><button class="btn" id="tu">遊び方</button></div><p class="ver">v${D.VERSION}${DEV ? '　開発者モード（セーブは別）' : ''}</p></div>`, 'title');
  if (run) $('go').onclick = resume; $('nw').onclick = () => { if (run) confirmBox('いまの冒険は消えます。新しくはじめますか？', 'はじめる', courses); else if (!meta.tut) tutorial(courses); else courses(); };
  $('zu').onclick = () => dex(0); $('ac').onclick = achievements; $('se').onclick = settings; $('tu').onclick = () => tutorial();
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
/* 薬の色: もとの赤い小びんの絵の色を回して作る */
const potF = col => { const n = parseInt(col.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < .12) return 'grayscale(1) brightness(1.55)'; let h = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn); h = (h * 60 + 360) % 360; return `hue-rotate(${Math.round(h - 4)}deg) saturate(1.2)`; };
const pimg = (i, cls) => i.col && i.img === 'ic_potion' ? `<img src="assets/ic_potion.webp" alt="" ${cls ? `class="${cls}"` : ''} style="filter:${potF(i.col)}">` : img(i.img, cls);
const itImg = it => pimg({img: C.itemImg(it), col: C.itemCol(run, it)});
/* マップで使うアイテム。使えないときは null を返し、なくならない */
function useMap(it){ const r = R('item' + (run.itemN = (run.itemN || 0) + 1)), pm = perm(), up = n => { const c = run.balls.filter(b => b.lv < C.MAXLV); if (!c.length) return null; const b = C.pick(r, c); b.lv = Math.min(C.MAXLV, b.lv + n); return b; };
  switch (it.p) {
    case 'loupe': { const n = run.items.filter(C.isPot).flatMap(q => C.identify(run, q)); return n.length ? '薬の正体が分かった：' + n.map(k => D.POTIONS[k].name).join('、') : (say('鑑定する薬がない'), null); }
    case 'cat': run.sale = .5; return '次のショップが半額になる';
    case 'ckey': { const a = C.artCard(run, r, new Set()); if (!a) { run.gold += 80; return '中は空っぽ…。80金'; } C.apply(run, a, pm); seen(['art_' + a.a]); return D.ARTS[a.a].name + 'を手に入れた！'; }
    case 'amulet': run.guard1 = true; return '次の戦闘だけ、受けるダメージが半分';
    case 'whet2': { const b = up(1); return b ? `${C.ballName(b)}が Lv${b.lv} になった` : (say('みがける玉がない'), null); }
    case 'morph': { const c = run.balls.filter(x => x.c === null && x.e === null); if (!c.length) return (say('変えられる基本の玉がない'), null); const b = C.pick(r, c), old = C.ballName(b), no = run.balls.map(x => x.b); const nx = D.ELS.filter(x => !no.includes(x)); if (!nx.length) return (say('変える先の玉がない'), null); b.b = C.pick(r, nx); return `${old}が ${C.ballName(b)}に変わった`; }
    case 'reroll': run.reroll = (run.reroll || 0) + 1; return '次の報酬で、カードを1回引き直せる';
    case 'goldbag': run.gold += 50; return '50金になった';
    case 'oldmap': run.chestPlus = (run.chestPlus || 0) + 1; return '次の宝箱の中身が、ひとつ増える';
    case 'candle': { if (!(run.curses || []).length) return (say('消すカースがない'), null); const cu = C.pick(r, run.curses); run.curses = run.curses.filter(k => k !== cu); return `「${D.CURSES[cu].name}」が消えた`; }
    case 'fruit': run.stats.hp += 8; run.hp += 8; return '最大HP +8';
    case 'fusec': run.fuseUp = (run.fuseUp || 0) + 1; return '次の合成で、できた玉が Lv+1';
    case 'eyejar': { const c = Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k)); if (!c.length) return (say('もう受けられるカースがない'), null); const cu = C.pick(r, c); C.apply(run, {k: 'curse', c: cu, r: 4}, pm); seen(['cu_' + cu]); const card = C.cards(run, r, 1, {force: 3})[0]; C.apply(run, card, pm); return `「${D.CURSES[cu].name}」を受けた。${C.cardInfo(run, card).name}を手に入れた`; }
    case 'bloodink': { if (C.derive(run, pm).maxHp <= 30) return (say('これ以上は血が足りない'), null); const b = up(2); if (!b) return (say('強くできる玉がない'), null); run.stats.hp -= 10; run.hp = Math.min(run.hp, C.derive(run, pm).maxHp); return `${C.ballName(b)}が Lv${b.lv} になった。最大HP -10`; }
  } return null; }
function card(c, o = {}){ const i = C.cardInfo(run, c), q = D.RAR[c.r]; return `<button class="card ${c.k === 'curse' ? 'curse' : ''}" style="--c:${q.col}" ${o.dis ? 'disabled' : ''}><span class="frame">${img('frame_' + q.k)}<span>${pimg(i)}</span></span><span class="tx"><span class="tg">${q.name}</span><br><span class="nm">${i.name}</span><br><span class="ds">${i.bad ? `<span class="gb good">${i.good}</span><span class="gb bad">${i.bad}</span>` : `${i.tag}<br>${i.desc}`}</span></span>${o.price !== undefined ? `<span class="pr">${o.sold ? 'うりきれ' : img('ic_coin') + o.price}</span>` : ''}</button>`; }
const curses = () => run.curses || [], chips = () => `<button class="stat" data-bag aria-label="もちものを見る"><span class="chip">${img('ic_heart')}${run.hp}/${P().maxHp}</span><span class="chip">${img('ic_coin')}${run.gold}</span>${run.arts.map(a => `<span class="chip" title="${D.ARTS[a].name}">${img(D.ARTS[a].img)}</span>`).join('')}${curses().map(c => `<span class="chip cu">${img('cu_' + c)}</span>`).join('')}${(run.items || []).map(it => `<span class="chip">${itImg(it)}</span>`).join('')}${run.hard ? '<span class="chip hd">高難易度</span>' : ''}</button>`;
const fusable = () => run.balls.some((a, i) => run.balls.some((b, j) => i < j && C.canFuse(run, a, b)));
function bag(){ const p = P(), n = [['最大HP', p.maxHp], ['玉の威力', D.pct(p.atk)], ['玉の速さ', D.pct(p.bspd)], ['会心', D.pct(p.crit)], ['小玉', p.small], ['はねる回数', p.bounce], ['移動', D.pct(p.spd / 3.5)], ['ダメージ減', D.pct(p.def)], ['戦闘後の回復', p.regen], ['爆弾', p.bombs]];
  open(`${head('もちもの')}<div class="nums">${n.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}</div><div class="items">${run.arts.map(a => `<div class="item">${img(D.ARTS[a].img)}<div>${D.ARTS[a].name}<small>${D.ARTS[a].desc}${a === 'charm' && run.revived ? '（使用ずみ）' : ''}</small></div></div>`).join('') || '<p class="say">アーティファクトは まだない</p>'}${curses().map(c => `<div class="item cu">${img('cu_' + c)}<div>${D.CURSES[c].name}<small><span class="gb good">${D.CURSES[c].good}</span><span class="gb bad">${D.CURSES[c].bad}</span></small></div></div>`).join('')}</div>${items()}`); $('mClose').onclick = close; itemOn(); }
/* アイテム: もちもので見る・使う（マップで使うもの）・捨てる・壺でまぜる。戦闘のものは戦闘の中の右下から */
let mixSel = null;
const items = () => { const l = run.items || [], pot = l.some(x => x.p === 'pot'); return `<h3 class="ih">アイテム ${l.length} / ${D.ITEM_MAX}<small>薬と戦闘の道具は、戦闘の中で右下から使う</small></h3><div class="items">${l.map((it, k) => `<div class="item ${mixSel === k ? 'sel' : ''}">${itImg(it)}<div>${C.itemName(run, it)}<small>${C.itemDesc(run, it)}</small><span class="row">${D.ITEMS[it.p] && D.ITEMS[it.p].kind === 'map' && it.p !== 'pot' ? `<button class="btn mini main" data-use="${k}">使う</button>` : ''}${pot && C.isPot(it) && it.p !== 'mix' ? `<button class="btn mini" data-mix="${k}">${mixSel === null ? '壺に入れる' : mixSel === k ? 'やめる' : 'これとまぜる'}</button>` : ''}<button class="btn mini" data-drop="${k}">捨てる</button></span></div></div>`).join('') || '<p class="say">アイテムは まだない</p>'}</div>`; };
function itemOn(){ document.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { const k = +b.dataset.use, it = run.items[k], t = useMap(it); if (t === null) return; run.items.splice(k, 1); seen(['it_' + it.p]); save(); SFX.play('item'); bag(); say(t); }); document.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => { run.items.splice(+b.dataset.drop, 1); mixSel = null; save(); bag(); }); document.querySelectorAll('[data-mix]').forEach(b => b.onclick = () => { const k = +b.dataset.mix; if (mixSel === null) mixSel = k; else if (mixSel === k) mixSel = null; else { const z = C.mix(run, mixSel, k); mixSel = null; if (z) { SFX.play('fuse'); save(); seen(['it_pot']); say(`${C.itemName(run, z)}ができた！`); } } bag(); }); }
scr.addEventListener('click', e => { if (run && e.target.closest('[data-bag]')) bag(); });
const ballBtn = () => `<button class="btn ${fusable() ? 'gold' : ''}" id="bb">玉・合成${fusable() ? '<small>合成できるよ</small>' : ''}</button>`;

// ---------- マップ ----------
function map(){ MUS.play('map');
  const co = C.course(run.course), can = C.choices(run), H = 96, top = 110, N = C.ROWS, total = top + N * H + 70, x = n => n.type === 'boss' ? 50 : 11 + n.c * 19.5 + (C.hash(run.seed, n.id) % 5 - 2) * .6, y = n => n.type === 'boss' ? top - 20 : top + (N - n.r) * H - 10 + (C.hash(run.seed, n.id, 'y') % 21 - 10), all = run.map.flat(), id = Object.fromEntries(all.map(n => [n.id, n])), cur = run.pos ? id[run.pos] : null, went = [...run.path];
  let reach = new Set(), q = [...can]; while (q.length) { const i = q.pop(); if (!reach.has(i)) { reach.add(i); q.push(...id[i].next); } }
  const lines = all.flatMap(n => n.next.map(i => { const m = id[i], done = went.includes(n.id) && went[went.indexOf(n.id) + 1] === i, go = cur === n && can.includes(i); return `<line x1="${x(n)}%" y1="${y(n)}" x2="${x(m)}%" y2="${y(m)}" stroke="${co.mirror ? done ? '#f0a020' : go ? '#2a4a9a' : '#4a6aa8' : done ? '#ffd34a' : go ? '#fff8d8' : '#fff3dc'}" stroke-opacity="${done || go ? 1 : reach.has(n.id) ? .8 : .3}" stroke-width="${done || go ? 6 : 4}" stroke-dasharray="${done ? '' : '2 10'}" stroke-linecap="round"/>`; })).join('');
  const isles = []; for (let k = 0, s = 246; k * s < total; k++) isles.push(`<img class="isle" src="assets/map_${co.id}.webp" alt="" style="top:calc(${k} * min(66vw, 370px));${k % 2 ? `transform:scale${co.mirror ? 'Y' : 'X'}(-1)` : ''}">`);
  page(`<div class="maphead"><div class="top"><h1>${co.name.length > 3 ? co.name : co.name + 'のマップ'}<small class="ly">${D.LAYERS[(run.layer || 1) - 1].name}</small></h1>${ballBtn()}<button class="round" id="hm" aria-label="タイトルへ">${img('bt_home')}</button><button class="round" id="se" aria-label="設定">${img('bt_gear')}</button></div>${chips()}</div>
   <div class="mapscroll ${co.id} L${run.layer || 1}"><div class="board" style="height:${total}px;overflow:hidden">${isles.join('')}${(run.layer || 1) > 1 ? '<i class="dk"></i>' : ''}<svg aria-hidden="true">${lines}</svg>${all.map(n => `<button class="nd ${n.type === 'boss' ? 'boss' : ''} ${can.includes(n.id) ? 'can' : 'off'} ${went.includes(n.id) ? 'was' : ''} ${!reach.has(n.id) && !went.includes(n.id) ? 'gone' : ''}" data-n="${n.id}" style="left:${x(n)}%;top:${y(n)}px" aria-label="${D.NODES[n.type]}" ${can.includes(n.id) ? '' : 'disabled'}><i>${D.NODES[n.type]}</i>${img('node_' + n.type)}</button>`).join('')}${cur ? `<span class="me" style="left:${x(cur)}%;top:${y(cur) + 20}px">${img('hero')}</span>` : ''}</div></div>
   <div class="legend">${Object.entries(D.NODES).map(([k, v]) => `<span>${img('node_' + k)}${v}</span>`).join('')}</div>`, 'mapwrap');
  scr.firstChild.style.setProperty('--mb', co.bg); const sc = scr.querySelector('.mapscroll'), t = y(id[can[0]]); sc.scrollTop = t - sc.clientHeight * .6;
  $('hm').onclick = title; $('se').onclick = settings; $('bb').onclick = () => balls(map); on('.nd.can', e => enter(e.dataset.n));
}
function enter(id){ C.enter(run, id); save(); room(); }
function room(){ const t = C.node(run, run.node).type; ({battle: fight, elite: fight, boss: fight, rest, chest, shop, event})[t](); }

// ---------- 戦闘 ----------
function fight(){
  const n = C.node(run, run.node); $('tray').innerHTML = run.balls.map(b => `<span class="slot">${img(C.ballImg(b))}${dots(b)}<em>${b.lv}</em></span>`).join(''); $('tray').style.setProperty('--n', Math.max(6, run.balls.length)); page('<p class="say" style="margin:auto">じゅんびちゅう…</p>');
  if (n.type === 'boss' && run.arts.includes('neck')) run.hp = P().maxHp; /* ボスの首飾り */
  const p = P(); if (DEV && dev.pow) { p.atk *= 10; p.bpow *= 10; }
  music(); Battle.start({run, node: n, P: p, big: !DEV ? -1 : n.type === 'elite' ? dev.el : n.type === 'boss' ? dev.bo : -1, onSeen: k => seen([k]), seed: (run.layer || 1) > 1 ? C.hash(run.seed, run.node, 'arena', run.layer) : C.hash(run.seed, run.node, 'arena'), set, onEnd: ended}).then(() => { if (DEV && Battle.B) Battle.B.god = dev.god; }).catch(e => { Battle.stop(); page(`<p class="say" style="margin:auto">読みこめませんでした。通信をたしかめて、もう一度ためしてください。</p><button class="btn main" id="re">もう一度</button>`); $('re').onclick = fight; console.error(e); });
}
const music = () => { if (!run) return; const n = C.node(run, run.node); MUS.heat(0); MUS.play(n && n.type === 'elite' ? 'elite' : (n && n.type === 'boss' ? 'boss_' : 'battle_') + run.course); }; // 戦闘はコースの曲、エリートはハウス、ボスはボスの曲
function ended(r){
  Battle.stop(); if (r.win) MUS.play('map'); run.time += r.time; run.kills += r.kills; run.combo = Math.max(run.combo || 0, r.combo || 0); const end = !r.win || r.boss; if (r.kills) ach('kill', r.kills, end); if (r.bombK) ach('bombk', r.bombK, end);
  if (!r.win) { const s = run; run = null; save(); return over(s, r); }
  run.hp = r.hp; if (r.nodmg) ach('nodmg', 1, end); if (r.big) ach('big', 1, end);
  const n = C.node(run, run.node), p = P();
  if (r.boss && (run.layer || 1) < D.LAYERS.length) { const rr = R('boss'), gold = Math.round((60 + r.coins) * p.gold * (run.hard ? D.HARD.gold : 1)); run.gold += gold; run.phase = 'reward'; run.reward = {gold, h: 0, boss: true, nodmg: r.nodmg, cards: C.cards(run, rr, 3, {luck: p.luck + .5, min: 1, boost: 1, curse: D.HARD.curseElite, force: DEV ? dev.rar : -1})}; const a = C.artCard(run, rr, new Set()); if (a) run.reward.art = a.a; save(); return reward(true); } // 層のボス: いい報酬をもらって次の層へ
  if (r.boss) { const o = C.opened(meta), ho = C.hardOpen(meta); ach('w_' + run.course, 1, true); if (run.hard) ach('h_' + run.course, 1, true); const s = run; run = null; save(); return cleared(s, r, C.opened(meta) > o ? D.COURSES[o] : null, C.hardOpen(meta) && !ho); }
  const rr = R('reward'), gold = Math.round((10 + n.r * 1.5 + rr() * 8 + r.coins + (n.type === 'elite' ? 35 : 0)) * p.gold * (run.hard ? D.HARD.gold : 1)) + (run.arts.includes('tree') ? 8 : 0) /* 金のなる木 */, h = p.regen ? C.heal(run, p.regen, perm()) : 0; run.gold += gold; let egg = null; if (run.arts.includes('egg') && (run.eggN = (run.eggN || 0) + 1) % 3 === 0) { const c = run.balls.filter(b => b.lv < C.MAXLV); if (c.length) { egg = C.pick(R('egg'), c); egg.lv++; } } /* ふしぎな卵 */
  run.phase = 'reward'; run.reward = {gold, h, elite: n.type === 'elite', nodmg: r.nodmg, cards: C.cards(run, rr, 3, {luck: p.luck + (run.hard ? D.HARD.luck : 0), min: n.type === 'elite' ? 1 : 0, boost: n.type === 'elite' ? 1 : 0, curse: n.type === 'elite' ? D.HARD.curseElite : D.HARD.curse, force: DEV ? dev.rar : -1}), egg: egg ? `${C.ballName(egg)} Lv${egg.lv}` : null}; if (n.type === 'elite') { const a = C.artCard(run, rr, new Set(run.reward.cards.filter(c => c.k === 'art').map(c => c.a))); if (a) run.reward.art = a.a; if (run.arts.includes('hmark') && !run.reward.cards.some(c => c.k === 'art')) { const b = C.artCard(run, rr, new Set([run.reward.art])); if (b) run.reward.cards[2] = b; } /* 狩人の印 */ } save(); reward(true);
}
function reward(show){
  const w = run.reward, lose = w.art && !run.arts.includes(w.art); if (lose) { C.apply(run, {k: 'art', a: w.art, r: 1}, perm()); save(); }
  page(`<div class="plate">${img('ui_clear')}<b>${w.boss ? 'ボス撃破！' : w.nodmg ? '無傷で勝利！' : '勝利！'}</b></div><div class="row"><span class="chip">${img('ic_coin')}+${w.gold}</span>${w.h ? `<span class="chip">${img('fx_heal')}HP +${w.h}</span>` : ''}${w.art ? `<span class="chip">${img(D.ARTS[w.art].img)}${D.ARTS[w.art].name}　${D.ARTS[w.art].desc}</span>` : ''}${w.egg ? `<span class="chip">${img('node_chest')}卵から… ${w.egg}</span>` : ''}</div><p class="say">ひとつ えらぼう</p><div class="cards">${w.cards.map(c => card(c)).join('')}</div><div class="row">${ballBtn()}${run.reroll ? `<button class="btn" id="rr">引き直す<small>のこり${run.reroll}回</small></button>` : ''}<button class="btn" id="sk">もらわない<small>+15金</small></button></div>${chips()}`);
  if ($('rr')) $('rr').onclick = () => { if (busy) return; run.reroll--; w.cards = C.cards(run, R('reroll' + run.reroll + (run.itemN || 0)), 3, {luck: P().luck}); save(); reward(); }; /* 引き直しの札 */
  if (show) { scr.firstChild.classList.add('show'); deal(w.cards.map(c => c.r), 260); FX.at(130, () => { const [x, y] = FX.mid(scr.querySelector('.plate')); FX.burst(x, y, {n: 26, v: 420}); FX.ring(x, y, '#ffe27a', 190); }); FX.at(330, () => { const c = scr.querySelector('.chip'); if (c) FX.coins(...FX.mid(c).slice(0, 2), 10); }); }
  on('.card', (e, i) => { if (busy) return; const c = w.cards[i], nx = w.boss ? deeper : map; C.apply(run, c, perm()); C.leave(run); save(); pick(e, c.r, nx); }); $('sk').onclick = () => { if (busy) return; const nx = w.boss ? deeper : map; run.gold += 15; C.leave(run); save(); nx(); }; $('bb').onclick = () => balls(() => { fixCards(w.cards); reward(); });
}
// 層のボスを倒したあと: 減ったHPの75%を回復して、ひとつ深い層へ
function deeper(){
  const p = P(), h = C.heal(run, Math.round((p.maxHp - run.hp) * .75), perm()); C.nextLayer(run); save(); const L = D.LAYERS[run.layer - 1], co = C.course(run.course);
  page(`<div class="deep L${run.layer} ${co.id}"><p class="dn">${co.name}</p><h1>${L.name}</h1><p class="say">さらに 深くへ……<br><small>HP +${h}　敵が強く、種類も増える</small></p><button class="btn main" id="nx">進む</button></div>`); SFX.play(co.mirror ? 'jackpot' : 'boss');
  FX.at(80, () => FX.flash(co.mirror ? '#fff6d8' : co.id === 'space' ? '#3a0a5a' : run.layer > 2 ? '#3a0008' : '#24002a', .7, .6)); $('nx').onclick = map;
}
// 合成で玉の並びが変わったあと、使えなくなった強化カードを入れかえる
function fixCards(cs){ cs.forEach((c, i) => { if ((c.k === 'up' && (!run.balls[c.i] || (run.balls[c.i].c === null && run.balls[c.i].e === null) || c.img !== C.ballImg(run.balls[c.i])))) cs[i] = {k: 'stat', s: 'atk', r: c.r}; }); save(); }

// ---------- 部屋 ----------
const scene = (bg, npc, cls = '') => `<div class="scene">${img(bg, 'bg')}${npc ? img(npc, 'npc ' + cls) : ''}</div>`;
function done(text, pic, how){ if (run.phase === 'node') C.leave(run); save(); page(`${scene(pic ? pic[0] : 'sc_event', pic ? pic[1] : 'hero_cheer', 'l')}<p class="say">${text}</p>${chips()}<div class="row"><button class="btn main" id="nx">マップへ</button></div>`); $('nx').onclick = map; scr.firstChild.classList.add('show'); FX.at(60, () => { const n = scr.querySelector('.npc'), [x, y] = FX.mid(n); if (how === 'heal') { FX.hearts(x, y - 10, 14); FX.ring(x, y, '#ffb0c0', 130); } else if (/hurt/.test(n.src)) { FX.quake(); FX.burst(x, y, {n: 10, c: ['#8a7a6a', '#c8b8a0'], v: 200}); } else { FX.burst(x, y, {n: 26, v: 400}); FX.ring(x, y, '#ffe27a', 150); } }); }
function rest(){ MUS.play('rest');
  const p = P(), n = Math.round(p.maxHp * .4), up = run.balls.some(b => b.lv < C.MAXLV);
  page(`<div class="top"><h1>休憩</h1></div>${scene('sc_rest', 'npc_granny')}<p class="say">「あったまって いきなさいな」</p><div class="row grow"><button class="btn main" id="a">休む<small>HP +${n}</small></button><button class="btn gold" id="b" ${up ? '' : 'disabled'}>玉をみがく<small>玉ひとつ Lv+${run.arts.includes('whet') ? 2 : 1}</small></button></div><div class="row">${ballBtn()}</div>${chips()}`);
  $('a').onclick = () => { const h = C.heal(run, n, perm()); SFX.play('heal'); done(`ぐっすり休んだ。HP +${h}`, ['sc_rest', 'hero_heal'], 'heal'); }; $('bb').onclick = () => balls(rest);
  $('b').onclick = () => { open(`${head('どの玉をみがく？')}<div class="balls">${run.balls.map(b => ballTile(b, b.lv >= C.MAXLV)).join('')}</div>`); $('mClose').onclick = close; on('#modal .ball', (e, i) => { const b = run.balls[i]; b.lv = Math.min(C.MAXLV, b.lv + (run.arts.includes('whet') ? 2 : 1)); /* 魔法の砥石 */ SFX.play('fuse'); close(); done(`${C.ballName(b)}が Lv${b.lv} になった！`, ['sc_rest', 'hero_cheer']); }); };
}
function chest(){
  const fresh = !run.st.cs; if (fresh) { const r = R('chest'), u = new Set(), cs = []; for (let i = 0; i < 3; i++) { const c = C.artCard(run, r, u) || {k: 'stat', s: ['atk', 'hp', 'small'][i], r: 2}; cs.push(c); } run.st = {cs, left: Math.min(3, (run.arts.includes('key') ? 2 : 1) + (run.arts.includes('tmap') ? 1 : 0) + (run.chestPlus || 0))}; run.chestPlus = 0; /* 古い地図 */ ach('chest'); save(); }
  const s = run.st; page(`<div class="top"><h1>宝箱</h1></div><div class="scene">${img('sc_event', 'bg')}${img('npc_keeper', 'npc l')}<img src="assets/node_chest.webp" alt="" class="npc box1" style="height:62%;bottom:12%"></div><p class="say">「どれでも ${['ひとつ', 'ふたつ', 'みっつ'][s.left - 1] || s.left + 'つ'}、開けていいよ」</p><div class="cards">${s.cs.map(c => card(c)).join('')}</div>${chips()}`);
  if (fresh) { const b = scr.querySelector('.box1'); b.classList.add('opening'); FX.at(360, () => { SFX.play('chest'); const [x, y] = FX.mid(b); FX.flash('#fff2b8', .6, .4); FX.rays(x, y, '#ffe27a', 320, 1.1); FX.pillar(x, '#ffe27a', 90, .9); FX.burst(x, y, {n: 46, up: 1, v: 620, s: 9}); FX.coins(x, y, 12); }); deal(s.cs.map(c => c.r), 460); }
  on('.card', (e, i) => { if (busy) return; const c = s.cs.splice(i, 1)[0], nm = C.cardInfo(run, c).name; C.apply(run, c, perm()); const more = --s.left > 0; if (more) save(); else { C.leave(run); save(); } pick(e, c.r, () => more ? chest() : done(`${nm}を手に入れた！`)); });
}
function shop(){ MUS.play('shop');
  if (!run.st.cs) { const r = R('shop'), cs = C.cards(run, r, 3, {luck: luck() + .3}), u = new Set(cs.filter(c => c.k === 'art').map(c => c.a)), a = C.artCard(run, r, u); if (a) cs[2] = a; run.st = {cs, sold: [], healed: false, sm: false, sale: run.sale || 1}; run.sale = 0; save(); } /* まねき猫: このショップだけ半額 */
  const pr = c => Math.round(C.price(c, run) * (run.st.sale || 1));
  const s = run.st, p = P(), hn = Math.round(p.maxHp * .3); page(`<div class="top"><h1>ショップ</h1>${ballBtn()}</div>${scene('sc_shop', 'npc_merchant')}${chips()}<div class="cards">${s.cs.map((c, i) => card(c, {price: pr(c), sold: s.sold.includes(i), dis: s.sold.includes(i) || run.gold < pr(c) || (c.k === 'item' && (run.items || []).length >= D.ITEM_MAX)}) /* アイテムがいっぱいなら買えない */).join('')}</div><div class="row grow"><button class="btn" id="h" ${s.healed || run.gold < 35 || run.hp >= p.maxHp ? 'disabled' : ''}>おくすり　35金<small>HP +${hn}</small></button><button class="btn main" id="nx">店を出る</button></div>`);
  on('.card', (e, i) => { const c = s.cs[i]; run.gold -= pr(c); C.apply(run, c, perm()); s.sold.push(i); save(); { const [x, y] = FX.mid(e.querySelector('.frame')); FX.burst(x, y, {n: 14 + c.r * 10, c: FX.RC[c.r]}); FX.coins(...FX.mid(e.querySelector('.pr')).slice(0, 2), 7); } say(`${C.cardInfo(run, c).name}を買った`); shop(); }); $('h').onclick = () => { run.gold -= 35; s.healed = true; C.heal(run, hn, perm()); save(); FX.hearts(...FX.mid($('h')).slice(0, 2), 10); shop(); }; $('nx').onclick = () => { C.leave(run); save(); map(); }; $('bb').onclick = () => balls(() => { fixCards(s.cs); shop(); });
}
function event(){
  const r = R('event'), ev = D.EVENTS[Math.floor(r() * D.EVENTS.length)]; MUS.play(['fortune', 'mirror', 'stone', 'shrine', 'fountain', 'altar'].includes(ev.id) ? 'event_amb' : 'event'); const hasEl = k => run.balls.some(b => C.els(b).includes(k)), ops = ev.ops.filter(o => !o.need || hasEl(o.need)) /* 持っている玉で増える選択肢（FTLの青い選択肢） */; /* ふしぎな話はアンビエント、にぎやかな話はポップ */ const low = ops.map(o => (o.cost && run.gold < o.cost) || (o.hp && run.hp <= o.hp) || (['sink', 'sac'].includes(o.go) && run.balls.length < 2) || (o.go === 'shrine_cu' && Object.keys(D.CURSES).every(k => (run.curses || []).includes(k))) || (o.go === 'uncurse' && !(run.curses || []).length));
  page(`<div class="top"><h1>${ev.name}</h1></div>${scene('sc_event', ev.npc, 'mid')}<p class="say">${ev.text}</p><div class="cards" style="flex-direction:column">${ops.map((o, i) => `<button class="btn${o.need ? ' need' : ''}" ${low[i] ? 'disabled' : ''}>${o.need ? `<em>${D.BALLS[o.need].name}の玉</em>` : ''}${o.t}${o.s ? `<small>${o.s}</small>` : ''}</button>`).join('')}</div>${chips()}`);
  on('.cards .btn', (e, i) => { const o = ops[i], pm = perm(); if (o.cost) run.gold -= o.cost; if (o.hp) run.hp -= o.hp; const ball = () => { const c = run.balls.filter(b => b.lv < C.MAXLV); return c.length ? C.pick(r, c) : null; }, art = () => { const a = C.artCard(run, r, new Set()); if (!a) { run.gold += 80; return 'かわりに 80金'; } C.apply(run, a, pm); return `${D.ARTS[a.a].name}（${D.ARTS[a.a].desc}）`; }; let b, t = '';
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
      case 'draw2': { const c = C.cards(run, r, 1, {min: 2, luck: pm.luck || 0})[0], i2 = C.cardInfo(run, c); C.apply(run, c, pm); t = `星の光で ${D.RAR[c.r].name}「${i2.name}」が浮かんだ！<br>${i2.desc}`; break; }
      case 'tune2': { const c = run.balls.filter(b => b.lv < C.MAXLV), n = []; for (let k = 0; k < 2 && c.length; k++) { b = c.splice(Math.floor(r() * c.length), 1)[0]; b.lv++; n.push(`${C.ballName(b)} Lv${b.lv}`); } t = n.length ? n.join('、') + ' になった！' : (run.gold += 40, '動かす玉がない。かわりに 40金'); break; }
      case 'tune3': b = ball(); if (b) { b.lv = Math.min(C.MAXLV, b.lv + 2); t = `鏡の月が光った。${C.ballName(b)}が Lv${b.lv} になった！`; } else { run.gold += 50; t = '鏡は静かなまま。足もとに 50金'; } break;
      case 'fire': t = `たき火で ぐっすり。HP +${C.heal(run, 999, pm)}`; break;
      case 'iced': run.stats.hp += 15; run.hp += 15; t = 'ひんやり おいしい。最大HP +15'; break;
      case 'shrine_hp': run.stats.hp -= 12; run.hp = Math.min(run.hp, C.derive(run, pm).maxHp); b = ball(); if (b) { b.lv = Math.min(C.MAXLV, b.lv + 2); t = `体が重い…。でも ${C.ballName(b)}が Lv${b.lv} になった！`; } else { run.gold += 60; t = '祠は 60金を置いていった'; } break;
      case 'shrine_cu': { const c = Object.keys(D.CURSES).filter(k => !(run.curses || []).includes(k)), cu = C.pick(r, c); C.apply(run, {k: 'curse', c: cu, r: 4}, pm); seen(['cu_' + cu]); let a = null; for (let k = 0; k < 8 && !(a && D.ARTS[a.a].r >= 2); k++) a = C.artCard(run, r, new Set()); /* レア以上をねらう */ let an = 'かわりに 80金'; if (a) { C.apply(run, a, pm); an = D.ARTS[a.a].name; seen(['art_' + a.a]); } else run.gold += 80; t = `「${D.CURSES[cu].name}」を受けた（${D.CURSES[cu].good}／${D.CURSES[cu].bad}）<br>${an}を手に入れた！`; break; }
      case 'uncurse': { const cu = C.pick(r, run.curses); run.curses = run.curses.filter(k => k !== cu); t = `「${D.CURSES[cu].name}」が消えた`; break; }
      case 'coin': t = `泉が きらめいた。HP +${C.heal(run, C.derive(run, pm).maxHp * .5, pm)}`; break;
      case 'drink': if (r() < .5) { run.stats.hp += 8; run.hp += 8; t = '力がわいてくる。最大HP +8'; } else { run.hp = Math.max(1, run.hp - 10); t = 'はずれ… おなかが痛い。HP -10'; } break;
      case 'sink': { b = C.pick(r, run.balls); run.balls = run.balls.filter(x => x !== b); run.gold += 140; run.stats.hp += 10; run.hp += 10; t = `${C.ballName(b)}が 泉に消えた。140金・最大HP +10`; break; }
      case 'blood': run.balls.forEach(x => x.lv = Math.min(C.MAXLV, x.lv + 1)); t = '玉が 赤く光った。玉ぜんぶ Lv+1'; break;
      case 'sac': { b = C.pick(r, run.balls); run.balls = run.balls.filter(x => x !== b); t = `${C.ballName(b)}を ささげた。<br>` + art() + '<br>' + art() + 'を手に入れた！'; break; }
      case 'smash': run.gold += 100; run.stats.bomb = (run.stats.bomb || 0) + 1; t = '中から 100金と ボムが出てきた！ ボム +1'; break;
      case 'blanket': run.stats.def += .06; t = 'ふかふかの毛布。受けるダメージ -6%'; break;
    } const hl = /HP \+\d/.test(t) && !/最大HP/.test(t); done(t, ['sc_event', /はずれ/.test(t) ? 'hero_hurt' : hl ? 'hero_heal' : 'hero_cheer'], hl ? 'heal' : ''); });
}

// ---------- 玉と合成 ----------
const dots = b => { const d = C.ballDots(b); return d.length ? `<i class="dots">${d.map(c => `<s style="background:${c}"></s>`).join('')}</i>` : ''; }; // 3つめ・4つめの属性
const ballTile = (b, dis, o = {}) => `<button class="ball ${o.sel ? 'sel' : ''}" ${dis ? 'disabled' : ''}><span class="lv">Lv${b.lv}</span>${o.sel ? `<span class="mk">${o.sel}</span>` : ''}<span class="bim">${img(C.ballImg(b))}${dots(b)}</span><b>${C.ballName(b)}</b><small>${C.ballDesc(b)}</small></button>`;
function balls(back, sel = []){
  const need = run.arts.includes('scroll') ? 1 : 2, [i, j] = sel, bad = j !== undefined && !C.canFuse(run, run.balls[i], run.balls[j]), z = j !== undefined && !bad ? C.fused(run.balls[i], run.balls[j]) : null;
  open(`${head('玉と合成')}<div class="balls">${run.balls.map((b, k) => ballTile(b, false, {sel: k === i ? '形' : k === j ? '色' : ''})).join('')}${Array.from({length: C.slots(run) - run.balls.length}, () => '<span class="ball none">あき</span>').join('')}</div>
   <div class="mix">${i === undefined ? `<span class="say">Lv${need}以上の玉を 2つ選ぶと合成できる<br><small>合成した玉も、また合成できる（属性は${C.MAXEL}つまで）<br>進化した玉どうしで、極み玉になる<br>枠 ${run.balls.length} / ${C.slots(run)}</small></span>` : `${img(C.ballImg(run.balls[i]))}<b>＋</b>${j === undefined ? '<span class="say">もうひとつ選ぶ</span>' : bad ? `${img(C.ballImg(run.balls[j]))}<span class="say">${C.fusedEls(run.balls[i], run.balls[j]) ? 'この組み合わせは 合成できない' : '同じ属性があるか、属性が' + C.MAXEL + 'つをこえる'}</span>` : `${img(C.ballImg(run.balls[j]))}<b>→</b><span class="out"><span class="bim">${img(C.ballImg(z))}${dots(z)}</span>${C.ballName(z)} Lv${z.lv}</span>`}`}</div>
   ${z ? `<p class="say" style="font-size:14px">${C.ballDesc(z)}</p><button class="btn main" id="fu">合成する</button>` : ''}`);
  $('mClose').onclick = () => { close(); back(); };
  on('#modal button.ball', (e, k) => { if (sel.includes(k)) return balls(back, sel.filter(x => x !== k)); const b = run.balls[k]; if (!C.canMat(run, b)) return say(C.els(b).length >= C.MAXEL ? `属性は ${C.MAXEL}つまで` : `Lv${need}から合成できる`); balls(back, sel.length === 2 ? [k] : [...sel, k]); });
  if (z) $('fu').onclick = () => { const ma = {...run.balls[i]}, mb = {...run.balls[j]}, q = C.fuse(run, i, j); save(); SFX.play('fuse'); ach('fuse'); const lg = q.e !== null; if (q.e2 != null) seen([C.ultKey(q)]); open(`${head(q.e2 != null ? '極み玉ができた！' : lg ? '進化した！' : '合成できた！')}<div class="forge"><i></i>${img(C.ballImg(ma), 'm1')}${img(C.ballImg(mb), 'm2')}${img(C.ballImg(q), 'mz')}</div><p class="say"><b style="font-size:22px">${C.ballName(q)} Lv${q.lv}</b><br>${C.ballDesc(q)}</p><button class="btn main" id="ok">OK</button>`); FX.at(300, () => { const f = document.querySelector('.forge'); if (!f) return; const [x, y] = FX.mid(f); { FX.flash('#fff', .6, .3); FX.rays(x, y, '#ffe9a8', 260, .9); FX.burst(x, y, {n: 44, c: [C.ballCol(q), '#fff', '#ffe27a'], v: 520, s: 10}); FX.ring(x, y, C.ballCol(q), 210); } }); $('mClose').onclick = $('ok').onclick = () => { close(); back(); }; };
}

// ---------- おわり ----------
// 結果を順にドンと出す。ボタンは最初から押せる
const slam = (big, label, i) => `<div class="slam" style="--d:${i}ms"><span>${label}</span><b>${big}</b></div>`;
const results = (s, t0) => `<div class="slams">${slam(`${(s.past || 0) + s.path.length + 1}<small>/${(C.ROWS + 1) * D.LAYERS.length}マス</small>`, '到達', t0)}${slam(`${s.kills}<small>人</small>`, '倒した敵', t0 + 170)}${slam(`${Math.floor(s.time / 60)}<small>分</small>${Math.floor(s.time % 60)}<small>秒</small>`, '戦った時間', t0 + 340)}${s.combo ? slam(`${s.combo}<small>HIT</small>`, '最大コンボ', t0 + 510) : ''}</div>`;
const medals = (s, t0) => { const m = new Map(); (s.got || []).forEach(([k, t]) => m.set(k, t)); return m.size ? `<p class="say gott">手に入れた実績</p><div class="gots">${[...m].map(([k, t], i) => { const a = D.ACH.findIndex(x => x.k === k); return `<div class="gmd" style="--d:${t0 + Math.min(i, 8) * 160}ms">${img('md_' + a)}<b>${'★'.repeat(t)}</b><span>${D.ACH[a].name}</span><small>${D.ACH[a].t(D.ACH[a].per * t)}</small></div>`; }).join('')}</div>` : ''; };
const ballRow = s => `<div class="row">${s.balls.map(b => `<span class="slot">${img(C.ballImg(b))}${dots(b)}<em>${b.lv}</em></span>`).join('')}</div>`;
const boom = win => { // それぞれの「ドン」に火花を合わせる
  scr.querySelectorAll('.slam').forEach(e => FX.at(parseInt(e.style.getPropertyValue('--d')) + 130, () => { const [x, y] = FX.mid(e); FX.burst(x, y, {n: 12, v: 300, c: win ? FX.RC[3] : FX.RC[0]}); FX.quake(); })); scr.querySelectorAll('.gmd').forEach(e => FX.at(parseInt(e.style.getPropertyValue('--d')) + 330, () => { const [x, y] = FX.mid(e.firstChild); if (y < innerHeight + 40) { FX.burst(x, y, {n: 18, v: 330}); FX.ring(x, y, '#ffe27a', 90); } })); };
function over(s, r){ SFX.play('lose'); MUS.play('over');
  page(`<div class="plate">${img('ui_clear')}<b>ゲームオーバー</b></div>${img('sc_over', 'end lose')}${r.name ? `<p class="say">${s.hard ? '<b class="hdt">高難易度</b>　' : ''}${r.name}に やられた…</p>` : ''}${results(s, 300)}${medals(s, 800)}${ballRow(s)}<p class="say" style="font-size:14px">実績でたまった強さは 次の冒険にも残るよ</p><div class="row ends"><button class="btn main" id="a">もう一度</button><button class="btn" id="b">タイトルへ</button></div>`, 'page show fin');
  $('a').onclick = courses; $('b').onclick = title; boom(false);
}
function cleared(s, r, nw, nh){ SFX.play('clear'); MUS.play('clear');
  page(`<div class="plate">${img('ui_clear')}<b class="${C.course(s.course).name.length > 3 ? 'ln' : ''}">${C.course(s.course).name} クリア！</b></div><div class="party"><i class="sun"></i>${img('sc_clear', 'end')}${img('hero_cheer', 'hop')}</div><p class="say">${s.hard ? '<b class="hdt">高難易度</b>　' : ''}${r.name}を 倒した！</p>${nw ? `<div class="unlock"><span class="uc">${img('card_' + nw.id, 'c')}<em class="${nw.name.length > 3 ? 'ln' : ''}">${nw.name}</em><i>？</i>${img('ar_key', 'ukey')}</span><p class="say new">あたらしいコース<br><b>「${nw.name}」${nw.name.length > 3 ? '<br>' : ''}が開いた！</b></p></div>` : ''}${nh ? '<p class="say new nh">全コースで <b>高難易度</b> が選べる！</p>' : ''}${medals(s, nw ? 1350 : 600)}${results(s, 450)}${ballRow(s)}<div class="row ends"><button class="btn main" id="a">つぎのコースへ</button><button class="btn" id="b">タイトルへ</button></div>`, 'page show win fin');
  $('a').onclick = courses; $('b').onclick = title; FX.at(120, () => { FX.flash('#fff6d0', .6, .4); FX.confetti(230, {rain: 2.2}); for (let i = 0; i < 3; i++) FX.pillar(innerWidth * (.2 + i * .3), '#ffe27a', innerWidth * .16, 1, i * .07); }); FX.at(420, () => { const [x, y] = FX.mid(scr.querySelector('.hop')); FX.burst(x, y, {n: 50, v: 560, s: 11}); FX.ring(x, y, '#ffe27a', 220); }); FX.at(1700, () => FX.confetti(90, {rain: 1.4})); boom(true);
  if (nw) FX.at(1150, () => { const [x, y] = FX.mid(scr.querySelector('.uc')); FX.flash('#e8f4ff', .45, .3); FX.rays(x, y, '#ffe9a8', 240, 1); FX.burst(x, y, {n: 44, v: 480, c: ['#ffe27a', '#fff', '#9fdcff'], s: 9}); FX.ring(x, y, '#fff3c8', 170); });
}

// ---------- 図鑑 ----------
// 1件 = {k:鍵, im:絵, n:名前, t:説明(HTML), ok:開いたか}
function dexTabs(){
  const z = meta.z || {}, all = DEV && dev.dex, has = k => all || !!z[k], place = c => `<small>${c.name}に出る</small>`, el = k => D.BALLS[k].name + '玉', it = (k, im, n, t, o) => ({k, im, n, t, ok: o === undefined ? has(k) : all || o});
  const fu = D.OLD_ELS.flatMap(a => D.OLD_ELS.filter(b => b !== a && C.evoOf(a, b) < 0).map(b => { const x = {b: a, c: b, e: null, lv: 1}; return it(`f_${a}_${b}`, `f_${a}_${b}`, C.ballName(x), `${C.ballDesc(x)}<small>${el(a)}（形）＋ ${el(b)}（色）</small>`); }));
  return [
    ['敵', [['1層目', D.COURSES.flatMap(c => ['shot', 'rush'].map(k => it(`en_${c.id}_${k}`, `en_${c.id}_${k}`, c[k].name, D.NOTE[`en_${c.id}_${k}`] + place(c))))], ...[2, 3].map(L => [L + '層目', D.COURSES.flatMap(c => (D.EXTRA[c.id] || []).filter(q => q.layer === L).map(q => it(`en_${c.id}_${q.id}`, `en_${c.id}_${q.id}`, q.name, D.NOTE[`en_${c.id}_${q.id}`] + `<small>${c.name}の${L}層目に出る</small>`)))]), ['特別な雑魚', [it('ex_thief', 'en_forest_rush', '盗っ人', 'さわるとお金を盗んで、逃げていく。5秒で逃げられる。倒すと2倍にして取りかえせる。<small>2層目から、どのコースにも出る（専用の絵はまだ）</small>'), it('ex_glut', 'en_forest_shot', '食いしんぼう', '玉を吸いこんで大きくなり、弾といっしょに吐き出す。おなかに玉があるあいだは、ほかの玉が1.5倍効く。<small>2層目から、どのコースにも出る（専用の絵はまだ）</small>')]]]],
    ['エリート', [['どのコースにも出る', D.ELITES.map(e => it('el_' + e.id, 'el_' + e.id, e.name, D.NOTE['el_' + e.id] + gm(e)))], ...D.COURSES.map(c => [c.name, (D.ELITE_C[c.id] || []).map(e => it('el_' + e.id, e.img, e.name, `${e.base}の、とくに強い個体。${gm(e)}<small>${c.name}の${e.layer}層目から出る（専用の絵はまだ）</small>`))])]],
    ['ボス', [0, 1, 2].map(L => [(L + 1) + '層目', D.COURSES.flatMap(c => D.BL[c.id][L].map(b => it(b.img, b.img, b.name, D.NOTE[b.img] + gm(b) + `<small>${c.name}の${L + 1}層目のボス</small>`)))])],
    ['玉', [['基本', D.ELS.map(b => it('b_' + b, 'b_' + b, el(b), D.BALLS[b].desc))], ['進化', D.EVOS.map((e, i) => it('evo_' + i, e.tmp ? 'b_' + e.els[0] : 'evo_' + i, e.name, `${e.desc}<small>${e.els.map(el).join(' ＋ ')}${e.ordered ? '（この順番）' : ''}${e.tmp ? '（絵はまだ）' : ''}</small>`))], ['合成', fu], ['極み', D.EVOS.flatMap((x, a) => D.EVOS.map((y, b) => [a, b]).filter(([a, b]) => a < b && D.EVOS[a].els.length === 2 && D.EVOS[b].els.length === 2 && !D.EVOS[a].els.some(k => D.EVOS[b].els.includes(k)))).map(([a, b]) => { const u = {b: null, e: a, e2: b, lv: 1}; return it(C.ultKey(u), C.ballImg(u), C.ultName(u), `${C.ballDesc(u)}<small>${D.EVOS[a].name} ＋ ${D.EVOS[b].name}</small>`); })], ['組み合わせ', [['melt', 'b_fire', 'とける', '凍った敵に炎の玉。1.6倍で、とけた敵は濡れる'], ['shatter', 'b_ice', '砕ける', '凍った敵に、氷と炎いがいの玉。2.5倍'], ['steam', 'b_ice', '蒸気', '燃えている敵に氷の玉。まわりの敵にも当たり、みんな濡れる'], ['shock', 'b_thunder', '感電', '濡れた敵に雷の玉。1.8倍で、電気が遠くまで3回とび、少し止まる'], ['ignite', 'b_poison', '引火', '毒が2つ以上の敵に炎の玉。毒が多いほど大きく爆発']].map(([k, im, n, t]) => it('rx_' + k, im, n, t))]]],
    ['アーティファクト', [['', Object.entries(D.ARTS).map(([k, a]) => it('art_' + k, a.img, a.name, `${a.desc}<small>${D.RAR[a.r].name}${a.tmp ? '（絵はまだ）' : ''}</small>`))], ...Object.entries(Object.entries(D.ITEMS).reduce((g, [k, q]) => ((g[q.grp] = g[q.grp] || []).push([k, q]), g), {})).map(([gn, l]) => ['アイテム・' + gn, l.map(([k, q]) => it('it_' + k, C.itemImg({p: k}), q.kind === 'potion' && k !== 'mix' ? q.name : q.name, (q.kind === 'potion' && k !== 'mix' ? `飲む: ${q.drink}<br>投げる: ${q.thr}<small>色と中身は冒険ごとに変わる。使うと分かる</small>` : q.desc + `<small>${{battle: '戦闘の中で使う', map: 'マップのもちもので使う', passive: '持っているだけで効く', potion: '戦闘の中で、飲むか投げる'}[q.kind]}${q.dark ? '・不穏な品' : ''}（絵はまだ）</small>`)))]), ['爆弾', Object.entries(D.BOMBS).map(([k, b]) => it('bo_' + k, 'bo_' + k, b.name, `${b.desc}<small>エピック以上の報酬で出る。持てるのは1種類</small>`))]]],
    ['カース', [['', Object.entries(D.CURSES).map(([k, c]) => it('cu_' + k, 'cu_' + k, c.name, `<span class="gb good">${c.good}</span><span class="gb bad">${c.bad}</span>`))]]],
    ['実績', [['', D.ACH.map((a, i) => { const t = C.tier(meta, a); return it('md_' + i, 'md_' + i, a.name, `${a.cond}　${a.need.join('・')}回で★<br>${a.t(a.per * Math.max(1, t))}<small>いま ${'★'.repeat(t) || '★なし'}</small>`, t > 0); })]]],
  ];
}
// 図鑑の「BGM」「効果音」: 押すと鳴る。集める数には入れない
const BGM_NOTE = {title: 'パッドとベル。静かな始まり', map: 'UKガレージ。シェイカーとタンバリン、ガラージのサブベース', battle_forest: '7/8。木の鍵盤と木の打楽器、息の入った笛、スラップベース', battle_cave: '5/4。深いキックとエコーのリム、リースベース、水滴', battle_desert: 'ドリアン＋フリジアン。ダルブッカと指シンバル、すくう808', battle_glacier: '6/8。ファミコン風の分散和音、指パッチン、三角波のベース', battle_volcano: 'ハーフタイム。和太鼓とカウベル、スーパーソウ、歪んだ808', battle_space: '拍子の薄いアンビエント。テルミンのようにすべる音', battle_mirror: '逆再生のスネア、アシッドベース。フレーズが左右で反転', clear: 'fusionの和音のジングル', over: '沈んでいくリード', event: '明るいポップ。四つ打ちと手拍子、声のチョップ', event_amb: 'アンビエント。拍のない長いパッドと遠くのベル', shop: 'シティポップ風のファンク。スラップとクラビネット', rest: 'ローファイ寄りのR&B。はねたハットと指パッチン', elite: 'ハウス。四つ打ちと裏打ちのハット、ハウスのオルガン'};
const SE_NAME = {shoot: '撃つ', hit: '当たる', crit: '会心', wall: '壁', kill: '倒す', chain: '連鎖', combo: 'コンボ', hurt: 'ダメージ', shield: '盾', bomb: '爆弾', place: '置く', coin: 'お金', heal: '回復', warn: '警告', boss: 'ボス登場', elite: 'エリート登場', win: '勝ち', lose: '負け', clear: 'クリア', hitmax: 'コンボ上限', jackpot: 'コンボの当たり', grow: '壁が生える', fever: 'フィーバー', click: 'ボタン', pick: 'えらぶ', reveal: 'めくる', fuse: '合成', chest: '宝箱', ach: '実績'};
const gm = b => (b.gim ? `<span class="gm"><b>ギミック ${D.GIM[b.gim].name}</b>${D.GIM[b.gim].desc}</span>` : '') + (b.sp ? `<span class="gm sp"><b>必殺技「${b.sp.name}」</b>${D.SPECIAL[b.sp.t]}</span>` : ''); // 図鑑: ギミックと必殺技
function sounds(T, i){
  const bgm = i === T.length, tabs = [...T.map(t => t[0]), 'BGM', '効果音'], H = [0, 10, 25, 50], order = ['title', 'map', 'event', 'event_amb', 'shop', 'rest', ...MUS.songs.filter(k => k.startsWith('battle_')), 'elite', ...MUS.songs.filter(k => k.startsWith('boss_')), 'clear', 'over'], nb = order.filter(k => canHear('bgm_' + k)).length, ne = SFX.names.filter(k => canHear('se_' + k)).length;
  page(`<div class="top"><h1>図鑑</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div>
    <div class="tabs" role="tablist">${tabs.map((t, k) => `<button role="tab" aria-selected="${k === i}">${t}</button>`).join('')}</div>
    ${bgm ? `<div class="heat"><span>コンボの層</span>${H.map((n, j) => `<button data-h="${n}" aria-pressed="${MUS.level() === j}">${n}</button>`).join('')}</div><p class="snote">戦闘の曲は、コンボが上がると音が重なっていく。数字を押すと、その層で聴ける</p><h2 class="dh">聴いた曲<small>${nb}/${order.length}</small></h2>
      <div class="snd">${order.map(k => !canHear('bgm_' + k) ? '<button class="sn no" disabled aria-label="まだ聴いていない"><i>？</i><b>？？？</b><small>ゲームの中で流れると聴ける</small></button>' : `<button class="sn ${MUS.cur === k ? 'on' : ''}" data-s="${k}"><i>${MUS.cur === k ? '■' : '▶'}</i><b>${MUS.names[k]}</b><small>${BGM_NOTE[k] || (k.startsWith('boss_') ? 'コースの曲を速く密に。4小節ごとに拍子が変わる' : '')}</small></button>`).join('')}</div>`
    : `<h2 class="dh">聴いた効果音<small>${ne}/${SFX.names.length}</small></h2><div class="snd se">${SFX.names.map(k => canHear('se_' + k) ? `<button class="sn" data-e="${k}"><i>▶</i><b>${SE_NAME[k] || k}</b></button>` : '<button class="sn no" disabled aria-label="まだ聴いていない"><i>？</i><b>？？？</b></button>').join('')}</div>`}`);
  $('bk').onclick = title; on('.tabs button', (e, k) => { dex(k); });
  const mark = () => { document.querySelectorAll('.sn[data-s]').forEach(b => { const on = MUS.cur === b.dataset.s; b.classList.toggle('on', on); b.querySelector('i').textContent = on ? '■' : '▶'; }); document.querySelectorAll('.heat button').forEach((b, j) => b.setAttribute('aria-pressed', MUS.level() === j)); }; // 画面を作り直さず、表示だけ書きかえる（スクロールの位置が動かないように）
  on('.sn[data-s]', e => { const k = e.dataset.s; if (MUS.cur === k) MUS.stop(); else { MUS.on = true; MUS.play(k); } setTimeout(mark, 30); });
  on('.heat button', e => { MUS.heat(+e.dataset.h); mark(); });
  on('.sn[data-e]', e => { const o = SFX.on; SFX.on = true; SFX.play(e.dataset.e, {n: 12}); SFX.on = o; });
}
function dex(i){
  const T = dexTabs(); if (i >= T.length) return sounds(T, i);
  const flat = t => t[1].flatMap(g => g[1]), num = l => l.filter(x => x.ok).length, every = T.flatMap(flat), zn = new Set(meta.zn || []), fresh = t => flat(t).some(x => zn.has(x.k));
  page(`<div class="top"><h1>図鑑</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div><div class="dexbar"><span class="meter"><i style="width:${num(every) / every.length * 100}%"></i></span><b>${num(every)} / ${every.length}</b></div>
    <div class="tabs" role="tablist">${T.map((t, k) => `<button role="tab" aria-selected="${k === i}">${t[0]}<small>${num(flat(t))}/${flat(t).length}</small>${fresh(t) && k !== i ? '<i></i>' : ''}</button>`).join('')}<button role="tab" aria-selected="false">BGM</button><button role="tab" aria-selected="false">効果音</button></div>
    ${T[i][1].map(([n, l]) => `${n ? `<h2 class="dh">${n}<small>${num(l)}/${l.length}</small></h2>` : ''}<div class="dex">${l.map(x => x.ok ? `<button class="dx" data-k="${x.k}"><img src="${url(x.im)}" alt="" loading="lazy" ${x.im === 'ic_potion' ? 'style="filter:grayscale(1) brightness(1.55)"' : ''}><b>${x.n}</b>${zn.has(x.k) ? '<em>NEW</em>' : ''}</button>` : (/^(f_|evo_)/.test(x.im) ? `<button class="dx no sil" disabled aria-label="まだ作っていない"><img src="${url(x.im)}" alt="" loading="lazy"><b>？？？</b></button>` : '<button class="dx no" disabled aria-label="まだ見つけていない"><span>？</span><b>？？？</b></button>')).join('')}</div>`).join('')}`);
  $('bk').onclick = title; on('.tabs button', (e, k) => { dex(k); }); const l = flat(T[i]); if (l.some(x => zn.has(x.k))) { const s = new Set(l.map(x => x.k)); meta.zn = meta.zn.filter(k => !s.has(k)); saveMeta(); }
  on('.dx:not(.no)', e => { const x = l.find(q => q.k === e.dataset.k); open(`${head(x.n)}<div class="dxbig ${x.k.startsWith('cu_') ? 'cu' : ''}">${img(x.im)}</div><div class="dxt">${x.t}</div>`); $('mClose').onclick = close; });
}

// ---------- 開発者モード ----------
function devRun(){ // 確認に使う冒険がなければ作る
  if (run && run.phase !== 'start' && !(run.phase === 'map' && C.choices(run)[0] === 'boss')) { if (run.phase !== 'map') { run.phase = 'map'; run.node = null; run.reward = null; run.st = {}; } return; }
  run = C.newRun(dev.co, (Math.random() * 2 ** 31) | 0, dev.hard); if ((dev.ly || 1) > 1) { run.layer = dev.ly; run.map = C.makeMap(run.seed, run.layer); } run.balls = [C.mk('fire', 3), C.mk('ice', 2)]; run.gold = 300; run.phase = 'map'; run.hp = P().maxHp; save();
}
function devMenu(){
  const inB = Battle.active; if (inB) Battle.paused = true; const sel = (id, v, o) => `<select id="${id}">${o.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`, sw = (k, t) => `<button class="sw2" role="switch" data-d="${k}" aria-checked="${dev[k]}" aria-label="${t}"></button>`, bt = (a, t) => `<button class="btn" data-a="${a}">${t}</button>`, bco = run ? run.course : dev.co;
  open(`${head('開発者メニュー')}<div class="dv"><h2>戦闘</h2><label>無敵${sw('god', '無敵')}</label><label>威力10倍（次の戦闘から）${sw('pow', '威力10倍')}</label>${inB ? `<div class="row grow">${bt('win', 'すぐ勝つ')}${bt('lose', 'すぐ負ける')}</div>` : ''}
    <h2>報酬</h2><label>レアリティ${sel('dRar', dev.rar, [[-1, 'おまかせ'], ...D.RAR.map((q, i) => [i, q.name])])}</label>
    ${inB ? '' : `<div class="row grow">${bt('reward', '報酬画面を出す')}</div><h2>冒険</h2><label>コース${sel('dCo', dev.co, D.COURSES.map(c => [c.id, c.name]))}</label><label>高難易度${sw('hard', '高難易度')}</label><label>層${sel('dLy', dev.ly || 1, D.LAYERS.map((l, i) => [i + 1, l.name]))}</label><div class="row grow">${bt('new', 'このコースで新しく始める')}</div>
    <h2>マスへ飛ぶ${run ? `（いま: ${C.course(run.course).name}${run.hard ? '・高難易度' : ''}）` : ''}</h2><div class="row jump">${Object.entries(D.NODES).map(([k, t]) => bt('go:' + k, t)).join('')}</div><label>エリート${sel('dEl', dev.el, [[-1, 'おまかせ'], ...[...D.ELITES, ...(D.ELITE_C[bco] || [])].map((e, i) => [i, e.name])])}</label><label>ボス${sel('dBo', dev.bo, [[-1, 'おまかせ'], ...D.BL[bco][((run && run.layer) || dev.ly || 1) - 1].map((b, i) => [i, b.name])])}</label>
    <h2>もちもの</h2><div class="row grow">${bt('gold', 'お金+500')}${bt('heal', '全回復')}${bt('lv', '玉ぜんぶLv+1')}</div><label>玉${sel('dBall', '', [...D.ELS.map(b => ['b:' + b, D.BALLS[b].name + '玉']), ...D.EVOS.map((e, i) => ['e:' + i, e.name])])}${bt('ball', '追加')}</label><label>アーティファクト${sel('dArt', '', Object.entries(D.ARTS).map(([k, a]) => [k, a.name]))}${bt('art', '追加')}</label><label>カース${sel('dCu', '', Object.entries(D.CURSES).map(([k, a]) => [k, a.name]))}${bt('curse', '追加')}</label>
    <h2>画面</h2><div class="row grow">${bt('clear', 'クリア')}${bt('over', 'ゲームオーバー')}${bt('toast', '実績の知らせ')}</div><label>図鑑を全開放${sw('dex', '図鑑を全開放')}</label><h2>セーブ</h2><div class="row grow">${bt('reset', '開発者用のセーブを消す')}</div>`}</div>`);
  const end = () => { close(); if (inB) Battle.paused = false; }, again = t => { save(); if (t) say(t); const sc = modal.firstChild.scrollTop; if (scr.querySelector('.mapwrap')) map(); devMenu(); modal.firstChild.scrollTop = sc; }; $('mClose').onclick = end;
  on('.sw2[data-d]', e => { const k = e.dataset.d; dev[k] = !dev[k]; e.setAttribute('aria-checked', dev[k]); saveDev(); if (k === 'god' && Battle.B) Battle.B.god = dev.god; devLabel(); });
  for (const [id, k, f] of [['dRar', 'rar', Number], ['dCo', 'co', String], ['dEl', 'el', Number], ['dBo', 'bo', Number], ['dLy', 'ly', Number]]) if ($(id)) $(id).onchange = e => { dev[k] = f(e.target.value); saveDev(); };
  on('#modal [data-a]', e => { const [a, v] = e.dataset.a.split(':'), pm = perm();
    if (a === 'win' || a === 'lose') { end(); return Battle.force(a === 'win'); }
    if (a === 'new') { run = null; devRun(); close(); return map(); } if (a === 'reset') return confirmBox('開発者用のセーブだけを消します（ふつうのセーブは消えません）', '消す', () => { Object.values(K).forEach(k => write(k, null)); location.reload(); });
    if (a === 'toast') { close(); const i = Math.floor(Math.random() * D.ACH.length); return toast({a: D.ACH[i], tier: 1}); } devRun();
    if (a === 'go') { const all = run.map.flat(), n = all.find(q => q.type === v); run.path = []; let q = n; while ((q = all.find(p => p.next.includes(q.id)))) run.path.unshift(q.id); run.pos = run.path[run.path.length - 1] || null; close(); return enter(n.id); }
    if (a === 'reward') { run.node = C.choices(run)[0]; run.phase = 'reward'; run.reward = {gold: 30, h: 0, nodmg: true, cards: C.cards(run, C.rng((Math.random() * 2 ** 31) | 0), 3, {luck: P().luck, min: 0, curse: D.HARD.curse, force: dev.rar})}; save(); close(); return reward(true); }
    if (a === 'clear' || a === 'over') { const t = run; t.got = t.got && t.got.length ? t.got : [['kill', 1], ['fuse', 2], ['w_' + t.course, 1]].filter(g => D.ACH.some(x => x.k === g[0])); run = null; save(); close(); const i = D.COURSES.findIndex(c => c.id === t.course), b = D.BL[t.course][0][0].name; return a === 'clear' ? cleared(t, {name: b}, D.COURSES[i + 1], t.course === 'space') : over(t, {name: b}); }
    if (a === 'gold') run.gold += 500; if (a === 'heal') run.hp = P().maxHp; if (a === 'lv') run.balls.forEach(b => b.lv = Math.min(C.MAXLV, b.lv + 1));
    if (a === 'ball') { const [t, k] = $('dBall').value.split(':'), b = t === 'b' ? C.mk(k, 2) : {b: D.EVOS[k].a, c: D.EVOS[k].b, x: [], e: +k, lv: 2}; if (run.balls.length >= C.SLOTS) run.balls.shift(); run.balls.push(b); return again(`${C.ballName(b)}を入れた`); }
    if (a === 'art') { C.apply(run, {k: 'art', a: $('dArt').value, r: 1}, pm); return again('追加した'); } if (a === 'curse') { C.apply(run, {k: 'curse', c: $('dCu').value, r: 4}, pm); return again('追加した'); } again('変えた'); });
}
const devLabel = () => { $('devBtn').textContent = dev.god ? 'DEV 無敵' : 'DEV'; };
if (DEV) { const b = document.createElement('button'); b.id = 'devBtn'; document.body.append(b); b.onclick = devMenu; devLabel(); document.title += '［開発者］'; }

// ---------- 実績・設定・あそびかた ----------
function achievements(){
  page(`<div class="top"><h1>実績</h1><button class="round" id="bk" aria-label="もどる">${img('bt_back')}</button></div><p class="say" style="font-size:14px">★が増えるほど ずっと強くなる${set.perm ? '' : '（いまは設定で切っている）'}</p><div class="ach">${D.ACH.map((a, i) => { const t = C.tier(meta, a), n = meta.c[a.k] || 0, nx = a.need[Math.min(t, 2)]; return `<div class="md ${t ? '' : 'no'}">${img('md_' + i)}<b>${a.name}</b><span class="st">${'★'.repeat(t)}<i>${'★'.repeat(3 - t)}</i></span><span>${a.cond}　${Math.min(n, nx)}/${nx}</span><span class="meter"><i style="width:${Math.min(100, n / nx * 100)}%"></i></span><span class="bn">${a.t(a.per * Math.max(1, t))}</span></div>`; }).join('')}</div>`); $('bk').onclick = title;
}
function settings(){
  const sw = (k, t, s) => `<div class="set"><div>${t}<small>${s}</small></div><button class="sw2" role="switch" data-k="${k}" aria-checked="${set[k]}" aria-label="${t}"></button></div>`;
  open(`${head('設定')}<div class="set"><div>発射<small>${set.auto ? 'かってに撃ち続ける。タップでねらいを変える' : 'タップするたびに、その方向へ撃つ'}</small></div><div class="seg"><button data-a="1" aria-pressed="${set.auto}">自動</button><button data-a="0" aria-pressed="${!set.auto}">手動</button></div></div>${sw('sound', '効果音', 'ボタンや戦闘の音を鳴らす')}${sw('music', '曲', '場面とコースごとの曲を流す')}<div class="set"><div>曲の音量<small>${Math.round((set.mvol ?? .6) * 100)}</small></div><input type="range" id="mv" min="0" max="1" step=".05" value="${set.mvol ?? .6}" aria-label="曲の音量"></div>${Battle.active ? '' : `<div class="set"><div>曲を試しに聴く<small>いま: ${MUS.cur ? MUS.names[MUS.cur] : 'なし'}</small></div><select id="ms" aria-label="試しに聴く曲"><option value="">えらぶ</option>${MUS.songs.filter(k => canHear('bgm_' + k)).map(k => `<option value="${k}">${MUS.names[k]}</option>`).join('')}</select></div>`}${sw('perm', '永続強化', '実績の強さを使う')}${sw('shake', '画面のゆれ', '爆発や被弾でゆれる')}${sw('soft', '演出をひかえめに', '光・粒子・ゆれ・スローを減らす')}${run && !Battle.active ? '<button class="btn" id="qt">この冒険をあきらめる</button>' : ''}`);
  const inB = Battle.active; $('mClose').onclick = () => { close(); if (inB) pause(); }; on('.seg button', e => { set.auto = e.dataset.a === '1'; write(K.set, set); settings(); });
  on('.sw2', e => { set[e.dataset.k] = !set[e.dataset.k]; write(K.set, set); FX.soft = !!set.soft; SFX.on = set.sound !== false; MUS.on = set.music !== false; if (!MUS.on) MUS.stop(); else if (inB) music(); if (run && !inB) { run.hp = Math.min(run.hp, P().maxHp); save(); if (run.phase === 'map' && scr.querySelector('.mapwrap')) map(); } settings(); }); $('mv').oninput = e => { set.mvol = +e.target.value; MUS.vol(set.mvol); e.target.previousElementSibling.querySelector('small').textContent = Math.round(set.mvol * 100); }; $('mv').onchange = () => write(K.set, set); if ($('ms')) $('ms').onchange = e => { if (e.target.value) { MUS.on = true; set.music = true; write(K.set, set); MUS.play(e.target.value); } settings(); }; if ($('qt')) $('qt').onclick = () => confirmBox('いまの冒険を終わりにしますか？', 'あきらめる', () => { run = null; save(); title(); });
}
function tutorial(then){
  const T = [['tu_move', 'ドラッグで うごく', 'ダブルタップで、その方へ ころがって よける（ころがる間は当たらない）<br>パソコンは WASD、ころがるのは Shift かダブルクリック'], ['tu_fire', 'タップした方へ 玉を撃つ', '玉は壁や敵ではねて、手もとに戻る。パソコンはマウス'], ['tu_fuse', '玉と玉を 合成', 'Lv2以上の玉 2つで、新しい玉になる'], ['tu_map', '道をえらんで ボスをめざす', 'とちゅうでやめても、そのマスから再開できる']]; let i = 0;
  const show = () => { open(`${head('あそびかた')}<img class="tut" src="assets/${T[i][0]}.webp" alt=""><p class="say"><b>${T[i][1]}</b><br><small>${T[i][2]}</small></p><div class="dots">${T.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><button class="btn main" id="nx">${i < 3 ? 'つぎへ' : 'OK'}</button>`); const end = () => { close(); meta.tut = true; saveMeta(); if (then) then(); }; $('mClose').onclick = end; $('nx').onclick = () => { if (++i < 4) show(); else end(); }; }; show();
}
function pause(){ if (!Battle.active) return; Battle.paused = true; open(`${head('ひとやすみ')}<button class="btn main" id="a">つづける</button><button class="btn" id="b">設定</button><button class="btn" id="c">マップにもどる<small>このマスの最初からやりなおせる</small></button>`); $('mClose').onclick = $('a').onclick = () => { close(); Battle.paused = false; }; $('b').onclick = settings; $('c').onclick = () => { close(); Battle.stop(); run = read(K.run, run); map(); }; }
$('btnPause').onclick = pause; title();
return {pause, title, map, get run(){ return run; }, set run(v){ run = v; save(); }, get meta(){ return meta; }, get set(){ return set; }, get dev(){ return DEV; }, perm, dex, enter, resume};
})();
if (/[?&]debug/.test(location.search)) window.__g = {UI, Battle, C, D};
