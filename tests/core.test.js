// node tests/core.test.js — マップ・合成・報酬・実績・素材の決まりを確かめる
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../docs/assets/'), C = require('../docs/core.js'), D = require('../docs/data.js');
let n = 0; const ok = (c, m) => { n++; if (!c) { console.error('NG', m); process.exitCode = 1; } };
const has = f => fs.existsSync(A + f + '.webp');
for (let s = 0; s < 1500; s++){
  const m = C.makeMap(s), all = m.flat(), id = Object.fromEntries(all.map(x => [x.id, x]));
  ok(m.length === 10 && m[9].length === 1 && m[9][0].type === 'boss', 'rows ' + s);
  ok(m[0].length >= 2, '入口が2つ以上 ' + s);
  for (const x of all) { if (x.type !== 'boss') ok(x.next.length > 0 && x.next.every(i => id[i].r === x.r + 1), '次がある ' + s); if (x.r) ok(all.some(p => p.next.includes(x.id)), '親がある ' + s); }
  const t = k => all.filter(x => x.type === k).length; ok(t('shop') >= 1 && t('elite') >= 1 && t('event') >= 1 && t('chest') >= 1 && t('rest') >= 1, '全種類がある ' + s);
  ok(all.some(x => x.next.length > 1), '枝分かれ ' + s);
  for (let r = 0; r < 8; r++) for (const a of m[r]) for (const b of m[r]) if (a.c < b.c) for (const i of a.next) for (const j of b.next) ok(id[i].c <= id[j].c, '道が交差しない ' + s);
}
let f = 0, e = 0;
for (const a of D.OLD_ELS) for (const b of D.OLD_ELS) if (a !== b){ const run = C.newRun('forest', 1); run.balls = [C.mk(a, 2), C.mk(b, 3)]; const z = C.fuse(run, 0, 1); f++; if (z.e !== null) e++; ok(run.balls.length === 1 && z.lv === 3 && has(C.ballImg(z)) && has(`f_${a}_${b}`), `合成 ${a}+${b}`); const sp = C.spec(z, C.derive(run)); ok(sp.dmg > 10 && Object.values(sp).every(v => typeof v !== 'number' || isFinite(v)), 'spec'); }
ok(f === 90 && e === 18, `合成90通り・進化18通り ${f} ${e}`);
{ const run = C.newRun('forest', 1); run.balls = [C.mk('fire', 1), C.mk('ice', 2)]; ok(!C.fuse(run, 0, 1), 'Lv1は合成不可'); run.arts.push('scroll'); ok(C.fuse(run, 0, 1), '巻物があれば可'); }
for (let s = 0; s < 4000; s++){ // でたらめに取り続けても壊れない
  const run = C.newRun('cave', s), R = C.rng(s); for (let k = 0; k < 14; k++){ const cs = C.cards(run, R, 3, {min: k % 3 === 0 ? 1 : 0}); ok(cs.length === 3, '3枚'); const keys = cs.map(c => JSON.stringify({...c, r: 0, n: 0})); ok(new Set(keys).size === 3, 'かぶりなし'); for (const c of cs){ const i = C.cardInfo(run, c); ok(i.name && has(i.img), 'カード ' + JSON.stringify(c)); } C.apply(run, C.pick(R, cs)); ok(run.balls.length <= C.slots(run) && run.hp <= C.derive(run).maxHp && run.balls.every(b => b.lv <= C.MAXLV), '上限'); }
}
{ let seen = new Set(), norm = 0; for (let s = 0; s < 3000; s++) for (const hard of [false, true]){ const run = C.newRun('mirror', s, hard), cs = C.cards(run, C.rng(s), 3, {curse: .5}); const cu = cs.filter(c => c.k === 'curse'); if (!hard) norm += cu.length; else cu.forEach(c => seen.add(c.c)); ok(cs.length === 3 && cu.length <= 1, 'カースは1枚まで'); }
  ok(norm === 0, '通常ではカースは出ない'); ok(seen.size === Object.keys(D.CURSES).length, 'カースが全部出る ' + seen.size);
  const f = (k, hard = true) => { const run = C.newRun('forest', 1, hard); run.balls = [C.mk('ice', 2), C.mk('fire', 6)]; const a = C.derive(run); run.hp = a.maxHp; C.apply(run, {k: 'curse', c: k, r: 4}); return [a, C.derive(run), run]; };
  for (const k of Object.keys(D.CURSES)){ const [a, b, run] = f(k), i = C.cardInfo(run, {k: 'curse', c: k}); ok(i.good && i.bad && has(i.img) && run.curses.length === 1 && run.hp <= b.maxHp && b.maxHp >= 20, 'カース ' + k); C.apply(run, {k: 'curse', c: k, r: 4}); ok(run.curses.length === 1, '同じカースは重ならない'); }
  let [a, b, q] = f('heart'); ok(b.atk > a.atk + .34 && b.maxHp === a.maxHp - 40, '心'); [a, b] = f('chain'); ok(b.small === a.small + 2 && b.spd < a.spd, '鎖'); [a, b] = f('eye'); ok(b.crit > a.crit + .11 && b.def < 0, '目'); [a, b] = f('crown'); ok(b.thorn === 12 && b.atk > a.atk, '冠');
  [a, b, q] = f('flame'); q.hp = 10; ok(C.heal(q, 20) === 5 && C.spec(q.balls[0], b).burn > 0, '炎'); [a, b, q] = f('star'); ok(q.balls[0].lv === 3 && q.balls[1].lv === 7 && b.ehp === 1.45 && b.critDamage === 3, '星'); [a, b] = f('blood'); ok(b.leech && b.maxHp === a.maxHp - 30, '血'); [a, b] = f('mirror'); ok(b.bounce === a.bounce + 3 && b.ebul > a.ebul, '鏡');
  const old = C.newRun('forest', 1); delete old.curses; delete old.hard; ok(C.derive(old).maxHp === 70 && C.cards(old, C.rng(1), 3, {curse: 1}).every(c => c.k !== 'curse'), '前の版のセーブも動く'); ok(has('frame_curse'), '枠'); }
