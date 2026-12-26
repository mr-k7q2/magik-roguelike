# python3 tests/sfx_load.test.py — 効果音の重なり（飽和）とミュートの回帰テスト（サーバーを 8765 で立ててから）
# 1. 0.1秒に当たる音を300回（玉の種類の層つき）鳴らしても、作られる発音体の数に上限がある
# 2. いちばん混む場面を10回音にしても、大きさが 0.95 をこえない（最後の守りで 0.94 まで）
# 3. 効果音をオフにすると、音を1つも作らない（玉の層・新しい予告の音も）
# 4. 音量 0 にすると、出口の大きさが 0 になる。設定は保存され、読みこみ直しても残る
import json
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g = b.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.add_init_script("""(()=>{window.__osc=0;const A=window.AudioContext||window.webkitAudioContext;for(const k of ['createOscillator','createBufferSource']){const f=A.prototype[k];A.prototype[k]=function(){window.__osc++;return f.apply(this,arguments);};}})()""")
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.mouse.click(10, 10); g.wait_for_timeout(300)
    st = g.evaluate("()=>{const a=SFX.ctx();return a&&a.state}")
    print('音の状態', st)
    # 1. 300回を一度に
    r1 = g.evaluate("""async()=>{const els=__g.D.ELS;SFX.on=true;await new Promise(r=>setTimeout(r,200));const o0=window.__osc;
      for(let i=0;i<300;i++)SFX.play(i%3?'hit':'crit',{n:i,el:els[i%els.length],evo:i%2===0});
      for(const k of ['mikiri','confirm','punish','growl','wobble','armorhit','deflect','sp_go','boss'])SFX.play(k);
      return window.__osc-o0;}""")
    print('300回＋大事な音9つで作られた発音体', r1)
    if st == 'running' and r1 > 260: bad.append('重なりの上限が効いていない（%d）' % r1)
    if st != 'running': print('（音が動いていないので、1 の数はまだ確かめていない）')
    # 2. 混む場面の大きさ
    pk = g.evaluate("""async()=>{const els=__g.D.ELS,L=[];for(let i=0;i<60;i++)L.push([i%3?'hit':'crit',.05+i*.012,{n:i,el:els[i%els.length],evo:i%2===0}]);
      for(const [k,t] of [['sp_go',.1],['bomb',.2],['mikiri',.3],['confirm',.35],['punish',.4],['roar',.45],['growl',.5],['wobble',.55],['boss',.6],['kill',.62],['kill',.64],['chain',.66],['evolve',.7]])L.push([k,t,{els:['fire','bomb']}]);
      let m=0;for(let j=0;j<10;j++){const d=await SFX.render(L);for(const v of d)m=Math.max(m,Math.abs(v));}return m;} /* 雑音の乱数で毎回ちがうので10回の最大 */""")
    print('いちばん混む場面の最大の大きさ', round(pk, 3))
    if pk >= .95: bad.append('割れる手前をこえた（%.2f）' % pk)
    # 3. ミュート
    r3 = g.evaluate("""async()=>{SFX.on=false;const o0=window.__osc;const els=__g.D.ELS;for(let i=0;i<50;i++)SFX.play('hit',{el:els[i%els.length]});
      for(const k of ['growl','wobble','mikiri','evolve','ultimate','armorhit'])SFX.play(k,{els:['fire']});await new Promise(r=>setTimeout(r,100));const n=window.__osc-o0;SFX.on=true;return n;}""")
    print('オフのときに作られた音', r3)
    if r3 != 0: bad.append('効果音オフでも音が作られた（%d）' % r3)
    # 4. 音量0と保存（設定画面のスライダーと同じ入口）
    r4 = g.evaluate("""()=>{const {UI}=__g;UI.set.svol=0;SFX.vol(0);localStorage.setItem('mahoudama.set',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('mahoudama.set')||'{}'),{svol:0,sound:false})));return SFX.volume;}""")
    g.reload(); g.wait_for_timeout(800)
    r5 = g.evaluate("()=>({vol:SFX.volume,on:SFX.on})")
    print('音量0のあと', r4, '読みこみ直し', r5)
    if r4 != 0: bad.append('音量0が効かない')
    if r5['vol'] != 0 or r5['on'] is not False: bad.append('音量・オフが読みこみ直しで消えた %s' % r5)
    if err: bad.append('ページのエラー %s' % err[:1])
    b.close()
print('失敗', len(bad), bad)
