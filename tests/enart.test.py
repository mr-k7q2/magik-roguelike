# python3 tests/enart.test.py — 専用の絵が届いた新しい雑魚を、コースごとに全員戦闘に出し、絵が読めて描けるか見る
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8765/?dev=1&debug'; bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':390,'height':844}).new_page(); g.on('pageerror',lambda e:bad.append(str(e)))
    g.goto(U); g.wait_for_timeout(600)
    for c in (sys.argv[1:] or ['forest','cave','desert','glacier','volcano','space','mirror']):
        g.evaluate("(c)=>{const {UI,C}=__g;const r=C.newRun(c,3);r.phase='map';r.balls=[C.mk('fire',2)];UI.run=r}",c); g.reload(); g.wait_for_timeout(600)
        g.evaluate("()=>{document.querySelector('#devBtn').click();document.querySelector('[data-a=\"go:battle\"]').click()}"); g.wait_for_timeout(3000)
        ids=g.evaluate("(c)=>__g.D.EXTRA[c].filter(q=>q.nw).map(q=>q.id)",c)
        for k in range(0,18,9):
            g.evaluate("""(a)=>{const {Battle:B}=__g; const p=B.B.p; for(const e of B.B.en) e.dead=true; a.ids.forEach((id,i)=>{const e=B.addEnemy('x:'+id, p.x+((i%3)-1)*2.3, p.y-2.2-Math.floor(i/3)*2.2); e.hp*=99; e.max=e.hp; e.spd=0;});}""",{'ids':ids[k:k+9]})
            g.wait_for_timeout(1500)
            r=g.evaluate("""()=>{const {Battle:B}=__g; return B.B.en.filter(e=>!e.dead).map(e=>[e.img, !!(B.IMG[e.img]&&B.IMG[e.img].naturalWidth)])}""")
            for im,okk in r:
                if not okk: bad.append(c+' 絵が読めない '+im)
            if len(r)!=len(ids[k:k+9]): bad.append(f'{c} 出た数 {len(r)}')
            if k==9: g.screenshot(path=f'/home/claude/prev/en_{c}.png')
        print(c,'OK' if not [x for x in bad if x.startswith(c)] else 'NG')
    # 図鑑: 新しい雑魚が、名前ごとに専用の絵で出る
    g.goto(U); g.wait_for_timeout(600); g.click('#zu'); g.wait_for_timeout(400)
    want=g.evaluate("()=>{const D=__g.D;const o={};for(const c of D.COURSES)for(const q of D.EXTRA[c.id].filter(q=>q.nw))o[q.name]='en_'+c.id+'_'+q.id;return o}")
    got=g.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.dx')].map(b=>[b.querySelector('b').textContent,(b.querySelector('img')||{}).src||'']))")
    miss=[n for n,im in want.items() if not got.get(n,'').endswith('/'+im+'.webp')]
    print('図鑑で専用の絵の雑魚', len(want)-len(miss), '/', len(want))
    if miss: bad.append('図鑑の絵がちがう '+' '.join(miss[:10]))
    if g.evaluate("()=>document.body.innerText.includes('専用の絵はまだ')"): bad.append('図鑑に「専用の絵はまだ」が残っている')
    b.close()
print('失敗', len(bad)); [print(' ',x) for x in bad[:20]]; sys.exit(1 if bad else 0)