for (let s = 0; s < 400; s++) for (const f of [0, 1, 2, 3, 4]){ const cs = C.cards(C.newRun('forest', s), C.rng(s), 3, {force: f}); ok(cs.length === 3 && cs.every(c => c.r === f), '報酬レアリティの指定 ' + f); }
{ const keys = [...new Set([...D.COURSES.flatMap(c => [`en_${c.id}_shot`, `en_${c.id}_rush`, ...D.EXTRA[c.id].map(q => `en_${c.id}_${q.id}`), ...D.BL[c.id].flat().map(b => b.img)]), ...D.ELITE_LAYERS.flat().map(e => e.img), ...D.ELITE_C.overworld.map(e=>e.img), ...D.BOSS_RARE.map(e=>e.img), ...D.COURSES.flatMap(c=>D.specialFinalBosses(c.id).map(e=>e.img)), ...Object.values(D.RARE).map(q => q.img)])]; keys.forEach(k => ok(D.NOTE[k], '図鑑の説明 ' + k)); ok(Object.keys(D.NOTE).length === keys.length && keys.length === 92 + 126 + 3 + 20 + 26 + 6 + 6 + D.COURSES.reduce((n,c)=>n+D.specialFinalBosses(c.id).length,0), '図鑑の説明の数 ' + keys.length); for (const c of D.COURSES.filter(c=>!c.strictDepth)) ok(D.BL[c.id].length === 3 && D.BL[c.id].every(l => l.length >= 1 && l.every(b => b.name && b.img && b.pats.length)) && D.EXTRA[c.id].filter(q => q.layer === 2 && !q.nw).length === 2 && D.EXTRA[c.id].filter(q => q.layer === 3 && !q.nw).length === 2 && [1, 2, 3].every(L => D.EXTRA[c.id].filter(q => q.nw && q.layer === L).length === [4, 6, 8][L - 1]), 'ボスと雑魚の表 ' + c.id); }
{ const r = C.newRun('forest', 1); for (const b of D.ELS) C.apply(r, {k: 'ball', b, n: 1, r: 0}); ok(C.SLOTS === 6 && r.balls.length === 6, '玉は6個まで持てる'); for (let s = 0; s < 300; s++) for (const c of C.cards(r, C.rng(s), 3)) ok(c.k !== 'ball' || r.balls.some(q => q.b === c.b), '満杯のときは新しい玉を出さない'); r.balls.pop(); for (let s = 0; s < 300; s++) ok(C.cards(r, C.rng(s), 3).some(c => c.k === 'ball' && !r.balls.some(q => q.b === c.b)), '枠があいていれば新しい玉が必ず出る'); }
{ const m = {c: {}}; ok(C.count(m, 'fuse').tier === 1 && C.count(m, 'fuse') === null, '実績の段階'); ok(!C.permanent(m,true).crit && C.togglePerk(m,'fuse') && C.permanent(m,true).crit===.02 && !C.permanent(m,false).crit, '永続強化の個別装着・入り切り'); }
{ const o = c => C.opened({c}); ok(o({}) === 1, 'はじめは森だけ'); D.COURSES.forEach((_, i) => ok(o(Object.fromEntries(D.COURSES.slice(0, i + 1).map(c => ['w_' + c.id, 1]))) === Math.min(8, i + 2), '順に開く ' + i)); ok(!C.hardOpen({c: {w_volcano: 3}}) && C.hardOpen({c: {w_space: 1}}), '高難易度は宇宙クリアで開く'); ok(D.COURSES.map(c => c.id).join() === 'forest,cave,desert,glacier,volcano,space,mirror,overworld', 'コースの順'); }
{ const h = fs.readFileSync(path.join(__dirname, '../docs/index.html'), 'utf8'); const refs=[...h.matchAll(/([\w_]+)\.(js|css)\?v=([\d.]+)/g)]; const names=refs.map(m=>m[1]+'.'+m[2]); const expected=['style.css','data.js','core.js','fx.js','sfx.js','recorded_bgm.js','music.js','rare_bgm.js','adapt.js','chant.js','battle.js','ritual.js','ui.js']; ok(JSON.stringify(names)===JSON.stringify(expected) && refs.every(m=>m[3]===D.VERSION), 'index.html の版の番号と録音BGMの読込順がそろっている'); }
for (const c of D.COURSES) for (const k of ['floor','wall','brk']) ok(has(c.id + '_' + k), c.id + k);
for (const c of D.COURSES) { ok(has(`en_${c.id}_shot`) && has(`en_${c.id}_rush`) && D.BL[c.id].flat().every(b => has(b.img)) && D.EXTRA[c.id].every(q => has(D.exImg(c.id, q))) && has('card_' + c.id) && has('map_' + c.id), c.id); }
D.ELITE_LAYERS.flat().forEach(x => ok(has('el_' + x.id), x.id)); D.ACH.forEach(a => ok(has(a.img), 'md '+a.k)); D.EVENTS.forEach(x => ok(!x.npc || has(x.npc), x.id));
// 玉の重ね合成（v0.5.3）: 4属性まで、同じ属性は重ねない、枠は6から獲得分増える
{ const r = C.newRun('forest', 3); ['fire','ice','thunder','poison','star'].forEach(b => r.balls.push(C.mk(b, 2)));
  ok(!C.canFuse(r, r.balls[0], r.balls[0]), '同じ玉は合成しない');
  let z = C.fuse(r, 0, 1); ok(z && C.els(z).length === 2, '2属性'); z = C.fuse(r, 0, 1); ok(z && C.els(z).length === 3 && z.x.length === 1, '3属性');
  z = C.fuse(r, 0, 1); ok(z && C.els(z).length === 4, '4属性'); ok(C.fusionCount(z)===1&&C.canMat(r,z),'4属性の創世進化は新しい1枠になる');
  const P = C.derive(r), one = C.spec(C.mk('fire', 2), P).dmg; ok(C.spec(z, P).dmg > one * 4, '4属性の玉は、玉4つより強い');
  const a = C.mk('fire', 2), b = C.mk('fire', 2); ok(!C.canFuse(r, a, b), '同じ属性は重ねない');
  ok(C.slots(r) === 6, '枠は6から'); r.arts.push('pouch', 'bag'); r.room = 9; ok(C.slots(r) === 18, '枠は獲得分すべて有効');
  const e = {b: 'fire', c: 'bomb', x: [], e: 0, lv: 2}; ok(C.canFuse(r, e, C.mk('star', 2)) && C.fused(e, C.mk('star', 2)).add[0] === 'star', '進化した玉に色を足せる（12/27 春さん）'); ok(C.canFuse(r,C.mk('star',2),e)&&C.els(C.fused(C.mk('star',2),e))[0]==='star','基本の玉を形に選び進化の力を色として引き継ぐ'); }
