#!/bin/sh
# テスト → main を送る → docs/ を gh-pages に書き出して送る（履歴は残し、強制上書きはしない）
set -e
cd "$(dirname "$0")/.."
node tests/core.test.js
git push origin main
git subtree push --prefix docs origin gh-pages
