"""Actual title/first-run guide + real Battle entry and wall collision/explosion.
No game rules patched; debug fixture isolates a wall and targets without RNG dependency.
"""
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import os

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

root=Path(__file__).resolve().parent.parent/'docs'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/?debug'
art_required=os.environ.get('WALL_GUIDE_REQUIRE_ART','1')!='0' # isolated UI-text development if artist handoff pending
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
    for w,h in [(320,640),(390,844),(844,390)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url,wait_until='domcontentloaded')
        if page.locator('#tap').is_visible():page.locator('#tap').tap()
        # User enters the guide from title or through automatic first-run help.
        if w==320:page.locator('#tu').tap()
        else:page.locator('#nw').tap()
        page.locator('#modal p.say > b').wait_for()
        assert page.locator('#modal p.say > b').inner_text()=='移動・回避'
        page.locator('#nx').tap()
        assert page.locator('#modal p.say > b').inner_text()=='射撃'
        page.locator('#nx').tap()
        assert page.locator('#modal p.say > b').inner_text()=='壁を壊す'
        copy=page.locator('#modal p.say small').inner_text()
        for phrase in ('通常の玉が3回','小玉が6回','爆弾なら一撃','金貨やアイテム','外壁など丈夫な壁は壊せない'):
            assert phrase in copy,copy
        assert page.locator('#modal .dots i').count()==6
        assert page.locator('#modal .tut').get_attribute('src').startswith('assets/tu_wall.webp')
        if art_required:page.wait_for_function("document.querySelector('#modal .tut').naturalWidth>0")
        assert page.locator('#nx').is_enabled()
        page.locator('#nx').scroll_into_view_if_needed()
        assert page.evaluate("document.querySelector('#modal').scrollWidth<=innerWidth")
        if w==390 and art_required and os.environ.get('WALL_GUIDE_SCREENSHOT'):
            page.screenshot(path=os.environ['WALL_GUIDE_SCREENSHOT'])
        for title in ['合成','探索','アイテム']:
            page.locator('#nx').tap()
            assert page.locator('#modal p.say > b').inner_text()==title
        assert page.locator('#nx').inner_text()=='OK'
        page.locator('#nx').tap()
        assert page.evaluate('__g.UI.meta.tut')
        assert not page.locator('#modal').is_visible()
        if w==320:
            page.locator('#nw').tap()
        page.locator('.course.forest').wait_for()
        page.locator('.course.forest').tap()
        mocha=page.locator('.chr[data-ch=mocha] .ctr')
        assert '壁を壊すとHPが2回復し' in mocha.inner_text()
        assert '破壊壁' not in mocha.inner_text()
        assert not errors,errors
        print(f'PASS {w}x{h}: title/first-run guide page 3, navigation, Mocha character copy')
        page.close()

    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded')
    if page.locator('#tap').is_visible():page.locator('#tap').tap()
    # Existing debug UI hooks seed a real combat node, exactly the same Battle.start used in the game.
    page.evaluate("""()=>{SFX.on=false;MUS.on=false;const {UI,C}=__g,r=C.newRun('forest',5);
      r.char='mocha';r.phase='map';r.layer=1;r.balls=[C.mk('seed',2)];r.items=[];
      r.hp=20;UI.run=r;UI.enter(r.map.flat().find(n=>n.type==='battle').id)}""")
    page.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'",timeout=30000)
    page.evaluate("()=>{window.requestAnimationFrame=()=>0}");page.wait_for_timeout(100)
    result=page.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;
      B.en=[];B.eb=[];B.warn=[];B.manual=true;B.god=true;B.balls=[];B.small=[];B.p.x=7.5;B.p.y=12.5;
      const x=4,y=5,key=x+','+y;
      for(let i=3;i<=6;i++)for(let j=4;j<=6;j++)B.m[j][i]=0;
      const setWall=(v)=>{B.m[y][x]=v;delete B.hpB[key];};
      const hit=(small,ret=false)=>{const sl=B.slots[0],s=small?Bt.miniS(sl.s):sl.s;
         const q={s,slot:small?null:sl,x:3.95,y:5.5,vx:7,vy:0,bn:4,t:0,ret,k:1,n:0,tr:[],rot:0,small,ig:0};
         Bt.stepBall(q,.02);return B.m[y][x]===0?0:B.hpB[key]??null;};
      const h0=B.hp;setWall(2);
      const ordinary=[hit(false),hit(false),hit(false)];
      const healed=B.hp-h0;
      setWall(2);const small=Array.from({length:6},()=>hit(true));
      setWall(2);const mixed=[hit(false),hit(true),hit(true),hit(false)];
      setWall(2);const returning=hit(false,true); // returning flight does not reflect/crack walls
      setWall(1);const solid=[hit(false),hit(false),hit(false)];
      const solidIntact=B.m[y][x]===1;
      // Punch a breakable wall with the actual player's bomb, leave a solid wall within blast range.
      setWall(2);B.m[5][5]=1;B.p.x=3.5;B.p.y=5.5;B.P.bombT='root';B.bombs_left=2;B.bombs=[];
      const enemy=Bt.addEnemy('rush',8.5,10.5);enemy.hp=enemy.max=1000000;enemy.frz=99;enemy.born=3;
      return {ordinary,small,mixed,returning,solid,solidIntact,healed,mocha:B.P.trait};
    }""")
    assert result['ordinary']==[4,2,0],result
    assert result['small']==[5,4,3,2,1,0],result
    assert result['mixed']==[4,3,2,0],result
    assert result['returning'] is None and result['solid']==[None,None,None] and result['solidIntact'],result
    assert result['mocha']=='mocha' and result['healed']==2,result
    # Actual pointer event for bomb button; tick the real fuse and explosion.
    page.locator('#btnBomb').tap()
    bomb=page.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B,placed=B.bombs.length;
      for(let i=0;i<70;i++)Bt.tick(1/60);
      return {placed,breakable:B.m[5][4],solid:B.m[5][5],bombs:B.bombs.length,remaining:B.bombs_left};}""")
    assert bomb=={'placed':1,'breakable':0,'solid':1,'bombs':0,'remaining':1},bomb
    assert not errors,errors
    print('PASS real battle:',result,'real bomb button & fuse:',bomb)
    page.close()
    browser.close()
server.shutdown()
