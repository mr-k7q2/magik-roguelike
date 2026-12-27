# python3 tests/over_art.test.py — ゲームオーバーの集合絵が、狭い画面でも左右が欠けずに全部見える（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    for vw, vh in [(320, 568), (390, 844), (1280, 720)]:
        g = b.new_context(viewport={'width': vw, 'height': vh}, is_mobile=vw < 800, has_touch=True).new_page()
        g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(900); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
        g.evaluate("()=>document.getElementById('devBtn').click()"); g.wait_for_timeout(400)
        g.evaluate("()=>document.querySelector('[data-a=\"over\"]').click()"); g.wait_for_timeout(1600)
        o = g.evaluate("()=>{const e=document.querySelector('.end.lose');const a=e.getBoundingClientRect();return {l:a.left,r:a.right,w:a.width,h:a.height,k:e.naturalWidth/e.naturalHeight,sw:document.documentElement.scrollWidth}}")
        if o['l'] < 0 or o['r'] > vw or o['sw'] > vw: bad.append([vw, '画面からはみ出す', o])
        if abs(o['w'] / o['h'] - o['k']) > .03: bad.append([vw, '絵の縦横が変わって欠けている', o])
        g.close()
    b.close()
print('失敗', len(bad), bad)
