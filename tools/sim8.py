# 難しさの測り直し: 自動プレイで冒険をまるごと遊び、今の版と「v0.8で増えたもの（アーティファクト29・爆弾8・薬）を抜いた版」をくらべる
import json, sys, time
from playwright.sync_api import sync_playwright
NEW_ARTS = "first backw neck ribbon tree ticket egg clock spike iron bombbag powder fang orb moon2 spring tseed drum tmap purse mshield shard pot whet hmark gear scythe bells journal".split()
courses = sys.argv[1].split(','); seeds = int(sys.argv[2]); conds = sys.argv[3].split(',')
out = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--disable-background-networking'])
    for co in courses:
        for cond in conds:
            for s in range(seeds):
                g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
                g.goto('http://localhost:8765/?debug'); g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{w_forest:1,w_cave:1,w_desert:1,w_glacier:1,w_volcano:1,w_space:1}}))"); g.reload()
                g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js')
                if cond != 'new': g.evaluate("([ks,cond])=>{const D=__g.D; if(cond!=='arts') for(const k of ks) delete D.ARTS[k]; if(cond!=='bombs') for(const k of Object.keys(D.BOMBS)) delete D.BOMBS[k]; if(cond!=='items') D.ITEM_MAX=0;}", [NEW_ARTS, cond])
                t0 = time.time()
                r = g.evaluate("([c,s])=>__playRun(c,{seed:s+101,ball:['fire','ice','thunder','moon','bomb','wind','seed','rang'][s%8]}).then(r=>({win:r.win,stuck:!!r.stuck,n:r.log.length,last:r.log.length?r.log[r.log.length-1]:null,hp:r.log.map(x=>x.hp),t:r.log.map(x=>x.t),ty:r.log.map(x=>x.ty),run:__g.UI.run?{layer:__g.UI.run.layer,arts:__g.UI.run.arts.length,items:(__g.UI.run.items||[]).length,known:(__g.UI.run.known||[]).length,bomb:__g.UI.run.bomb||null}:null}))", [co, s])
                r.update(co=co, cond=cond, seed=s, sec=round(time.time() - t0, 1), err=err[:2]); out.append(r); g.close()
                print(json.dumps({k: r[k] for k in ['co','cond','seed','win','n','sec','err']} | {'last': (r['last'] or {}).get('name') or (r['last'] or {}).get('ty'), 'layer': (r['run'] or {}).get('layer')}, ensure_ascii=False), flush=True)
json.dump(out, open('/home/claude/work/sim8_%s.json' % courses[0], 'w'), ensure_ascii=False)
