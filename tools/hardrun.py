import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--disable-background-networking']); res=[]
    for co in ['forest','cave','desert','glacier','volcano','space','mirror']:
        for s in range(3):
            g=b.new_page(viewport={'width':390,'height':844}); err=[]; g.on('pageerror', lambda e: err.append(str(e)))
            g.goto('http://localhost:8765/?debug'); g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{w_forest:1,w_cave:1,w_desert:1,w_glacier:1,w_volcano:1,w_space:1,w_mirror:1}}))"); g.reload(); g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js')
            r=g.evaluate("([c,s])=>__playRun(c,{seed:s+500,hard:true,many:true,ball:['vamp','laser','grav'][s]}).then(r=>({win:r.win,stuck:!!r.stuck,n:r.log.length,last:r.log.length?(r.log[r.log.length-1].name||r.log[r.log.length-1].ty):null}))",[co,s]); r.update(co=co, err=err[:2]); res.append(r); print(json.dumps(r,ensure_ascii=False), flush=True); g.close()
    print('勝ち', sum(x['win'] for x in res), '/', len(res), 'エラー', sum(1 for x in res if x['err']), '止まった', sum(x['stuck'] for x in res))
