# python3 tests/wall_heart.test.py — 壊れる壁を壊すと、ときどき回復のハートが出て、拾うと回復する（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',5);r.phase='map';r.layer=1;r.balls=[C.mk('fire',2)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(100)
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;for(const e of B.en)e.dead=true;B.eb=[];B.manual=true;
      B.pk=[];let n=0;const px=Math.floor(B.p.x),py=Math.floor(B.p.y);const fl=[];for(let y=1;y<B.m.length-1;y++)for(let x=1;x<B.m[0].length-1;x++)if(B.m[y][x]===0&&Math.abs(x-px)+Math.abs(y-py)>2)fl.push([x,y]);
      for(let i=0;i<1000;i++){const [x,y]=fl[i%fl.length];B.m[y][x]=2;delete B.hpB[x+','+y];Bt.crack(x,y,99);if(B.m[y][x]===0)n++;if(B.pk.length>=3)B.pk=[];}
      const made=B.pkMade||0;return {n,made};}""")
    print(r)
    if r['n'] < 1000: bad.append(['壁を壊す試しができない', r])
    if not (130 <= r['made'] <= 260): bad.append(['アイテムの出る割合が仮の20%から外れる', r])
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.pk=[{x:B.p.x+3,y:B.p.y,t:0}];const h0=B.hp=10;for(let i=0;i<10;i++)Bt.tick(1/60);const stay=B.pk.length===1&&B.hp===h0;
      B.pk[0].x=B.p.x+.2;B.pk[0].y=B.p.y;Bt.tick(1/60);const got=B.pk.length===0&&B.hp>h0;
      B.pk=[{x:B.p.x+4,y:B.p.y,t:11.9}];for(let i=0;i<10;i++)Bt.tick(1/60);const gone=B.pk.length===0;return {stay,got,gone};}""")
    print(r)
    for k, m in [('stay', '離れていても拾えてしまう'), ('got', '近づいても拾えない・回復しない'), ('gone', '時間がたっても消えない')]:
        if not r[k]: bad.append(m)
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;const out={};B.pk=[];B.eb=[];
      const en=()=>B.en.filter(e=>!e.dead);
      // 火（敵が残っているうちに）
      B.god=true;const n0=B.balls.filter(b=>b.small).length;Bt.pkUse('fire');for(let i=0;i<30;i++)Bt.tick(1/60);out.fire=B.balls.filter(b=>b.small).length>n0;B.god=false;
      B.pw={};B.god=true;B.pk=[{x:B.p.x+4,y:B.p.y,t:0,k:'heal'}];Bt.pkUse('magnet');const d0=Math.abs(B.pk[0].x-B.p.x);for(let i=0;i<10;i++)Bt.tick(1/60);out.magnet=!B.pk.length||Math.abs(B.pk[0].x-B.p.x)<d0;B.god=false;B.pk=[];
      // 時止め
      Bt.pkUse('time');const e0=en()[0]||null;out.time=B.stopT>0;
      // 大爆発
      B.stopT=0;B.eb.push({x:B.p.x+3,y:B.p.y,vx:0,vy:0,t:0,l:9,r:.15,dmg:9});const hp0=en().reduce((a,e)=>a+e.hp,0);Bt.pkUse('boom');for(let i=0;i<5;i++)Bt.tick(1/60);out.boom=B.eb.length===0&&(en().length===0||en().reduce((a,e)=>a+e.hp,0)<hp0);
      // メタル
      Bt.pkUse('metal');for(let i=0;i<3;i++)Bt.tick(1/60);const h1=B.hp;Bt.damage(20,null);out.metal=B.hp===h1;
      out.dbl=(Bt.pkUse('dbl'),B.pw.dbl>B.t); out.spd=(Bt.pkUse('spd'),B.pw.spd>B.t);
      B.pw={};Bt.pkUse('star');Bt.tick(1/60);const h2=B.hp;Bt.damage(20,null);out.star=B.hp===h2;
      B.pw={};Bt.pkUse('roll');B.p.rollCd=0;B.p.roll=null;Bt.roll(1,0);out.roll=B.p.rollCd<=.06;
      out.big=(Bt.pkUse('big'),B.pw.big>B.t); out.pierce=(Bt.pkUse('pierce'),B.pw.pierce>B.t); out.gold=(Bt.pkUse('gold'),B.pw.gold>B.t); out.curse=(Bt.pkUse('curse'),B.pw.curse>B.t);
      Bt.stop();return out;}""")
    print(r)
    for k, v in r.items():
        if not v: bad.append('アイテムが効かない: ' + k)
    if err: bad.append(err[:1])
    b.close()
print('失敗', len(bad), bad)
