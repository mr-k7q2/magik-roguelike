/* 敵の詠唱（ti-yo 2026-12-27・春さんの注文）。
   通常の技は文字を出さない。必殺技（sp）とギミック（g）の発動の前だけ、1行の祝詞／決めゼリフを出す。
   人型は日本語（j）。人外はネヴラ語（n: ローマ字, m: 意味）で、戦闘中は字形だけ。読みと意味は図鑑で見られる。
   ネヴラ文字: 専用フォント（docs/font/nevra-script.woff）。U+E100〜E11F。読めないときは短いローマ字で出す。 */
const NEVRA = (() => {
  const MAP = {a: 0, e: 1, i: 2, o: 3, u: 4, b: 5, d: 6, f: 7, g: 8, h: 9, k: 10, l: 11, m: 12, n: 13, p: 14, r: 15, s: 16, t: 17, v: 18, y: 19, z: 20, sh: 21, th: 22, kh: 23, ch: 24, sep: 25, æ:26, ø:27, ə:28, ɯ:29, ŋ:30, ɬ:31};
  // 発音記号は便宜的な音の記録。文字自体を地球のアルファベットに対応させない。
  const VOWELS=['a','e','i','o','u','æ','ø','ə','ɯ'];
  const SOUNDS={æ:'口を広く開き、前寄りのアとエの間の音をもつ母音',ø:'舌をエの位置に保ち、唇を丸める母音',ə:'舌を口の中央に置く、力を抜いた母音',ɯ:'舌を奥へ置き、唇を丸めないウ寄りの母音',ŋ:'舌の奥で息を止めて鼻へ抜く鼻音',ɬ:'舌先を上の歯茎に置き、舌の両脇から無声の息を出す摩擦音'};
  // 音素のIPA表記。ラテン文字や英語の綴りを読んでいるのではなく、音の転記。
  const PHONEMES=Object.fromEntries(Object.keys(MAP).filter(k=>k!=='sep').map(k=>[k,({y:'j',sh:'ʃ',th:'θ',kh:'x',ch:'tʃ',r:'ɾ'})[k]||k]));
  const phonemic=s=>s.toLowerCase().replace(/-/g,'').replace(/sh|th|kh|ch|aa|ee|ii|oo|uu|ææ|øø|əə|ɯɯ|ai|ei|ae|[a-zæøəɯŋɬ]/g,k=>k.length===2&&k[0]===k[1]?k[0]+'ː':k==='ai'||k==='ei'?k+'̯':k==='ae'?'a.e':PHONEMES[k]||k);
  const enc = s => s.toLowerCase().replace(/-/g, '').replace(/sh|th|kh|ch|[a-zæøəɯŋɬ]|[=·]/g, k => String.fromCharCode(0xE100 + (MAP[k] ?? MAP.sep)));
  const KANA = {a: 'ア', e: 'エ', i: 'イ', o: 'オ', u: 'ウ', æ:'ア',ø:'オ',ə:'ウ',ɯ:'ウ'};
  /* 読み（だいたいのカタカナ）: 図鑑用 */
  const read = s => s.split(' ').map(w => w.replace(/-/g, '').replace(/(sh|th|kh|ch|[bdfghklmnprstvyzŋɬ])?([aeiouæøəɯ]+)?/g, (all, c, v) => {
    if (!all) return ''; const V = v ? v[0] : '', long = v && v.length > 1 ? 'ー' : '';
    const T = {'': {a: 'ア', e: 'エ', i: 'イ', o: 'オ', u: 'ウ', '': ''}, b: {a: 'バ', e: 'ベ', i: 'ビ', o: 'ボ', u: 'ブ', '': 'ブ'}, d: {a: 'ダ', e: 'デ', i: 'ディ', o: 'ド', u: 'ドゥ', '': 'ドゥ'}, f: {a: 'ファ', e: 'フェ', i: 'フィ', o: 'フォ', u: 'フ', '': 'フ'}, g: {a: 'ガ', e: 'ゲ', i: 'ギ', o: 'ゴ', u: 'グ', '': 'グ'}, h: {a: 'ハ', e: 'ヘ', i: 'ヒ', o: 'ホ', u: 'フ', '': 'フ'}, k: {a: 'カ', e: 'ケ', i: 'キ', o: 'コ', u: 'ク', '': 'ク'}, l: {a: 'ラ', e: 'レ', i: 'リ', o: 'ロ', u: 'ル', '': 'ル'}, m: {a: 'マ', e: 'メ', i: 'ミ', o: 'モ', u: 'ム', '': 'ム'}, n: {a: 'ナ', e: 'ネ', i: 'ニ', o: 'ノ', u: 'ヌ', '': 'ン'}, p: {a: 'パ', e: 'ペ', i: 'ピ', o: 'ポ', u: 'プ', '': 'プ'}, r: {a: 'ラ', e: 'レ', i: 'リ', o: 'ロ', u: 'ル', '': 'ル'}, s: {a: 'サ', e: 'セ', i: 'シ', o: 'ソ', u: 'ス', '': 'ス'}, t: {a: 'タ', e: 'テ', i: 'ティ', o: 'ト', u: 'トゥ', '': 'ト'}, v: {a: 'ヴァ', e: 'ヴェ', i: 'ヴィ', o: 'ヴォ', u: 'ヴ', '': 'ヴ'}, y: {a: 'ヤ', e: 'イェ', i: 'イ', o: 'ヨ', u: 'ユ', '': 'イ'}, z: {a: 'ザ', e: 'ゼ', i: 'ジ', o: 'ゾ', u: 'ズ', '': 'ズ'}, sh: {a: 'シャ', e: 'シェ', i: 'シ', o: 'ショ', u: 'シュ', '': 'シュ'}, th: {a: 'タ', e: 'テ', i: 'ティ', o: 'ト', u: 'トゥ', '': 'ス'}, kh: {a: 'ハ', e: 'ヘ', i: 'ヒ', o: 'ホ', u: 'フ', '': 'フ'}, ch: {a: 'チャ', e: 'チェ', i: 'チ', o: 'チョ', u: 'チュ', '': 'チ'}};
    // 新音に日本語の同じ音はないため、近似カナに実際の音価記号を添える。
    const cv=c==='ŋ'?'g':c==='ɬ'?'l':c||'',vv=({æ:'a',ø:'o',ə:'u',ɯ:'u'})[V]||V;
    const novel=[...(c||''),...(v||'')].filter(k=>Object.hasOwn(SOUNDS,k));
    return (c==='ŋ'&&!v?'ン':((T[cv] || T[''])[vv] || '')) + long + (v && v.length > 1 && v[1] !== v[0] ? KANA[v[1]] : '')+(novel.length?'['+novel.join('')+']':'');
  })).join('・');
  return {enc, read, MAP,VOWELS,SOUNDS,PHONEMES,phonemic};
})();

