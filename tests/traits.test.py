# python3 tests/traits.test.py — 9人の特性と最初の爆弾が、戦闘で実際に動くか（サーバーを 8765 で立ててから）。呪いの子の反転は core.test で見る
from playwright.sync_api import sync_playwright
bad = []
CH = [('', 'fire'), ('yuki', 'ice'), ('kinoko', 'poison'), ('luna', 'moon'), ('goggle', 'bomb'), ('neko', 'blade'), ('hoshi', 'star'), ('mocha', 'seed'), ('curse', 'fire')]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js'); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
    def once(ch, ball):
        g.evaluate("""([ch,ball])=>{const {UI,C,D}=__g,r=C.newRun('forest',11);r.phase='map';r.layer=2;r.char=ch;r.bomb=D.CHARS.find(c=>c.id===ch).bomb;r.balls=[C.mk(ball,4),C.mk('fire',3)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}""", [ch, ball])
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(50)
        r = g.evaluate("""(ch)=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.manual=true;B.bot=window.__bot;let t=0;
          for(let k=0;k<60*45&&Bt.B===B&&!B.done;k++){Bt.tick(1/60);
            if(ch==='neko'&&k%240===120&&B.state==='play'){B.p.rollCd=0;B.p.roll=null;Bt.roll(1,0);B.eb.push({x:B.p.x+.4,y:B.p.y,vx:0,vy:0,t:0,l:.5,r:.15,dmg:9});}
            if(k===600&&B.state==='play'){Bt.bomb();}}
          const o={yk:B.ykTry||0,trN:B.trN||0,bombT:B.P.bombT,used:B.bombT?Object.keys(B.bombT):[],kills:B.kills,small:B.small.length};if(Bt.B===B)Bt.stop();return o;}""", ch)
        return r
    for ch, ball in CH:
        for tr in range(3):  # 特性は敵の並び（乱数）しだいで出ないことがある。3戦して一度も出なければ失敗
            r = once(ch, ball)
            if r['trN'] >= 1 or ch == 'curse': break
        print(ch or 'hero', r, f'（{tr + 1}戦目）')
        if r['trN'] < 1 and ch != 'curse': bad.append(['特性が3戦して一度も動かない', ch or 'hero', r])
        if r['bombT'] is None or (r['used'] and r['used'][0] != r['bombT']): bad.append(['最初の爆弾が違う', ch or 'hero', r])
    if err: bad.append(['ページのエラー', err[:2]])
    b.close()
print('失敗', len(bad), bad)