// 曲: メロディが和音の半音上で長くにごらない（緊張がねらいの火山・鏡は0.3秒未満だけ許す）
{ const MC = require('../tools/music_check.js'); for (const id of MC.songs.filter(k => !['clear', 'over'].includes(k))){ const bad = MC.check(id), tense = /volcano|mirror/.test(id); ok(bad.filter(b => !tense || b.d >= .3).length === 0, `曲のにごり ${id} ${bad.length}`); } }
// エリートとボス: 全員がギミックを持ち、ボスは必殺技を持つ。コースのエリートの絵がある
{ const all = [...Object.values(D.BL).flat(2),...D.BOSS_RARE,...D.COURSES.flatMap(c=>D.specialFinalBosses(c.id))]; ok(all.every(b => D.GIM[b.gim] && b.sp && D.SPECIAL[b.sp.t] && b.sp.name), 'ボスは全員ギミックと必殺技を持つ'); ok(D.ELITE_LAYERS.flat().every(e => D.GIM[e.gim]), '全体のエリートはギミックを持つ');
  const EC = Object.values(D.ELITE_C).flat(); ok(EC.length === 34 && EC.every(e => D.GIM[e.gim] && e.img === 'el_' + e.id && fs.existsSync(`docs/assets/${e.img}.webp`) && (e.course==='overworld' ? e.layer>=1&&e.layer<=3 : e.layer===2||e.layer===3)), 'コースのエリート34体にギミックと絵がある'); ok(new Set(EC.map(e => e.id)).size === 34, 'コースのエリートの名前がかぶらない'); }