/* [日本語のセリフ] か [ネヴラ語, 意味]。sp = 必殺技の前、g = ギミックの発動の前（または登場のとき） */
const CH_T = {
  // ---- ボス: 人型 ----
  '星の杖の魔女': {sp: 'さあ、星が落ちるまで踊りなさい', g: '光よ、わたしを守って'},
  '森の古木ドルイド': {sp: 'ここから先は、我の庭だ', g: '森は……何度でも芽吹く'},
  '花の女王': {sp: 'わたくしの庭で、眠りなさい', g: '近づかないで、無礼者'},
  '水晶の大魔導士': {sp: '砕けて、光になれ', g: '透きとおる壁は、だれにも越えられぬ'},
  '宝石商の魔導士': {sp: 'お代は、あなたの命で', g: 'おっと、商品にさわらないで'},
  'コウモリ伯爵': {sp: '夜は、まだ始まったばかりだ', g: '闇にまぎれるのは、得意でね'},
  '星読みの賢者': {sp: 'その運命、星に書いてある', g: 'すべて、読めている'},
  '蛇使いの魔女': {sp: 'ほうら、ぐるぐる……逃げられないよ', g: 'いい子だね、あたしの蛇たち'},
  '黄金のファラオ': {sp: 'ひれ伏せ。太陽の前に', g: '王の前に立つ者は、すべて盾に阻まれる'},
  '氷の女王': {sp: 'すべて、止まりなさい', g: '冷たい鏡は、わたくしを映すだけ'},
  '吹雪の老魔導士': {sp: 'わしの吹雪は、骨まで届くぞ', g: 'ふぉっふぉ、足もとに気をつけい'},
  '雪の妖精の女王': {sp: 'ひとひらずつ、凍っていって', g: 'ふふ、どこにいるでしょう？'},
  '灰と炎の魔法使い': {sp: '燃え尽きろ。灰も残さず', g: '……俺の歩いた道は、燃える'},
  '鍛冶屋の魔法使い': {sp: '打って、鍛えて、閉じこめる！', g: 'この鎧は、俺の自信作だ'},
  '土星の魔女': {sp: '環のなかで、ずっと回っていなさい', g: '輪っかに守られてるの、いいでしょう？'},
  '天文台の博士': {sp: '観測開始。結果は……君の負けだ', g: '仮説どおり、反射は完璧だ'},
  '双子の魔女': {sp: '「わたしたち、ふたりでひとつ」', g: '「どっちが本物でしょう？」'},
  '仮面の奇術師': {sp: 'さあさ、箱の中へどうぞ！', g: 'タネも仕掛けも……ありますとも'},
  // ---- ボス: 人外（ネヴラ語） ----
  '大きな花の精': {sp: ['mira hara ka', '命よ、集まれ'], g: ['mira ne vor ka', '命よ、消えるな']},
  'キノコの王さま': {sp: ['nash du velin sha ka', '根の底に、眠りよ降りよ'], g: ['ves meni hara ka', '小さな呪いよ、集まれ']},
  '古い森の悪魔': {sp: ['neth-en orva ka', '影たちよ、目覚めよ'], g: ['neth du vel ka', '影の中に、眠れ']},
  '知恵のあるフクロウの王': {sp: ['esh neri khel ka', '古き星よ、裂け'], g: ['ish thur mel ka', '静かな鏡よ、返せ']},
  '鉱石のゴーレム': {sp: ['thal vael drun ka', '大いなる石よ、崩れよ'], g: ['ora na thal rakh ka', '石の核よ、縛れ']},
  '光るスライムの母': {sp: ['mira-en veir ka', '命たちよ、解き放て'], g: ['mira hara ka', '命よ、集まれ']},
  '地底の盲目竜': {sp: ['nash vael orva ka', '深き淵よ、目覚めよ'], g: ['mi ne vor ka', '我は消えぬ']},
  '砂あらしの主': {sp: ['umer vael ren ka', '大いなる砂よ、巡れ'], g: ['umer du sha', '砂の上に、降りる']},
  '大サソリ': {sp: ['zura ves khel ka', '赤き呪いよ、裂け'], g: ['ora na thal rakh ka', '石の核よ、縛れ']},
  'ミイラの番人': {sp: ['velin neri rakh ka', '古き眠りよ、縛れ'], g: ['mira leth ka', '命よ、鎮まれ']},
  '雪だるま大王': {sp: ['khai meni-en sha ka', '小さな氷たちよ、降りよ'], g: ['khai shel rakh ka', '冷たい氷よ、縛れ']},
  '雪男の長老': {sp: ['khai vael drun ka', '大いなる氷よ、崩れよ'], g: ['mi ne vel', '我は眠らぬ']},
  '氷の竜': {sp: ['khai suul ka', '氷よ、凍てつけ'], g: ['khai vael rakh ka', '大いなる氷よ、縛れ']},
  '火の鳥': {sp: ['zar orva ka', '炎よ、目覚めよ'], g: ['mira na zar ne vor ka', '炎の命よ、消えるな']},
  '溶岩の大トカゲ': {sp: ['zar zura ren ka', '灼けた炎よ、巡れ'], g: ['zar du sha', '炎の上に、降りる']},
  '溶岩の角魔王': {sp: ['zar vael veir ka', '大いなる炎よ、解き放て'], g: ['mi ne leth', '我は鎮まらぬ']},
  '小鬼の親分': {sp: ['en hara ka', '我らよ、集まれ'], g: ['ora rakh ka', '核よ、縛れ']},
  '星くずのクジラ': {sp: ['esh meni-en ren ka', '小さな星たちよ、巡れ'], g: ['mira thur leth ka', '静かな命よ、鎮まれ']},
  '隕石のゴーレム王': {sp: ['thal na esh sha ka', '星の石よ、降りよ'], g: ['thal neri rakh ka', '古き石よ、縛れ']},
  'ブラックホールの使者': {sp: ['esh vor ka', '星よ、虚ろになれ'], g: ['neth du vor', '影の中に、消える']},
  '宇宙人の船長': {sp: ['esh-en hara ka', '星々よ、集まれ'], g: ['ora shel rakh ka', '冷たい核よ、縛れ']},
  'ガラスの蝶': {sp: ['ish meni-en sha ka', '小さな鏡たちよ、降りよ'], g: ['ish mel ka', '鏡よ、返せ']},
  '動く大鏡': {sp: ['ish vael khel ka', '大いなる鏡よ、裂け'], g: ['ish mel ka', '鏡よ、返せ']},
  '？？？': {sp: ['neth-en na ish orva ka', '鏡の影たちよ、目覚めよ'], g: ['neth sha ka', '影よ、降りよ'], fold: ['ish mel ka', '鏡よ、返せ']},
  // ---- オーバーワールド: 人外と概念の詠唱 ----
  '混生の母胎': {sp:['mira-en neth-en hara ka','命も影も、ひとつに集え'],g:['mira ne vor ka','命よ、消えるな']},
  '境界の脱皮者': {sp:['ish na mira khel ka','命の境界よ、裂けよ'],g:['ish du vor','鏡の中に、消える']},
  '異相の王冠': {sp:['ora-en na esh mel ka','星と核の相を返せ'],g:['ora-en ren ka','核たちよ、巡れ']},
  '生存圧の化身': {sp:['mira vael drun ka','命よ、巨大な圧に崩れよ'],g:['mira orva ka','命よ、目覚めよ']},
  '名付けられぬ原初': {sp:['neth na mira vael orva ka','未分の命よ、目覚めよ'],g:['mira na ish mel ka','命と鏡よ、返せ']},
  '事象の終端': {sp:['esh-en mira-en leth ka','星も命も、最後に鎮まれ'],g:['ora thur rakh ka','静かな核よ、縛れ']},
  // ---- エリート（ギミックだけ） ----
  '膜の捕食者':{g:['mira na neth sha ka','命と影よ、降りよ']},
  '屈折する旅人':{g:['ish na esh mel ka','鏡と星よ、返せ']},
  '上書きされた記憶':{g:['neth neri leth ka','古き影よ、鎮まれ']},
  '群体の王':{g:['mira-en ren ka','命たちよ、巡れ']},
  '相反する存在':{g:['ora-en na ish vor ka','相反する相よ、虚ろになれ']},
  '運命の織り手':{g:['ves neri rakh ka','古き呪いよ、縛れ']},
  '石頭の騎士': {g: '正面から来い。受けて立つ'}, '人形つかい': {g: 'わたしの人形たち、守って'}, 'よみの占星術師': {g: '星は、あなたの玉をはじく'},
  '歯車の発明家': {g: 'さわったら、ぜんぶお返しするよ！'}, '鉄槌の戦士': {g: 'この鎧、抜けるものなら抜いてみろ'}, 'かげぼうし': {g: ['neth du vor', '影の中に、消える']},
  '鏡の令嬢': {g: 'わたくしに、触れないでくださる？'}, '爆弾っ子': {g: 'へへっ、足もと注意だよ！'},
  '鐘鳴らしの番人': {g:['thal ren ka','石よ、響き巡れ']}, '逆さ灯の狩人': {g:['zar du sha','炎の上に、降りる']},
  '糸車の蜘蛛': {g:['ves rakh ka','呪いよ、糸で縛れ']}, '二面の仮面師': {g:'さあ、どちらが本当の顔でしょう？'},
  '封蝋の巨蟹': {g:['ora rakh ka','核よ、縛れ']}, '蝋燭の修道鳥': {g:['mira na zar ne vor ka','炎の命よ、消えるな']},
  '羅針盤の旅人': {g:'北だ！ 北！ 北！ あははっ！'}, '壺呑みの大蛇': {g:['ves orva ka','呪いよ、目覚めよ']},
  '歩く小聖堂': {g:['esh thur rakh ka','静かな星よ、縛れ']}, '裂け目の妖精': {g:'ふふふ、こっちだよ。ずっと一緒ね'},
  '百指の時織師': {g:'砂はまだ落ちる。あなたの時は止まる'}, '灯眼の浮遊体': {g:['ves-en mel ka','呪いたちよ、返せ']},
  '鎖喰らいの魔獣': {g:['ora vael orva ka','大いなる核よ、目覚めよ']}, '黒羽の戴冠者': {g:'黒い羽に、私の名を刻め'},
  '響きの雲霊': {g:['thal thur mel ka','静かな石よ、返せ']}, '形なき深淵': {g:['esh-en ren ka','星々よ、巡れ']},
  '首なしの亡命者': {g:'まだ、逃げ足りない',sp:'何度でも、この器へ戻る'}, '塔に喰われた剣士': {g:'次の階へ。次の階へ……',sp:'契約よ、我が力を喰らえ'}, '永夜の狩人': {g:'夜明けは、どこへ行った',sp:'夜は、永遠に明けない'}, '木彫りの語り部': {g:'次は、君の物語を撮ろう',sp:'最後の札。月よ、昇れ'},
  '暴れ牙の大イノシシ': {g: ['ora na thal rakh ka', '石の核よ、縛れ']}, '毒牙の大輪花': {g: ['ves zura hara ka', '赤い呪いよ、集まれ']},
  '小悪魔の頭目': {g: ['neth meni vor', '小さな影が、消える']}, '千年の大木': {g: ['nash neri leth ka', '古き根よ、鎮まれ']},
  '吸血コウモリの長': {g: ['neth thur vor', '静かな影が、消える']}, 'ふくれた光スライム': {g: ['mira khel ka', '命よ、裂けよ']},
  '金ぴかミミック': {g: ['ves mel ka', '呪いよ、返せ']}, 'トカゲ人の槍隊長': {g: ['thal du ne drun', '石の下で、崩れぬ']},
  '赤毒のサソリ': {g: ['ves zura orva ka', '赤い呪いよ、目覚めよ']}, 'トゲトゲ大サボテン': {g: ['ves na umer mel ka', '砂の呪いよ、返せ']},
  'ミイラ兵の隊長': {g: ['mira neri leth ka', '古き命よ、鎮まれ']}, '大口の砂ワーム': {g: ['umer du sha', '砂の上に、降りる']},
  '白銀のオオカミ': {g: ['khai shel orva ka', '冷たい氷よ、目覚めよ']}, 'つららの妖精姫': {g: 'つららの鏡で、はね返しちゃう'},
  '怒れる雪男': {g: ['thal na khai rakh ka', '氷の石よ、縛れ']}, '氷壁のゴーレム': {g: ['khai-en ren ka', '氷たちよ、巡れ']},
  '炎尾のトカゲ': {g: ['zar du sha', '炎の上に、降りる']}, '煮えたぎるスライム': {g: ['mira na zar khel ka', '炎の命よ、裂けよ']},
  'いたずらインプ団長': {g: ['neth meni-en vor', '小さな影たちが、消える']}, '地獄の番犬': {g: ['zar zura orva ka', '灼けた炎よ、目覚めよ']},
  '星雲クラゲ': {g: ['esh thur vor', '静かな星が、消える']}, '重力ゴーレム': {g: ['thal na esh rakh ka', '星の石よ、縛れ']},
  '宇宙人の科学者': {g: ['ora meni-en ren ka', '小さな核たちよ、巡れ']}, '十二星座の獣': {g: ['esh vael orva ka', '大いなる星よ、目覚めよ']},
  '合わせ鏡の妖精': {g: 'うふふ、鏡の中へどうぞ'}, 'よろい手鏡': {g: ['ora na ish ren ka', '鏡の核よ、巡れ']},
  '影の本体': {g: ['neth khel ka', '影よ、裂けよ']}, '笑う仮面の道化': {g: 'あれれぇ～？ どこ見てるのさぁ！'},
};
/* 台本にない敵（あとで増えた敵）: コースの名詞＋ギミックの動詞で作る */
const CH_NOUN = {forest: 'nash', cave: 'thal', desert: 'umer', glacier: 'khai', volcano: 'zar', space: 'esh', mirror: 'ish',overworld:'mira'};
const CH_VERB = {armor: ['rakh', '縛れ'], split: ['khel', '裂け'], regen: ['leth', '鎮まれ'], reflect: ['mel', '返せ'], phase: ['vor', '虚ろになれ'], enrage: ['orva', '目覚めよ'], guard: ['ren', '巡れ'], thorns: ['mel', '返せ'], trail: ['sha', '降りよ'], front: ['rakh', '縛れ']};
const CH_NN = {nash: '根の底', thal: '石', umer: '砂', khai: '氷', zar: '炎', esh: '星', ish: '鏡',mira:'命'};
// 鏡に取り込まれた住人の儀礼句。共通語の既存台詞は原記録として CH_T に残す。
const MIRROR_CHANTS={
 '双子の魔女':{sp:['mi-en hara ka','我らよ、ひとつに集え'],g:['mi-en na ish məl ka','我らと鏡を見よ']},
 '仮面の奇術師':{sp:['ish du sha ka','鏡の中へ、降りよ'],g:['ish khel ka','鏡よ、裂けよ']},
 '合わせ鏡の妖精':{g:['ish mel ka','鏡よ、返せ']},
 '笑う仮面の道化':{g:['ti mi-ta məl ha','おまえは私を見ているか']},
};
const OUTER_FINALE_CHANTS={
 '庇護の残響':[{g:[[0,27,7,2],'こちらの結びは内に保たれる'],sp:[[7,27,13,2],'包む関係は編まれ続ける']},{g:[[20,27,13,2],'残る痕と結びを編み続ける'],sp:[[7,25,2,20],'包内の持続は成立しない、痕が残る']}],
 '白無垢':[{g:[[4,25,2,20],'界の持続は成立しない'],sp:[[11,23,25,2],'断裂が開き、持続が解ける']}],
};
function chantOf(name, kind, course, gim,phase=1){
  const outer=OUTER_FINALE_CHANTS[name]?.[phase-1]?.[kind];
  if(outer&&window.D){const g=String.fromCharCode(...outer[0].map(n=>0xe200+n));return {g,n:window.D.outerRead(g).reading,m:outer[1],system:'outer'};}
  const mirror=window.D?.isMirrorNative(name)&&(MIRROR_CHANTS[name]?.[kind]||CH_T[name]?.[kind]);
  if(Array.isArray(mirror)){const q=window.D.mirrorRead(mirror[0]);return {n:q.reading,m:mirror[1],g:q.glyph,system:'mirror',source:mirror[0]};}
  const c = CH_T[name] && CH_T[name][kind];
  if(c){
    if(typeof c==='string')return {j:c};
    return {n:c[0],m:c[1],g:NEVRA.enc(c[0])};
  }
  if (kind !== 'g' || !gim) return null; const n = CH_NOUN[course] || 'neth', v = CH_VERB[gim] || ['orva', '目覚めよ'], r = `${n} ${v[0]} ka`;
  return {n: r, m: `${CH_NN[n] || '影'}よ、${v[1]}`, g: NEVRA.enc(r)};
}
let mirrorOk=false;try{document.fonts.load('40px MirrorNevra','\uE140').then(f=>{mirrorOk=f.length>0;}).catch(()=>{});}catch(e){}
let ok = false; try { document.fonts.load('40px Nevra', '\uE100').then(f => { ok = f.length > 0; }).catch(() => {}); } catch (e) {} /* 読めないときはローマ字 */
const NEVRA_LEXICON = {nash:'根の底',thal:'石',umer:'砂',khai:'氷',zar:'炎',esh:'星',ish:'鏡',mira:'命',ora:'核',neth:'影',meni:'小さい',vael:'大いなる',neri:'古い',thur:'静かな',ren:'巡る',mel:'返す',vor:'虚ろになる',hara:'集まる',sha:'降る',orva:'目覚める',leth:'鎮まる',khel:'裂ける',rakh:'縛る',drun:'崩れる',ka:'命令・呼びかけ・祈願／誓願',en:'複数（-en）／我ら（古い集合的呼びかけ）',na:'〜の／と',du:'〜の中に／場所',ne:'否定',ves:'呪い・誓いの拘束',velin:'眠り（名詞）',vel:'眠る',veir:'解き放つ',suul:'凍てつく、凍らせる',shel:'冷たい',zura:'赤い、灼けた',mi:'わたし（単数）',ti:'あなた（単数）',sa:'その者（第三人称単数）',sær:'水',hal:'家、住まい',fena:'友、親しい人',dær:'食物、食事',pøt:'道、通り道',nɯra:'日、昼',zəŋ:'夜',tæl:'取り引き、交換',ɬen:'文字を書く、記録する',məl:'見る、気づく',dar:'与える、渡す',næv:'話す、ことば',ta:'目的格（-ta）',ri:'与格（-ri）',ki:'道具格（-ki）',va:'進行相（-va）',tu:'完結相（-tu）',il:'過去（-il）',ir:'未来（-ir）',ha:'疑問（文末）',ŋær:'刻まれた運命',søl:'円環の結界',mər:'消えぬ残響',kɯl:'閉ざされた深層',ɬæŋ:'聖なる羽音',vøŋ:'流転する相',ɬə:'禁じられた境界',rɯŋ:'忘れられた時間',læm:'花、花弁',bær:'宝石、磨いた結晶',shør:'蛇',khəŋ:'風、吹き流す風',møra:'光、照り映える光',tɯn:'残り火、灰の中の火',sɯl:'炉、鍛錬の火床',kæm:'面、仮面',gæra:'儀礼、祈り',ɬor:'司祭、儀礼を司る者',døɬ:'鐘、鳴り物',nəm:'つぼ、焼き物の器',sæl:'磨く、つやを出す',
 // Everyday celestial vocabulary: existing esh (星), neth (影), nɯra (日・昼) remain distinct.
 bøsh:'黒い、暗い（形容詞）',tæŋ:'星座（名詞）',yɯl:'月（天体）',səvər:'太陽（天体）',
 ɬæru:'ほうき星、彗星',dren:'化石',gɯr:'獣',pæz:'十二（数詞）',sæŋ:'衛星',tɯra:'惑星',dɯr:'呼ぶ、呼び寄せる',sæɬ:'羊飼い',vesh:'明滅する、またたく',vɯr:'王、群れの長',ɬuŋ:'クジラ',græm:'竜',fæl:'鳥',sər:'うさぎ',vesu:'星雲',mæl:'クラゲ',ɬim:'なめくじ',dæŋ:'果実',mɯr:'眼',ræn:'鹿',fɯsh:'蛾',thar:'翼',kɯm:'骨',thalæn:'像、石像',sɯm:'塩',dɯm:'沈んだ',shæl:'精霊、化身',vɯm:'棺',moɬ:'魚',shelən:'オーロラ',lɯm:'ひとだま',sæn:'雪',sænɯr:'雪崩',bɯr:'心臓',zær:'溶岩',sɯk:'硫黄',dɯv:'煙',dɯn:'くず、細かな破片',sor:'雲',nør:'形のない'};

