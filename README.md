# まほう玉ローグ（仮）

はねる「まほう玉」で戦う、枝分かれマップのローグライク。magik!!! とは別のゲーム。タイトルは仮。

## 遊び方
- スマホ: ドラッグで移動、タップでねらう（手動のときは撃つ）、右下で爆弾。動きながら別の指でもねらえる
- PC: WASD とマウス、クリックで発射、E かスペースで爆弾、Esc で一時停止
- コースは森から順に開く（森→洞窟→砂漠→氷河→火山→宇宙）。前のコースをクリアすると次が遊べる
- コースを選ぶ → 道を選んで進む → 10マス目のボスを倒せばクリア。途中でやめても、そのマスから再開できる

## 中身（ビルド不要。`docs/` をそのまま公開する）
- `docs/data.js` … 数字と言葉（玉・進化・カード・敵・ボス・実績・イベント）。調整はまずここ
- `docs/core.js` … 決まりごと（マップ作り・報酬・合成・能力の計算）。画面には触らない
- `docs/battle.js` … 戦闘　`docs/ui.js` … 画面と保存（端末の localStorage、`mahoudama.*`）
- `tools/` … 素材シートからの切り出し（`cut.py` → `pack.py`、境目は `seps.py`）。確認用に `contact.py`
- `tests/` … `bot.js` は自動プレイヤー

## テスト（手元で）
```
node tests/core.test.js                  # マップ1500枚・合成90通り・報酬・素材の有無
cd docs && python3 -m http.server 8765   # 別の端末で
python3 tests/play.test.py               # タッチとキーの操作・保存と再開・全6コースの通しプレイ
```

## 公開
- 版を上げるときは `docs/data.js` の VERSION と `docs/index.html` の `?v=` をそろえる（テストが見る）
- GitHub Pages: `main` ブランチの `/docs` か、`gh-pages` ブランチのルート（`sh tools/publish.sh` で書き出す）。Actions は使わない
- GitHub が使えないとき: `docs/` をそのまま静的サイトとして置けば動く
