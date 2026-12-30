#!/bin/sh
# 版の番号を上げる: sh tools/bump.sh 0.21.0
# index.html の読みこみ（?v=…、キャッシュを新しくする）と data.js の VERSION を、まとめて書きかえる
set -e
cd "$(dirname "$0")/.."
NEW="$1"; [ -n "$NEW" ] || { echo "使い方: sh tools/bump.sh 0.21.0"; exit 1; }
OLD=$(sed -n "s/.*VERSION *= *'\([0-9.]*\)'.*/\1/p" docs/data.js | head -1)
[ -n "$OLD" ] || { echo "data.js に VERSION が見つからない"; exit 1; }
sed -i "s/?v=$OLD/?v=$NEW/g" docs/index.html docs/manifest*.webmanifest
sed -i "s/VERSION *= *'$OLD'/VERSION = '$NEW'/" docs/data.js
python3 tools/asset_revs.py
echo "$OLD → $NEW（index.html の ?v= は $(grep -o "?v=$NEW" docs/index.html | wc -l) か所）"