// Reconstructed everyday grammar. Attested older chants remain immutable; new syntax fills gaps rather than rewriting them.
const NEVRA_GRAMMAR={
 origin:'鏡の崩壊以前、森・砂の地・洞窟を結ぶ交易路の集落で暮らしていた諸族の自然言語。家族の会話、交換、治療、契約を担った。離散後は地方語に分かれたが、古い書物と祭文に共通語の姿が残った。',
 phonology:'9母音・22子音。音節は原則 (C)(C)V(V)(C)。初頭の二子音は主に破裂音＋流音、例えば drun。語末は鼻音・流音・一部の摩擦/閉鎖音。ai、ei は二重母音、ae は別母音の連続。同一母音の連続は長母音。語根の後ろから2番目の音節に主強勢、単音節語はその音節。接辞は通常、語根の強勢を動かさない。',
 morphology:'膠着的。名詞句は語幹／修飾句＋複数 -en＋格。主語は無標、目的格 -ta、受け手 -ri、道具格 -ki。動詞は 語幹＋相（-va 進行、-tu 完結）＋時制（-il 過去、-ir 未来、無標 非過去）。名詞の性・冠詞・動詞の人称変化はない。',
 syntax:'普通の文は主語–目的語–動詞（SOV）。名詞の後に形容詞・数量を置く（星座 十二のように）。A na B は「BのA」、または「AとB」。場所は名詞句＋du、否定 ne は動詞の前。疑問 ha、命令／祈願 ka は文末。',
 register:'日常語は時制・格・人称を使う。儀礼語では呼びかけの名詞、動詞、ka を残し、格や時制や主語をしばしば省略する。mi ... ka は自身の誓願、en は我らの集団的な呼びかけ。',
 writing:'初期の木札の短い切り目は、紙や布に筆を走らせる書記法へ移行した。低い接続線で語内の文字を連ね、語間を空ける。似た字には後世の書記が補助点と短線を加え、32符号の区別が確立した。補助点は音や魔力を足す記号ではなく字形の一部。',
 pronouns:[{form:'mi',meaning:'わたし'},{form:'ti',meaning:'あなた'},{form:'sa',meaning:'その者'},{form:'mi-en',meaning:'わたしたち'},{form:'ti-en',meaning:'あなたたち'},{form:'sa-en',meaning:'その者たち'},{form:'en',meaning:'我ら（古い集合的呼びかけ）'}],
 particles:[{form:'-en',meaning:'名詞句の複数'},{form:'-ta',meaning:'直接目的語'},{form:'-ri',meaning:'受け手・行き先'},{form:'-ki',meaning:'道具・手段'},{form:'na',meaning:'連体・並列'},{form:'du',meaning:'場所（後置）'},{form:'ne',meaning:'否定（動詞前）'},{form:'-va',meaning:'進行相'},{form:'-tu',meaning:'完結相'},{form:'-il',meaning:'過去'},{form:'-ir',meaning:'未来'},{form:'ha',meaning:'疑問（文末）'},{form:'ka',meaning:'命令・祈願（文末）'}],
 examples:[
  {text:'mi sær-ta hara',meaning:'私は水を集める。',gloss:'私 水-目的格 集める',register:'日常'},
  {text:'ti hal du vel-va',meaning:'あなたは家で眠っている。',gloss:'あなた 家 場所 眠る-進行',register:'日常'},
  {text:'mi fena-en-ta məl-il',meaning:'私は友人たちを見かけた。',gloss:'私 友-複数-目的格 見る-過去',register:'日常'},
  {text:'ti mi-ri sær-ta dar-ir',meaning:'あなたは私に水を渡すだろう。',gloss:'あなた 私-与格 水-目的格 渡す-未来',register:'日常'},
  {text:'sa thal-ki ɬen-tu-il',meaning:'その者は石を使って記録し終えた。',gloss:'その者 石-道具格 書く-完結-過去',register:'日常'},
  {text:'sa hal du ne vel',meaning:'その者は家では眠らない。',gloss:'その者 家 場所 否定 眠る',register:'日常'},
  {text:'ti hal du vel ha',meaning:'あなたは家で眠るのか。',gloss:'あなた 家 場所 眠る 疑問',register:'日常'},
  {text:'fena na mi',meaning:'私の友。',gloss:'友 連体 私',register:'名詞句'},
  {text:'esh meni-en',meaning:'小さな星々。',gloss:'星 小さい-複数',register:'名詞句'},
  {text:'esh bøsh',meaning:'黒い星。',gloss:'星 黒い',register:'名詞句・天体'},
  {text:'tæŋ na dren',meaning:'化石の星座。',gloss:'星座 連体 化石',register:'名詞句・天体'},
  {text:'gɯr na tæŋ pæz',meaning:'十二星座の獣。',gloss:'獣 連体 星座 十二',register:'名詞句・種族'},
  {text:'mi yɯl-ta məl',meaning:'私は月を見る。',gloss:'私 月-目的格 見る',register:'日常'},
  {text:'sa səvər-ta məl',meaning:'その者は太陽を見る。',gloss:'その者 太陽-目的格 見る',register:'日常'},
  {text:'ɬæru bøsh',meaning:'黒いほうき星。',gloss:'ほうき星 黒い',register:'名詞句・天体'},

  {text:'mira hara ka',meaning:'命よ、集まれ。',gloss:'命 集まる 祈願',register:'儀礼・既存'},
  {text:'mira ne vor ka',meaning:'命よ、消えるな。',gloss:'命 否定 消える 祈願',register:'儀礼・既存'},
  {text:'mi ne vor ka',meaning:'我は決して消えぬ。',gloss:'私 否定 消える 誓願',register:'儀礼・既存'},
  {text:'esh ren ka',meaning:'星よ、巡れ。',gloss:'星 巡る 祈願',register:'儀礼・確定名の由来'},
  {text:'ish mel ka',meaning:'鏡よ、返せ。',gloss:'鏡 返す 祈願',register:'儀礼・確定名の由来'},
  {text:'neth vor ka',meaning:'影よ、虚ろになれ。',gloss:'影 虚ろになる 祈願',register:'儀礼・確定名の由来'},
 ],
};
window.CHANT = {NEVRA, NEVRA_GRAMMAR, GRAMMAR:NEVRA_GRAMMAR, LEXICON: NEVRA_LEXICON, T: CH_T,MIRROR_CHANTS,OUTER_FINALE_CHANTS, chantOf, get fontOk(){ return ok; },get mirrorFontOk(){return mirrorOk;}};
