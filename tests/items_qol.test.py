"""Browser regression. python tests/items_qol.test.py (Playwright + local Chromium)."""
import json, os, subprocess, socket, time
from pathlib import Path
from playwright.sync_api import sync_playwright
repo = Path(__file__).resolve().parents[1]
with socket.socket() as s:
    s.bind(('127.0.0.1',0)); port=s.getsockname()[1]
srv=subprocess.Popen(['python3','-m','http.server',str(port),'--bind','127.0.0.1','--directory',str(repo/'docs')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.3)
    with sync_playwright() as p:
        exe=os.environ.get('CHROME_BIN')
        browser=p.chromium.launch(**({'executable_path':exe} if exe else {}))
        page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page.goto(f'http://127.0.0.1:{port}/?debug')
        page.wait_for_function('window.__g')
        page.evaluate("""()=>{const {UI,C}=__g;const r=C.newRun('forest',71);r.phase='map';r.balls=[C.mk('fire',3)];r.hp=20;r.gold=400;r.known=['heal','power','ice'];r.items=[{p:'heal'},{p:'power'},{p:'ice'}];UI.run=r;UI.enter(r.map.flat().find(n=>n.type==='shop').id)}""")
        assert 'HP 20/70' in page.locator('[data-current-hp]').inner_text()
        page.locator('#h').click()
        assert 'HP 41/70' in page.locator('[data-current-hp]').inner_text()
        assert page.locator('#h').is_disabled()
        page.locator('[data-bag]').click()
        assert '41 / 70' in page.locator('#modal').inner_text()
        page.locator('[data-drink]').first.click()
        page.locator('#no').click()
        assert page.locator('[data-drink]').count()==3
        page.locator('[data-drink]').first.click()
        page.locator('#yes').click()
        assert 'HP 62/70' in page.locator('[data-current-hp]').inner_text()
        assert '62 / 70' in page.locator('#modal').inner_text()
        page.locator('[data-drink]').first.click()
        page.locator('#yes').click()
        assert '次の戦闘で発動' in page.locator('#modal').inner_text()
        assert page.evaluate("JSON.parse(localStorage.getItem('mahoudama.run')).preDrinks") == ['power']
        page.reload()
        page.wait_for_function('window.__g')
        page.evaluate("()=>{const {UI}=__g; UI.resume()}")
        assert 'HP 62/70' in page.locator('[data-current-hp]').inner_text()
        assert '次戦の薬 1種' in page.locator('[data-bag]').inner_text()
        page.locator('#nx').click()
        page.evaluate("""()=>{const {UI}=__g;UI.enter(UI.run.map.flat().find(n=>n.type==='battle').id)}""")
        page.wait_for_function("window.__g.Battle.B?.state==='play' && window.__g.Battle.B.buf?.pow>0")
        assert page.evaluate("JSON.parse(localStorage.getItem('mahoudama.run')).preDrinks===undefined")
        assert 'アイテム' in page.locator('#items').inner_text()
        page.locator('#items button').first.tap()
        assert page.locator('#itemPop').is_visible()
        assert page.locator('#itemPop [data-a=drink]').is_visible()
        assert page.locator('#itemPop [data-a=throw]').is_visible()
        page.locator('#itemPop [data-a=no]').tap()
        assert page.locator('#itemPop').is_hidden()
        page.reload()
        page.wait_for_function('window.__g')
        page.evaluate("()=>__g.UI.resume()")
        page.evaluate("()=>__g.UI.enter(__g.UI.run.node)")
        page.wait_for_function("window.__g.Battle.B?.state==='play'")
        assert page.evaluate("!__g.Battle.B.buf?.pow")
        browser.close()
    print('OK browser shop/item/potion/reload lifecycle')
finally:
    srv.terminate();srv.wait()
