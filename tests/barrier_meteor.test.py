# 実際のUI・戦闘: PORT=8770 python3 tests/barrier_meteor.test.py
# Run a separate local HTTP server in docs/ first.
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g = b.new_context(viewport={'width':390, 'height':844}, is_mobile=True, has_touch=True).new_page()
    errs, failed = [], []
    g.on('pageerror', lambda e: errs.append(str(e)))
    g.on('response', lambda r: failed.append((r.status,r.url)) if r.status >= 400 and ('barrier' in r.url or 'meteor' in r.url) else None)
    g.goto('http://localhost:'+os.environ.get('PORT','8770')+'/?debug')
    g.wait_for_function('window.__g')
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',19);r.phase='map';r.layer=1;r.balls=[C.mk('barrier',1)];r.bomb='meteor_legend';r.items=[];r.hp=70;UI.set.auto=false;UI.set.soft=true;SFX.on=false;MUS.on=false;UI.run=r;UI.enter(r.map[0][0].id)}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready&&__g.Battle.B.state==='play'", timeout=30000)
    result=g.evaluate("""()=>{const {Battle:Bt,UI}=__g,B=Bt.B;window.requestAnimationFrame=()=>0;
      const go=dt=>{ if(Bt.B!==B||B.state!=='play')throw Error('unexpected battle end'); Bt.tick(dt); };
      // Known open field and harmless distant enemy: no stochastic bullet/HP effect.
      B.m=B.m.map((r,y)=>r.map((_,x)=>x===0||y===0||x===r.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];
      const e=Bt.addEnemy('rush',2.5,3.5);e.hp=e.max=1e6;e.frz=999;e.born=3;
      B.small=[];B.p.shield=false;B.p.ward=0;B.p.inv=0;B.p.slow=0;B.p.orbBarrier=false;
      const arm=()=>{B.q=[];B.balls=[];B.slots[0].ready=true;B.slots[0].cd=0;B.qT=0;UI.set.auto=true;go(1/60);UI.set.auto=false;B.q=[];B.balls=[];};
      const projectile=(slow=true)=>{B.eb.push({x:B.p.x,y:B.p.y,vx:0,vy:0,r:.13,dmg:9,t:0,l:8,bn:0,slow});go(1/60);};
      arm(); const armed=!!B.p.orbBarrier;Bt.draw();const hp=B.hp;
      arm(); // second launch must not make two charges
      projectile(); const first={hp:B.hp,armed:!!B.p.orbBarrier,slow:B.p.slow,blocks:B.orbBlocks,eb:B.eb.length,breakFx:B.fx.some(f=>f.k==='barrierBreak')};Bt.draw();
      projectile(false);const second={hp:B.hp,armed:!!B.p.orbBarrier,blocks:B.orbBlocks};
      B.stop=0;B.p.inv=.5;B.eb=[];arm();projectile(false);const inv={hp:B.hp,armed:!!B.p.orbBarrier,blocks:B.orbBlocks};
      B.eb=[];B.p.inv=0;const old=B.hp;Bt.damage(4,null);const nonProjectile={lost:old-B.hp,armed:!!B.p.orbBarrier};B.stop=0;
      B.god=true;B.en=[];B.eb=[];B.warn=[];B.wave=B.waves.length;B.q=[];B.balls=[];B.small=[];
      // one stationary target per sector, so both the corners and central areas should get hits
      for(let y=0;y<5;y++)for(let x=0;x<3;x++){const z=Bt.addEnemy('rush',1+(x+.5)*3,1+(y+.5)*3);z.hp=z.max=1e6;z.frz=999;z.born=3;}
      const targets=B.en.slice(), initial=B.bombs_left, beforeT=B.t;
      Bt.bomb();const afterBomb=B.bombs_left;let firstT=null,lastT=null,oldN=0,maxFx=0,seenFall=false,seenImpact=false;const cells=new Set();
      for(let i=0;i<660;i++){go(1/60);if(B.meteorN!==undefined&&B.meteorN!==oldN){if(firstT===null)firstT=B.t;lastT=B.t;oldN=B.meteorN;}
        for(const f of B.fx){if(f.k==='meteorFall'){seenFall=true;cells.add(Math.floor((f.y-1)/3)*3+Math.floor((f.x-1)/3));}if(f.k==='meteorImpact')seenImpact=true;}
        maxFx=Math.max(maxFx,B.fx.length);if(i%12===0)Bt.draw();}
      const out={armed,hp,first,second,inv,nonProjectile,meteor:{calls:B.meteorN,span:lastT-firstT,afterBomb,initial,targets:targets.filter(z=>z.hp<z.max).length,cells:[...cells].sort((a,b)=>a-b),seenFall,seenImpact,maxFx,bombs:B.bombT,assets:['fx_barrier_active','fx_barrier_break','bo_meteor_legend','fx_meteor_fall','fx_meteor_impact'].every(k=>Bt.IMG[k]?.width>0)}};
      Bt.stop();return out;
    }""")
    print(result)
    assert result['armed']
    assert result['first']['hp']==result['hp'] and result['first']['eb']==0 and not result['first']['armed'] and result['first']['blocks']==1 and result['first']['slow']==0 and result['first']['breakFx']
    assert result['second']['hp']<result['hp'] and result['second']['blocks']==1, 'second projectile must be damaging'
    assert result['inv']['armed'] and result['inv']['blocks']==1, 'invulnerability/dodge does not consume a charge'
    assert result['nonProjectile']['lost']>0 and result['nonProjectile']['armed'], 'not a general invulnerability or melee guard'
    m=result['meteor']
    assert m['calls']==40 and m['span']>=7.5 and m['targets']==15 and m['cells']==list(range(15)), 'whole-field sustained meteor coverage'
    assert m['afterBomb']==m['initial']-1 and m['bombs']['meteor_legend']==1 and m['seenFall'] and m['seenImpact'] and m['assets']
    assert not errs and not failed, (errs,failed)
    b.close()
print('OK 実戦でバリア1発・連続メテオ40発、15区画・約8秒、素材描画')