// v0.7.0: 極み玉・ギミックの色・イベントの選択肢
{ const run = C.newRun('forest', 1); run.balls = [C.mk('fire', 3), C.mk('bomb', 3), C.mk('thunder', 3), C.mk('pierce', 4)];
  const a = C.fuse(run, 0, 1); ok(a && a.e === 0, '溶岩玉ができる'); const b = C.fuse(run, 1, 2); ok(b && b.e === 2, '雷槍玉ができる');
  ok(C.canFuse(run, run.balls[0], run.balls[1]), '進化どうしは合成できる'); const u = C.fuse(run, 0, 1);
  ok(u && u.e === 0 && u.e2 === 2 && C.els(u).length === 4 && C.ballName(u) === '極・溶岩雷槍玉' && C.ultKey(u) === 'u_0_2', '極み玉 ' + JSON.stringify(u));
  const P = C.derive(run), su = C.spec(u, P); ok(su.ult && su.pool && su.chain >= 3 && su.boom > 0 && su.pierce, '極み玉は2つの進化の力をもつ');
  ok(C.canMat(run,u)&&C.fusionCount(u)===2,'極み玉も残った色枠に合成できる');
  const r2 = C.newRun('forest', 1); r2.balls = [C.mk('fire', 3), C.mk('bomb', 3), C.mk('poison', 3), C.mk('fire', 3)]; C.fuse(r2, 0, 1); C.fuse(r2, 1, 2); ok(!C.canFuse(r2, r2.balls[0], r2.balls[1]), '同じ属性がある進化どうしは合成できない');
  const old = {b: 'fire', c: 'bomb', x: [], e: 0, lv: 2}; ok(C.ballName(old) === '溶岩玉' && C.els(old).length === 2, '前の版の玉も読める'); }
