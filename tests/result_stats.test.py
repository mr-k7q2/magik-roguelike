"""Run a browser against docs (port 8769). Test damage attribution, persisted battle summary, cast assets and mobile readability."""
import os, json, math
from playwright.sync_api import sync_playwright
PORT=os.environ.get('PORT','8769')
URL=f'http://127.0.0.1:{PORT}/?dev=1&debug'
MAKE="""([ch,layer,kind])=>{const {UI,C}=__g, r=C.newRun('forest',77);
r.char=ch;r.layer=layer;r.map=C.makeMap(r.seed,layer);r.balls=[C.mk('fire',2),C.mk('thunder',2)];r.bomb='firework';r.items=[];r.hp=70;r.phase='map';UI.set.auto=false;
UI.run=r;UI.enter(r.map.flat().find(n=>n.type===kind).id)}"""
with sync_playwright() as p:
    args=['--use-gl=swiftshader','--disable-background-networking','--autoplay-policy=no-user-gesture-required']
    kw={'args':args}
    if os.environ.get('CHROME'): kw['executable_path']=os.environ['CHROME']
    b=p.chromium.launch(**kw)
    g=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    err=[];failed=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('response',lambda r: failed.append(r.url) if r.status>=400 and '.webp' in r.url else None)
    g.goto(URL);g.wait_for_timeout(700);g.evaluate("SFX.on=false;MUS.on=false;")
    g.evaluate(MAKE,['hoshi',3,'boss'])
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'",timeout=30000)
    result=g.evaluate("""()=>{const {Battle:Bt, C}=__g, B=Bt.B; B.manual=true; B.god=true;
      const f=B.slots[0].s.stat,t=B.slots[1].s.stat,log=B.weaponStats;
      // isolate actual HP damage test from guards. Enemy health must cap overkill.
      B.en=[]; B.boss=null; B.warn=[]; B.wave=B.waves.length;
      const add=(x,y,h)=>{const e=Bt.addEnemy('rush',x,y); e.hp=e.max=h; return e;};
      const e=add(4,6,50), q=add(4.8,6,40), r=add(7,12,20), keeper=add(8,2,10000);
      // Main fire weapon, separate DoT and thunder chain, overkill must only count remaining HP.
      Bt.hurt(e,10,{b:{s:{stat:f},vx:1,vy:0}}); Bt.hurt(e,3,{dot:true,src:f});
      Bt.hurt(r,500,{src:t,sub:true}); Bt.hurt(r,500,{src:t,sub:true});
      const direct={fire:{...log[f.key]},thunder:{...log[t.key]},h:e.hp};
      Bt.hurt(keeper,15,{bomb:true,sub:true});
      const bkey=C.bombStat(B.P.bombT).key, bomb={...log[bkey]};
      const chain0=log[t.key].damage, spec={...B.slots[1].s,chain:2,crit:0,poison:0,burn:0,boom:0,split:0};
      Bt.strike({s:spec,x:e.x,y:e.y,k:1,n:0,vx:1,vy:0,small:false,dv:0},e);
      const chain=log[t.key].damage-chain0;
      // Forced dev win shouldn't create 1e9 overkill in statistics.
      Bt.force(true); for(let i=0;i<160&&Bt.B;i++) Bt.tick(.05);
      return {direct,bomb,chain,fireKey:f.key,thunderKey:t.key,rows:Object.values(log)};}""")
    assert result['direct']['fire']['damage']==13,result
    assert result['direct']['fire']['dot']==3,result
    assert result['direct']['fire']['hits']==1,result
    assert result['direct']['thunder']['damage']==20 and result['direct']['thunder']['kills']==1,result
    assert result['bomb']['damage']==15,result
    assert result['chain']>0,result
    g.wait_for_selector('.weapon-results');g.wait_for_timeout(1000)
    data=g.evaluate("""()=>({members:[...document.querySelectorAll('.party-member img')].map(x=>({src:x.getAttribute('src'),ok:x.naturalWidth>0})),
      main:document.querySelector('.victory-hero')?.getAttribute('src'),text:document.querySelector('.weapon-results').innerText,
      stats:document.querySelectorAll('.weapon-stat').length,overflow:document.querySelector('#screen').scrollWidth>innerWidth})""")
    assert len(data['members'])==8 and all(x['ok'] for x in data['members']),data
    assert data['main']=='assets/hero_hoshi_cheer.webp',data
    assert '総ダメージ' in data['text'] and '炎玉' in data['text'] and '雷玉' in data['text'],data
    assert data['stats']>=3 and not data['overflow'],data
    # Verify all rows remain within narrow viewport and captured images.
    for width,height in [(320,568),(390,844),(1280,720)]:
        g.set_viewport_size({'width':width,'height':height});g.wait_for_timeout(200)
        d=g.evaluate("""()=>({sw:document.querySelector('#screen').scrollWidth,iw:innerWidth,items:[...document.querySelectorAll('.weapon-stat')].map(x=>x.getBoundingClientRect().right)})""")
        assert d['sw']<=d['iw'] and all(x<=d['iw'] for x in d['items']),d
    g.set_viewport_size({'width':390,'height':844});g.screenshot(path='/tmp/littlehexes-results-victory.png',full_page=False)
    g.locator('.weapon-results').scroll_into_view_if_needed();g.screenshot(path='/tmp/littlehexes-results-breakdown.png')
    aud=g.evaluate("""async()=>{MUS.form=true;const buf=await MUS.render('clear',13); let peak=0,energy=[0,0,0,0],n=[0,0,0,0];
      for(let c=0;c<buf.numberOfChannels;c++){const a=buf.getChannelData(c);for(let i=0;i<a.length;i++){const x=a[i];peak=Math.max(peak,Math.abs(x));const k=Math.min(3,Math.floor(i/buf.sampleRate/3));energy[k]+=x*x;n[k]++;}}
      return {peak,rms:energy.map((v,i)=>Math.sqrt(v/n[i]))};}""")
    assert 0.035<aud['peak']<1 and aud['rms'][2]>0.004,aud
    print('OK: direct, DoT, chain, overkill, bomb, eight companion sprites, 3 viewports; audio',aud)
    assert not err,err
    assert not failed,failed
    b.close()
