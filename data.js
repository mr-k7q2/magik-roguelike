'use strict';
// ゲームの数字と言葉はここにまとめる（ブラウザと node のテストの両方で読む）
(function (root) {
const TITLE = 'まほう玉ローグ', SUB = '（仮）', VERSION = '0.3.0';
// 見た目の順（合成シートの色の並びと同じ）
const ELS = ['fire','ice','thunder','pierce','split','bomb','poison','star','rainbow','moon'];
const BALLS = {
  moon:   {name:'月',   col:'#f5d9a8', desc:'敵のほうへ曲がる'},
  fire:   {name:'炎',   col:'#ff7a3a', desc:'当てると燃える'},
  ice:    {name:'氷',   col:'#9fdcff', desc:'おそくする・たまに凍る'},
  thunder:{name:'雷',   col:'#ffdc4a', desc:'近くの敵へ電気がとぶ'},
  pierce: {name:'針',   col:'#b377f0', desc:'敵をつきぬける'},
  split:  {name:'双子', col:'#9be8cc', desc:'当てると小玉が生まれる'},
  bomb:   {name:'爆弾', col:'#ff9a5a', desc:'当てるとまわりも爆発'},
  poison: {name:'毒',   col:'#9be03a', desc:'重なる毒でじわじわ減る'},
  star:   {name:'星',   col:'#ffc83a', desc:'会心が出やすい'},
  rainbow:{name:'虹',   col:'#ff9ad0', desc:'はねるたびに強くなる'},
};
// a=基準(形) b=相手(色)。 ordered の2つは順番ちがいで別の進化になる
const EVOS = [
  {a:'fire',   b:'bomb',    ordered:true, name:'溶岩玉',   col:'#ff6a2a', desc:'当てた場所に溶岩が残る'},
  {a:'ice',    b:'split',   name:'双晶玉',   col:'#b8ecff', desc:'氷のかけらが飛び散り、よく凍る'},
  {a:'thunder',b:'pierce',  name:'雷槍玉',   col:'#ffe24a', desc:'速い。つきぬけて電気が広がる'},
  {a:'poison', b:'fire',    name:'毒炎玉',   col:'#8fe04a', desc:'毒と炎のダメージが2倍'},
  {a:'rainbow',b:'star',    name:'流れ星玉', col:'#ffb0e0', desc:'3回はねると必ず会心'},
  {a:'bomb',   b:'fire',    ordered:true, name:'爆炎玉',   col:'#ffa040', desc:'とても大きな爆発'},
  {a:'moon',   b:'ice',     name:'氷月玉',   col:'#a8c8ff', desc:'強く追いかけて凍らせる'},
  {a:'pierce', b:'poison',  name:'毒針玉',   col:'#b070f0', desc:'つきぬけて猛毒。倒すと毒が広がる'},
];
const RAR = [{k:'common',name:'ノーマル',col:'#a06a3a'},{k:'rare',name:'レア',col:'#4a78c8'},{k:'epic',name:'エピック',col:'#8a44c8'},{k:'legend',name:'レジェンド',col:'#d89a1a'},{k:'curse',name:'カース',col:'#5d7d1c'}];
const pct = v => Math.round(v * 100) + '%';
const STATS = {
  atk:  {name:'こうげき',     img:'fx_fire',   v:[.10,.16,.24,.36], t:v=>`玉の威力 +${pct(v)}`},
  hp:   {name:'たいりょく',   img:'ic_heart',  v:[10,16,24,36],     t:v=>`最大HP +${v}（その分回復）`},
  spd:  {name:'いどう',       img:'fx_smoke',  v:[.06,.10,.14,.20], t:v=>`移動の速さ +${pct(v)}`},
  bspd: {name:'玉のはやさ',   img:'fx_star',   v:[.08,.12,.18,.26], t:v=>`玉の速さ +${pct(v)}`},
  crit: {name:'会心',         img:'fx_thunder',v:[.05,.08,.12,.18], t:v=>`会心の確率 +${pct(v)}`},
  small:{name:'小玉',         img:'b_moon',    v:[1,2,3,4],         t:v=>`いっしょに飛ぶ小玉 +${v}`},
  bounce:{name:'はずみ',      img:'fx_dark',   v:[1,2,3,5],         t:v=>`玉がはねる回数 +${v}`},
  def:  {name:'ぼうぎょ',     img:'fx_ice',    v:[.05,.08,.12,.18], t:v=>`受けるダメージ -${pct(v)}`},
  regen:{name:'ひとやすみ',   img:'fx_heal',   v:[2,4,6,9],         t:v=>`戦闘のあと HP +${v}`},
  bomb: {name:'ばくだん',     img:'ic_bomb',   v:[1,1,2,3],         t:v=>`1戦で使える爆弾 +${v}`, min:1},
};
const ARTS = {
  boots: {name:'羽のブーツ',   img:'ar_boots',  r:1, desc:'移動の速さ +20%'},
  heart: {name:'大きなハート', img:'ar_heart',  r:1, desc:'最大HP +25（その分回復）'},
  shield:{name:'まもりの盾',   img:'ar_shield', r:2, desc:'戦闘ごとに最初の1回を防ぐ'},
  key:   {name:'金のカギ',     img:'ar_key',    r:1, desc:'宝箱の中身が2つもらえる'},
  book:  {name:'星の魔導書',   img:'ar_book',   r:2, desc:'レアなカードが出やすい'},
  glass: {name:'砂時計',       img:'ar_glass',  r:2, desc:'敵の弾が20%おそくなる'},
  coin:  {name:'幸運のコイン', img:'ar_coin',   r:1, desc:'もらえるお金 +50%'},
  charm: {name:'月のお守り',   img:'ar_moon',   r:3, desc:'倒れても1回だけ HP40% で復活'},
  potion:{name:'赤い小びん',   img:'ic_potion', r:1, desc:'戦闘のあと HP +6'},
  scroll:{name:'合成の巻物',   img:'ic_scroll', r:2, desc:'Lv1 の玉でも合成できる'},
};
// カース: 高難易度の報酬だけに出る。強い効果 good と、引き換えの bad。1つのランで同じものは1回だけ
const CURSES = {
  heart: {name:'こわれた心',   good:'玉の威力 +70%',                 bad:'最大HP -30'},
  chain: {name:'重い鎖',       good:'いっしょに飛ぶ小玉 +5',         bad:'移動の速さ -18%'},
  eye:   {name:'見つめる目',   good:'会心の確率 +30%',               bad:'受けるダメージ +25%'},
  crown: {name:'いばらの冠',   good:'玉の威力 +45%・玉の速さ +15%',  bad:'戦闘のはじめに HP -6'},
  flame: {name:'黒い炎',       good:'すべての玉が燃やす・威力 +25%', bad:'HPの回復量が半分になる'},
  star:  {name:'堕ちた星',     good:'持っている玉すべて Lv+1',       bad:'敵のHP +20%'},
  blood: {name:'血のしずく',   good:'敵を倒すたび HP +1',            bad:'最大HP -20'},
  mirror:{name:'ゆがんだ鏡',   good:'玉がはねる回数 +6・玉の速さ +25%', bad:'敵の弾の速さ +25%'},
};
// 高難易度の強さ（ふつうを1としたときの倍率）
const HARD = {hp:1.55, dmg:1.35, count:1.4, cd:.85, spd:1.1, gold:1.5, luck:.6, curse:.4, curseElite:.65};
// 敵: shot=撃つ rush=近づく
const COURSES = [
  {id:'forest', name:'森',   lv:1, dim:'rgba(16,30,10,.52)',  bg:'#1c2a12', base:'#3a3018', bul:'#a8f05a', hp:1.00, dmg:1.00, shot:{name:'どんぐり魔法使い',pat:'single',cd:2.4}, rush:{name:'落ち葉魔法使い',pat:'chase',spd:1.75}},
  {id:'cave',   name:'洞窟', lv:2, dim:'rgba(14,10,34,.46)', bg:'#191628', base:'#24223a', bul:'#c58aff', hp:1.12, dmg:1.08, shot:{name:'水晶魔法使い',pat:'bounce',cd:2.5},   rush:{name:'結晶フード',pat:'dash',spd:1.6}},
  {id:'desert', name:'砂漠', lv:3, dim:'rgba(66,32,4,.40)',  bg:'#3a2410', base:'#6a4420', bul:'#ffb648', hp:1.24, dmg:1.16, shot:{name:'ターバン魔法使い',pat:'fan',cd:2.8},   rush:{name:'三日月の踊り子',pat:'zigzag',spd:2.2}},
  {id:'glacier',name:'氷河', lv:4, dim:'rgba(10,40,98,.56)', bg:'#16304a', base:'#2a5070', bul:'#a8ecff', hp:1.36, dmg:1.22, shot:{name:'雪の魔法使い',pat:'slow',cd:2.4},     rush:{name:'つららフード',pat:'slide',spd:2.3}},
  {id:'volcano',name:'火山', lv:5, dim:'rgba(18,4,2,.64)',   bg:'#200c08', base:'#24120e', bul:'#ff7a3a', hp:1.50, dmg:1.32, shot:{name:'マグマ魔法使い',pat:'burst',cd:2.9},   rush:{name:'黒曜の槍',pat:'boom',spd:2.1}},
  {id:'space',  name:'宇宙', lv:6, dim:'rgba(4,4,26,.30)',   bg:'#0c0c22', base:'#1a1a38', bul:'#ff9af0', hp:1.64, dmg:1.40, shot:{name:'惑星魔法使い',pat:'home',cd:2.8},     rush:{name:'星くずフード',pat:'warp',spd:1.9}},
  {id:'mirror', name:'鏡の大迷宮', lv:7, mirror:true, dim:'rgba(10,18,74,.50)', bg:'#10142c', base:'#1c2440', bul:'#e6b8ff', hp:1.80, dmg:1.48, shot:{name:'かけら帽子の魔法使い',pat:'twin',cd:2.6}, rush:{name:'ひび割れの鏡像',pat:'warp',spd:2.0}},
];
const ELITES = [
  {id:'knight', name:'石頭の騎士',     pats:['charge','fan3'], hp:1.1, shield:1},
  {id:'puppet', name:'人形つかい',     pats:['summon','single3'], hp:.9},
  {id:'seer',   name:'よみの占星術師', pats:['ring','home3'], hp:.95},
  {id:'gear',   name:'歯車の発明家',   pats:['spiral','fan3'], hp:1},
  {id:'hammer', name:'鉄槌の戦士',     pats:['slam','ring'], hp:1.25},
  {id:'shade',  name:'かげぼうし',     pats:['warpfan','home3'], hp:.85},
  {id:'mirror', name:'鏡の令嬢',       pats:['bouncers','warpfan'], hp:.9},
  {id:'bomber', name:'爆弾っ子',       pats:['lob','charge'], hp:1},
];
const BOSSES = {
  forest: [{name:'森の古木ドルイド', pats:['rain','ring','summon']}, {name:'キノコの王さま', pats:['lob','bouncers','summon']}],
  cave:   [{name:'水晶の大魔導士', pats:['fan5','rain','bouncers']}, {name:'コウモリ伯爵', pats:['warpfan','charge','home3']}],
  desert: [{name:'黄金のファラオ', pats:['beam','ring','summon']}, {name:'砂あらしの主', pats:['spiral','charge','rain']}],
  glacier:[{name:'氷の女王', pats:['ring','rain','fan5']}, {name:'雪だるま大王', pats:['bouncers','slam','summon']}],
  volcano:[{name:'溶岩の角魔王', pats:['slam','rain','fan5']}, {name:'灰と炎の魔法使い', pats:['spiral','lob','home3']}],
  space:  [{name:'土星の魔女', pats:['ring','beam','home3']}, {name:'ブラックホールの使者', pats:['pull','spiral','warpfan']}],
  mirror: [{name:'？？？', circle:true, pats:['fan5','clones','prism','ring','warpfan']}],
};
const NODES = {battle:'戦闘', elite:'エリート', rest:'休憩', chest:'宝箱', event:'イベント', shop:'ショップ', boss:'ボス'};
// 実績: 3段階。段階ごとに per が足される
const ACH = [
  {k:'w_forest', name:'森の葉',     cond:'森をクリア',   need:[1,3,8],  bon:'hp',    per:6,   t:v=>`最大HP +${v}`},
  {k:'w_cave',   name:'洞窟の結晶', cond:'洞窟をクリア', need:[1,3,8],  bon:'atk',   per:.04, t:v=>`玉の威力 +${pct(v)}`},
  {k:'w_desert', name:'砂漠の太陽', cond:'砂漠をクリア', need:[1,3,8],  bon:'gold0', per:20,  t:v=>`はじめのお金 +${v}`},
  {k:'w_glacier',name:'氷河の雪',   cond:'氷河をクリア', need:[1,3,8],  bon:'bspd',  per:.04, t:v=>`玉の速さ +${pct(v)}`},
  {k:'w_volcano',name:'火山の炎',   cond:'火山をクリア', need:[1,3,8],  bon:'bpow',  per:.15, t:v=>`爆弾の威力 +${pct(v)}`},
  {k:'w_space',  name:'宇宙の星',   cond:'宇宙をクリア', need:[1,3,8],  bon:'atk',   per:.06, t:v=>`玉の威力 +${pct(v)}`},
  {k:'nodmg',    name:'ハートの盾', cond:'無傷で戦闘に勝つ', need:[3,15,50], bon:'hp', per:5, t:v=>`最大HP +${v}`},
  {k:'bombk',    name:'爆弾名人',   cond:'爆弾で敵を倒す', need:[10,50,200], bon:'bpow', per:.12, t:v=>`爆弾の威力 +${pct(v)}`},
  {k:'fuse',     name:'虹の合成',   cond:'玉を合成する', need:[1,10,30], bon:'crit', per:.02, t:v=>`会心の確率 +${pct(v)}`},
  {k:'big',      name:'角のドクロ', cond:'エリートかボスを倒す', need:[1,10,40], bon:'atk', per:.03, t:v=>`玉の威力 +${pct(v)}`},
  {k:'chest',    name:'宝の箱',     cond:'宝箱を開ける', need:[3,15,50], bon:'luck', per:.06, t:v=>`レア運 +${pct(v)}`},
  {k:'kill',     name:'風のほうき', cond:'敵を倒す',     need:[50,400,2000], bon:'spd', per:.03, t:v=>`移動の速さ +${pct(v)}`},
];
const EVENTS = [
  {id:'fortune', npc:'npc_fortune', name:'旅の占い師', text:'「カードが きみを 呼んでいるよ」', ops:[
    {t:'運をためす', s:'半々で 70金 か HP-10', go:'gamble'}, {t:'カードを1枚引く', s:'30金 → レア以上のカード', cost:30, go:'draw'}, {t:'立ち去る', go:'leave'}]},
  {id:'gear', npc:'npc_gear', name:'歯車の博士', text:'「その玉、ちょっと 改造させてくれないか」', ops:[
    {t:'改造してもらう', s:'玉ひとつ Lv+1・HP-8', hp:8, go:'tune'}, {t:'部品を買う', s:'40金 → 小玉 +2', cost:40, go:'parts'}, {t:'立ち去る', go:'leave'}]},
  {id:'mirror', npc:'npc_mirror', name:'鏡の少女', text:'「鏡の中の玉は、すこし ちがう色」', ops:[
    {t:'鏡をのぞく', s:'玉ひとつが別の種類になり Lv+1', go:'swap'}, {t:'鏡をみがく', s:'HP-12 → 60金', hp:12, go:'polish'}, {t:'立ち去る', go:'leave'}]},
  {id:'ranger', npc:'npc_ranger', name:'地図の案内人', text:'「いい道を 知ってるぜ。どっちにする？」', ops:[
    {t:'近道を教わる', s:'HP +20', go:'heal20'}, {t:'宝のありかを聞く', s:'最大HP-8 → アーティファクト', go:'mapart'}, {t:'立ち去る', go:'leave'}]},
  {id:'stone', npc:null, name:'古い石碑', text:'苔むした石碑が、ぼんやり光っている。', ops:[
    {t:'祈る', s:'最大HP +10', go:'pray'}, {t:'お金を供える', s:'60金 → アーティファクト', cost:60, go:'offer'}, {t:'立ち去る', go:'leave'}]},
  {id:'tea', npc:'npc_granny', name:'お茶の時間', text:'「あら、いいところに。一杯どう？」', ops:[
    {t:'お茶をもらう', s:'HPを3割回復', go:'tea'}, {t:'毛布をもらう', s:'受けるダメージ -6%', go:'blanket'}, {t:'立ち去る', go:'leave'}]},
];
const API = {CURSES,HARD,TITLE,SUB,VERSION,ELS,BALLS,EVOS,RAR,STATS,ARTS,COURSES,ELITES,BOSSES,NODES,ACH,EVENTS,pct};
if (typeof module !== 'undefined') module.exports = API; else root.D = API;
})(typeof window !== 'undefined' ? window : globalThis);
