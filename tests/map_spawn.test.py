"""Final-shop UI and wall-safe spawn regression against the real game entry point.
Runs on an ephemeral local port; Chromium can be specified with CHROMIUM.
"""
import functools
import http.server
import os
from pathlib import Path
import shutil
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=ROOT/'docs'))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/?debug&dev=1' % server.server_port
chrome = os.environ.get('CHROMIUM') or shutil.which('google-chrome') or shutil.which('chromium')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_function('window.__g && __g.UI')
    page.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',47);r.layer=3;r.map=C.makeMap(r.seed,3);r.balls=[C.mk('fire',3)];r.phase='map';r.gold=300;r.hp=21;r.past=20;const q=r.map[7][0];r.pos=q.id;r.path=[q.id];UI.run=r;UI.set.auto=false;SFX.on=false;MUS.on=false;UI.map()}""")
    # Map itself draws all three rows in the correct order and allows only the rest initially.
    assert page.locator('.nd.can').first.get_attribute('aria-label') == '休憩'
    coords = page.evaluate("""()=>['.nd[data-n="boss"]','.nd[data-n="final-shop"]','.nd.can'].map(s=>parseFloat(document.querySelector(s).style.top))""")
    assert coords[0] < coords[1] < coords[2], coords
    page.locator('.nd.can').first.click()
    assert page.locator('#screen h1').inner_text() == '休憩'
    page.locator('#a').click()
    page.locator('#nx').click()
    assert page.locator('.nd.can').count() == 1
    assert page.locator('.nd.can').get_attribute('data-n') == 'final-shop'
    page.locator('.nd.can').click()
    assert page.locator('#screen h1').inner_text() == 'ショップ'
    assert page.locator('.good').count() > 0
    # Save/reload in the new shop: inventory, position, HP, money remain.
    before = page.evaluate("JSON.stringify(__g.UI.run.st)")
    page.reload()
    page.locator('#go').click()
    page.wait_for_selector('.shelf')
    assert page.evaluate("JSON.stringify(__g.UI.run.st)") == before
    page.locator('#nx').click()
    assert page.locator('.nd.can').get_attribute('data-n') == 'boss'
    page.evaluate("()=>{window.requestAnimationFrame=()=>0;SFX.on=false;MUS.on=false;__g.UI.set.auto=false;}")
    page.locator('.nd.can').click()
    page.wait_for_function('__g.Battle.B && __g.Battle.B.ready', timeout=30000)
    assert page.evaluate('__g.Battle.B.row') == 9, 'Adding a shop must not increase boss difficulty'
    page.add_script_tag(path=str(ROOT/'tests'/'map_spawn_cases.js'))
    result = page.evaluate('mapSpawnCases()')
    assert result['blockedOrigin'] > 0, result
    assert not result['fail'], result
    print('OK UI rest → shop → boss, reload in shop, seeded wall-safe spawns and teleport/summon/escape:', result)
    # Old saved final-layer after finishing the rest migrates automatically on page load.
    page.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',12);r.layer=3;r.map=C.makeMap(12,2);r.phase='map';r.hp=31;r.gold=77;r.pos=r.map.at(-2)[0].id;r.path=[r.pos];r.balls=[C.mk('fire')];UI.run=r}""")
    page.reload()
    assert page.evaluate("(()=>{const r=__g.UI.run;return [r.hp,r.gold,__g.C.choices(r)[0],r.map.length]})()") == [31,77,'final-shop',11]
    assert not errors, errors
    print('OK old saved final-layer map migrates without changing progress')
    browser.close()
server.shutdown()
