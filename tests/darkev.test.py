# python3 tests/darkev.test.py — 深い層の祭壇・隠しイベントの、すべての選択肢を押してみる
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8765/?debug'; bad=[]
SET="""(a)=>{const {UI,C}=__g;const r=C.newRun('forest',a.s);r.layer=3;r.phase='map';r.balls=['poison','fire','moon','ice','thunder'].map(e=>C.mk(e,2));r.curses=['hunger','greed'];r.items=[{p:'heal'}];r.gold=200;r.hp=60;r.evForce=a.id;UI.run=r;}"""
GO="""()=>{const {UI,C}=__g;const r=UI.run;const n=r.map.flat().find(q=>q.type==='event');r.pos=null;r.path=[];C.enter(r,n.id);UI.resume?UI.resume():0;}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':390,'height':844}).new_page(); g.on('pageerror',lambda e:bad.append(str(e)))
    g.goto(U); g.wait_for_timeout(700)
    for ev,nops in [('bonealtar',4),('ashaltar',4),('pilgrim',4),('grave',4),('bell',4)]:
        for i in range(nops-1):
            for s in range(3):
                g.evaluate(SET,{'s':s*7+i,'id':ev}); g.reload(); g.wait_for_timeout(500)
                g.evaluate(GO); g.wait_for_timeout(250)
                h1=g.inner_text('.top h1'); btn=g.locator('.cards .btn').nth(i)
                if btn.is_disabled(): bad.append(f'{ev} {i} 押せない'); continue
                before=g.evaluate("()=>JSON.stringify({c:__g.UI.run.curses,g:__g.UI.run.gold,h:__g.UI.run.hp,i:(__g.UI.run.items||[]).length,a:__g.UI.run.arts.length,l:__g.UI.run.balls.map(b=>b.lv),st:__g.UI.run.stats})")
                btn.click(); g.wait_for_timeout(200)
                say=g.inner_text('.say'); after=g.evaluate("()=>JSON.stringify({c:__g.UI.run.curses,g:__g.UI.run.gold,h:__g.UI.run.hp,i:(__g.UI.run.items||[]).length,a:__g.UI.run.arts.length,l:__g.UI.run.balls.map(b=>b.lv),st:__g.UI.run.stats})")
                if before==after and 'カード' not in say and '「' not in say: bad.append(f'{ev} {i} 何も変わらない: {say[:40]}')
                if s==0: print(h1, i, '→', say.replace(chr(10),' ')[:70])
    # 条件で押せなくなる: お金も呪いもアイテムもないと
    g.evaluate("(a)=>{const {UI,C}=__g;const r=C.newRun('forest',1);r.layer=3;r.phase='map';r.balls=[C.mk('fire',2)];r.curses=[];r.items=[];r.gold=10;r.hp=10;r.evForce='ashaltar';UI.run=r;}"); g.reload(); g.wait_for_timeout(500); g.evaluate(GO); g.wait_for_timeout(250)
    d=g.eval_on_selector_all('.cards .btn','e=>e.map(x=>x.disabled)'); print('灰の祭壇（何も持たない）', d)
    if d[:3]!=[True,False,True]: bad.append('灰の祭壇の押せる条件 '+str(d))
    g.evaluate("(a)=>{const {UI,C}=__g;const r=C.newRun('forest',1);r.layer=1;r.phase='map';r.balls=[C.mk('fire',2)];UI.run=r;}")
    ids=set()
    for s in range(60):
        g.evaluate("(s)=>{const {UI,C}=__g;const r=C.newRun('forest',s);r.layer=1;r.phase='map';r.balls=[C.mk('fire',2)];UI.run=r;}",s); g.reload(); g.wait_for_timeout(150); g.evaluate(GO); g.wait_for_timeout(80); ids.add(g.inner_text('.top h1').split('\n')[0])
    print('1層目に出たイベント', sorted(ids))
    if ids & {'骨の祭壇','灰の祭壇','灰の巡礼者','眠る騎士の墓','沈黙の鐘楼'}: bad.append('1層目に深い層のできごとが出た')
    hc={2:0,3:0}
    for L in (2,3):
        for s in range(80):
            g.evaluate("(a)=>{const {UI,C}=__g;const r=C.newRun('cave',a.s);r.layer=a.L;r.phase='map';r.balls=[C.mk('fire',2)];UI.run=r;}",{'s':s,'L':L}); g.reload(); g.wait_for_timeout(120); g.evaluate(GO); g.wait_for_timeout(60)
            if g.locator('.hidev').count(): hc[L]+=1
            if L==3 and s==0 or (L==3 and g.locator('.hidev').count() and not hc.get('shot')): hc['shot']=1; g.screenshot(path='/home/claude/prev/hid.png')
    print('隠しイベントが出た回数（80回中）', hc[2], hc[3])
    if not (3<=hc[2]<=25 and 10<=hc[3]<=40): bad.append('隠しイベントの出る割合 '+str(hc))
    b.close()
print('失敗', len(bad)); [print(' ', x) for x in bad]; sys.exit(1 if bad else 0)
