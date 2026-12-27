'use strict';
// ゲームの数字と言葉はここにまとめる（ブラウザと node のテストの両方で読む）
(function (root) {
const TITLE = 'リトルヘックス', SUB = 'LITTLE HEXES', /* 2026-12-27 春さんの決めた正式タイトル（保存データの鍵・リポジトリ名・URLは前のまま） */ VERSION = '0.21.0';
// 見た目の順（合成シートの色の並びと同じ）
const OLD_ELS = ['fire','ice','thunder','pierce','split','bomb','poison','star','rainbow','moon']; // 合成の絵（f_a_b）があるのはこの10種だけ
const NEW_ELS = ['vamp','accel','laser','bug','rang','blade','grav','wind','mirror','seed'];
const FORM_ELS = ['wave','aura','bolt','tornado','sat','quake','chain']; // 2026-12-26 玉以外のカタチ（春さんの決め。数字は仮・絵は仮） // 第2弾の基本の玉（2026-12-26）
const ELS = [...OLD_ELS, ...NEW_ELS, ...FORM_ELS];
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
  vamp:   {name:'吸血',   col:'#e0505a', desc:'当てると、ときどきHPが回復'},
  accel:  {name:'加速',   col:'#ff9a4a', desc:'はね返るたびに速く、強くなる'},
  laser:  {name:'レーザー', notama:true, col:'#8ac8ff', desc:'光のようにとても速く、つきぬける'},
  bug:    {name:'虫',     col:'#8aa850', desc:'当てると小さな虫が出て、敵を追いかける'},
  rang:   {name:'ブーメラン', col:'#c08ae0', desc:'遠くまで飛び、必ず戻る。戻りでも当たる'},
  blade:  {name:'刃',     notama:true, col:'#7a8ac8', desc:'つきぬけて切る。会心なら2回切る'},
  grav:   {name:'重力',   col:'#9a70c8', desc:'当たった場所へ、まわりの敵を引きよせる'},
  wind:   {name:'風',     col:'#9ad8c0', desc:'敵を大きくはじき飛ばす'},
  mirror: {name:'鏡',     col:'#f0d060', desc:'敵の弾に当たると、その弾を消す'},
  /* cdesc = 新しい形を「色」にしたときの効き目（仮・12/27 春さん「両方」） */
  wave:   {name:'波',     notama:true, form:'wave', fo:true, col:'#7ad0ff', cdesc:'敵を少し押し流す', desc:'弧のように広がって進み、壁で一度はね返る。まとめて当たる'},
  aura:   {name:'オーラ', notama:true, form:'aura', fo:true, col:'#c0f07a', cdesc:'当たった所に光の輪が少し残り、敵を削る', desc:'自分のまわりに広がり、近くの敵をずっと削る'},
  bolt:   {name:'雷撃',   notama:true, form:'bolt', fo:true, col:'#ffe95a', cdesc:'当たると、近くの敵へ1回飛び移る', desc:'撃った瞬間に敵へ落ち、近くの敵へ飛び移る'},
  tornado:{name:'竜巻',   notama:true, form:'tornado', fo:true, col:'#b8f0e0', cdesc:'当たると小さな竜巻が起き、まわりの敵を引きよせる', desc:'ゆっくり進み、まわりの敵を引きよせて削る'},
  sat:    {name:'衛星',   notama:true, form:'sat', fo:true, col:'#ffb0e0', cdesc:'敵を少し追いかける', desc:'自分のまわりを回り、ふれた敵を削る'},
  quake:  {name:'衝撃波', notama:true, form:'quake', fo:true, col:'#e0b070', cdesc:'当たった敵をおそくする', desc:'床を走る。壁で止まる。当たった敵はおそくなる'},
  chain:  {name:'鎖',     notama:true, form:'chain', fo:true, col:'#c8c8d8', cdesc:'当たった敵を一瞬つなぎとめる', desc:'当たった敵と、近くの敵2体をつないで切る'},
  seed:   {name:'種',     col:'#a07850', desc:'当たった場所に花が咲き、近くの敵を撃つ'},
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
// 第2弾の進化（注文書の14個）。k は効き目の名前
EVOS.push(
  {a:'thunder', b:'rang',   k:'tour', name:'巡りの雷玉',   col:'#ffe45a', desc:'当たると次の敵へ飛び、全員に当たってから戻ってくる'},
  {a:'ice',     b:'grav',   k:'zero', name:'絶対零度玉',   col:'#bfe8ff', desc:'当たると、まわりの敵をまとめて凍らせて止める'},
  {a:'vamp',    b:'blade',  k:'fang', name:'吸血鬼の牙玉', col:'#d0303a', desc:'つきぬけて切り、切るたびにHPが回復'},
  {a:'laser',   b:'blade',  k:'sword', name:'光の剣玉',     col:'#c8ecff', desc:'太い光の剣で、前をなぎはらう'},
  {a:'wind',    b:'thunder',k:'storm', name:'嵐の玉',       col:'#8ad0ff', desc:'はじき飛ばした敵に雷が落ちる'},
  {a:'bug',     b:'poison', k:'queen', name:'虫の女王玉',   col:'#9ad040', desc:'毒の虫の群れを生み出す'},
  {a:'seed',    b:'rainbow',k:'garden', name:'花園の玉',     col:'#ffa8d8', desc:'はね返った場所すべてに花が咲く'},
  {a:'accel',   b:'star',   k:'meteor', name:'加速流星玉',   col:'#ffc860', desc:'速くなるほど会心が出やすく、いちばん速いと必ず会心'},
  {els:['fire','ice','thunder'],           a:'fire', b:'ice',    k:'trio', name:'三重奏の玉',       col:'#ff9a60', desc:'当たるたびに、炎・氷・雷が順番に出る'},
  {els:['grav','moon','star'],             a:'grav', b:'moon',   k:'eater', name:'星喰いの玉',       col:'#5a3a8a', desc:'小さなブラックホールを作り、吸いこんだ敵に大ダメージ'},
  {els:['mirror','split','rainbow'],       a:'mirror', b:'split',k:'maze', name:'鏡の迷宮玉',       col:'#f0e0a0', desc:'消した敵の弾を、自分の玉に変える'},
  {els:['fire','ice','thunder','poison'],  a:'fire', b:'ice',    k:'genesis', name:'創世の玉',         col:'#fff0c0', desc:'当てた敵とまわりに、全部の属性の効果'},
  {els:['grav','blade','vamp','bomb'],     a:'grav', b:'blade',  k:'end', name:'終焉の玉',         col:'#801828', desc:'当たるたびにまわりを吸いこみ、切りきざむ'},
  {els:['rang','accel','moon','pierce'],   a:'rang', b:'accel',  k:'eternal', name:'永遠のブーメラン', col:'#ffd860', desc:'戻らずに、敵から敵へ飛び続ける（10秒）'},
);
EVOS.forEach(e => { e.els = e.els || [e.a, e.b]; }); // 材料の属性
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
  pouch: {name:'拡張のポーチ', img:'ar_pouch', r:2, desc:'玉の枠 +1'},
  bag:   {name:'旅人の大かばん', img:'ar_bag', r:3, desc:'玉の枠 +1'},
  // 第2弾（注文書の30個）。レア度は仮
  first:  {name:'先手の羽根',     img:'ar_first', r:1, desc:'戦闘で最初の1発は必ず会心'},
  backw:  {name:'背水のお守り',   img:'ar_backw', r:2, desc:'HPが半分以下のとき、威力 +40%'},
  neck:   {name:'ボスの首飾り',   img:'ar_neck', r:2, desc:'ボス戦の前にHPが全回復'},
  ribbon: {name:'長いリボン',     img:'ar_ribbon', r:1, desc:'コンボが切れるまでの時間 +1.5秒'},
  tree:   {name:'金のなる木',     img:'ar_tree', r:1, desc:'戦闘のたびにお金 +8'},
  ticket: {name:'割引券',         img:'ar_ticket', r:1, desc:'ショップが25%引き'},
  egg:    {name:'ふしぎな卵',     img:'ar_egg', r:2, desc:'3回戦うごとに、玉ひとつ Lv+1'},
  clock:  {name:'止まった時計',   img:'ar_clock', r:2, desc:'戦闘のはじめ3秒、敵が動かない'},
  spike:  {name:'とげの鎧',       img:'ar_spike', r:1, desc:'ぶつかってきた敵に10ダメージ'},
  iron:   {name:'鉄の心臓',       img:'ar_iron', r:1, desc:'最大HP +20、移動 -5%'},
  bombbag:{name:'予備の爆弾袋',   img:'ar_bombbag', r:1, desc:'爆弾 +1'},
  powder: {name:'火薬の指輪',     img:'ar_powder', r:2, desc:'爆弾の爆発が大きくなる'},
  /* 2026-12-27 爆弾ビルド（春さん）。絵: ti-yo 第10弾。数字は仮 */
  fuse:   {name:'長い導火線',     img:'ar_fuse', r:1, desc:'爆弾がたまりやすい（倒す数・コンボが少なくて済む）'},
  keg:    {name:'火薬だる',       img:'ar_keg', r:2, desc:'爆弾の威力 +60%・広さ +15%'},
  shrap:  {name:'はじける破片',   img:'ar_shrap', r:2, desc:'爆弾が爆発すると、玉が8方向に飛ぶ'},
  twin:   {name:'ふたごの火種',   img:'ar_twin', r:3, desc:'爆弾が0.5秒あとにもう一度、小さく爆発する'},
  fang:   {name:'狩人の牙',       img:'ar_fang', r:1, desc:'敵を5体倒すごとにHP +2'},
  orb:    {name:'水晶玉',         img:'ar_orb', r:1, desc:'会心の出やすさ +10%'},
  moon2:  {name:'二つ目の月',     img:'ar_moon2', r:1, desc:'小玉 +1'},
  spring: {name:'ばね',           img:'ar_spring', r:1, desc:'はね返る回数 +2'},
  tseed:  {name:'雷の種',         img:'ar_tseed', r:2, desc:'3回に1回、当てると電撃'},
  drum:   {name:'戦の太鼓',       img:'ar_drum', r:2, desc:'戦闘のはじめ10秒、威力 +50%'},
  tmap:   {name:'宝の地図',       img:'ar_tmap', r:2, desc:'宝箱の中身がひとつ増える'},
  purse:  {name:'欲ばりの財布',   img:'ar_purse', r:2, desc:'お金100ごとに威力 +5%'},
  mshield:{name:'鏡の盾',         img:'ar_mshield', r:3, desc:'5秒ごとに、敵の弾を1発はね返す'},
  shard:  {name:'星のかけら',     img:'ar_shard', r:2, desc:'レア以上の報酬が出やすい'},
  pot:    {name:'錬金術の釜',     img:'ar_pot', r:2, desc:'合成するたびに最大HP +3'},
  whet:   {name:'魔法の砥石',     img:'ar_whet', r:2, desc:'休憩で玉をみがくと Lv+2'},
  hmark:  {name:'狩人の印',       img:'ar_hmark', r:3, desc:'エリートの報酬にアーティファクトがかならず出る'},
  forbid: {name:'禁呪の眼の手',   img:'ar_forbid', r:3, sp:true, desc:'8秒ごとに、近くの敵3体へ呪いの光（玉の威力×3）'}, /* 禁呪の放浪者を倒したときだけ（店や宝箱には出ない）。2026-12-27 春さん */
  gear:   {name:'時計仕掛けの歯車', img:'ar_gear', r:2, desc:'10回撃つごとに、次の玉の威力が2倍'},
  scythe: {name:'死神の鎌',       img:'ar_scythe', r:3, desc:'HPが1割以下の敵を、すぐ倒す'},
  bells:  {name:'双子の鈴',       img:'ar_bells', r:3, desc:'玉を撃つとき、2割で同じ玉がもう1つ出る'},
  journal:{name:'冒険者の手帳',   img:'ar_journal', r:1, desc:'新しい玉を手に入れるたびにHP +5'},
};
// アイテムの薬（Muse の調査から。2026-12-26 春さんの判断で作る。数値は仮）
// 薬は、使うまで何の薬か分からない（未鑑定）。色と中身の組み合わせは、冒険ごとに変わる。飲むか投げるかで効き方がちがう
const POTIONS = {
  heal:    {name:'回復の薬', drink:'HPを3割回復',              thr:'落ちた所に、HPが回復する泉ができる（5秒）'},
  power:   {name:'力の薬',   drink:'15秒、玉の威力 +60%',       thr:'落ちた所で、大きく爆発する'},
  haste:   {name:'速さの薬', drink:'15秒、移動と玉の速さ +35%', thr:'落ちた所の敵が、おそくなる'},
  ice:     {name:'氷の薬',   drink:'8秒、受けるダメージが半分', thr:'落ちた所の敵が、凍る'},
  poison:  {name:'毒の薬',   drink:'HP -12（はずれ）',          thr:'落ちた所に、毒の霧が残る'},
  thunder: {name:'雷の薬',   drink:'10秒、当てるたびに電撃',    thr:'落ちた所から、まわりの敵に雷がとぶ'},
  fire:    {name:'炎の薬',   drink:'10秒、すべての玉が燃やす',  thr:'落ちた所が、6秒燃えつづける'},
  magnet:  {name:'磁石の薬', drink:'10秒、玉が敵のほうへ曲がる', thr:'落ちた所へ、まわりの敵を吸いよせる'},
  mist:    {name:'霧の薬',   drink:'4秒、姿が消えて当たらない', thr:'落ちた所の敵が、6秒弾を撃てない'},
  giant:   {name:'巨人の薬', drink:'12秒、玉が大きく重くなる',  thr:'落ちた所の敵が縮み、HPが4分の1減る'},
};
// アイテム（2026-12-26 春さんの決定で「消耗品」から改名し、約50種に）。持てるのは3つ。数値は仮
// kind: potion=薬（使うまで分からない、飲む／投げる） battle=戦闘の道具（押すとすぐ効く） map=マップで使う passive=持っているだけで効く
// grp: 図鑑の分け方。dark=不穏な品（強いが代償がある）
const ITEMS = {
  ...Object.fromEntries(Object.keys(POTIONS).map(k => [k, {kind:'potion', grp:'薬'}])),
  smoke:   {kind:'battle', grp:'戦闘の道具', name:'けむり玉',     desc:'4秒、敵の弾がねらいを外す'},
  ward:    {kind:'battle', grp:'戦闘の道具', name:'まもりの札',   desc:'次に受けるダメージを2回防ぐ'},
  sand:    {kind:'battle', grp:'戦闘の道具', name:'止まり砂',     desc:'2秒、敵と弾が止まる'},
  shardi:  {kind:'battle', grp:'戦闘の道具', name:'鏡のかけら',   desc:'画面の敵の弾をぜんぶ、玉にして敵へはね返す'},
  springs: {kind:'battle', grp:'戦闘の道具', name:'ばね靴',       desc:'10秒、くるっと回るのが待ち時間なしになり、当たらない時間も長くなる'},
  whistle: {kind:'battle', grp:'戦闘の道具', name:'呼び笛',       desc:'この戦闘のあいだ、小玉 +4'},
  barrel:  {kind:'battle', grp:'戦闘の道具', name:'火薬だる',     desc:'足もとに置く。2秒後に、ボムより大きく爆発（ボムは減らない）'},
  pinseed: {kind:'battle', grp:'戦闘の道具', name:'くす玉の種',   desc:'くす玉を3つ呼ぶ。倒すと小玉になって敵へ飛ぶ'},
  caltrop: {kind:'battle', grp:'戦闘の道具', name:'まきびし',     desc:'まわりに8秒まく。ふんだ敵はダメージを受けて、おそくなる'},
  rod:     {kind:'battle', grp:'戦闘の道具', name:'雷のくい',     desc:'足もとに立てる。8秒、近くの敵に雷を落とす'},
  sprout:  {kind:'battle', grp:'戦闘の道具', name:'花の苗',       desc:'まわりに、敵を撃つ花を3つ咲かせる'},
  rage:    {kind:'battle', grp:'戦闘の道具', name:'怒りの面',     desc:'HPを10払って、10秒 玉の威力が2倍'},
  soulb:   {kind:'battle', grp:'戦闘の道具', name:'魂吸いの鈴',   desc:'10秒、敵を倒すたびにHP +3'},
  chain:   {kind:'battle', grp:'戦闘の道具', name:'重りの鎖',     desc:'ボスやエリートを3秒しばって止める'},
  seal:    {kind:'battle', grp:'戦闘の道具', name:'封じの呪符',   desc:'8秒、ボスやエリートのギミックが効かなくなる'},
  scope:   {kind:'battle', grp:'戦闘の道具', name:'ねらいの眼鏡', desc:'10秒、会心の確率 +50%'},
  quick:   {kind:'battle', grp:'戦闘の道具', name:'つばめの羽',   desc:'10秒、玉がはやく手もとに戻り、たくさん撃てる'},
  stars:   {kind:'battle', grp:'戦闘の道具', name:'星の砂',       desc:'画面のすべての敵に、星が12こ降る'},
  decoy:   {kind:'battle', grp:'戦闘の道具', name:'身代わり人形', desc:'足もとに置く。8秒、敵の弾が人形をねらう'},
  feather: {kind:'passive', grp:'戦闘の道具', name:'よみがえりの羽', desc:'持っているだけで効く。戦闘で倒れたとき、1回だけHP3割で起き上がる（羽はなくなる）'},
  loupe:   {kind:'map', grp:'探索とお金', name:'鑑定のルーペ', desc:'持っている薬を、ぜんぶ鑑定する'},
  cat:     {kind:'map', grp:'探索とお金', name:'まねき猫',     desc:'次のショップの品が、ぜんぶ半額'},
  ckey:    {kind:'map', grp:'探索とお金', name:'宝箱のかぎ',   desc:'その場で小さな宝箱を開ける（アーティファクト1つ）'},
  amulet:  {kind:'map', grp:'探索とお金', name:'旅のお守り',   desc:'次の戦闘だけ、受けるダメージが半分'},
  whet2:   {kind:'map', grp:'探索とお金', name:'小さな砥石',   desc:'玉ひとつ Lv+1'},
  morph:   {kind:'map', grp:'探索とお金', name:'へんげの粉',   desc:'基本の玉ひとつを、まだ持っていない基本の玉に変える（Lvはそのまま）'},
  reroll:  {kind:'map', grp:'探索とお金', name:'引き直しの札', desc:'次の報酬のカードを、1回引き直せる'},
  goldbag: {kind:'map', grp:'探索とお金', name:'金貨のふくろ', desc:'その場で 50金にかえる'},
  oldmap:  {kind:'map', grp:'探索とお金', name:'古い地図',     desc:'次の宝箱の中身が、ひとつ増える'},
  candle:  {kind:'map', grp:'探索とお金', name:'祈りのろうそく', desc:'カースをひとつ消す'},
  fruit:   {kind:'map', grp:'探索とお金', name:'命の木の実',   desc:'最大HP +8'},
  pot:     {kind:'map', grp:'組み合わせ', name:'合成の壺',     desc:'薬を2つ入れると、両方の効き目をもつ「まぜた薬」になる。1回で割れる'},
  mix:     {kind:'potion', grp:'組み合わせ', name:'まぜた薬', desc:'合成の壺で作る。2つの薬の効き目を、いっしょに出す'},
  catal:   {kind:'battle', grp:'組み合わせ', name:'属性の触媒',   desc:'10秒、とける・感電などの属性の組み合わせが、いつでも起きて1.5倍になる'},
  fusec:   {kind:'map',    grp:'組み合わせ', name:'合成の触媒',   desc:'次の合成で、できた玉が Lv+1'},
  rain:    {kind:'battle', grp:'組み合わせ', name:'雨雲',         desc:'まわりの敵をみんな濡らす（雷の玉で感電する）'},
  oil:     {kind:'battle', grp:'組み合わせ', name:'油のつぼ',     desc:'まわりの敵に油をかける（炎の玉で引火して爆発する）'},
  incense: {kind:'battle', grp:'組み合わせ', name:'毒の香',       desc:'10秒、当てるたびに毒が2つ重なる'},
  twin:    {kind:'battle', grp:'組み合わせ', name:'写し身の札',   desc:'この戦闘のあいだ、いちばん強い玉がもう1つふえる'},
  fuse:    {kind:'battle', grp:'組み合わせ', name:'ボムの芯',     desc:'この戦闘のあいだ、ボム +2'},
  // 不穏な品: 灰の世界から流れついた、力と代償の品
  ashcup:  {kind:'battle', grp:'不穏な品', dark:true, name:'灰の聖杯',   desc:'HPを半分にして、この戦闘のあいだ 玉の威力 +60%'},
  bonebell:{kind:'battle', grp:'不穏な品', dark:true, name:'骨の鈴',     desc:'鳴らすと、画面の雑魚のHPが半分になる。かわりに、ボスやエリートが怒る'},
  eyejar:  {kind:'map',    grp:'不穏な品', dark:true, name:'目玉の瓶',   desc:'カースをひとつ受けるかわりに、レジェンドのカードを1枚引く'},
  hollow:  {kind:'battle', grp:'不穏な品', dark:true, name:'虚ろの仮面', desc:'8秒、敵から見えなくなる（ねらわれない）。終わると、HP -8'},
  bloodink:{kind:'map',    grp:'不穏な品', dark:true, name:'血のインク', desc:'最大HP -10 で、玉ひとつ Lv+2'},
  emberh:  {kind:'battle', grp:'不穏な品', dark:true, name:'残り火の心臓', desc:'HPが1割以下のとき使うと、HPが半分まで戻り、5秒当たらない'},
};
for (const [k, q] of Object.entries(POTIONS)) Object.assign(ITEMS[k], q);
const PCOLS = [['赤い薬', '#e05a5a', '赤'], ['青い薬', '#5a8ae0', '青'], ['緑の薬', '#5ac06a', '緑'], ['黄色い薬', '#e0c040', '黄'], ['紫の薬', '#a05ae0', '紫'], ['白い薬', '#d8d8e0', '白'], ['だいだい色の薬', '#f0903a', '橙'], ['桃色の薬', '#f29ac8', '桃'], ['水色の薬', '#7ad8e8', '水'], ['黒い薬', '#4a4458', '黒']];
const ITEM_MAX = 3; // 持てるアイテムの数
// 合成の壺: 薬を2つ入れると、両方の効き目をもつ「まぜた薬」になる（使いきり）
const POT = {name:'合成の壺', desc:'薬を2つ入れると、両方の効き目をもつ「まぜた薬」になる。1回で割れる'};
// 爆弾（注文書の8個）。エピック以上の報酬で出る。持てるのは1種類で、新しく取ると入れかわる（仮の決まり）
const BOMBS = {
  ice:      {name:'氷の爆弾',     desc:'爆発した場所の敵を凍らせる'},
  thunder:  {name:'雷の爆弾',     desc:'爆発のあと、まわりの敵に雷がつながる'},
  poison:   {name:'毒の霧',       desc:'しばらく毒の霧が残る'},
  hole:     {name:'ブラックホール', desc:'敵を吸いこんでから爆発する'},
  sand:     {name:'時の砂時計',   desc:'3秒間、敵と弾が止まる'},
  flower:   {name:'癒しの花',     desc:'爆発のかわりにHPが回復する'},
  firework: {name:'花火',         desc:'小さな爆発が何回も続く'},
  barrier:  {name:'鏡の結界',     desc:'しばらく、敵の弾をはね返す壁ができる'},
  /* キャラの初めの爆弾（2026-12-27。報酬やお店には出ない。絵は仮） */
  starf:    {name:'星花',         desc:'ふつうより広く爆発する', ch: true, img: 'bo_firework'},
  stitch:   {name:'影縫い',       desc:'爆発した場所の敵を、影でしばらく止める', ch: true, img: 'bo_hole'},
  meteor:   {name:'流星',         desc:'まわりの敵に、星が6つ降る', ch: true, img: 'b_star'},
  root:     {name:'根の檻',       desc:'爆発した場所の敵を、根でしばらく動けなくする', ch: true, img: 'b_seed'},
  seal:     {name:'呪印',         desc:'持っているカースが多いほど強く爆発する（5つまで）', ch: true, img: 'cu_heart'},
};
const bombImg = k => (BOMBS[k] && BOMBS[k].img) || 'bo_' + k;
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
  // 2026-12-26 追加（16種）。灰の世界のしるし。強い力と、それに見合う代償。詰みにならないよう、HPは1で止まり、最大HPは30より下がらない
  hunger: {grp:'体と回復',   name:'飢えた玉',     good:'敵を倒すたびに HP +2',              bad:'戦闘のはじめに HP -4'},
  shackle:{grp:'玉',         name:'枷の玉',       good:'玉の威力 +50%',                    bad:'玉の合成ができない（進化のカードはもらえる）'},
  frenzy: {grp:'玉',         name:'狂える星',     good:'玉の速さ +40%',                    bad:'玉がはねる回数 -3'},
  ghost:  {grp:'動きと守り', name:'亡霊のしるし', good:'くるっと回る待ち時間が半分・当たらない時間が長い', bad:'敵の弾の速さ +15%'},
  thorn:  {grp:'動きと守り', name:'茨の契約',     good:'ダメージを受けると、近くの敵にその2倍を返す', bad:'アイテムを2つまでしか持てない'},
  swarm:  {grp:'敵',         name:'群れの呪い',   good:'敵を倒すたびに お金 +1',            bad:'戦闘の敵の数 +30%'},
  wrath:  {grp:'敵',         name:'怒りの残り火', good:'エリートとボスのお金が2倍',          bad:'エリートとボスが、はじめから怒っている'},
  hunted: {grp:'敵',         name:'狩られる者',   good:'宝箱をもう1つ開けられる',            bad:'2層目からの戦闘に、盗っ人がかならず2体出る'},
  lamp:   {grp:'時と闇',     name:'消えかけの灯', good:'玉の威力 +35%',                    bad:'危ない床の予告が短くなる'},
  sand:   {grp:'時と闇',     name:'砕けた砂時計', good:'玉の威力 +40%',                    bad:'戦闘が90秒をこえると、1秒ごとに HP -1（1で止まる）'},
  night:  {grp:'時と闇',     name:'長い夜',       good:'会心の確率 +25%',                  bad:'まわりが暗く、遠くが見えにくい'},
  mask:   {grp:'時と闇',     name:'白い仮面',     good:'エリートのギミックが効かない',        bad:'ボスの必殺技が3回になる'},
  greed:  {grp:'灰の契約',   name:'欲深き指輪',   good:'もらえるお金 +80%',                bad:'休憩で休めない（玉をみがくことはできる）'},
  oath:   {grp:'灰の契約',   name:'灰の誓い',     good:'レアなカードが、とても出やすい',      bad:'戦闘のたびに最大HP -2（30より下がらない）'},
  echo:   {grp:'灰の契約',   name:'反響する爆弾', good:'ボムの威力が2倍',                  bad:'ボムを置いても、敵の弾が消えない'},
};
for (const [k, q] of Object.entries(CURSES)) { q.grp = q.grp || {heart:'体と回復', blood:'体と回復', chain:'動きと守り', eye:'動きと守り', crown:'敵', flame:'玉', star:'敵', mirror:'玉'}[k]; q.img = q.img || (['heart','chain','eye','crown','flame','star','blood','mirror'].includes(k) ? 'cu_' + k : 'fx_dark'); q.tmp = q.img === 'fx_dark'; } // 新しいカースの絵は届くまで仮
// 高難易度の強さ（ふつうを1としたときの倍率）
const HARD = {hp:1.55, dmg:1.35, count:1.4, cd:.85, spd:1.1, gold:1.5, luck:.6, curse:.4, curseElite:.65};
// 敵: shot=撃つ rush=近づく
const COURSES = [
  {id:'forest', name:'森',   lv:1, dim:'rgba(16,30,10,.52)',  bg:'#1c2a12', base:'#3a3018', bul:'#a8f05a', hp:1.00, dmg:1.00, shot:{name:'どんぐり魔法使い',pat:'single',cd:2.4}, rush:{name:'落ち葉魔法使い',pat:'chase',spd:1.75}},
  {id:'cave',   name:'洞窟', lv:2, dim:'rgba(14,10,34,.46)', bg:'#191628', base:'#24223a', bul:'#c58aff', hp:1.14, dmg:1.08, shot:{name:'水晶魔法使い',pat:'bounce',cd:2.5},   rush:{name:'結晶フード',pat:'dash',spd:1.6}},
  {id:'desert', name:'砂漠', lv:3, dim:'rgba(66,32,4,.40)',  bg:'#3a2410', base:'#6a4420', bul:'#ffb648', hp:1.0, dmg:.95, shot:{name:'ターバン魔法使い',pat:'fan',cd:2.8},   rush:{name:'三日月の踊り子',pat:'zigzag',spd:2.2}},
  {id:'glacier',name:'氷河', lv:4, dim:'rgba(10,40,98,.56)', bg:'#16304a', base:'#2a5070', bul:'#a8ecff', hp:1.28, dmg:1.18, shot:{name:'雪の魔法使い',pat:'slow',cd:2.4},     rush:{name:'つららフード',pat:'slide',spd:2.3}},
  {id:'volcano',name:'火山', lv:5, dim:'rgba(18,4,2,.64)',   bg:'#200c08', base:'#24120e', bul:'#ff7a3a', hp:1.26, dmg:1.16, shot:{name:'マグマ魔法使い',pat:'burst',cd:2.9},   rush:{name:'黒曜の槍',pat:'boom',spd:2.1}},
  {id:'space',  name:'宇宙', lv:6, dim:'rgba(4,4,26,.30)',   bg:'#0c0c22', base:'#1a1a38', bul:'#ff9af0', hp:1.2, dmg:1.08, shot:{name:'惑星魔法使い',pat:'home',cd:2.8},     rush:{name:'星くずフード',pat:'warp',spd:1.9}},
  {id:'mirror', name:'鏡の大迷宮', lv:7, mirror:true, dim:'rgba(22,50,118,.16)', bg:'#9fb8d8', base:'#7f97bd', bul:'#e6b8ff', hp:1.44, dmg:1.26, fast:1.3, shot:{name:'かけら帽子の魔法使い',pat:'twin',cd:2.6}, rush:{name:'ひび割れの鏡像',pat:'warp',spd:2.0}},
];
const ELITES = [
  {id:'knight', name:'石頭の騎士',     pats:['charge','fan3'], hp:1.1, shield:1, gim:'front'},
  {id:'puppet', name:'人形つかい',     pats:['summon','single3'], hp:.9, gim:'guard'},
  {id:'seer',   name:'よみの占星術師', pats:['ring','home3'], hp:.95, gim:'reflect'},
  {id:'gear',   name:'歯車の発明家',   pats:['spiral','fan3'], hp:1, gim:'thorns'},
  {id:'hammer', name:'鉄槌の戦士',     pats:['slam','ring'], hp:1.25, gim:'armor'},
  {id:'shade',  name:'かげぼうし',     pats:['warpfan','home3'], hp:.85, gim:'phase'},
  {id:'mirror', name:'鏡の令嬢',       pats:['bouncers','warpfan'], hp:.9, gim:'reflect'},
  {id:'bomber', name:'爆弾っ子',       pats:['lob','charge'], hp:1, gim:'trail'},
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
  {k:'rare',     name:'禁呪をしのいだ者', cond:'低確率の強敵を倒す', need:[1,2,3], bon:'gold0', per:15, t:v=>`はじめのお金 +${v}`},
];
const EVENTS = [
  {id:'fortune', npc:'npc_fortune', name:'旅の占い師', text:'「カードが きみを 呼んでいるよ」', ops:[
    {t:'運をためす', s:'半々で 70金 か HP-10', go:'gamble'}, {t:'カードを1枚引く', s:'30金 → レア以上のカード', cost:30, go:'draw'}, {need:'star', t:'星の玉でカードを照らす', s:'タダで エピック以上のカード', go:'draw2'}, {t:'立ち去る', go:'leave'}]},
  {id:'gear', npc:'npc_gear', name:'歯車の博士', text:'「その玉、ちょっと 改造させてくれないか」', ops:[
    {t:'改造してもらう', s:'玉ひとつ Lv+1・HP-8', hp:8, go:'tune'}, {t:'部品を買う', s:'40金 → 小玉 +2', cost:40, go:'parts'}, {need:'thunder', t:'雷の玉で機械を動かす', s:'玉ふたつ Lv+1', go:'tune2'}, {t:'立ち去る', go:'leave'}]},
  {id:'mirror', npc:'npc_mirror', name:'鏡の少女', text:'「鏡の中の玉は、すこし ちがう色」', ops:[
    {t:'鏡をのぞく', s:'玉ひとつが別の種類になり Lv+1', go:'swap'}, {t:'鏡をみがく', s:'HP-12 → 60金', hp:12, go:'polish'}, {need:'moon', t:'月の玉を鏡にうつす', s:'玉ひとつ Lv+2', go:'tune3'}, {t:'立ち去る', go:'leave'}]},
  {id:'ranger', npc:'npc_ranger', name:'地図の案内人', text:'「いい道を 知ってるぜ。どっちにする？」', ops:[
    {t:'近道を教わる', s:'HP +20', go:'heal20'}, {t:'宝のありかを聞く', s:'最大HP-8 → アーティファクト', go:'mapart'}, {need:'fire', t:'炎の玉でたき火をする', s:'HPをぜんぶ回復', go:'fire'}, {t:'立ち去る', go:'leave'}]},
  {id:'stone', npc:null, name:'古い石碑', text:'苔むした石碑が、ぼんやり光っている。', ops:[
    {t:'祈る', s:'最大HP +10', go:'pray'}, {t:'お金を供える', s:'60金 → アーティファクト', cost:60, go:'offer'}, {need:'rainbow', t:'虹の玉をかざす', s:'タダで アーティファクト', go:'offer'}, {t:'立ち去る', go:'leave'}]},
  {id:'tea', npc:'npc_granny', name:'お茶の時間', text:'「あら、いいところに。一杯どう？」', ops:[
    {t:'お茶をもらう', s:'HPを3割回復', go:'tea'}, {t:'毛布をもらう', s:'受けるダメージ -6%', go:'blanket'}, {need:'ice', t:'氷の玉でお茶を冷やす', s:'最大HP +15', go:'iced'}, {t:'立ち去る', go:'leave'}]},
  // 代償つき（Muse の調査から）。力をもらうかわりに、何かを差し出す
  {id:'shrine', npc:null, name:'あやしい祠', text:'古い祠から、低い声がする。「代わりに、何をくれる？」', ops:[
    {t:'体を差し出す', s:'最大HP-12 → 玉ひとつ Lv+2', go:'shrine_hp'}, {t:'のろいを受ける', s:'カースひとつ → レア以上のアーティファクト', go:'shrine_cu'}, {need:'poison', t:'毒の玉を供える', s:'毒の力で カースをひとつ消す', go:'uncurse'}, {t:'立ち去る', go:'leave'}]},
  {id:'fountain', npc:null, name:'光る泉', text:'すき通った泉が、ゆらゆら光っている。', ops:[
    {t:'金貨を投げる', s:'25金 → HPを5割回復', cost:25, go:'coin'}, {t:'泉の水を飲む', s:'半々で 最大HP+8 か HP-10', go:'drink'}, {t:'玉をひとつ沈める', s:'玉ひとつを失う → 140金・最大HP+10', go:'sink'}, {t:'立ち去る', go:'leave'}]},
  {id:'altar', npc:null, name:'血の祭壇', text:'赤い石の祭壇。ふれると、玉がざわめく。', ops:[
    {t:'血をささげる', s:'HP-20 → 玉ぜんぶ Lv+1', hp:20, go:'blood'}, {t:'玉をひとつささげる', s:'玉ひとつを失う → アーティファクト2つ', go:'sac'}, {need:'bomb', t:'爆弾の玉で祭壇を壊す', s:'中から 100金と ボム+1', go:'smash'}, {t:'立ち去る', go:'leave'}]},
  // 深い層だけの、ほの暗いできごと（ダークファンタジー。数値は仮）。layer: その層から出る。hidden: ときどきしか出ない「隠しイベント」
  {id:'bonealtar', npc:null, layer:2, name:'骨の祭壇', text:'白い骨を積んだ祭壇。ろうそくの火が、こちらへ傾いた。', ops:[
    {t:'持ち物をささげる', s:'アイテムひとつを失う → エピック以上のカード', go:'bone_item'}, {t:'命をささげる', s:'HPが1になる → 玉ふたつ Lv+2', go:'bone_life'}, {need:'poison', t:'毒の玉で骨をとかす', s:'骨の中から 不穏な品をひとつ', go:'bone_dark'}, {t:'立ち去る', go:'leave'}]},
  {id:'ashaltar', npc:null, layer:3, name:'灰の祭壇', text:'灰が、雪のように降りつもっている。祭壇の上に、冷たい王冠。', ops:[
    {t:'金貨をすべてささげる', s:'50金以上 → アーティファクト2つ', go:'ash_gold'}, {t:'呪いを2つ受ける', s:'カース2つ → レジェンドのカード', go:'ash_curse'}, {need:'fire', t:'炎の玉で灰を燃やす', s:'HP-20 → カースをすべて消す', go:'ash_burn'}, {t:'立ち去る', go:'leave'}]},
  {id:'pilgrim', npc:null, layer:2, hidden:true, name:'灰の巡礼者', text:'顔のない巡礼者が、灯を抱えて座っている。「道は、まだ長い」', ops:[
    {t:'灰をかぶる', s:'カースひとつ → 玉ひとつ Lv+2・60金', go:'pil_ash'}, {t:'灯を分けてもらう', s:'25金 → アイテム「灰の聖杯」', cost:25, go:'pil_cup'}, {need:'moon', t:'月の玉で道を照らす', s:'カースをひとつ消し、最大HP +6', go:'pil_moon'}, {t:'立ち去る', go:'leave'}]},
  {id:'grave', npc:null, layer:2, hidden:true, name:'眠る騎士の墓', text:'さびた剣が、墓に突き立っている。だれかが、ずっと見張っている気がする。', ops:[
    {t:'墓をあばく', s:'7割で エピック以上のアーティファクト／3割で カース「怒りの残り火」', go:'grave_dig'}, {t:'花を供える', s:'20金 → HPを3割回復・カースをひとつ消す', cost:20, go:'grave_flower'}, {need:'ice', t:'氷の玉で剣をしずめる', s:'剣をもらう → 玉の威力 +8%', go:'grave_sword'}, {t:'立ち去る', go:'leave'}]},
  {id:'bell', npc:null, layer:3, hidden:true, name:'沈黙の鐘楼', text:'音のしない鐘が、ゆっくり揺れている。鳴らせば、何かが目をさます。', ops:[
    {t:'鐘を鳴らす', s:'最大HP-8 → レジェンドのカード', go:'bell_ring'}, {t:'鐘の下で眠る', s:'HPをぜんぶ回復 → カースひとつ', go:'bell_sleep'}, {need:'thunder', t:'雷の玉で鐘を打つ', s:'鐘がわれて 120金・ボム +1', go:'bell_break'}, {t:'立ち去る', go:'leave'}]},
];
// 図鑑の説明（絵の名前 → 文）
const NOTE = {
  el_rare_maskbook:'本が開いている間は、正面からの玉が半分しか効かない。技のあと本が閉じた2秒がねらい目。頁は一度だけ戻ってくる', el_rare_eyemage:'4つの眼が光線を撃つ。眼は玉で壊せて、壊すと8秒止まる。眼が3つ以上あると術師に玉が効きにくい', sp_wanderer:'現れてから10秒は何もしない。そのあいだに逃げ門から逃げられる。こちらが攻撃すると戦いが始まる。大きな禁呪のあとは、しばらくへたりこむ',
  en_forest_shot:'どんぐりの杖で、まっすぐな弾を1発ずつ撃つ。', en_forest_rush:'落ち葉をまとって、まっすぐ近づいてくる。',
  en_cave_shot:'壁ではね返る水晶の弾を撃つ。', en_cave_rush:'赤い線を見せたあと、いっきに突進する。',
  en_desert_shot:'3方向に広がる弾を撃つ。', en_desert_rush:'左右にゆれながら、すばやく近づく。',
  en_glacier_shot:'当たると足がおそくなる雪の弾を撃つ。', en_glacier_rush:'氷の上をすべるように近づく。急には曲がれない。',
  en_volcano_shot:'弾を3発つづけて撃つ。', en_volcano_rush:'倒すと、その場で爆発する。はなれて倒そう。',
  en_space_shot:'こちらを追いかける弾を撃つ。', en_space_rush:'輪が出た場所へワープしてくる。',
  en_mirror_shot:'左右の鏡うつしに、2つの弾を同時に撃つ。', en_mirror_rush:'ひび割れた鏡のすがた。すぐそばへワープしてくる。',
  el_knight:'正面からの玉は、盾で半分ほど防ぐ。後ろをねらおう。', el_puppet:'糸をあやつって、仲間を呼び出す。', el_seer:'輪の弾と、追いかける弾で行き先をふさぐ。', el_gear:'歯車のように、ぐるぐると弾をまき続ける。',
  el_hammer:'高くとび上がって、鉄槌をふり下ろす。赤い輪から逃げよう。', el_shade:'姿がうすい。ワープしては弾を広げてくる。', el_mirror:'壁ではね返る弾と、ワープを使う。', el_bomber:'赤い輪の場所へ、爆弾を投げこむ。',
  boss_forest_0:'森でいちばん古い木。根の魔法で足もとをねらう。', boss_forest_1:'胞子の床を広げ、はねる弾と仲間で追いつめる。', boss_cave_0:'水晶を降らせ、はね返る弾で洞窟をうめる。', boss_cave_1:'ワープと突進をくり返す、夜の伯爵。',
  boss_desert_0:'太い光線を放つ、黄金の王。', boss_desert_1:'うずまく弾と突進で、砂あらしを起こす。', boss_glacier_0:'輪のように広がる氷の弾で、足をおそくする。', boss_glacier_1:'はねる雪玉を投げ、空からふってくる。',
  boss_volcano_0:'とび上がって大地をゆらし、火の雨を降らせる。', boss_volcano_1:'灰のうずと、追いかける炎をあやつる。', boss_space_0:'星の輪と光線を使う、土星の主。', boss_space_1:'まわりのものを、すべて引きよせる。',
  en_forest_boar:"大きな牙で、まっすぐ突っこんでくる。",
  en_forest_flower:"大きな口から、種の弾を吐き出す。",
  en_forest_imp:"葉っぱの帽子をかぶった小さな悪魔。群れでやってくる。",
  en_forest_treant:"根っこで歩く大木。とてもかたく、ゆっくり近づく。",
  en_cave_bats:"暗やみから、群れで飛んでくる。",
  en_cave_slime:"倒すと、ぷるんと2つに分かれる。",
  en_cave_mimic:"宝箱のふりをして、床に罠をしかける。",
  en_cave_lizard:"槍をかまえて、いっきに突っこんでくる。",
  en_desert_scorpion:"砂の上を、すばやく突っこんでくる。",
  en_desert_cactus:"トゲを飛ばしてくる。",
  en_desert_mummy:"包帯の兵隊。何体もまとめて起き上がる。",
  en_desert_worm:"砂の中の巨大な虫。体力がとても多い。",
  en_glacier_wolf:"雪をけって、まっすぐ突っこんでくる。",
  en_glacier_fairy:"冷たい弾で、足をおそくする。",
  en_glacier_yeti:"大きくてかたい。ゆっくり追いかけてくる。",
  en_glacier_golem:"氷の盾で、正面からの玉を防ぐ。横か後ろをねらおう。",
  en_volcano_salamander:"炎をまとって突っこんでくる。",
  en_volcano_slime:"倒すと、2つに分かれて飛びちる。",
  en_volcano_imp:"すばしっこい小鬼。群れでおそってくる。",
  en_volcano_hound:"炎の犬。速くて、しつこい。",
  en_space_jelly:"壁の上をふわふわ飛んで近づいてくる。",
  en_space_golem:"隕石のかたまり。とてもかたい。",
  en_space_alien:"追いかけてくる光線の弾を撃つ。",
  en_space_beast:"星でできた獣。いっきに飛びかかってくる。",
  en_mirror_fairy:"鏡の中から、光の弾を撃つ。",
  en_mirror_hand:"鏡の面で、正面からの玉をはね返す。横か後ろをねらおう。",
  en_mirror_shadow:"本物そっくりの影。群れでせまってくる。",
  en_mirror_clown:"床にいたずらの罠をしかける。赤い輪から離れよう。",
  boss_forest_2_0:"花びらの弾をまき、つるの仲間を呼ぶ。",
  boss_forest_1_1:"星の杖で森を守る魔女。ねらって曲がる星と、うずを巻く魔法を撃つ。",
  boss_forest_2_1:"花の王冠をかぶった女王。つぼみの弾を山なりに投げ、つるの仲間を呼ぶ。",
  boss_forest_3_0:"森の奥にすむ、古い悪魔。消えては現れ、闇の雨を降らせる。",
  boss_forest_3_1:"森のすべてを知る王。本を読みながら、正確に追いつめる。",
  boss_cave_1_1:"宝石の力で、はねる弾と追いかける弾を使い分ける。",
  boss_cave_2_0:"水晶の生えたゴーレム。とび上がって地面をゆらす。",
  boss_cave_2_1:"光るスライムたちの母。子どもを呼び、はねる弾をばらまく。",
  boss_cave_3_1:"目は見えないが、音で居場所をさぐる竜。光線を吐く。",
  boss_desert_1_0:"星の動きを読み、光の輪と星の雨を降らせる。",
  boss_desert_1_1:"蛇をあやつる魔女。うずまく弾で囲んでくる。",
  boss_desert_2_1:"砂漠の主のような大サソリ。毒の弾を投げ、突進する。",
  boss_desert_3_1:"墓所を守る番人。ミイラ兵を呼びおこす。",
  boss_glacier_1_1:"長いひげの老魔導士。吹雪の弾を降らせる。",
  boss_glacier_2_1:"氷の妖精たちの女王。舞うように弾を広げる。",
  boss_glacier_3_0:"雪男たちの長老。大きな体で地面をゆらす。",
  boss_glacier_3_1:"氷河の奥で眠っていた竜。凍える光線を吐く。",
  boss_volcano_1_1:"火山で魔法の道具を打つ鍛冶屋。熱い鉄を投げる。",
  boss_volcano_2_0:"炎の翼の鳥。火の粉をうずまきに広げる。",
  boss_volcano_2_1:"溶岩の中を泳ぐ大トカゲ。重い突進をくり返す。",
  boss_volcano_3_1:"小鬼たちの親分。子分を呼んで、どっしりと戦う。",
  boss_space_1_1:"天文台の博士。星の軌道を計算して弾を撃つ。",
  boss_space_2_0:"星の海を泳ぐクジラ。まわりのものを吸いこむ。",
  boss_space_2_1:"隕石ゴーレムたちの王。隕石の雨を降らせる。",
  boss_space_3_1:"空飛ぶ円盤の船長。光線と部下で攻めてくる。",
  boss_mirror_1_0:"いつも二人いっしょの魔女。鏡のように動きを合わせる。",
  boss_mirror_1_1:"仮面の奇術師。消えては現れ、光を三つに分ける。",
  boss_mirror_2_0:"ガラスの羽の蝶。光の粉をうずまきにまく。",
  boss_mirror_2_1:"三面鏡が動き出したもの。光を何本にも分ける。",
  boss_mirror_0:'白い宮殿の奥で待つ、黄色いローブのだれか。名前も顔も、だれも知らない。',
};
// 層: 1コースは3つの層。深い層ほど敵が強く、種類が増え、景色が禍々しくなる。ボスは各層に2体の候補
const LAYERS = [
  {name:'第1層', hp:1.00, dmg:1.00, pre:'',          kinds:['shot', 'rush']},
  {name:'第2層', hp:2.4, dmg:1.38, pre:'怒れる',    kinds:['shot', 'rush', 'brute', 'heavy'], pulse:'', tint:'rgba(70,0,60,.24)',  vein:'rgba(255,60,140,', veins:6,  wall:'rgba(90,10,70,.28)', aura:'#c040a0', wisp:8},
  {name:'第3層', hp:3.8, dmg:1.7, pre:'禍々しき',  kinds:['shot', 'rush', 'brute', 'heavy', 'dark', 'fiend'], pulse:'blood', tint:'rgba(60,0,10,.40)', vein:'rgba(255,40,40,', veins:14, wall:'rgba(110,0,20,.42)', aura:'#ff2a2a', wisp:16},
];
// コースごとの深い層の雰囲気（なければ LAYERS のまま＝禍々しく）。宇宙は混沌に、鏡は燦燦と
const DEEP = {
  space:  [{tint:'rgba(30,0,70,.22)', vein:'rainbow', veins:8, wall:'rgba(80,20,140,.25)', aura:'#b060ff', wisp:10, pulse:''},
           {tint:'rgba(20,0,50,.34)', vein:'rainbow', veins:18, wall:'rgba(120,0,160,.35)', aura:'#ff40ff', wisp:18, pulse:'chaos'}],
  mirror: [{tint:'rgba(255,236,190,.16)', vein:'rgba(255,214,120,', veins:6, wall:'rgba(255,230,160,.22)', aura:'#ffe27a', wisp:0, motes:12, pulse:''},
           {tint:'rgba(255,246,215,.28)', vein:'rgba(255,240,170,', veins:12, wall:'rgba(255,240,190,.36)', aura:'#fff2a0', wisp:0, motes:24, pulse:'shine'}],
};
// 開発用の調整案（まだ正式ではない。URL に ?debug&tune=A などを付けたときだけ効く）。L[0]=1層（変えない）・L[1]=2層・L[2]=3層
// eHp/eDmg=敵のHP・攻撃の倍率、spd=新しい雑魚の弾の速さ、cd=攻撃の頻度（大きいほど多い）、rng=攻撃を始める間合い、dmg=新しい雑魚の攻撃の重さ、mix=新しい雑魚の割合、combo=1つの波に入れる攻撃の系統の数
const TUNES = {
  A: {name:'数字だけ（HPと攻撃を上げる）', L:[null, {eHp:1.15, eDmg:1.3}, {eHp:1.3, eDmg:1.7}]},
  B: {name:'攻撃の質（弾速・射程・頻度）', L:[null, {spd:1.15, cd:1.2, rng:1.15, dmg:1.15}, {spd:1.3, cd:1.4, rng:1.3, dmg:1.35}]},
  D: {name:'C＋弾をさらに速く・多く（予告は同じ）', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3}]},
  E: {name:'D＋敵の攻撃を少し重く', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eDmg:1.15}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eDmg:1.3}]},
  F: {name:'D＋敵のHPと攻撃を少し上げる', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.15, eDmg:1.25}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.3, eDmg:1.5}]},
  G: {name:'D＋敵のHPと攻撃をもっと上げる', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, eDmg:1.4}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, eDmg:1.8}]},
  H: {name:'D＋すべての敵の攻撃の回数を増やす・HP少し上げる（攻撃の重さは変えない）', L:[null, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, cdAll:1.35, cdBig:1.25}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, cdAll:1.7, cdBig:1.5}]},
  I: {name:'H＋攻撃の回数をもっと増やす', L:[null, {spd:1.3, cd:1.7, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.35}, {spd:1.55, cd:2.2, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, cdAll:2.0, cdBig:1.7}]},
  J: {name:'H＋雑魚のスキル・2・3層のエリートとボスを強く・ボスの波（回ってよける）・うしろのコースほど攻撃を広く速く', L:[{skill:1}, {spd:1.3, cd:1.5, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.25, cdAll:1.35, cdBig:1.4, bigHp:1.2, skill:1, wave:{v:6.5, f:1}}, {spd:1.55, cd:1.9, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.5, cdAll:1.7, cdBig:1.8, bigHp:1.4, skill:1, wave:{v:7.5, f:1.3}}], co:{space:{eHp:1.2, cdAll:1.2, cd:1.15}, volcano:{cd:1.05}, mirror:{cd:1.1}}},
  K: {name:'J＋攻撃の回数とボスの波をもっと多く・HPを少し上げる（3.5秒で撃てるぶん）', L:[{skill:1}, {spd:1.3, cd:1.7, rng:1.2, dmg:1.35, mix:.8, combo:2, eHp:1.35, cdAll:1.6, cdBig:1.6, bigHp:1.3, skill:1, wave:{v:6.5, f:1.3}}, {spd:1.55, cd:2.2, rng:1.35, dmg:1.7, mix:.9, combo:3, eHp:1.7, cdAll:2.1, cdBig:2.1, bigHp:1.6, skill:1, wave:{v:7.5, f:1.7}}], co:{space:{eHp:1.2, cdAll:1.2, cd:1.15}, volcano:{cd:1.05}, mirror:{cd:1.1}}},
  L: {name:'K＋攻撃の回数・ボスの波・HPをさらに（ある程度・上手の自動プレイヤーで約50%をめざす）', L:[{skill:1}, {spd:1.35, cd:1.9, rng:1.25, dmg:1.35, mix:.85, combo:2, eHp:1.45, cdAll:1.85, cdBig:1.8, bigHp:1.4, skill:1, wave:{v:6.8, f:1.5}}, {spd:1.6, cd:2.5, rng:1.4, dmg:1.7, mix:.9, combo:3, eHp:1.9, cdAll:2.5, cdBig:2.4, bigHp:1.8, skill:1, wave:{v:7.8, f:2}}], co:{space:{eHp:1.2, cdAll:1.2, cd:1.15}, volcano:{cd:1.05}, mirror:{cd:1.1}}},
  M: {name:'L＋コースの順に難しく（砂漠を上げる・宇宙はとくに）', L:[{skill:1}, {spd:1.35, cd:1.9, rng:1.25, dmg:1.35, mix:.85, combo:2, eHp:1.45, cdAll:1.85, cdBig:1.8, bigHp:1.4, skill:1, wave:{v:6.8, f:1.5}}, {spd:1.6, cd:2.5, rng:1.4, dmg:1.7, mix:.9, combo:3, eHp:1.9, cdAll:2.5, cdBig:2.4, bigHp:1.8, skill:1, wave:{v:7.8, f:2}}], co:{cave:{cdAll:1.03, cd:1.03}, desert:{eHp:1.24, cdAll:1.06, cd:1.06}, glacier:{eHp:1.05, cdAll:1.09, cd:1.09}, volcano:{eHp:1.14, cdAll:1.12, cd:1.12}, space:{eHp:1.33, cdAll:1.25, cd:1.25}, mirror:{eHp:1.18, cdAll:1.3, cd:1.3}}},
  N: {name:'M を新しい報酬とお店に合わせて少しゆるめる（HPと攻撃の回数を約2割下げる）', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.03, cd:1.03}, desert:{eHp:1.24, cdAll:1.06, cd:1.06}, glacier:{eHp:1.05, cdAll:1.09, cd:1.09}, volcano:{eHp:1.14, cdAll:1.12, cd:1.12}, space:{eHp:1.33, cdAll:1.25, cd:1.25}, mirror:{eHp:1.18, cdAll:1.3, cd:1.3}}},
  O: {name:'N＋コースごとに敵の数と仕掛けを増やす（HPはあまり上げない）。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.03, cd:1.03, cnt:1.1}, desert:{eHp:1.24, cdAll:1.06, cd:1.06, cnt:1.2, sk2:1}, glacier:{eHp:1.1, cdAll:1.1, cd:1.1, cnt:1.25, sk2:1, gim2:1, ebs:1.2, waveF:1.2}, volcano:{eHp:1.15, cdAll:1.15, cd:1.15, cnt:1.3, sk2:1, gim2:1, waveF:1.2}, space:{eHp:1.33, cdAll:1.25, cd:1.25, cnt:1.35, sk2:1, gim2:1, ebs:1.15, waveF:1.3}, mirror:{eHp:1.2, cdAll:1.3, cd:1.3, cnt:1.45, sk2:1, gim2:1, waveF:1.4}}},
  O2: {name:'O をもっと強く（敵の数・3層の雑魚はスキル3つ）。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.03, cd:1.03, cnt:1.15}, desert:{eHp:1.24, cdAll:1.06, cd:1.06, cnt:1.35, sk2:1}, glacier:{eHp:1.1, cdAll:1.1, cd:1.1, cnt:1.6, sk2:1, sk3:1, gim2:1, ebs:1.2, waveF:1.3}, volcano:{eHp:1.15, cdAll:1.15, cd:1.15, cnt:1.55, sk2:1, sk3:1, gim2:1, waveF:1.3}, space:{eHp:1.33, cdAll:1.25, cd:1.25, cnt:1.7, sk2:1, sk3:1, gim2:1, ebs:1.15, waveF:1.5}, mirror:{eHp:1.2, cdAll:1.3, cd:1.3, cnt:1.7, sk2:1, sk3:1, gim2:1, waveF:1.5}}},
  O3: {name:'O2 をさらに（洞くつ・氷河・宇宙を中心に敵の数と弾）。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.08, cd:1.08, cnt:1.35, sk2:1}, desert:{eHp:1.24, cdAll:1.06, cd:1.06, cnt:1.35, sk2:1}, glacier:{eHp:1.1, cdAll:1.3, cd:1.25, cnt:1.9, sk2:1, sk3:1, gim2:1, ebs:1.35, waveF:1.6}, volcano:{eHp:1.15, cdAll:1.2, cd:1.2, cnt:1.75, sk2:1, sk3:1, gim2:1, waveF:1.4}, space:{eHp:1.33, cdAll:1.4, cd:1.35, cnt:2.0, sk2:1, sk3:1, gim2:1, ebs:1.3, waveF:1.8}, mirror:{eHp:1.2, cdAll:1.35, cd:1.35, cnt:1.9, sk2:1, sk3:1, gim2:1, waveF:1.6}}},
  O4: {name:'O3 から 宇宙・鏡をさらに、氷河を少し、砂漠を少しゆるめる。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{cave:{cdAll:1.08, cd:1.08, cnt:1.35, sk2:1}, desert:{eHp:1.2, cdAll:1.05, cd:1.05, cnt:1.25, sk2:1}, glacier:{eHp:1.1, cdAll:1.35, cd:1.3, cnt:2.0, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:1.7}, volcano:{eHp:1.15, cdAll:1.2, cd:1.2, cnt:1.75, sk2:1, sk3:1, gim2:1, waveF:1.4}, space:{eHp:1.33, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:2.1}, mirror:{eHp:1.2, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.2, waveF:2.0}}},
  O5: {name:'O4 に 森・洞くつ・砂漠の2〜3層の敵の数と攻撃の回数を足す（適当なプレイでは勝てないように）。O3 から 宇宙・鏡をさらに、氷河を少し、砂漠を少しゆるめる。上手な自動プレイヤーで 7・4・3・3・2・2・1（8回中）をめざす', L:[{skill:1}, {spd:1.3, cd:1.6, rng:1.2, dmg:1.3, mix:.8, combo:2, eHp:1.25, cdAll:1.5, cdBig:1.45, bigHp:1.2, skill:1, wave:{v:6.6, f:1.25}}, {spd:1.5, cd:2.0, rng:1.35, dmg:1.55, mix:.9, combo:3, eHp:1.55, cdAll:2.0, cdBig:1.9, bigHp:1.45, skill:1, wave:{v:7.4, f:1.6}}], co:{forest:{from2:1, cnt:1.3, cdAll:1.12, cd:1.12, sk2:1}, cave:{from2:1, cdAll:1.15, cd:1.15, cnt:1.6, sk2:1}, desert:{eHp:1.2, cdAll:1.12, cd:1.12, cnt:1.5, sk2:1}, glacier:{eHp:1.1, cdAll:1.35, cd:1.3, cnt:2.0, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:1.7}, volcano:{eHp:1.15, cdAll:1.2, cd:1.2, cnt:1.75, sk2:1, sk3:1, gim2:1, waveF:1.4}, space:{eHp:1.33, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.4, waveF:2.1}, mirror:{eHp:1.2, cdAll:1.55, cd:1.5, cnt:2.3, sk2:1, sk3:1, gim2:1, ebs:1.2, waveF:2.0}}},
  C: {name:'質＋複合配置（系統のちがう攻撃を同じ波に）', L:[null, {spd:1.15, cd:1.2, rng:1.15, dmg:1.15, mix:.75, combo:2}, {spd:1.3, cd:1.4, rng:1.3, dmg:1.35, mix:.85, combo:3}]},
};
const FAM = {mortar:'床', bomber:'床', burrow:'床', mason:'床', sniper:'狙い', kite:'狙い', orbit:'狙い', homing:'狙い', fan:'広がり', wave:'広がり', ring:'広がり', lancer:'近接', feint:'近接', summon:'支援', healer:'支援', aura:'支援'}; // 攻撃の系統
// 2・3層の雑魚: id, 名前, 出る層, 役割（shot撃つ・rush突っこむ・swarm群れ・tank かたい大型・split分裂・trap罠・shield盾持ち・fly飛ぶ）
const EXTRA_ADD = [];
// 2026-12-26 雑魚を約4倍に。1コースに 1層目4・2層目6・3層目8 を足す（攻撃の動き role は16種、ROLES に説明）。絵が届くまでは仮の絵（tmp）
// 3層目は、灰と祈りの世界から来た、不穏な者たち
const ROLES = {
  homing:'ゆっくり曲がって追いかける弾を撃つ。動き続ければ当たらない。',
  fan:'少しためてから、扇のように5つの弾を広げる。すき間に入ろう。',
  wave:'うねる弾を2つ撃つ。波の谷間をくぐろう。',
  ring:'光ってためてから、まわりに輪の弾を放つ。光ったら離れよう。',
  mortar:'足もとに印をつけて、少しあとに降らせる。印が出たら動こう。',
  kite:'近づくと逃げて、離れると撃つ。壁ぎわに追いこもう。',
  lancer:'赤い線で向きを見せてから、まっすぐ突く。線の横へよけよう。',
  feint:'白い線で突くふりをして止まり、すきを見せる（このとき玉が1.5倍効く）。本当の突進は赤い線。',
  summon:'ときどき小さな手下を呼ぶ。先に倒すと楽になる。',
  healer:'近くの仲間を回復する。緑の光でつながった仲間より先に倒そう。',
  aura:'まわりの仲間を守る。近くの敵には、玉が半分しか効かない。',
  bomber:'近づくと光り、1秒後に爆発する。光ったら離れよう。',
  burrow:'地面にもぐり、輪の出た所からとび出して弾をまく。もぐっている間は当たらない。',
  mason:'こちらのまわりに壁を生やして、道をふさぐ。玉で壊せる。',
  sniper:'長い線でねらってから、速い弾を1発撃つ。線が消える前に横へ。',
  orbit:'こちらのまわりを回りながら撃つ。回る向きの逆へ動こう。',
};
const EXTRA2 = {
  forest: [[1,'mossling','苔の見習い','fan'],[1,'sporer','胞子まき','mortar'],[1,'acornguard','どんぐり衛兵','kite'],[1,'leafling','木の葉の使い魔','orbit'],
    [2,'shroomdancer','毒きのこの踊り子','ring'],[2,'vinesprite','つる編みの精','mason'],[2,'sapslug','樹液のなめくじ','wave'],[2,'honeybee','蜜吸い蜂','homing'],[2,'mosstortoise','苔むした亀','aura'],[2,'pollenpipe','花粉の吹き矢','sniper'],
    [3,'barkwitch','黒い樹皮の呪い師','healer'],[3,'rootcrawler','根の這い手','burrow'],[3,'rotgiant','腐れ葉の巨人','lancer'],[3,'maskdeer','仮面の鹿','feint'],[3,'eyefruit','目玉の果実','bomber'],[3,'oldwarden','古木の墓守','summon'],[3,'ashmoth','灰の羽虫','homing'],[3,'hollowknight','うつろな森の騎士','lancer']],
  cave: [[1,'gemapprentice','宝石みがきの見習い','fan'],[1,'dripcaller','しずく呼び','mortar'],[1,'lanternmole','ランタンもぐら','kite'],[1,'crystalwisp','水晶のひとだま','orbit'],
    [2,'glowworm','光る地虫','burrow'],[2,'stalaguard','つららの番兵','mason'],[2,'echobat','こだまコウモリ','wave'],[2,'oreeater','鉱石くい','aura'],[2,'gemspitter','宝石はき','sniper'],[2,'mushkeeper','きのこの番人','healer'],
    [3,'blindmonk','盲目の祈り手','ring'],[3,'chainminer','鎖の坑夫','lancer'],[3,'deepeye','深淵の目','homing'],[3,'bonelamp','骨のランプ持ち','summon'],[3,'shardwraith','かけらの亡霊','feint'],[3,'cryingstone','泣く石像','mortar'],[3,'tunnelmaw','坑道の口','bomber'],[3,'darkcrystal','黒水晶のかたまり','aura']],
  desert: [[1,'sandscribe','砂文字の見習い','wave'],[1,'jarmage','つぼの魔法使い','mortar'],[1,'dunehopper','砂丘とび','kite'],[1,'sunwisp','日だまりの精','orbit'],
    [2,'beetleroller','ふんころがし','lancer'],[2,'mirageimp','かげろうの小鬼','feint'],[2,'thornlizard','とげトカゲ','fan'],[2,'oasisfrog','オアシスがえる','healer'],[2,'sandshark','砂ザメ','burrow'],[2,'brickgolem','れんがゴーレム','mason'],
    [3,'cursedpriest','呪われた神官','ring'],[3,'tombscarab','墓守のスカラベ','summon'],[3,'ashjackal','灰色ジャッカル','lancer'],[3,'hourglassman','砂時計の男','sniper'],[3,'wrapwitch','包帯の魔女','aura'],[3,'sunkenking','沈んだ王の影','homing'],[3,'saltstatue','塩の像','bomber'],[3,'gravedigger','墓掘り','mortar']],
  glacier: [[1,'frostscribe','霜の見習い','fan'],[1,'snowtosser','雪玉なげ','mortar'],[1,'pengmage','ペンギンの魔法使い','kite'],[1,'flakewisp','雪のひとだま','orbit'],
    [2,'iceseal','氷のアザラシ','lancer'],[2,'aurorafish','オーロラ魚','wave'],[2,'snowmole','雪もぐら','burrow'],[2,'icebuilder','氷の大工','mason'],[2,'frostowl','霜のフクロウ','sniper'],[2,'hotspring','湯気の精','healer'],
    [3,'frozenbride','凍えた花嫁','ring'],[3,'icelancer','氷槍の亡者','lancer'],[3,'mournbell','弔いの鐘つき','summon'],[3,'paleyeti','青白い雪男','feint'],[3,'shiverghost','ふるえる亡霊','homing'],[3,'icecoffin','氷の棺','aura'],[3,'avalanche','なだれの化身','mortar'],[3,'frostbomb','凍った火薬樽','bomber']],
  volcano: [[1,'emberscribe','火の粉の見習い','fan'],[1,'magmatoss','溶岩なげ','mortar'],[1,'coalkid','石炭っ子','kite'],[1,'flamewisp','火のひとだま','orbit'],
    [2,'lavaeel','溶岩ウナギ','wave'],[2,'ashmole','灰もぐら','burrow'],[2,'forgeimp','かじ場の小鬼','mason'],[2,'fireant','火アリの兵隊','lancer'],[2,'smokebird','けむり鳥','sniper'],[2,'pumicehealer','軽石の癒し手','healer'],
    [3,'burnedmonk','焼けた修道士','ring'],[3,'chainedbeast','鎖つきの獣','feint'],[3,'cinderqueen','燃えさしの女王','summon'],[3,'obsidianknight','黒曜石の騎士','lancer'],[3,'magmaheart','溶岩の心臓','bomber'],[3,'ashpriest','灰の司祭','aura'],[3,'brimstone','硫黄のかたまり','mortar'],[3,'hellwatcher','見張りの目','homing']],
  space: [[1,'starscribe','星読みの見習い','wave'],[1,'cometcaller','ほうき星呼び','mortar'],[1,'moonhopper','月うさぎ','kite'],[1,'satellite','小さな衛星','orbit'],
    [2,'ufo','円盤','sniper'],[2,'nebulaslug','星雲なめくじ','homing'],[2,'warpimp','ワープ小僧','burrow'],[2,'asteroid','小惑星','lancer'],[2,'robotmedic','おくすりロボ','healer'],[2,'gravitycube','重力キューブ','mason'],
    [3,'voidpriest','虚空の神官','ring'],[3,'eyecluster','目玉の星座','homing'],[3,'blackstar','黒い星','bomber'],[3,'starshepherd','星の羊飼い','summon'],[3,'silentastronaut','声のない宇宙飛行士','feint'],[3,'orbitking','軌道の王','aura'],[3,'darkcomet','黒いほうき星','lancer'],[3,'quasar','またたく核','fan']],
  mirror: [[1,'glassscribe','ガラス文字の見習い','fan'],[1,'prismcaller','プリズム呼び','mortar'],[1,'reflectkid','うつしっ子','kite'],[1,'shardwisp','かけらのひとだま','orbit'],
    [2,'twinmask','ふたご仮面','feint'],[2,'kaleido','万華鏡の虫','wave'],[2,'glasssmith','ガラス職人','mason'],[2,'mirrorlancer','鏡の槍兵','lancer'],[2,'lenseye','レンズの目','sniper'],[2,'polisher','鏡みがき','healer'],
    [3,'brokenbride','割れた鏡の花嫁','ring'],[3,'faceless','顔のない客','burrow'],[3,'echoqueen','残像の女王','summon'],[3,'crackedking','ひびの王','aura'],[3,'shadowtwin','影のふたご','homing'],[3,'glassbomb','ガラスの爆弾魔','bomber'],[3,'lightthief','光どろぼう','lancer'],[3,'prismgod','虹の偶像','mortar']],
};
const EN_ART = ['forest', 'cave', 'desert', 'glacier', 'volcano', 'space', 'mirror']; // 新しい雑魚の専用の絵が届いたコース（届くまでは同じ層の雑魚の絵を借りる）
for (const [c, l] of Object.entries(EXTRA2)) for (const [layer, id, name, role] of l) EXTRA_ADD.push([c, {id, name, layer, role, tmp: !EN_ART.includes(c), nw: true}]);
const EXTRA = {
  forest: [{"id": "boar", "name": "牙イノシシ", "layer": 2, "role": "rush"}, {"id": "flower", "name": "人食い花", "layer": 2, "role": "shot"}, {"id": "imp", "name": "森の小悪魔", "layer": 3, "role": "swarm"}, {"id": "treant", "name": "歩く大木", "layer": 3, "role": "tank"}],
  cave: [{"id": "bats", "name": "コウモリの群れ", "layer": 2, "role": "swarm"}, {"id": "slime", "name": "光るスライム", "layer": 2, "role": "split"}, {"id": "mimic", "name": "宝箱ミミック", "layer": 3, "role": "trap"}, {"id": "lizard", "name": "地底のトカゲ人", "layer": 3, "role": "rush"}],
  desert: [{"id": "scorpion", "name": "サソリ", "layer": 2, "role": "rush"}, {"id": "cactus", "name": "サボテンの精", "layer": 2, "role": "shot"}, {"id": "mummy", "name": "ミイラ兵", "layer": 3, "role": "swarm"}, {"id": "worm", "name": "砂のワーム", "layer": 3, "role": "tank"}],
  glacier: [{"id": "wolf", "name": "雪オオカミ", "layer": 2, "role": "rush"}, {"id": "fairy", "name": "氷の妖精", "layer": 2, "role": "shot"}, {"id": "yeti", "name": "雪男", "layer": 3, "role": "tank"}, {"id": "golem", "name": "つららのゴーレム", "layer": 3, "role": "shield"}],
  volcano: [{"id": "salamander", "name": "火トカゲ", "layer": 2, "role": "rush"}, {"id": "slime", "name": "溶岩スライム", "layer": 2, "role": "split"}, {"id": "imp", "name": "小鬼インプ", "layer": 3, "role": "swarm"}, {"id": "hound", "name": "炎の魔犬", "layer": 3, "role": "rush"}],
  space: [{"id": "jelly", "name": "星くずクラゲ", "layer": 2, "role": "fly"}, {"id": "golem", "name": "隕石ゴーレム", "layer": 2, "role": "tank"}, {"id": "alien", "name": "宇宙人", "layer": 3, "role": "shot"}, {"id": "beast", "name": "星座の獣", "layer": 3, "role": "rush"}],
  mirror: [{"id": "fairy", "name": "鏡の妖精", "layer": 2, "role": "shot"}, {"id": "hand", "name": "動く手鏡", "layer": 2, "role": "shield"}, {"id": "shadow", "name": "影の分身", "layer": 3, "role": "swarm"}, {"id": "clown", "name": "仮面の道化", "layer": 3, "role": "trap"}],
};
for (const [c, q] of EXTRA_ADD) EXTRA[c].push(q); // 新しい雑魚を足す
// 雑魚の絵の名前。新しい雑魚は絵が届くまで、同じ層の今の雑魚の絵を借りる（tmp）
for (const [c, l] of Object.entries(EXTRA)) for (const q of l) if (q.nw && !NOTE[`en_${c}_${q.id}`]) NOTE[`en_${c}_${q.id}`] = (q.layer === 3 ? '灰と祈りの世界から来た、不穏な者。' : '') + ROLES[q.role]; // 新しい雑魚の図鑑の説明
const exImg = (c, q) => { if (!q.tmp) return `en_${c}_${q.id}`; const base = q.layer === 1 ? ['shot', 'rush'] : EXTRA[c].filter(v => !v.tmp && v.layer === q.layer).map(v => v.id); let h = 0; for (const ch of q.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `en_${c}_${base[h % base.length]}`; };
// ボス: コースごとに [1層, 2層, 3層] の候補。'B0'/'B1' は BOSSES の今のボス
const BL = {
  forest: [[{name: '星の杖の魔女', pats: ['home3', 'ring', 'spiral'], img: 'boss_forest_1_1'}, {...BOSSES.forest[0], img:'boss_forest_0'}], [{"name": "大きな花の精", "pats": ["ring", "summon", "spiral"], "img": "boss_forest_2_0"}, {name: '花の女王', pats: ['lob', 'summon', 'ring'], img: 'boss_forest_2_1'}, {...BOSSES.forest[1], img:'boss_forest_1'}], [{"name": "古い森の悪魔", "pats": ["warpfan", "rain", "summon"], "img": "boss_forest_3_0"}, {"name": "知恵のあるフクロウの王", "pats": ["home3", "ring", "beam"], "img": "boss_forest_3_1"}]],
  cave: [[{...BOSSES.cave[0], img:'boss_cave_0'}, {"name": "宝石商の魔導士", "pats": ["fan5", "bouncers", "home3"], "img": "boss_cave_1_1"}], [{"name": "鉱石のゴーレム", "pats": ["slam", "charge", "rain"], "img": "boss_cave_2_0"}, {"name": "光るスライムの母", "pats": ["lob", "summon", "bouncers"], "img": "boss_cave_2_1"}], [{...BOSSES.cave[1], img:'boss_cave_1'}, {"name": "地底の盲目竜", "pats": ["beam", "charge", "spiral"], "img": "boss_cave_3_1"}]],
  desert: [[{"name": "星読みの賢者", "pats": ["ring", "home3", "rain"], "img": "boss_desert_1_0"}, {"name": "蛇使いの魔女", "pats": ["spiral", "summon", "fan5"], "img": "boss_desert_1_1"}], [{...BOSSES.desert[1], img:'boss_desert_1'}, {"name": "大サソリ", "pats": ["charge", "fan5", "lob"], "img": "boss_desert_2_1"}], [{...BOSSES.desert[0], img:'boss_desert_0'}, {"name": "ミイラの番人", "pats": ["slam", "summon", "ring"], "img": "boss_desert_3_1"}]],
  glacier: [[{...BOSSES.glacier[0], img:'boss_glacier_0'}, {"name": "吹雪の老魔導士", "pats": ["rain", "ring", "fan5"], "img": "boss_glacier_1_1"}], [{...BOSSES.glacier[1], img:'boss_glacier_1'}, {"name": "雪の妖精の女王", "pats": ["spiral", "home3", "warpfan"], "img": "boss_glacier_2_1"}], [{"name": "雪男の長老", "pats": ["slam", "bouncers", "charge"], "img": "boss_glacier_3_0"}, {"name": "氷の竜", "pats": ["beam", "rain", "spiral"], "img": "boss_glacier_3_1"}]],
  volcano: [[{...BOSSES.volcano[1], img:'boss_volcano_1'}, {"name": "鍛冶屋の魔法使い", "pats": ["lob", "fan5", "slam"], "img": "boss_volcano_1_1"}], [{"name": "火の鳥", "pats": ["spiral", "rain", "warpfan"], "img": "boss_volcano_2_0"}, {"name": "溶岩の大トカゲ", "pats": ["charge", "lob", "ring"], "img": "boss_volcano_2_1"}], [{...BOSSES.volcano[0], img:'boss_volcano_0'}, {"name": "小鬼の親分", "pats": ["summon", "slam", "fan5"], "img": "boss_volcano_3_1"}]],
  space: [[{...BOSSES.space[0], img:'boss_space_0'}, {"name": "天文台の博士", "pats": ["home3", "ring", "bouncers"], "img": "boss_space_1_1"}], [{"name": "星くずのクジラ", "pats": ["pull", "ring", "rain"], "img": "boss_space_2_0"}, {"name": "隕石のゴーレム王", "pats": ["slam", "rain", "charge"], "img": "boss_space_2_1"}], [{...BOSSES.space[1], img:'boss_space_1'}, {"name": "宇宙人の船長", "pats": ["beam", "summon", "home3"], "img": "boss_space_3_1"}]],
  mirror: [[{"name": "双子の魔女", "pats": ["clones", "fan5", "warpfan"], "img": "boss_mirror_1_0"}, {"name": "仮面の奇術師", "pats": ["warpfan", "prism", "home3"], "img": "boss_mirror_1_1"}], [{"name": "ガラスの蝶", "pats": ["spiral", "ring", "home3"], "img": "boss_mirror_2_0"}, {"name": "動く大鏡", "pats": ["prism", "bouncers", "ring"], "img": "boss_mirror_2_1"}], [{...BOSSES.mirror[0], img:'boss_mirror_0'}]],
};

// エリートとボスのギミック（1体に1つ）。ボスはそれに加えて必殺技を持つ
const GIM = {
  armor:  {col:'#c8d0d8', name:'鎧',     desc:'ふだんは攻撃が半分しか効かない。技を出したあとの少しのあいだだけ、すきができる'},
  split:  {col:'#9be8cc', name:'分裂',   desc:'HPが半分になると、2体に分かれる'},
  regen:  {col:'#5aff7a', name:'再生',   desc:'しばらく当てないでいると、HPが回復していく'},
  reflect:{col:'#8ad8ff', name:'反射',   desc:'ときどき光るバリアを張る。光っているあいだは玉が効かない'},
  phase:  {col:'#b07aff', name:'透明',   desc:'ときどき姿を消して、別の場所にあらわれる。消えているあいだは当たらない'},
  enrage: {col:'#ff8a3a', name:'怒り',   desc:'HPが半分を切ると、速く激しくなる'},
  guard:  {col:'#4a8aff', name:'護衛',   desc:'まわりを回る盾が玉を止める。こわしても、しばらくすると戻ってくる'},
  thorns: {col:'#ff5a8a', name:'トゲ',   desc:'何度か当てると、反撃の弾が飛んでくる'},
  trail:  {col:'#e0b050', name:'足あと', desc:'歩いたあとに、危ない床が残る'},
  front:  {col:'#ffe27a', name:'前盾',   desc:'正面からの玉は、半分しか効かない'},
};
const SPECIAL = {meteor:'空から次々に落ちてくる', cross:'回りながら十字に撃つ', nova:'すき間のある輪を、何重にも放つ', cage:'まわりを囲んで閉じこめる', vortex:'引きよせながら渦を巻いて撃つ', stampede:'何度も突進してくる', flood:'床一面を危なくする（安全な場所は少しだけ）', army:'分身を何体も呼ぶ'};
/* 長期戦の調整（2026-12-27 春さん「戦闘が双方短期決戦すぎる」。数字は仮）。層ごと [1層, 2層, 3層]
   hit: 敵の1発のダメージの倍率（大技 big はこれより重いまま） / hp: 敵のHPの倍率 / cd: 攻撃の回数の倍率 / cnt: 敵の数の倍率 */
const LONG = {hit: [.8, .62, .55], big: [.95, .85, .8], hp: [1.15, 1.4, 1.5], cd: [1.1, 1.25, 1.3], cnt: [1, 1.12, 1.18]};
/* 全コース共通の低確率の強敵（2026-12-27 春さん。数字は仮）
   1層・2層はエリート戦と入れかわる。3層の放浪者は、通常の戦闘に割りこむ隠し強敵。p: 出る確率（その戦闘ごと）。1回の冒険でそれぞれ1回まで */
const RARE = {
  maskbook: {id:'maskbook', name:'仮面の魔導書', img:'el_rare_maskbook', layer:1, at:'elite', p:.12, hp:1.15, pats:['r_pages','r_letters'], bgm:'rare_masked', gold:1.5, artMin:2},
  eyemage:  {id:'eyemage', name:'四つ眼の術師', img:'el_rare_eyemage', layer:2, at:'elite', p:.12, hp:1.2, pats:['r_eyebeam','r_cage','r_gaze'], dual:.5, bgm:'rare_orbit', gold:2, artMin:2, legend:1},
  wanderer: {id:'wanderer', name:'禁呪の放浪者', img:'sp_wanderer', layer:3, at:'battle', p:.03, hpE:.45, pats:['w_vortex','w_split','w_summon','w_home'], dual:.67, bgm:'rare_wanderer', gold:3, artMin:3, art:'forbid', poses:{cast:'sp_wanderer_cast', big:'sp_wanderer_big', down:'sp_wanderer_down', leave:'sp_wanderer_leave'},
    hands:[[.142,.49],[.508,.229],[.725,.25],[.85,.344],[.15,.708],[.483,.771]], peace:10, flee:60},
};
// コースのエリート: 雑魚の強い個体。専用の絵が届くまでは、雑魚の絵を大きくして光らせる
const ELITE_C = {
  forest: [{id:'c_boar', from:'boar', name:'暴れ牙の大イノシシ', pats:['charge','fan3'], hp:1.1, gim:'armor'}, {id:'c_flower', from:'flower', name:'毒牙の大輪花', pats:['ring','lob'], hp:.95, gim:'thorns'}, {id:'c_imp', from:'imp', name:'小悪魔の頭目', pats:['warpfan','summon'], hp:.9, gim:'phase'}, {id:'c_treant', from:'treant', name:'千年の大木', pats:['slam','rain'], hp:1.2, gim:'regen'}],
  cave:   [{id:'c_bats', from:'bats', name:'吸血コウモリの長', pats:['charge','home3'], hp:.9, gim:'phase'}, {id:'c_slime', from:'slime', name:'ふくれた光スライム', pats:['lob','bouncers'], hp:1, gim:'split'}, {id:'c_mimic', from:'mimic', name:'金ぴかミミック', pats:['lob','fan3'], hp:1, gim:'thorns'}, {id:'c_lizard', from:'lizard', name:'トカゲ人の槍隊長', pats:['charge','fan3'], hp:1.05, gim:'front'}],
  desert: [{id:'c_scorpion', from:'scorpion', name:'赤毒のサソリ', pats:['charge','fan3'], hp:1, gim:'enrage'}, {id:'c_cactus', from:'cactus', name:'トゲトゲ大サボテン', pats:['ring','fan3'], hp:1.05, gim:'thorns'}, {id:'c_mummy', from:'mummy', name:'ミイラ兵の隊長', pats:['summon','slam'], hp:1, gim:'regen'}, {id:'c_worm', from:'worm', name:'大口の砂ワーム', pats:['charge','lob'], hp:1.15, gim:'trail'}],
  glacier:[{id:'c_wolf', from:'wolf', name:'白銀のオオカミ', pats:['charge','home3'], hp:.95, gim:'enrage'}, {id:'c_fairy', from:'fairy', name:'つららの妖精姫', pats:['ring','spiral'], hp:.9, gim:'reflect'}, {id:'c_yeti', from:'yeti', name:'怒れる雪男', pats:['slam','bouncers'], hp:1.2, gim:'armor'}, {id:'c_golem', from:'golem', name:'氷壁のゴーレム', pats:['slam','fan3'], hp:1.15, gim:'guard'}],
  volcano:[{id:'c_salamander', from:'salamander', name:'炎尾のトカゲ', pats:['charge','lob'], hp:1, gim:'trail'}, {id:'c_slime', from:'slime', name:'煮えたぎるスライム', pats:['lob','ring'], hp:1, gim:'split'}, {id:'c_imp', from:'imp', name:'いたずらインプ団長', pats:['warpfan','summon'], hp:.9, gim:'phase'}, {id:'c_hound', from:'hound', name:'地獄の番犬', pats:['charge','fan3'], hp:1.05, gim:'enrage'}],
  space:  [{id:'c_jelly', from:'jelly', name:'星雲クラゲ', pats:['spiral','home3'], hp:.9, gim:'phase'}, {id:'c_golem', from:'golem', name:'重力ゴーレム', pats:['pull','slam'], hp:1.2, gim:'armor'}, {id:'c_alien', from:'alien', name:'宇宙人の科学者', pats:['bouncers','home3'], hp:.95, gim:'guard'}, {id:'c_beast', from:'beast', name:'十二星座の獣', pats:['charge','ring'], hp:1.05, gim:'enrage'}],
  mirror: [{id:'c_fairy', from:'fairy', name:'合わせ鏡の妖精', pats:['ring','home3'], hp:.9, gim:'reflect'}, {id:'c_hand', from:'hand', name:'よろい手鏡', pats:['bouncers','fan3'], hp:1.05, gim:'guard'}, {id:'c_shadow', from:'shadow', name:'影の本体', pats:['clones','warpfan'], hp:.95, gim:'split'}, {id:'c_clown', from:'clown', name:'笑う仮面の道化', pats:['lob','warpfan'], hp:.95, gim:'phase'}],
};
for (const [c, l] of Object.entries(ELITE_C)) for (const e of l){ const x = EXTRA[c].find(q => q.id === e.from); e.id = c + '_' + e.from; e.img = `en_${c}_${e.from}`; e.layer = x.layer; e.course = c; e.base = x.name; }
// ボスのギミックと必殺技 [ギミック, 必殺技の型, 必殺技の名前]
const BSP = {'星の杖の魔女':['reflect','meteor','星降りの杖'], '森の古木ドルイド':['regen','flood','根っこの大地'], '大きな花の精':['regen','nova','花ふぶき'], '花の女王':['guard','cage','いばらの檻'], 'キノコの王さま':['thorns','flood','胞子の海'], '古い森の悪魔':['phase','army','悪魔の影武者'], '知恵のあるフクロウの王':['reflect','cross','知恵の十字光'],
  '水晶の大魔導士':['reflect','cross','水晶の十字'], '宝石商の魔導士':['guard','meteor','宝石の雨'], '鉱石のゴーレム':['armor','stampede','岩なだれ突進'], '光るスライムの母':['regen','flood','スライムの海'], 'コウモリ伯爵':['phase','stampede','夜の急降下'], '地底の盲目竜':['enrage','nova','地鳴りの咆哮'],
  '星読みの賢者':['reflect','meteor','流星の予言'], '蛇使いの魔女':['thorns','vortex','大蛇のうず'], '砂あらしの主':['trail','vortex','大砂あらし'], '大サソリ':['armor','stampede','毒尾の連撃'], '黄金のファラオ':['guard','cross','太陽の十字'], 'ミイラの番人':['regen','cage','封印の棺'],
  '氷の女王':['reflect','nova','絶対零度'], '吹雪の老魔導士':['trail','flood','大吹雪'], '雪だるま大王':['armor','meteor','雪玉なだれ'], '雪の妖精の女王':['phase','cross','氷晶の十字'], '雪男の長老':['enrage','stampede','雪崩の突進'], '氷の竜':['armor','vortex','氷河のブレス'],
  '灰と炎の魔法使い':['trail','meteor','灰の雨'], '鍛冶屋の魔法使い':['armor','cage','鉄の檻'], '火の鳥':['regen','nova','不死鳥の炎'], '溶岩の大トカゲ':['trail','stampede','溶岩の突撃'], '溶岩の角魔王':['enrage','flood','溶岩の海'], '小鬼の親分':['guard','army','子分の総攻撃'],
  '土星の魔女':['guard','cross','土星の環'], '天文台の博士':['reflect','meteor','流星群の観測'], '星くずのクジラ':['regen','vortex','星くずの大波'], '隕石のゴーレム王':['armor','meteor','隕石落とし'], 'ブラックホールの使者':['phase','vortex','事象の地平'], '宇宙人の船長':['guard','army','宇宙艦隊'],
  '双子の魔女':['phase','army','双子の大合唱'], '仮面の奇術師':['phase','cage','奇術の箱'], 'ガラスの蝶':['reflect','nova','ガラスの鱗粉'], '動く大鏡':['reflect','cross','反射の十字'], '？？？':['phase','army','鏡の向こうの軍勢']};
for (const l of Object.values(BL)) for (const L of l) for (const b of L){ const q = BSP[b.name]; if (q) { b.gim = q[0]; b.sp = {t: q[1], name: q[2]}; } }
// 届いた専用の絵（アイテムは item_<名前>、カースは curse_<名前>）。薬は色つきの薬びん、合成の壺は ic_pot
for (const [k, q] of Object.entries(ITEMS)) if (q.kind !== 'potion' && k !== 'pot' && !q.img) q.img = 'item_' + k;
for (const [k, q] of Object.entries(CURSES)) if (q.tmp) { q.img = 'curse_' + k; delete q.tmp; }
const DEEP_ART = {forest: [2, 3], cave: [2, 3], desert: [2, 3], glacier: [2, 3], volcano: [2, 3], space: [2, 3], mirror: [2, 3]}; // 2層目・3層目の専用の景色（マップ map_<コース>_L<層>・戦闘の床 floor_<コース>_L<層>）が届いたコースと層
for (const e of EVENTS) if (['stone', 'shrine', 'fountain', 'altar', 'bonealtar', 'ashaltar', 'pilgrim', 'grave', 'bell'].includes(e.id)) e.bg = 'sc_ev_' + e.id; // できごとの専用の場面
for (const l of Object.values(ELITE_C)) for (const e of l) e.img = 'el_' + e.id; // コースのエリートの専用の絵
/* 遊べるキャラ（2026-12-27 絵: ti-yo）。名前と能力は仮。今は「最初の玉の選択肢に、その子の玉が必ず入る」だけ（春さんが決めるまで） */
const CHARS = [
  {id: '',       name: 'まほう使い', ball: null,     bomb: 'starf',    col: '#4a6fc4', tr: 'コンボが10つながるたびに、小玉が3つ飛び出す'},
  {id: 'yuki',   name: 'ユキ',       ball: 'ice',    bomb: 'ice',      col: '#8cc4f0', tr: '氷の玉がときどき凍らせる。敵が凍ると、まわりの敵も少し凍る'},
  {id: 'kinoko', name: 'キノコ',     ball: 'poison', bomb: 'poison',   col: '#d9473a', tr: '毒の敵を倒すと、胞子が近くの敵に毒をうつす'},
  {id: 'luna',   name: 'ルナ',       ball: 'moon',   bomb: 'sand',     col: '#d8d2c8', tr: '戦闘中、8秒ごとに月の小玉が1つ増える（3つまで）'},
  {id: 'goggle', name: 'ゴーグル',   ball: 'bomb',   bomb: 'firework', col: '#f07a2a', tr: '爆発が当たると、ときどき小さな爆発が続く'},
  {id: 'neko',   name: 'ネコ',       ball: 'blade',  bomb: 'stitch',   col: '#6a5470', tr: 'ジャスト回避すると、影が近くの敵を3回切る'},
  {id: 'hoshi',  name: 'ホシ',       ball: 'star',   bomb: 'meteor',   col: '#9a5cc0', tr: '会心が出ると、小さな星が別の敵に降る'},
  {id: 'mocha',  name: 'モカ',       ball: 'seed',   bomb: 'root',     col: '#8a5a3a', tr: '壊れる壁を壊すと HP+2 と種の小玉。壁からアイテムが出やすい'},
  {id: 'curse',  name: '呪いの子',   ball: null,     bomb: 'seal',     col: '#5a3a6a', tr: 'HPと攻撃が弱い。かわりにカースの悪い効果が、良い効果に変わる。カースが多いほど攻撃が上がる（5つまで）', tmp: true},
];
/* 呪いの子: カースの悪い効果が反転したときの効果（数字は仮）。そのまま反転できないものは別の良い効果にする */
const CURSE_INV = {heart:'最大HP +30', chain:'移動の速さ +18%', eye:'受けるダメージ -25%', crown:'戦闘のはじめに HP +6', flame:'HPの回復量が1.5倍', star:'敵のHP -15%', blood:'最大HP +20', mirror:'敵の弾の速さ -20%',
  hunger:'戦闘のはじめに HP +4', shackle:'玉を合成すると、その玉の Lv+1', frenzy:'玉がはねる回数 +3', ghost:'敵の弾の速さ -13%', thorn:'アイテムを2つ多く持てる', swarm:'戦闘の敵の数 -20%',
  wrath:'エリートとボスの HP -12%', hunted:'盗っ人が出ない・戦闘のお金 +20%', lamp:'危ない床の予告が長くなる', sand:'戦闘が90秒をこえると、3秒ごとに HP +1（10まで）', night:'まわりが暗くならず、会心 +5%',
  mask:'ボスの必殺技が1回少ない', greed:'休憩の回復量 +50%', oath:'戦闘のたびに最大HP +1（20まで）', echo:'ボムを1つ多く持てる'};

/* 動き方（2026-12-27）。run: 移動中に6コマの絵（k は立ち絵との大きさ合わせ）。bob: 上下のゆれ [幅, 速さ]。fly: 足が地面につかない */
const MOVE = {'': {kind: 'ride', bob: [.045, 2.6], fx: 'dust'}, mocha: {kind: 'ride', bob: [.04, 1.8], sway: .04}, kinoko: {kind: 'ride', bob: [.06, 2.0]}, luna: {kind: 'ride', bob: [.05, 1.4], sway: .05}, goggle: {kind: 'ride', bob: [.03, 7], fx: 'puff'},
  yuki: {kind: 'skate', run: 6, k: 1.04, fps: [6, 11], bob: [.012, 3], fx: 'trail'}, hoshi: {kind: 'run', run: 6, k: 1.05, fps: [7, 12], bob: [0, 0]}, neko: {kind: 'float', run: 6, k: 1.03, fps: [5, 8], bob: [.09, 1.5], fly: true}, curse: {kind: 'float', run: 6, k: 1.025, fps: [5, 8], bob: [.08, 1.2], fly: true}};
const heroImg = (ch, pose = '') => 'hero' + (ch ? '_' + ch : '') + pose; // pose: '' / '_hurt' / '_down' / '_cheer' / '_heal'
const API = {LONG, RARE, MOVE, CHARS, CURSE_INV, bombImg, heroImg, FORM_ELS, TUNES, FAM, DEEP_ART, exImg, ROLES, ITEMS, POTIONS, PCOLS, ITEM_MAX, POT, BOMBS, OLD_ELS, NEW_ELS, GIM, SPECIAL, ELITE_C, BSP, EXTRA, BL, DEEP, LAYERS, NOTE,CURSES,HARD,TITLE,SUB,VERSION,ELS,BALLS,EVOS,RAR,STATS,ARTS,COURSES,ELITES,BOSSES,NODES,ACH,EVENTS,pct};
if (typeof module !== 'undefined') module.exports = API; else root.D = API;
})(typeof window !== 'undefined' ? window : globalThis);
