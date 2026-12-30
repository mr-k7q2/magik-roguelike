# 追加玉素材：蒐集家・複製の小箱
- 蒐集家（契約33番目・kill ★2＝400体討伐）：通常戦／エリート（試練精鋭含む）／途中ボスの実勝利を、その旅だけ3回ごとに追加1択。
- 複製の小箱（レジェンド・ultimate ★1＝極み玉初合成）：次の冒険からアーティファクト抽選に登場、所持中のエリート／途中ボス勝利に追加1択。精鋭の世界にも効くが、通常エリートの金貨・アーティファクト判定を変更しない。取得した戦闘自身には遡及しない。
- 裂け目、最終ボス、Overworld第3層ボス→4層準備、敗北、強制・実験室勝利に追加効果なし。基準の素材1択を保持。両方が重なると3択を1つずつ進行。各択は別乱数で素材候補生成、旧1択の乱数saltはそのまま。
- 解放スナップショットがない旧セーブや未解放の新規冒険のアーティファクト抽選候補・順番・乱数消費は従来同一。解放後のみ通常の抽選プールへ末尾にレジェンド1個増え、抽選結果は変わり得る。
- 専用アセット：ImageGen 参照付き新規生成。アーティファクトは陶土風の丸い青緑・紫の箱、同じ琥珀色の玉2個・星留め金（ar_pouch/ar_bag reference）。契約は黄土の丸い額縁・臙脂のパネル、緑の袋に3色の玉（omen_shapeseed reference）。透明RGBAを保持し既存尺寸に整えてWebP化。
- Tests: node tests/material_bonus.test.js; node tests/material_reward.ui.test.js; node tests/material_reward.test.js; node tests/omens.ui.test.js; node tests/omens32.test.js; node tests/omens32.battle.test.js; node tests/ascension_points.test.js.