for (const [k, g] of Object.entries(D.GIM)) ok(/^#[0-9a-f]{6}$/.test(g.col || ''), 'ギミックに色 ' + k);
ok(!D.BALLS.split.col || D.BALLS.split.col === '#9be8cc', '玉の色はそのまま');
for (const ev of D.EVENTS) { ok(ev.ops.at(-1).go === 'leave' && ev.ops.filter(o => !o.need).length >= 2, '玉がなくても選べる ' + ev.id); for (const o of ev.ops) if (o.need) ok(D.ELS.includes(o.need), '玉の選択肢 ' + o.go); }
ok(['shrine', 'fountain', 'altar'].every(k => D.EVENTS.some(e => e.id === k)), '祠・泉・祭壇がある');
// 第2弾の基本の玉10種
ok(D.ELS.length === 36 && D.ELS.filter(k => !D.BALL_UNLOCKS[k]).length === 30 && [...D.NEW_ELS, ...D.FORM_ELS].every(k => D.BALLS[k] && has('b_' + k)), '基本の玉21種＋玉以外のカタチ9種と絵');
{ const run = C.newRun('forest', 1), P = C.derive(run), sp = k => C.spec(C.mk(k, 3), P);
  ok(sp('vamp').vamp > 0 && sp('accel').accel > 0 && sp('laser').laser && sp('laser').pierce && sp('bug').bug > 0 && sp('rang').rang && sp('blade').blade && sp('grav').grav > 0 && sp('wind').wind > 0 && sp('mirror').mirror && sp('seed').seed > 0, '新しい玉の力');
  const f = C.fused(C.mk('vamp', 2), C.mk('fire', 2)); ok(C.ballImg(f) === 'b_vamp' && C.ballDots(f).length === 1, '新しい玉の合成は、もとの絵＋点 ' + C.ballImg(f));
  const g = C.fused(C.mk('fire', 2), C.mk('moon', 2)); ok(C.ballImg(g) === 'f_fire_moon' && C.ballDots(g).length === 0, '前の合成の絵はそのまま');
  for (const a of D.ELS) for (const b of D.ELS) if (a !== b) { const z = C.fused(C.mk(a, 2), C.mk(b, 2)); ok(has(C.ballImg(z)), '合成の絵がある ' + a + b); } }
// 第2弾のアーティファクトと爆弾
ok(Object.keys(D.ARTS).filter(k => !D.ARTS[k].sp).length === 46 && Object.keys(D.ARTS).filter(k => D.ARTS[k].sp).join() === 'forbid,rift_prism,abyss_core' && Object.keys(D.BOMBS).filter(k => !D.BOMBS[k].ch && D.BOMBS[k].r !== 3).length === 8 && Object.keys(D.BOMBS).filter(k => D.BOMBS[k].r === 3).join() === 'meteor_legend' && Object.keys(D.BOMBS).filter(k => D.BOMBS[k].ch).length === 6, 'アーティファクト46（ほかに専用3）・爆弾8＋レジェンド1（キャラ専用6は別） ' + Object.keys(D.ARTS).length);
{ const run = C.newRun('forest', 1), a = C.derive(run); run.arts.push('iron', 'orb', 'moon2', 'spring', 'bombbag', 'powder', 'ticket'); const b = C.derive(run);
  ok(b.maxHp === a.maxHp + 20 && b.spd < a.spd && Math.abs(b.crit - a.crit - .1) < 1e-9 && b.small === a.small + 1 && b.bounce === a.bounce + 2 && b.bombs === a.bombs + 1 && b.brad > 1, 'アーティファクトの数値');
  ok(C.price({k: 'art', r: 1}, run) === Math.round(100 * 1.3 * .75), '割引券'); run.gold = 350; run.arts.push('purse'); ok(Math.abs(C.derive(run).atk - b.atk - .15) < 1e-9, '欲ばりの財布');
  run.balls = [C.mk('fire', 3), C.mk('ice', 3)]; run.arts.push('pot'); const h0 = C.derive(run).maxHp; C.fuse(run, 0, 1); ok(C.derive(run).maxHp === h0 + 3, '錬金術の釜');
  run.arts.push('journal'); run.hp = 10; C.apply(run, {k: 'ball', b: 'wind', n: 1, r: 0}); ok(run.hp === 15, '冒険者の手帳 ' + run.hp);
  C.apply(run, {k: 'bomb', t: 'ice', r: 2}); ok(run.bomb === 'ice' && C.derive(run).bombT === 'ice' && C.cardInfo(run, {k: 'bomb', t: 'hole', r: 2}).tag.includes('入れ替え'), '爆弾を取る'); }
{ let nb = 0, low = 0; for (let s = 0; s < 3000; s++) for (const c of C.cards(C.newRun('cave', s), C.rng(s), 3, {luck: 1, min: s % 2 ? 2 : 0})) if (c.k === 'bomb') { nb++; if (c.r < 2) low++; } ok(nb > 20 && low === 0, '爆弾はエピック以上で出る ' + nb); }
// 消耗品
{ const run = C.newRun('forest', 5); const cols = Object.keys(D.POTIONS).map(k => C.potCol(run, k)[0]); ok(new Set(cols).size === Object.keys(D.POTIONS).length, '薬の色は全部ちがう');
  const r2 = C.newRun('forest', 6); ok(Object.keys(D.POTIONS).some(k => C.potCol(r2, k)[0] !== C.potCol(run, k)[0]), '色と中身は冒険ごとに変わる');
  ok(C.itemName(run, {p: 'heal'}).endsWith('薬') && !C.itemName(run, {p: 'heal'}).includes('回復'), 'はじめは何の薬か分からない');
  ok(C.identify(run, {p: 'heal'}).length === 1 && C.itemName(run, {p: 'heal'}) === '回復の薬' && C.identify(run, {p: 'heal'}).length === 0, '使うと分かる');
  run.items = [{p: 'power'}, {p: 'pot'}, {p: 'ice'}]; ok(!C.mix(run, 0, 1), '壺はまぜる材料にならない'); const z = C.mix(run, 0, 2); ok(z && z.p === 'mix' && run.items.length === 1 && C.itemName(run, z).startsWith('まぜた薬'), '壺で2つまぜると1つになり、壺は割れる');
  run.items = [{p: 'heal'}, {p: 'heal'}]; ok(!C.mix(run, 0, 1), '壺がないとまぜられない');
  run.items = [1, 2, 3].map(() => ({p: 'ice'})); C.apply(run, {k: 'item', it: {p: 'heal'}, r: 0}); ok(run.items.length === 3, '持てるのは3つまで');
  let n = 0, pot = 0; for (let s = 0; s < 2000; s++) for (const c of C.cards(C.newRun('cave', s), C.rng(s), 3)) if (c.k === 'item') { n++; if (c.it.p === 'pot') pot++; ok(C.cardInfo(C.newRun('cave', s), c).name, '薬のカード'); } ok(n > 200 && pot >= 2, '報酬にアイテムが出る ' + n + ' ' + pot); }
// 第2弾の進化14個
ok(D.EVOS.length === 121 && D.EVOS.slice(8).every(e => e.k && !e.tmp && has('evo_' + D.EVOS.indexOf(e)) && e.els.every(k => D.ELS.includes(k))), '進化は121種（既存87＋新34）');
{ const run = C.newRun('forest', 1), P = C.derive(run), mkF = (...ks) => { run.balls = ks.map(k => C.mk(k, 3)); while (run.balls.length > 1) if (!C.fuse(run, 0, 1)) return null; return run.balls[0]; };
  for (const e of D.EVOS.slice(8)) { const z = mkF(...e.els); ok(z && D.EVOS[z.e] === e && C.spec(z, P)[e.k] && C.ballName(z) === e.name && has(C.ballImg(z)), '進化できる ' + e.name + ' ' + JSON.stringify(z)); }
  run.balls = [C.mk('fire', 3), C.mk('ice', 3), C.mk('thunder', 3)]; C.fuse(run, 0, 1); C.fuse(run, 0, 1); run.balls.push(C.mk('poison', 3)); ok(C.fuse(run, 0, 1) && C.ballName(run.balls[0]) === '創世の玉', '三重奏の玉＋毒 → 創世の玉');
  const t = mkF('thunder', 'rang'), z = mkF('ice', 'grav'); run.balls = [t, z]; const u = C.fuse(run, 0, 1); ok(u && u.e2 != null, '新しい進化どうしも極み玉になる'); }
// アイテム（2026-12-26 消耗品から改名・約50種）
{ const ks = Object.keys(D.ITEMS); ok(ks.length >= 50 && ks.every(k => D.ITEMS[k].name && ['potion', 'battle', 'map', 'passive'].includes(D.ITEMS[k].kind) && D.ITEMS[k].grp), 'アイテム50種以上・種類と分け方 ' + ks.length);
  ok(Object.keys(D.POTIONS).every(k => D.ITEMS[k].kind === 'potion' && D.ITEMS[k].drink && D.ITEMS[k].thr) && D.PCOLS.length >= Object.keys(D.POTIONS).length, '薬はみんな飲む・投げるがあり、色が足りる');
  ok(new Set(ks.map(k => D.ITEMS[k].desc || D.ITEMS[k].drink)).size === ks.length, 'アイテムの効き目が全部ちがう');
  const r = C.newRun('forest', 3); r.pc = {heal: 0, power: 1, haste: 2, ice: 3, poison: 4, thunder: 5}; ok(new Set(Object.keys(D.POTIONS).map(k => C.potCol(r, k)[0])).size === Object.keys(D.POTIONS).length, '前の版のセーブでも、増えた薬に別の色');
  let seenK = new Set(); for (let s = 0; s < 3000; s++) seenK.add(C.itemPick(C.newRun('cave', s), C.rng(s))); ok(seenK.size >= ks.filter(k=>!D.ITEMS[k].special).length - 1 && !seenK.has('mix') && !seenK.has('rare_gate_key'), 'くじで全部出る（まぜた薬・専用鍵は出ない） ' + seenK.size);
  const r2 = C.newRun('forest', 4); r2.items = [{p: 'smoke'}, {p: 'pot'}, {p: 'heal'}]; ok(!C.mix(r2, 0, 2) && C.itemName(r2, {p: 'smoke'}) === 'けむり玉' && C.itemCol(r2, {p: 'smoke'}) === null, '道具は壺でまぜられない・色はつかない'); }
// カース（2026-12-26 に23種へ）
ok(Object.keys(D.CURSES).length >= 20 && Object.values(D.CURSES).every(c => c.grp && c.good && c.bad && c.img), 'カース20種以上・分け方と絵');
ok(new Set(Object.values(D.CURSES).map(c => c.bad)).size === Object.keys(D.CURSES).length, 'カースのデメリットが全部ちがう');
{ const r = C.newRun('forest', 1, true); r.balls = [C.mk('fire', 3), C.mk('ice', 3)]; const a = C.derive(r); r.curses = ['shackle']; ok(!C.canFuse(r, r.balls[0], r.balls[1]) && C.derive(r).atk > a.atk + .29, '枷の玉: 合成できない・威力+30%');
  r.curses = ['thorn']; ok(C.itemMax(r) === 1, '茨の契約: アイテム1つまで'); r.items = [{p: 'heal'}, {p: 'ice'}]; C.apply(r, {k: 'item', it: {p: 'fire'}, r: 0}); ok(r.items.length === 2, '茨の契約: 既存2個は保持、新規追加不可');
  r.curses = ['oath']; r.stats.hp = -200; ok(C.derive(r).maxHp === 20, '灰の誓い: 他の代償でHPが30未満でも呪い取得で回復しない');
  r.curses = ['frenzy']; r.stats.bounce = -20; ok(C.derive(r).bounce === 2, '狂える星: はねる回数は2より下がらない'); }
// 雑魚を約4倍に（2026-12-26）: 1コース24種、動き16種がどのコースにもそろう、名前がかぶらない
for (const c of D.COURSES) { const l = D.EXTRA[c.id]; ok(l.length + 2 === (c.strictDepth?26:24) && new Set(l.map(q => q.id)).size === l.length && new Set(l.map(q => q.name)).size === l.length && l.filter(q => q.nw).every(q => D.ROLES[q.role]), '雑魚24種 ' + c.id); }
ok(new Set(Object.values(D.EXTRA).flat().filter(q => q.nw).map(q => q.role)).size === Object.keys(D.ROLES).length, '新しい動きが全部使われている');
{ // 届いた絵: 薬は冒険ごとの色の薬びん、壺と特別な雑魚は専用の絵
  for (let s = 0; s < 40; s++){ const run = C.newRun('forest', s), seen = new Set();
    for (const p of Object.keys(D.POTIONS)) { const im = C.itemImg({p}, run); seen.add(im); ok(/^ic_bottle_\d$/.test(im) && has(im), '薬びんの色の絵 ' + im); }
    ok(seen.size === Object.keys(D.POTIONS).length, '薬ごとに別の色 ' + s); ok(C.itemImg({p: 'mix', a: 'heal', b: 'ice'}, run) === C.itemImg({p: 'heal'}, run), 'まぜた薬は入れた1つめの色'); }
  ok(C.itemImg({p: 'heal'}) === 'ic_bottle' && has('ic_bottle'), '図鑑の薬は白い薬びん'); ok(C.itemImg({p: 'pot'}) === 'ic_pot' && has('ic_pot'), '合成の壺の絵');
  for (const k of ['sp_thief', 'sp_glutton', 'sp_pinata']) ok(has(k), '特別な雑魚の絵 ' + k);
  const old = C.newRun('forest', 3); old.pc = {heal: 0, power: 1, haste: 2, ice: 3, poison: 4, thunder: 5}; ok(has(C.itemImg({p: 'giant'}, old)), '前の版のセーブでも、増えた薬に絵がある');
}
for (let m = 0; m < 4; m++) { const R = C.rng(m + 5); let lo = 9; for (let k = 0; k < 3000; k++) lo = Math.min(lo, C.rollRar(R, 0, m)); ok(lo === m, `レア度の下限 ${m} が守られる（${lo}）`); } // 前は下限の行がコメントの中にあって効いていなかった
{ const run = C.newRun('forest', 2), R = C.rng(9); for (let k = 0; k < 200; k++) { const c = C.cards(run, R, 1, {min: 3})[0]; ok(c.r === 3, 'レジェンドのカード'); } }
for (const c of D.COURSES.map(c => c.id)) { const f = D.EXTRA[c].filter(q => q.nw); ok(f.length === (c==='overworld'?24:18) && f.every(q => !q.tmp && D.exImg(c, q) === `en_${c}_${q.id}` && has(`en_${c}_${q.id}`)), c + 'の新しい雑魚18体に専用の絵'); ok(new Set(f.map(q => D.exImg(c, q))).size === (c==='overworld'?24:18), c + 'の新しい雑魚の絵がかぶらない'); }
{ const it = Object.entries(D.ITEMS).filter(([k, q]) => q.kind !== 'potion' && k !== 'pot' && !q.special); ok(it.length === 44 && it.every(([k, q]) => C.itemImg({p: k}) === 'item_' + k && has('item_' + k)), 'アイテム44個に専用の絵'); ok(Object.entries(D.CURSES).every(([k, q]) => !q.tmp && has(q.img) && q.img !== 'fx_dark'), 'カースぜんぶに専用の絵'); ok(new Set(Object.values(D.CURSES).map(q => q.img)).size === Object.keys(D.CURSES).length, 'カースの絵がかぶらない'); }
for (const [c, ls] of Object.entries(D.DEEP_ART)) for (const l of ls) ok(has(`map_${c}_L${l}`) && has(`floor_${c}_L${l}`) && l >= 2 && l <= 3, `深い層の景色 ${c} ${l}層目`);
{ const bg = D.EVENTS.filter(e => e.bg); ok(bg.length === 9 && bg.every(e => has(e.bg)) && D.EVENTS.filter(e => !e.npc).every(e => e.bg), 'npcのいないできごと9つに専用の場面'); }
// 呪いの子（2026-12-27）: カースの悪い効果が反転する。良い効果はそのまま。ほかのキャラは変わらない
{
  const R0 = (ch, cs, bomb) => { const r = C.newRun('forest', 3); r.char = ch; r.curses = cs; r.bomb = bomb || null; return r; }, dv = (ch, cs, b) => C.derive(R0(ch, cs, b));
  ok(dv('', ['heart']).maxHp === 30 && dv('curse', ['heart']).maxHp === 85 && dv('curse', []).maxHp === 55, '呪いの子: こわれた心で最大HPが増える ' + [dv('', ['heart']).maxHp, dv('curse', ['heart']).maxHp]);
  ok(Math.abs(dv('curse', ['heart']).atk - (1 - .15 + .08 + .35)) < 1e-9, '呪いの子: 良い効果はそのまま＋呪印 ' + dv('curse', ['heart']).atk);
  ok(dv('curse', ['chain']).spd > dv('curse', []).spd && dv('curse', ['chain']).small === dv('', ['chain']).small && dv('', ['chain']).spd < dv('', []).spd, '呪いの子: 重い鎖で速くなり、小玉はそのまま');
  ok(dv('curse', ['eye']).def > 0 && dv('', ['eye']).def < 0, '呪いの子: 見つめる目で受けるダメージが減る');
  ok(dv('curse', ['echo']).bombs === dv('curse', []).bombs + 1 && dv('curse', ['echo']).bpow === 1.4 && !dv('curse', ['echo']).echo && dv('', ['echo']).echo, '呪いの子: 反響する爆弾で弾が消える＋ボム1つ多い');
  ok(dv('curse', ['crown']).thorn === -6 && dv('', ['crown']).thorn === 12, '呪いの子: いばらの冠で戦闘のはじめに回復');
  ok(dv('curse', ['star']).ehp < 1 && dv('', ['star']).ehp > 1 && dv('curse', ['flame']).heal === 1.5, '呪いの子: 堕ちた星・黒い炎');
  const all = Object.keys(D.CURSES); ok(Math.abs(dv('curse', all).atk - dv('curse', all.slice(0, 5)).atk - (dv('', all).atk - dv('', all.slice(0, 5)).atk)) < 1e-9, '呪いの子: 呪印の上がり幅は5つまで');
  for (const k of all) { const a = dv('curse', [k]), b = dv('curse', []); ok(a.maxHp >= b.maxHp && a.spd >= b.spd && a.def >= b.def && a.bounce >= b.bounce && a.ebul <= b.ebul && a.heal >= b.heal && a.ehp <= b.ehp && a.swarm <= b.swarm && a.thorn <= b.thorn && !a.wrath && !a.hunted && !a.lamp && !a.sandc && !a.night && !a.mask && !a.echo, '呪いの子: ' + k + ' で悪くならない'); ok(D.CURSE_INV[k], '反転の説明がある ' + k); }
  ok(C.itemMax(R0('curse', ['thorn'])) === D.ITEM_MAX + 2 && C.itemMax(R0('', ['thorn'])) === D.ITEM_MAX - 2, '呪いの子: 茨の契約でアイテムが多く持てる');
  { const r = R0('curse', ['shackle']); r.balls = [C.mk('fire', 2), C.mk('ice', 3)]; const z = C.fuse(r, 0, 1); ok(z && z.lv === 4, '呪いの子: 枷の玉で合成ができて Lv+1'); const r2 = R0('', ['shackle']); r2.balls = [C.mk('fire', 2), C.mk('ice', 3)]; ok(!C.fuse(r2, 0, 1), 'ふつうは枷の玉で合成できない'); }
  ok(Math.abs(dv('curse', all, 'seal').bpow / dv('curse', all).bpow - 2.25) < 1e-9 && dv('curse', [], 'seal').bpow === 1, '呪印の爆弾: カース5つまで強くなる');
  for (const c of D.CHARS) ok(c.bomb && D.BOMBS[c.bomb] && c.tr, 'キャラに初めの爆弾と特性 ' + c.name);
}

console.log(process.exitCode ? '失敗あり' : 'OK', n, '項目');

// 低確率の強敵の専用アーティファクトは、店・宝箱・報酬のくじに出ない
{ const run = C.newRun('forest', 3); let hit = 0; for (let i = 0; i < 4000; i++) { const a = C.artCard(run, C.rng(i), new Set(), 3, 1); if (a && a.a === 'forbid') hit++; } if (hit) { console.error('NG 禁呪の眼の手がくじに出た', hit); process.exit(1); } console.log('OK 禁呪の眼の手はくじに出ない'); }
