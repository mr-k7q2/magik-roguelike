# python3 tests/title_ritual.test.py — タイトルの儀式: すぐ押せる・横にはみ出さない・3組6人が段に配置・門に吸いこまれて0.6秒ほどで次へ・2回目は短い（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
BASE = os.environ.get('TITLE_TEST_URL', 'http://localhost:8765').rstrip('/')
CHROME = os.environ.get('CHROME_BIN') or ('/usr/bin/google-chrome' if Path('/usr/bin/google-chrome').is_file() else None)
bad = []
def ok(c, m): print('OK' if c else 'NG', m); bad.append(m) if not c else None
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    for nm, vw, vh, mob in (('縦', 390, 844, True), ('横', 1280, 720, False), ('小さい縦', 360, 640, True)):
        c = b.new_context(viewport={'width': vw, 'height': vh}, has_touch=mob, is_mobile=mob); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        g.goto(BASE+'/'); g.wait_for_timeout(150)
        bx = g.evaluate("(()=>{const r=document.getElementById('nw').getBoundingClientRect();return [r.top,r.bottom,innerHeight,getComputedStyle(document.getElementById('nw')).opacity]})()")
        ok(bx[1] <= bx[2] and bx[0] >= 0 and float(bx[3]) > .9, f'{nm}: はじめるが最初から見えて押せる')
        ok(g.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), f'{nm}: 横にはみ出さない')
        g.wait_for_timeout(2000)
        on1 = g.evaluate("[...document.querySelectorAll('#cast span.on')].map(e=>e.dataset.g+':'+e.dataset.members).join(' ')"); ok(on1 == 'blue: pair:goggle,yuki trio:mocha,kinoko,neko', f'{nm}: 3組6人が出る（{on1}）')
        ok(g.evaluate("[...document.querySelectorAll('#cast span.on img')].every(i=>i.complete&&i.naturalWidth>0)"), f'{nm}: キャラの絵が読めている')
        lg = g.evaluate("(()=>{const r=document.querySelector('.logo').getBoundingClientRect(),m=document.querySelector('.title .menu .btn').getBoundingClientRect();return [r.bottom<m.top||r.right<m.left, r.top>=0]})()"); ok(all(lg), f'{nm}: ロゴがボタンに重ならない')
        g.wait_for_timeout(60000 / 72 * 8 - 1500); on2 = g.evaluate("[...document.querySelectorAll('#cast span.on')].map(e=>e.dataset.g+':'+e.dataset.members).join(' ')"); ok(on2 == on1, f'{nm}: 3組が維持（{on2}）')
        ok(g.evaluate("[...document.querySelectorAll('#cast span')].every(e=>(e.dataset.g==='blue'?e.dataset.leap.includes('hero_title_c_title_dive'):e.dataset.leap.includes('_leap')&&e.dataset.lift.includes('_rise')))"), f'{nm}: 3組とも立ち上がりと飛び込みの絵')
        g.evaluate("localStorage.setItem('x','1')"); t0 = g.evaluate("performance.now()"); g.click('#nw') if not mob else g.tap('#nw')
        g.wait_for_function("!document.getElementById('modal').hidden || !document.querySelector('.title')", timeout=3000); dt = g.evaluate("performance.now()") - t0
        ok(1600 < dt < 2700, f'{nm}: 門に吸いこまれて次へ（{dt:.0f}ms）')
        # もどって2回目: 短い
        g.evaluate("()=>{document.getElementById('modal').hidden=true;__g&&0}") if False else None
        ok(not err, f'{nm}: エラーなし {err[:1]}'); c.close()
    # 2回目のタイトルは短い（同じページの中で戻る）
    c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.goto(BASE+'/?debug'); g.wait_for_timeout(300)
    g.evaluate("()=>{__g.UI.dex(0)}"); g.wait_for_timeout(200); g.evaluate("()=>{__g.UI.title()}"); g.wait_for_timeout(100)
    ok(g.evaluate("!RIT.state.first && !document.querySelector('.title').classList.contains('ft')"), '2回目は短い演出'); c.close()
    b.close()
print('失敗', len(bad), bad)
raise SystemExit(bool(bad))
