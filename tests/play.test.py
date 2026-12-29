"""手元のサーバー(docs を 8765 番)に対して: 実際のタッチとキーの操作・保存と再開・手動/自動・横はみ出しなし・1コース通し"""
import json, sys, os
from playwright.sync_api import sync_playwright
URL = 'http://localhost:8765/?debug'; HERE = os.path.dirname(os.path.abspath(__file__)); bad = []
GONE = "!document.querySelector('.title')||!document.getElementById('modal').hidden"  # タイトルは門に吸いこまれてから次へ（0.6秒）
def ok(c, m): print('OK' if c else 'NG', m); bad.append(m) if not c else None
MAKE = """([c,t,god])=>{const {UI,C}=__g,r=C.newRun(c,7);r.phase='map';r.balls=[C.mk('fire',2),C.mk('ice',2)];const n=r.map.flat().find(n=>n.type===t);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q?q.id:null;r.path=q?[q.id]:[];r.gold=123;r.hp=55;UI.run=r;UI.enter(n.id)}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--disable-background-networking', '--autoplay-policy=no-user-gesture-required']); err = []
    def ctx(w, h, touch): c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch); g = c.new_page(); g.on('pageerror', lambda e: err.append(str(e))); g.goto(URL); return c, g
    c, g = ctx(390, 844, True); cdp = c.new_cdp_session(g)
    def touch(t, pts): cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    ready = lambda: g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000)
    # ふつうに始める
    g.tap('#nw'); g.wait_for_function(GONE); [g.tap('#nx') for _ in range(4)]; g.tap('.course >> nth=0'); ok(g.locator('.chr').count() == 9, 'キャラは9人から選ぶ'); g.tap('.chr >> nth=1'); ok(g.locator('.card').count() == 3, 'さいしょの玉は3択'); ok(g.evaluate('__g.UI.run.char') == 'yuki' and 'ice' in g.evaluate("[...document.querySelectorAll('.card img')].map(i=>i.src).join(' ')"), 'ユキを選ぶと氷の玉が選択肢に入る'); g.tap('.card >> nth=1'); g.wait_for_selector('.mapwrap'); ok(g.locator('.nd.can').count() >= 2, '入口を選べる')
    g.evaluate(MAKE, ['forest', 'battle', 1]); ready(); g.evaluate('__g.Battle.B.god=true;0')
    # ドラッグで移動
    x0 = g.evaluate('__g.Battle.B.p.x'); touch('touchStart', [(0, 200, 700)]); [touch('touchMove', [(0, 200 + i * 8, 700)]) or g.wait_for_timeout(30) for i in range(1, 8)]; g.wait_for_timeout(350); x1 = g.evaluate('__g.Battle.B.p.x'); ok(x1 > x0 + .5, f'ドラッグで動く {x0:.1f}→{x1:.1f}')
    a0 = g.evaluate('__g.Battle.B.aim'); ok(abs(a0 + 1.5708) < .01, 'ドラッグではねらいは変わらない')
    # 動きながら2本目の指でねらう
    touch('touchStart', [(0, 256, 700), (1, 40, 300)]); g.wait_for_timeout(120); a1 = g.evaluate('__g.Battle.B.aim'); ok(abs(a1 - a0) > .2, '動きながら別の指でねらえる'); touch('touchEnd', []); g.wait_for_timeout(100)
    ok(g.evaluate('__g.Battle.B.balls.length') > 0, '自動で撃つ')
    # 手動: 撃たずに待ち、タップで撃つ
    g.evaluate("__g.UI.set.auto=false;__g.Battle.B.balls.forEach(b=>b.ret=true);__g.Battle.B.q=[];0"); g.wait_for_timeout(1200); ok(g.evaluate('__g.Battle.B.balls.length') == 0, '手動ではかってに撃たない')
    g.evaluate('__g.Battle.B.p.x=5.5;0'); g.touchscreen.tap(330, 400); g.wait_for_timeout(350); a2 = g.evaluate('__g.Battle.B.aim'); ok(g.evaluate('__g.Battle.B.balls.length') > 0 and -1.35 < a2 < -.3, f'手動はタップした方向へ撃つ {a2:.2f}'); g.evaluate("__g.UI.set.auto=true;0")
    n = g.evaluate('__g.Battle.B.bombs_left'); g.locator('#btnBomb').dispatch_event('pointerdown'); ok(g.evaluate('__g.Battle.B.bombs_left') == n - 1, '爆弾を置ける')
    g.tap('#btnPause'); t = g.evaluate('__g.Battle.B.t'); g.wait_for_timeout(300); ok(g.evaluate('__g.Battle.B.t') == t, '一時停止で止まる')
    # 途中でやめて再開
    g.evaluate("__g.Battle.B.hp=9;0"); node = g.evaluate('__g.UI.run.node'); g.reload(); g.wait_for_selector('#go'); g.tap('#go'); g.wait_for_selector('.title', state='detached'); can = g.evaluate("[...document.querySelectorAll('.nd.can')].map(e=>e.dataset.n)"); ok(can == [node], f'読みこみ直すと同じマスから {can}'); ok(g.evaluate('[__g.UI.run.hp,__g.UI.run.gold]') == [55, 123], 'HPとお金は入る前のまま')
    g.locator('.nd.can').dispatch_event('click'); ready(); g.tap('#btnPause'); g.tap('#c'); ok(g.locator('.nd.can').count() == 1, 'ポーズからマップへ戻れる')
    # 報酬も読みこみ直しで変わらない
    g.add_script_tag(path=HERE + '/bot.js'); g.locator('.nd.can').dispatch_event('click'); ready(); g.evaluate("()=>{const B=__g.Battle.B;B.manual=true;B.god=true;B.bot=__bot;let k=0;while(!B.done&&k++<20000)__g.Battle.tick(1/60)}"); cards = g.locator('.cards').inner_text(); gold = g.evaluate('__g.UI.run.gold'); g.reload(); g.tap('#go'); g.wait_for_selector('.title', state='detached'); ok(g.locator('.cards').inner_text() == cards and g.evaluate('__g.UI.run.gold') == gold, '報酬カードは読みこみ直しても同じ')
    for t in ('rest', 'chest', 'shop', 'event'):
        g.evaluate(MAKE, ['cave', t, 1]); s0 = g.locator('#screen').inner_text(); ov = g.evaluate('document.documentElement.scrollWidth>innerWidth||document.querySelector("#screen").scrollWidth>innerWidth'); g.reload(); g.tap('#go'); g.wait_for_selector('.title', state='detached'); ok(not ov and g.locator('#screen').inner_text() == s0, f'{t}: 横はみ出しなし・再開しても同じ中身')
    # 永続強化の入り切り
    ok(g.evaluate("()=>{const {UI,C}=__g;UI.meta.c.kill=500;C.togglePerk(UI.meta,'kill');const a=Object.keys(UI.perm()).length&&UI.perm().spd;UI.set.perm=false;const b=UI.perm().spd;UI.set.perm=true;return [a,b===undefined]}") == [.06, True], '永続強化は設定で切れる')
    c.close()
    # タイトル: どの大きさでも絵とボタンが画面の中・絵とボタンとロゴが重ならない
    for w, h in ((320, 568), (360, 560), (360, 640), (375, 553), (375, 667), (390, 664), (390, 844), (360, 800), (412, 915), (430, 740), (768, 1024), (844, 390), (667, 375), (1280, 800)):
        for run in (False, True):
            c, g = ctx(w, h, w < 800)
            if run: g.evaluate("localStorage.setItem('mahoudama.run',JSON.stringify(Object.assign(C.newRun('forest',3),{phase:'map'})))"); g.reload()
            g.wait_for_function("document.querySelector('.rbg img').complete")
            r = g.evaluate('''()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),s=document.querySelector('#screen'),im=document.querySelector('.rbg img'),l=q('.logo'),inn=r=>r.left>=-.5&&r.top>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5,land=innerWidth>innerHeight,bs=[...document.querySelectorAll('.title .btn')].map(e=>e.getBoundingClientRect()),top=Math.min(...bs.map(b=>b.top)),left=Math.min(...bs.map(b=>b.left));
              const G=RIT.geometry(innerWidth,innerHeight),gx=G.c[0],gy=G.c[1]; /* 構図C: 門は空の右上 */
              return {art:im.currentSrc.includes('tall')===!land,x:s.scrollWidth<=innerWidth&&document.documentElement.scrollWidth<=innerWidth,y:s.scrollHeight<=innerHeight,inn:inn(l)&&[...document.querySelectorAll('.title .btn')].every(e=>inn(e.getBoundingClientRect())&&e.scrollWidth<=e.clientWidth+1),logo:land?(l.right<=left||l.bottom<=top):l.bottom<=top,gate:gx>0&&gx<innerWidth&&gy>0&&(land?gy<innerHeight:gy<top)};}''')
            ok(all(r.values()), f'タイトル {w}x{h} {"つづきあり" if run else "はじめて"} {r}'); c.close()
    # コースの開放
    c, g = ctx(390, 844, True); g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({c:{},tut:true}))"); g.reload(); g.tap('#nw'); g.wait_for_function(GONE)
    st = lambda: g.evaluate("[...document.querySelectorAll('.course')].map(e=>e.disabled?e.querySelector('.lab b').textContent:e.dataset.c)")
    ok(st() == ['forest'] + ['？'] * 5, f'はじめは森だけ・ほかは？ {st()}'); g.locator('.course').nth(1).dispatch_event('click'); g.touchscreen.tap(290, 200); ok(g.locator('.course').count() == 6 and g.evaluate('__g.UI.run') is None, '？は押しても始まらない')
    g.add_script_tag(path=HERE + '/bot.js'); g.evaluate("()=>{const f=window.__bot;window.__bot=(B,m)=>{B.god=true;f(B,m)}}"); g.evaluate("__playRun('forest',{seed:4})"); ok('「洞窟」が開いた' in g.locator('#screen').inner_text(), '森をクリアすると洞窟が開いたと出る')
    g.reload(); g.tap('#nw'); g.wait_for_function(GONE); ok(st() == ['forest', 'cave'] + ['？'] * 4, f'開放は読みこみ直しても残る {st()}'); c.close()
    # 鏡の大迷宮と高難易度
    c, g = ctx(390, 844, True); OPEN = "s=>localStorage.setItem('mahoudama.meta',JSON.stringify({c:Object.fromEntries(s.map(k=>['w_'+k,1])),tut:true}))"; five = ['forest', 'cave', 'desert', 'glacier', 'volcano']
    g.evaluate(OPEN, five); g.reload(); g.tap('#nw'); g.wait_for_function(GONE); ok(g.locator('.course').count() == 6 and g.locator('.diff').count() == 0 and '高難' not in g.locator('#screen').inner_text(), '宇宙クリア前: 鏡の大迷宮も高難易度も出ない')
    g.add_script_tag(path=HERE + '/bot.js'); g.evaluate("()=>{const f=window.__bot;window.__bot=(B,m)=>{B.god=true;f(B,m)}}"); g.evaluate("__playRun('space',{seed:4})"); tx = g.locator('#screen').inner_text(); ok('鏡の大迷宮' in tx and '高難易度' in tx, '宇宙をクリアすると両方が開いたと出る')
    g.reload(); g.tap('#nw'); g.wait_for_function(GONE); ok(st() == five + ['space', 'mirror'] and g.locator('.diff').count() == 1, '読みこみ直しても開いたまま'); g.tap('.diff button >> nth=1'); g.wait_for_timeout(400); g.reload(); g.tap('#nw'); g.wait_for_function(GONE); ok(g.locator('#screen.hard').count() == 1, '高難易度の切り替えも保存される')
    g.tap('.course >> nth=2'); ok(g.evaluate('[__g.UI.run.hard,__g.UI.run.course]') == [True, 'desert'], '高難易度で始まる'); g.reload(); ok('高難易度' in g.locator('#go').inner_text(), 'つづきからにも高難易度と出る')
    g.evaluate("()=>{const {UI,C}=__g,r=C.newRun('forest',7,true);r.balls=[C.mk('fire',2)];r.phase='reward';r.node=r.map[0][0].id;r.reward={gold:9,h:0,cards:[{k:'stat',s:'atk',r:0},{k:'evo',e:3,r:3},{k:'curse',c:'chain',r:4}]};UI.run=r;UI.resume()}"); g.wait_for_timeout(1300)
    ok(g.evaluate("(()=>{const c=document.querySelector('.card.curse'),g=c.querySelector('.good'),b=c.querySelector('.bad'),w=[...document.querySelectorAll('.card')].map(x=>x.getBoundingClientRect());return g.textContent.includes('小玉 +5')&&b.textContent.includes('-18%')&&b.getBoundingClientRect().bottom<=innerHeight&&w.every(q=>Math.abs(q.width-w[0].width)<2&&q.height>110)})()"), 'カースは効果と代償が両方見える')
    g.tap('.card.curse', force=True); g.wait_for_selector('.mapwrap'); ok(g.evaluate("JSON.parse(localStorage.getItem('mahoudama.run')).curses") == ['chain'], 'カースは保存される'); g.locator('[data-bag]').dispatch_event('click'); ok('移動速度 -18%' in g.locator('#modal').inner_text(), 'もちもので代償を見返せる')  # 2026-12-28 文言の直しで「移動の速さ」→「移動速度」; c.close()
    # 図鑑と開発者モード
    c, g = ctx(390, 844, True); cnt = lambda: g.evaluate("[document.querySelectorAll('.dx:not(.no)').length,document.querySelectorAll('.dx').length]")
    ok(g.locator('#devBtn').count() == 0, 'ふつうのURLには開発者メニューが出ない'); g.tap('#zu'); ok(cnt() == [0, 0] and g.locator('.dx img').count() == 0, '図鑑: はじめは枠・名前・絵も出ない')
    g.evaluate(MAKE, ['forest', 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.en.length>=3", timeout=20000); g.reload(); g.tap('#zu'); ok(2 <= cnt()[0] <= 4 and cnt()[1] == cnt()[0], f'図鑑: 会った敵だけ開いて、読みこみ直しても残る {cnt()}'); g.tap('.dx >> nth=0'); ok('どんぐり' in g.locator('#modal').inner_text() and '森に出る' in g.locator('#modal').inner_text(), '図鑑: 説明が開く'); g.tap('#mClose')
    g.tap('.tabs button[data-tab="3"]'); ok(cnt()[0] > 0 and cnt()[0] == cnt()[1], '図鑑: 持った玉が開く'); ov = []
    for k in range(g.locator('.tabs button').count()): g.tap(f'.tabs button >> nth={k}'); ov.append(g.evaluate("document.querySelector('#screen').scrollWidth<=innerWidth"))
    ok(all(ov), '図鑑: 横はみ出しなし'); before = g.evaluate("JSON.stringify(['run','meta','set'].map(k=>localStorage.getItem('mahoudama.'+k)))")
    d = c.new_page(); d.on('pageerror', lambda e: err.append(str(e))); d.goto(URL.replace('?debug', '?dev=1&debug')); ok(d.locator('#go').count() == 0, '開発者モードに、ふつうの冒険は出てこない'); d.tap('#nw'); d.wait_for_selector('.course'); ok(d.locator('.course:not(.lock)').count() == 7 and d.locator('.diff').count() == 1, '開発者モード: 全コースと高難易度が開いている'); d.tap('#bk'); d.tap('#zu')
    n = [0, 0]
    for k in range(8): d.tap(f'.tabs button >> nth={k}'); q = d.evaluate("[document.querySelectorAll('.dx:not(.no)').length,document.querySelectorAll('.dx').length]"); n = [n[0] + q[0], n[1] + q[1]]
    ok(n == [645, 645], f'開発者モード: 図鑑が全部開いている {n}')  # 低確率の強敵3体・禁呪の眼の手・実績で +5（2026-12-28）; act = lambda a: d.evaluate("a=>{if(document.querySelector('#modal').hidden)document.querySelector('#devBtn').click();document.querySelector(`[data-a=\"${a}\"]`).click()}", a)
    for t in ('rest', 'chest', 'event', 'shop'): act('go:' + t); ok(d.evaluate("__g.C.node(__g.UI.run,__g.UI.run.node).type") == t, f'開発者モード: {t} へ飛べる')
    d.tap('#devBtn'); d.select_option('#dRar', '4'); d.select_option('#dEl', '6'); act('reward'); d.wait_for_timeout(300); ok(d.locator('.card.curse').count() == 3, '開発者モード: 報酬のレアリティを指定できる')
    act('go:elite'); d.wait_for_function("__g.Battle.B&&__g.Battle.B.ready"); ok(d.evaluate("[__g.Battle.B.title,__g.Battle.B.god]") == ['鏡の令嬢', True], '開発者モード: エリートの指定と無敵'); act('win'); d.wait_for_selector('.cards .card', timeout=20000); ok(d.locator('.card.curse').count() == 3, '開発者モード: 勝つと指定した報酬が出る')
    act('go:boss'); d.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); act('win'); d.wait_for_selector('.cards .card', timeout=20000); d.wait_for_timeout(900); d.locator('.cards .card').first.click(); d.wait_for_timeout(900); d.wait_for_selector('.cards .card', timeout=8000); d.wait_for_timeout(700); d.locator('.cards .card').first.click(); d.wait_for_selector('.deep', timeout=8000); ok(d.evaluate('[__g.UI.run.layer,__g.UI.run.past>0,__g.UI.run.path.length]') == [2, True, 0], '1層のボスを倒すと、回復して2層へ進む'); d.click('#nx'); d.wait_for_selector('.mapscroll.L2'); act('go:boss'); d.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); ok(d.evaluate('__g.D.BL[__g.UI.run.course][1].some(b => b.name === __g.Battle.B.title)'), '2層のボスは2層の候補から出る'); act('win'); d.wait_for_selector('.cards .card', timeout=20000); d.wait_for_timeout(900); d.locator('.cards .card').first.click(); d.wait_for_timeout(900); d.wait_for_selector('.cards .card', timeout=8000); d.wait_for_timeout(700); d.locator('.cards .card').first.click(); d.wait_for_selector('.deep.L3', timeout=8000); d.click('#nx'); act('go:boss'); d.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); act('win'); d.wait_for_selector('.party', timeout=20000); ok(True, '3層のボスを倒すとコースクリア'); act('go:battle'); d.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); act('lose'); d.wait_for_selector('.end.lose', timeout=20000); act('clear'); act('over'); ok(True, '開発者モード: すぐ勝つ・負ける・画面の確認'); d.evaluate("document.querySelector('#devBtn').click();document.querySelector('[data-a=reset]').click();document.querySelector('#yes').click()"); d.wait_for_timeout(600)
    ok(g.evaluate("JSON.stringify(['run','meta','set'].map(k=>localStorage.getItem('mahoudama.'+k)))") == before, '開発者モードで何をしても、ふつうのセーブは変わらない'); c.close()
    # 絵が届かなくても画面が崩れず、通信がもどれば自動で絵が出る
    c, g = ctx(390, 844, True); cut = [True]; g.route('**/assets/*.webp*', lambda r: r.abort() if cut[0] else r.continue_()); g.evaluate("localStorage.setItem('mahoudama.meta','{\"c\":{},\"tut\":true}')"); g.reload(); g.tap('#nw'); g.wait_for_function(GONE); g.wait_for_timeout(300)
    ok(g.evaluate("(()=>{const q=[...document.querySelectorAll('.course')].map(e=>e.getBoundingClientRect());return q.length===6&&q.every(b=>b.height>200)&&q.every((a,i)=>q.every((b,j)=>i===j||a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))})()"), '絵が届かなくても、コースのカードが重ならない')
    cut[0] = False; g.wait_for_function("[...document.querySelectorAll('#screen img')].every(i=>i.naturalWidth>0)", timeout=12000); ok(True, '通信がもどると、絵を自動で取り直す')
    g.evaluate(MAKE, ['forest', 'battle', 1]); cut[0] = True; g.reload(); g.tap('#go'); g.wait_for_selector('.title', state='detached'); g.locator('.nd.can').first.dispatch_event('click'); g.wait_for_timeout(1200); ok(not g.evaluate("!!(__g.Battle.B&&__g.Battle.B.ready)"), '（戦闘の絵が切れている状態）'); cut[0] = False; g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready", timeout=12000); ok(True, '戦闘の絵も、途中で切れたら取り直して始まる'); c.close()
    # 壁が生える・景色が動く・子分が出る
    c, g = ctx(390, 844, True); g.evaluate(MAKE, ['glacier', 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); g.evaluate("__g.Battle.B.god=true;__g.Battle.B.wT=0;0"); g.wait_for_function("__g.Battle.B.grown>0||__g.Battle.B.grw.length>0", timeout=9000)
    r = g.evaluate("(()=>{const B=__g.Battle.B;return {brk:B.grown||0,b0:0,grw:B.grw.length,amb:B.amb.length,ay:B.amb.map(a=>a.y)}})()"); g.wait_for_timeout(500); ay2 = g.evaluate("__g.Battle.B.amb.map(a=>a.y)")
    ok(r['brk'] + r['grw'] > r['b0'], f'壁が戦闘中に生える {r["brk"]}/{r["b0"]}'); ok(r['amb'] > 10 and sum(1 for a, b in zip(r['ay'], ay2) if a != b) > 10, '景色の雪が降っている'); c.close()
    # 効果音: 戦闘で鳴り、設定で止まる
    c, g = ctx(390, 844, True); g.touchscreen.tap(200, 400); g.evaluate("SFX.n=0"); g.evaluate(MAKE, ['forest', 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); g.wait_for_timeout(2500)
    n1 = g.evaluate("SFX.n"); ok(n1 > 3, f'効果音: 戦闘で鳴る {n1}'); g.evaluate("__g.Battle.stop()"); g.reload(); g.tap('#se'); g.locator('.sw2[data-k=sound]').dispatch_event('click'); g.reload(); ok(g.evaluate("SFX.on") is False, '効果音: 設定で切れて、読みこみ直しても切れたまま'); g.evaluate("SFX.n=0"); g.evaluate(MAKE, ['forest', 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); g.wait_for_timeout(1500); ok(g.evaluate("SFX.n") == 0, '効果音: 切ると鳴らない'); c.close()
    # 曲: 場面ごとに切りかわり、コンボで層が増え、設定で止まる
    c, g = ctx(390, 844, True); g.touchscreen.tap(200, 400); g.wait_for_timeout(300); ok(g.evaluate("MUS.cur") == 'title' and len(g.evaluate("MUS.songs")) == 23, f'曲: タイトルの曲 {g.evaluate("MUS.cur")}')
    for co, t, want in (('cave', 'battle', 'battle_cave'), ('mirror', 'boss', 'boss_mirror')):
        g.evaluate(MAKE, [co, t, 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); ok(g.evaluate("MUS.cur") == want, f'曲: {want} {g.evaluate("MUS.cur")}'); g.evaluate("__g.Battle.stop()")
    g.evaluate("MUS.heat(30)"); ok(g.evaluate("MUS.level()") == 2, '曲: コンボ25からハードキックの層'); g.evaluate("MUS.heat(0)")
    g.reload(); g.tap('#se'); g.locator('.sw2[data-k=music]').dispatch_event('click'); g.reload(); g.wait_for_timeout(300); ok(g.evaluate("MUS.on") is False and not g.evaluate("MUS.playing()"), '曲: 設定で切れて、読みこみ直しても切れたまま'); c.close()
    # 図鑑のBGM・効果音: 押すと鳴る。集める数には入らない
    c, g = ctx(390, 844, True); g.touchscreen.tap(200, 400); g.wait_for_timeout(300); g.tap('text=図鑑'); tot = g.locator('.dexbar b').inner_text(); g.locator('.tabs button', has_text='BGM').click()
    ok(g.locator('.sn[data-s]').count() == 1 and g.locator('.sn[data-s]').first.get_attribute('data-s') == 'title' and g.locator('.sn.no').count() == 0, f'図鑑: BGMは聴いた曲だけ開く（はじめはタイトルだけ）{g.locator(".sn[data-s]").count()}')
    g.evaluate(MAKE, ['volcano', 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); g.evaluate("__g.Battle.stop()"); g.reload(); g.tap('text=図鑑'); tot = g.locator('.dexbar b').inner_text(); g.locator('.tabs button', has_text='BGM').click()
    ok(g.locator('.sn[data-s=battle_volcano]').count() == 1, '図鑑: 戦闘で流れた曲が開き、読みこみ直しても残る')
    g.locator('.sn[data-s=battle_volcano]').click(); g.wait_for_timeout(200); ok(g.evaluate("MUS.cur") == 'battle_volcano', '図鑑: 押すとその曲が鳴る');
    g.locator('.sn[data-s=battle_volcano]').scroll_into_view_if_needed(); g.wait_for_timeout(700); y0 = g.evaluate('document.querySelector("#screen").scrollTop'); tapj = lambda q: g.evaluate(f"document.querySelector('{q}').click()"); tapj('.sn[data-s=battle_volcano]'); g.wait_for_timeout(200); tapj('.sn[data-s=battle_volcano]'); g.wait_for_timeout(200); ok(g.evaluate('document.querySelector("#screen").scrollTop') == y0 and g.locator('.sn.on').count() == 1, '図鑑: 曲を押してもスクロールの位置が動かない'); g.locator('.heat button[data-h="300"]').click(); ok(g.evaluate("MUS.level()") == 3, '図鑑: コンボの層を選べる')
    g.locator('.tabs button', has_text='効果音').click(); ok(g.locator('.sn.no').count() == 0 and g.locator('.sn[data-e]').count() > 0, '図鑑: 効果音も鳴ったものだけ開く'); n0 = g.evaluate("SFX.n"); g.locator('.sn[data-e]').first.click(); ok(g.evaluate("SFX.n") > n0, '図鑑: 効果音が鳴る'); g.locator('.tabs button').first.click(); ok(g.locator('.dexbar b').inner_text() == tot, '図鑑: 集める数は変わらない'); c.close()
    # エリートとボス: 必殺技8種とギミック10種が、名前を出して動き、エラーにならない
    c, g = ctx(390, 844, True); g.touchscreen.tap(200, 400)
    RUNB = """([sp, gim, n]) => { const Bt = __g.Battle; Bt.paused = true; const B = Bt.B, e = B.boss; B.god = true; e.born = 2; e.cd = 0; e.act = null; if (sp) { e.sp = {t: sp, name: 'テスト'}; e.spN = 0; e.hp = e.max * .6; } if (gim) { e.gim = gim; e.gims = [gim]; } let used = false, seen = new Set(); for (let i = 0; i < n; i++) { Bt.tick(1 / 60); if (e.act) seen.add(e.act.k); if ((gim === 'split' || gim === 'enrage') && i === 30) Bt.hurt(e, e.hp - e.max * .45); } return {spc: !!B.spc, acts: [...seen], bigs: B.en.filter(q => q.big && !q.dead).length, gd: !!e.gd, bar: e.barC !== undefined, gone: e.phC !== undefined, rage: !!e.rage}; }"""
    for sp in ['meteor', 'cross', 'nova', 'cage', 'vortex', 'stampede', 'flood', 'army']:
        g.evaluate("__g.Battle.paused=false"); g.evaluate(MAKE, ['forest', 'boss', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000); r = g.evaluate(RUNB, [sp, None, 420])
        ok(r['spc'] and ('sp_' + sp) in r['acts'], f'必殺技 {sp} が名前を出して動く {r}')
    for gim in ['armor', 'split', 'regen', 'reflect', 'phase', 'enrage', 'guard', 'thorns', 'trail', 'front']:
        g.evaluate("__g.Battle.paused=false"); g.evaluate(MAKE, ['cave', 'elite', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.boss", timeout=20000)
        r = g.evaluate(RUNB, [None, gim, 540])
        want = {'split': r['bigs'] >= 2, 'guard': r['gd'], 'reflect': r['bar'], 'phase': r['gone'], 'enrage': r['rage']}.get(gim, True)
        ok(want, f'ギミック {gim} が動く {r}')
    g.evaluate("__g.Battle.paused=false"); ok(not err, f'エリート・ボスのテストでエラーなし {err[:2]}'); c.close()
    # 鏡の大迷宮の敵は、ほかのコースより速く動く
    c, g = ctx(390, 844, True); sp = {}
    for co in ('space', 'mirror'): g.evaluate(MAKE, [co, 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.en.length>=3", timeout=20000); sp[co] = g.evaluate("Math.min(...__g.Battle.B.en.map(e=>e.spd))"); g.evaluate("__g.Battle.stop()")
    ok(sp['mirror'] > sp['space'] * 1.2, f'鏡の大迷宮の敵は速い {sp}'); c.close()
    # 玉を6個持っても、戦闘の玉の列が爆弾・体力・アリーナのじゃまをしない
    for w, h in ((390, 844), (390, 664), (320, 568), (844, 390), (667, 375), (1280, 800)):
        c, g = ctx(w, h, w < 1000); g.evaluate("()=>{const {UI,C,D}=__g;const r=C.newRun('forest',7);r.phase='map';r.balls=D.ELS.slice(0,6).map(b=>C.mk(b,2));UI.run=r;UI.map();UI.enter(C.choices(r)[0])}"); g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready"); g.wait_for_timeout(300)
        r = g.evaluate("()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),hit=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom,s=[...document.querySelectorAll('#tray .slot')].map(e=>e.getBoundingClientRect());return {n:s.length,in:s.every(b=>b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight),free:s.every(b=>!hit(b,q('#btnBomb'))&&!hit(b,q('.bar.hp'))&&!hit(b,q('#btnPause'))),big:Math.round(s[0].width),rows:new Set(s.map(b=>Math.round(b.top))).size}}")
        ok(r['n'] == 6 and r['in'] and r['free'] and r['big'] >= 28, f'玉6個 {w}x{h} {r}'); g.screenshot(path=f'/home/claude/prev/s6_{w}x{h}.png'); c.close()
    # 演出: 選んだ中身は先に保存・連打しても1回だけ・短い・出しっぱなしにならない
    c, g = ctx(390, 844, True); RW = "()=>{const {UI,C}=__g,r=C.newRun('forest',7);r.balls=[C.mk('fire',2)];r.phase='reward';r.node=r.map[0][0].id;r.reward={gold:9,h:0,cards:[{k:'stat',s:'atk',r:0},{k:'stat',s:'crit',r:2},{k:'evo',e:3,r:3}]};UI.run=r;UI.resume()}"
    g.evaluate(RW); g.wait_for_timeout(1200); t = g.evaluate('''()=>new Promise(ok=>{const e=document.querySelectorAll('.card'),t=performance.now();e[2].click();e[2].click();e[0].click();document.querySelector('#sk').click();const s=JSON.parse(localStorage.getItem('mahoudama.run'));const q=()=>document.querySelector('.mapwrap')?ok([Math.round(performance.now()-t),s.phase,s.balls.length,s.balls[0].e,s.stats.atk,__g.UI.run.gold,s.path.length]):setTimeout(q,10);q()})''')
    ok(t[0] < 900 and t[1:] == ['map', 1, 3, 0, 30, 1], f'カード: 連打しても1枚・保存が先・{t[0]}ミリ秒でマップへ'); g.wait_for_function('FX.n===0', timeout=8000); ok(True, '粒子は出終わると消える')
    END = "()=>{const {UI,C}=__g;UI.meta.c={};const r=C.newRun('forest',7);r.balls=[C.mk('fire',2),C.mk('ice',3)];r.layer=3;r.phase='map';r.path=r.map.slice(0,9).map(x=>x[0].id);r.pos=r.path[8];r.got=[['kill',1],['fuse',1],['chest',1]];UI.run=r;UI.enter('boss')}"
    for w, h in ((390, 844), (390, 664), (320, 568), (844, 390)):
        for win in (True, False):
            g.set_viewport_size({'width': w, 'height': h}); g.evaluate(END); g.wait_for_function('__g.Battle.B&&__g.Battle.B.ready'); g.evaluate("w=>{const B=__g.Battle.B;B.hp=w?50:0;__g.Battle.B.o.onEnd({win:w,hp:50,coins:0,kills:5,bombK:0,nodmg:w,big:true,boss:true,time:60,name:'テスト'})}", win); g.wait_for_timeout(120)
            r = g.evaluate("()=>{const s=document.querySelector('#screen'),b=document.querySelector('#a').getBoundingClientRect();return {x:s.scrollWidth<=innerWidth,b:b.top>=0&&b.bottom<=innerHeight&&document.elementFromPoint(b.left+b.width/2,b.top+b.height/2).closest('#a')!==null,m:document.querySelectorAll('.gmd').length,s:document.querySelectorAll('.slam').length}}"); ok(r['x'] and r['b'] and r['s'] == 3 and r['m'] == (5 if win else 3), f"{'クリア' if win else 'ゲームオーバー'} {w}x{h}: 出てすぐボタンを押せる・はみ出しなし {r}")
    g.set_viewport_size({'width': 390, 'height': 844}); g.tap('#a'); ok(g.locator('.course').count() == 6, '演出の途中でも次へ進める')
    g.evaluate('document.querySelector("#bk").click()'); g.wait_for_timeout(50); g.locator('#se').dispatch_event('click'); g.locator('.sw2[data-k=soft]').dispatch_event('click'); g.reload(); ok(g.evaluate("[FX.soft,document.body.classList.contains('soft')]") == [True, True], '「演出をひかえめに」は保存される')
    g.evaluate(RW); g.wait_for_timeout(700); ok(g.evaluate('FX.n') < 95, 'ひかえめでは粒子が少ない'); c.close()
    # PC
    c, g = ctx(1280, 800, False); g.evaluate(MAKE, ['space', 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'"); g.evaluate('__g.Battle.B.god=true;0'); y0 = g.evaluate('__g.Battle.B.p.y'); g.keyboard.down('KeyW'); g.wait_for_timeout(400); g.keyboard.up('KeyW'); ok(g.evaluate('__g.Battle.B.p.y') < y0 - .3, 'WASDで動く'); g.mouse.move(1200, 400); g.wait_for_timeout(120); ok(abs(g.evaluate('__g.Battle.B.aim')) < .9, 'マウスでねらう'); g.evaluate("__g.UI.set.auto=false;__g.Battle.B.balls.forEach(b=>b.ret=true);__g.Battle.B.q=[];0"); g.wait_for_timeout(1200); g.mouse.down(); g.wait_for_timeout(200); ok(g.evaluate('__g.Battle.B.balls.length') > 0, 'クリックで撃つ'); g.mouse.up(); g.keyboard.press('KeyE'); ok(g.evaluate('__g.Battle.B.bombs.length') == 1, 'Eで爆弾'); c.close()
    # 1コース通し（無敵の自動プレイ）を全コース
    for co in ('forest', 'cave', 'desert', 'glacier', 'volcano', 'space', 'mirror'):
        for god in ((False, True) if co == 'forest' else (True,)):
            r = None
            for s in (2, 3, 5, 6, 8) if not god else (4, 9): # 無敵: 戦いが240秒の上限に届いたら（弱い玉で長引いただけ。v0.19.0 から同じ）別の種で、新しいページからもう一度
                if r is not None: c.close()
                c, g = ctx(390, 844, True); g.add_script_tag(path=HERE + '/bot.js')
                if god: g.evaluate("()=>{const f=window.__bot;window.__bot=(B,m)=>{B.god=true;f(B,m)}}")
                if co != 'forest': g.evaluate("__g.D.LAYERS.splice(1);0") # 森以外は1層だけ通す（時間をおさえる）
                r = g.evaluate("([c,s])=>__playRun(c,{seed:s})", [co, s])
                if r['win']: break
                print('  もう一度:', co, s, [l.get('why') for l in r['log'] if l.get('why')][:1])
            ok(r['win'] and (not r.get('stuck')), f"{co}: 入口からボスまで通しでクリア（{'無敵' if god else 'ふつうの強さ'}・{len(r['log'])}マス・戦闘 {sum(l.get('t', 0) for l in r['log'])}秒）"); ok(g.evaluate("localStorage.getItem('mahoudama.run')") is None and g.evaluate(f"__g.UI.meta.c.w_{co}") >= 1, f'{co}: クリアが記録される'); c.close()
    for co in ('forest', 'mirror'):
        c, g = ctx(390, 844, True); g.add_script_tag(path=HERE + '/bot.js'); g.evaluate("()=>{const f=window.__bot;window.__bot=(B,m)=>{B.god=true;f(B,m)}}"); g.evaluate("__g.D.LAYERS.splice(1);0") if co != 'forest' else None; r = g.evaluate("c=>__playRun(c,{seed:4,hard:true})", co); ok(r['win'] and g.evaluate(f"__g.UI.meta.c.h_{co}") == 1 and (r.get('cu') or 0) > 0, f"{co} 高難易度: 通しでクリア（無敵・カースに {r.get('cu')} 回出会う・戦闘 {sum(l.get('t', 0) for l in r['log'])}秒）"); c.close()
    # ローリング: 1回のタップでは回らず、ダブルタップでその場でくるっと回り（飛んでいかない）、回る間は当たらない
    c, g = ctx(390, 844, True); cdp = c.new_cdp_session(g)
    def tp(x, y): cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]}); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    g.evaluate(MAKE, ['forest', 'battle', 1]); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=20000); g.wait_for_timeout(300)
    q = lambda: g.evaluate("()=>{const B=__g.Battle.B;return [B.p.x,B.rollN||0]}"); a0 = q(); tp(330, 600); g.wait_for_timeout(450); a1 = q(); tp(330, 600); g.wait_for_timeout(110); tp(332, 602); g.wait_for_timeout(60); inv = g.evaluate("()=>__g.Battle.B.p.inv>0&&!!__g.Battle.B.p.roll"); g.wait_for_timeout(400); a2 = q()
    ok(a1[1] == 0 and a2[1] == 1 and abs(a2[0] - a1[0]) < .6 and inv, f'ダブルタップでその場で回る {a0} {a1} {a2} {inv}'); c.close()
    # アイテムの窓を開いたまま一時停止しても、メニューの下でゲームが動き出さない（2026-12-26 の不具合）
    c, g = ctx(390, 844, True); g.evaluate("()=>{const {UI,C}=__g,r=C.newRun('forest',7);r.phase='map';r.balls=[C.mk('ice',2)];r.items=[{p:'heal'}];UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}"); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=20000)
    g.evaluate("()=>__g.Battle.itemPop(0)"); g.wait_for_timeout(150); g.evaluate("()=>document.getElementById('btnPause').click()"); g.wait_for_timeout(250); g.evaluate("()=>{const b=document.querySelector('#itemPop [data-a=no]'); b&&b.click()}"); g.wait_for_timeout(150)
    s2 = g.evaluate("()=>({pop:!document.getElementById('itemPop').hidden, modal:!document.getElementById('modal').hidden, paused:__g.Battle.paused})"); ok(not s2['pop'] and s2['modal'] and s2['paused'], f'アイテムの窓と一時停止 {s2}'); c.close()
    # よみがえりの羽: 持っているだけで、倒れたとき1回起き上がる。道具は「使う」でなくなる
    c, g = ctx(390, 844, True); g.evaluate("()=>{const {UI,C}=__g,r=C.newRun('forest',7);r.phase='map';r.balls=[C.mk('ice',2)];r.items=[{p:'feather'},{p:'smoke'}];UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}"); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'&&__g.Battle.B.ready", timeout=20000)
    f = g.evaluate("()=>{const Bt=__g.Battle,B=Bt.B;Bt.paused=true;const btn=document.querySelectorAll('#items button').length;Bt.useItem(1,'use');const sm=B.run.items.length;B.hp=1;B.p.inv=0;Bt.damage(50,null);return {btn,sm,state:B.state,hp:B.hp,items:B.run.items.length}}"); ok(f['btn'] == 1 and f['sm'] == 1 and f['state'] == 'play' and f['hp'] > 1 and f['items'] == 0, f'羽で起き上がる・道具を使う {f}'); c.close()
    # 幅320px: マップの見出しが1文字ずつ折れない（2026-12-26 の不具合）
    c, g = ctx(320, 568, True); g.evaluate("()=>{const {UI,C}=__g,r=C.newRun('forest',7);r.phase='map';r.balls=[C.mk('ice',2),C.mk('bomb',2)];UI.run=r;UI.map()}"); g.wait_for_timeout(400)
    h = g.evaluate("()=>document.querySelector('.maphead h1').getBoundingClientRect().height"); ok(h < 60 and not g.evaluate("()=>document.documentElement.scrollWidth>innerWidth"), f'幅320でマップの見出しが1行 {h}'); c.close()
    ok(not err, f'画面のエラーなし {err[:3]}'); b.close()
print('失敗', len(bad), bad); sys.exit(bool(bad))
