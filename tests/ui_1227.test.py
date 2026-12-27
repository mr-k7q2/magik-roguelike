# python3 tests/ui_1227.test.py — 春さん 2026-12-27 の直し: 合成は選ぶ順番を問わない・「合成できるよ」を出さない・アイテムを先に見せる・イベント中に地図を見られる
from playwright.sync_api import sync_playwright
import sys
bad=[]; ok=lambda c,m: (print(('OK ' if c else 'NG ')+m), c or bad.append(m))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True).new_page(); g.on('pageerror',lambda e:bad.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(600); g.evaluate("()=>localStorage.clear()"); g.reload(); g.wait_for_timeout(600)
    # 合成: 色つきの波を先に、進化した玉（毒炎玉）をあとに選んでも合成できる
    g.evaluate("()=>{const {UI,C,D}=__g;const r=C.newRun('forest',3);r.phase='map';const e=D.EVOS.findIndex(q=>q.name==='毒炎玉');r.balls=[{b:'wave',c:'grav',e:null,lv:2},{b:'poison',c:'fire',e,lv:5}];r.items=[{p:Object.keys(D.ITEMS).find(k=>D.ITEMS[k].kind==='map'&&k!=='pot')}];r.arts=['boots','heart'];UI.run=r;UI.map()}"); g.wait_for_timeout(400)
    ok('合成できるよ' not in g.inner_text('#bb'), f'「合成できるよ」を出さない（{g.inner_text("#bb")!r}）')
    g.click('#bb'); g.wait_for_timeout(250); bs=g.query_selector_all('#modal button.ball'); bs[0].click(); g.wait_for_timeout(120); g.query_selector_all('#modal button.ball')[1].click(); g.wait_for_timeout(200)
    t=g.evaluate("()=>[!!document.getElementById('fu'),document.querySelector('.mix').innerText]")
    ok(t[0] and '毒炎玉' in t[1], f'波→毒炎玉の順でも合成できる {t}')
    ok('先に選ぶと' not in g.inner_text('#modal'), '順番の説明を出さない')
    g.click('#mClose'); g.wait_for_timeout(200)
    # もちもの: アイテムがアーティファクトより上、マップで使うものには「使う」
    first=g.evaluate("()=>{const c=[...document.querySelectorAll('.stat .chip')];return c[2]&&c[2].classList.contains('it')}"); ok(first, 'マップの上の列: アイテムはお金のすぐあと')
    g.click('[data-bag]'); g.wait_for_timeout(250)
    o=g.evaluate("()=>{const h=[...document.querySelectorAll('#modal .ih')].map(e=>e.innerText);const u=document.querySelector('#modal [data-use]');const a=document.querySelector('#modal .items .item img[src*=ar_]');return [h,!!u,u&&a?!!(u.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_FOLLOWING):false]}")
    ok(o[0] and o[0][0].startswith('アイテム') and o[1] and o[2], f'もちもの: アイテムが先・使うボタン {o}')
    g.click('#mClose'); g.wait_for_timeout(200)
    # イベント: 地図を見られる。押せないマスだけで、閉じるとイベントに戻る
    g.evaluate("()=>{const {UI,C}=__g;const r=UI.run;const n=r.map.flat().find(q=>q.type==='event'&&C.choices(r).includes(q.id))||r.map.flat().find(q=>q.type==='event');C.enter(r,n.id);UI.resume()}"); g.wait_for_timeout(600)
    ok(g.query_selector('#evmap') is not None, 'イベントに「地図」ボタン')
    ev=g.inner_text('.top h1'); g.click('#evmap'); g.wait_for_timeout(400)
    m=g.evaluate("()=>{const n=[...document.querySelectorAll('#modal .nd')];return [n.length,getComputedStyle(n[0]).pointerEvents,!!document.querySelector('#modal .legend'),document.querySelector('#modal .mapscroll').clientHeight,document.documentElement.scrollWidth<=innerWidth]}")
    ok(m[0] > 20 and m[1] == 'none' and m[2] and m[3] > 300 and m[4], f'地図: マスは見るだけ・凡例あり・横スクロールなし {m}')
    g.screenshot(path='/home/claude/prev/ev_map.jpg', quality=70)
    g.click('#mClose'); g.wait_for_timeout(200); ok(g.inner_text('.top h1') == ev and g.query_selector('.cards .btn') is not None, 'とじるとイベントのまま')
    # 回帰: ボタンから map を呼ぶ（クリックの印が来る）と、見るだけの地図ではなくマップの画面になる
    g.evaluate("()=>{const {UI}=__g;UI.map({type:'click'})}"); g.wait_for_timeout(300)
    ok(g.evaluate("()=>document.getElementById('modal').hidden&&!!document.querySelector('.mapwrap .nd.can')"), 'マップへのボタンは、ふつうのマップを開く')
    b.close()
print('失敗', len(bad), bad); sys.exit(1 if bad else 0)
