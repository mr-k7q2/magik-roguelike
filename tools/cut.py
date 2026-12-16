"""素材シートから透過スプライトを切り出す。 使い方: python3 -I cut.py <素材フォルダ> <主人公シート> <モデル.onnx> <出力> [シート名...]"""
import sys, os, cv2, numpy as np, onnxruntime as ort
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seps import COL, ROW, ARENA
SRC, PLAYER, MODEL, OUT = sys.argv[1:5]; ONLY = sys.argv[5:]
so = ort.SessionOptions(); so.intra_op_num_threads = 2
S = ort.InferenceSession(MODEL, so, providers=['CPUExecutionProvider'])
G = 'media-generation-'
F = {'enemy': G+'2-12-2-0-9080f6bc-0c79-499e-b0b4-34039e635afb', 'boss': G+'2-2-2-2-2-2-2-12-2-0-0dc04947-ad33-4416-b977-53f0fbed138c',
 'elite': G+'8-0-154e2b7a-9299-41ba-8d1c-3d174174c5bc', 'npc': G+'npc-4-0-a16c606b-4537-4983-811e-55882f7839a1', 'npc2': G+'2-2-1-2-2-0-bf83e547-e9b7-4edd-afb6-10efd0703a95',
 'npc3': G+'1-0-61ff902e-7214-4c33-be12-9c82baf478e6', 'hero2': 'player-variants', 'arena': 'arena-materials', 'nodes': 'map-nodes', 'icons': G+'ui-ui-0-1256b56b-59fb-4d68-920c-94f1a9a7a1dc',
 'balls': G+'0-43c755b1-8851-4bb4-a719-de2793c8fe64', 'evo': 'evolution-balls', 'frameA': G+'3-0-3f8dcf12-cba1-43bf-9295-dfa0fe324c74', 'frameB': G+'2-0-a770b523-c484-4350-aa0e-26674790cf9c',
 'uif': 'ui-frames', 'btn': 'ui-buttons', 'medal': 'achievement-medals', 'cards': 'course-cards', 'mapbg': 'map-backgrounds'}
ORDER = ['fire','ice','thunder','pierce','split','bomb','poison','star','rainbow','moon']
for b in ORDER: F['fu_'+b] = f'fusion/{b}-variants'
CO = ['forest','cave','desert','glacier','volcano','space']
# シート: (名前の並び, マーカー点 or 行数, 出力の長辺)
def grid(names, rows): # 行ごとの列数は均等
    n = len(names)//rows; return [names[i*n:(i+1)*n] for i in range(rows)]
SPEC = {
 'player': ([['hero']], 420), 'hero2': ([['hero_hurt','hero_down','hero_cheer','hero_heal']], 380),
 'enemy': (grid([f'en_{c}_{k}' for c in CO for k in ('shot','rush')], 2), 320),
 'boss': (grid([f'boss_{c}_{k}' for c in CO for k in (0,1)], 2), 480),
 'elite': ([['el_knight','el_puppet','el_seer','el_gear','el_hammer','el_shade','el_mirror','el_bomber']], 420),
 'npc': ([['npc_merchant','npc_granny','npc_keeper','npc_ranger']], 420), 'npc2': ([['npc_gear','npc_mirror']], 420), 'npc3': ([['npc_fortune']], 420),
 'arena': ([[f'{c}_{k}' for k in ('floor','wall','brk')] for c in CO], 260),
 'nodes': ([['node_battle','node_elite','node_rest','node_chest','node_event','node_shop','node_boss']], 200),
 'icons': ([['fx_smoke','fx_fire','fx_ice','fx_thunder'],['fx_heal','fx_poison','fx_star','fx_dark'],['ic_heart','ic_coin','ic_bomb','ic_key'],['ic_potion','ic_scroll','ic_trophy','ic_gear']], 200),
 'balls': ([['b_moon','b_fire','b_ice','b_thunder','b_pierce','b_split','b_bomb','b_poison','b_star','b_rainbow'],['ar_boots','ar_heart','ar_shield','ar_key','ar_book','ar_glass','ar_coin','ar_moon']], 190),
 'evo': ([[f'evo_{i}' for i in range(8)]], 230), 'frameA': ([['frame_common','frame_rare','_']], 520), 'frameB': ([['frame_epic','frame_legend']], 560),
 'uif': ([['ui_hp','ui_boss'],['ui_hit','ui_heal'],['ui_ach','ui_clear']], 640),
 'btn': ([['bt_pause','bt_gear','bt_play','bt_home'],['bt_sound','bt_back','bt_star','bt_close']], 180),
 'medal': ([[f'md_{i}' for i in range(6)],[f'md_{i}' for i in range(6,12)]], 220),
 'cards': (grid(['card_'+c for c in CO], 2), 560), 'mapbg': (grid(['map_'+c for c in CO], 2), 600),
}
for b in ORDER: SPEC['fu_'+b] = (grid([f'f_{b}_{c}' for c in ORDER if c != b], 3), 150)
FILL = {'frameA','frameB','uif','cards','btn','medal','nodes'}        # 内側の穴を埋める

CARD = {'card_forest': (256,56,684,638), 'card_cave': (744,56,1174,638), 'card_desert': (1234,56,1662,638), 'card_glacier': (250,668,678,1248), 'card_volcano': (742,668,1172,1248), 'card_space': (1234,668,1662,1248)}
def isnet(img):
    h, w = img.shape[:2]; m = max(h, w); c = np.zeros((m, m, 3), np.uint8); c[:] = np.median(img[:8].reshape(-1,3),0)
    oy, ox = (m-h)//2, (m-w)//2; c[oy:oy+h, ox:ox+w] = img
    x = cv2.resize(c, (1024,1024), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32)/255 - .5
    y = S.run(None, {S.get_inputs()[0].name: x.transpose(2,0,1)[None]})[0][0,0]; y = (y-y.min())/(y.max()-y.min()+1e-6)
    return cv2.resize(y, (m,m))[oy:oy+h, ox:ox+w]
def bgdist(img):
    """低次多項式の背景（ベージュ）との色差。縦じまは列の中央値で消す"""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32); h, w = lab.shape[:2]
    lab0 = lab.copy(); sm = cv2.resize(lab, (w//8, h//8), interpolation=cv2.INTER_AREA); H, W = sm.shape[:2]
    gy, gx = np.mgrid[0:H,0:W]; gx = gx/W; gy = gy/H; A = np.stack([np.ones_like(gx),gx,gy,gx*gx,gy*gy,gx*gy],-1).reshape(-1,6)
    P = sm.reshape(-1,3); k = (P[:,0]>205)&(np.abs(P[:,1]-np.median(P[:,1]))<14)&(np.abs(P[:,2]-np.median(P[:,2]))<16)
    for _ in range(4):
        co = np.linalg.lstsq(A[k], P[k], rcond=None)[0]; r = np.abs(P - A@co).sum(1); k = r < 14
    bg = cv2.resize((A@co).reshape(H,W,3).astype(np.float32), (w,h))
    d = lab0 - bg; dc = np.hypot(d[...,1], d[...,2]); dl = d[...,0]
    return dc, dl
def tight(r, pad=2):
    ys, xs = np.nonzero(r[...,3] > 12); return r[max(0,ys.min()-pad):ys.max()+1+pad, max(0,xs.min()-pad):xs.max()+1+pad]
def finish(img, a, name, side):
    a = a.astype(np.float32)
    r = img.astype(np.float32); w = (a > .93).astype(np.float32)      # 縁の色は内側から借りる（ベージュのにじみ消し）
    for s in (2.0, 5.0):
        num = cv2.GaussianBlur(r*w[...,None], (0,0), s); den = cv2.GaussianBlur(w, (0,0), s)[...,None]
        e = (a > 0) & (a <= .93) & (den[...,0] > .02); r[e] = (num/(den+1e-5))[e]; w = np.maximum(w, e.astype(np.float32))
    o = tight(np.dstack([np.clip(r,0,255), a*255]).astype(np.uint8))
    k = side/max(o.shape[:2])
    if k < 1: o = cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/{name}.png', o)
def run(sheet):
    rows, side = SPEC[sheet]
    p = PLAYER if sheet == 'player' else f'{SRC}/{F[sheet]}.webp'
    img = cv2.imread(p)
    if sheet == 'player': img = img[300:1000, 0:312]
    if sheet == 'hero2': img = img.copy()
    h, w = img.shape[:2]; dc, dl = bgdist(img)
    col = np.maximum(dc/22, np.maximum(-dl/75, dl/14))             # 色の違い（影は明るさだけなので弱く）
    # 大まかな塊 → 行と列に割り当て
    m = (col > .75).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3,3)))
    return img, col, rows, side, np.maximum(dc/22, -dl/105)
def rowbounds(img, col, rows):
    m = col > .8; pr = m.sum(1); ys = np.nonzero(pr > 6)[0]; y0, y1 = ys.min(), ys.max()+1
    n = len(rows); cuts = [y0-6]
    for i in range(1, n):
        c = y0 + (y1-y0)*i/n; s = int((y1-y0)/n*.28); seg = pr[int(c)-s:int(c)+s]; lo = np.nonzero(seg <= seg.min()+1)[0]; cuts.append(int(c)-s+int(np.median(lo)))
    cuts.append(y1+8); return cuts
def colcuts(col, n, y0, y1):
    m = col[y0:y1] > .8; pr = m.sum(0); xs = np.nonzero(pr > 4)[0]; x0, x1 = xs.min(), xs.max()+1; cuts = [x0-6]
    for i in range(1, n):
        c = x0 + (x1-x0)*i/n; s = int((x1-x0)/n*.3); seg = pr[int(c)-s:int(c)+s]; lo = np.nonzero(seg <= seg.min()+1)[0]; cuts.append(int(c)-s+int(np.median(lo)))
    cuts.append(x1+6); return cuts
def regions(sheet, rows, w, h):
    yy = [np.full(w, -1.)] + [np.interp(np.arange(w), [p[0] for p in l], [p[1] for p in l]) for l in ROW.get(sheet, [])] + [np.full(w, h+1.)]
    Y, X = np.mgrid[0:h, 0:w]; out = []
    for r, names in enumerate(rows):
        xx = [np.full(h, -1.)] + [np.interp(np.arange(h), [p[0] for p in l], [p[1] for p in l]) for l in COL[sheet][r]] + [np.full(h, w+1.)]
        while len(xx) <= len(names): xx.append(np.full(h, w+1.))
        for k, nm in enumerate(names): out.append((nm, (Y > yy[r][None,:])&(Y <= yy[r+1][None,:])&(X > xx[k][:,None])&(X <= xx[k+1][:,None])))
    return out
def main():
    for sheet in (ONLY or SPEC):
        img, col, rows, side, strong = run(sheet); h, w = img.shape[:2]
        touching = sheet in COL; cells = []; own = None
        if touching:
            own = regions(sheet, rows, w, h)
            for nm, R in own:
                q = R & (col > .8); ys = np.nonzero(q.sum(1) > 3)[0]; xs = np.nonzero(q.sum(0) > 3)[0]; cells.append((nm, int(xs.min()), int(ys.min()), int(xs.max())+1, int(ys.max())+1))
        else:
            ycut = rowbounds(img, col, rows)
            for r, names in enumerate(rows):
                xc = colcuts(col, len(names), max(0,ycut[r]), ycut[r+1])
                for k, nm in enumerate(names): cells.append((nm, int(xc[k]), int(max(0,ycut[r])), int(xc[k+1]), int(ycut[r+1])))
        print(sheet, flush=True)
        fgc = np.clip((col-.45)/.5, 0, 1)
        for i,(nm,x0,y0,x1,y1) in enumerate(cells):
            if nm == '_': continue
            pd = 30 if touching else 14; py = 45 if sheet == 'arena' else 10
            X0, X1, Y0, Y1 = max(0,x0-pd), min(w,x1+pd), max(0,y0-py), min(h,y1+py)
            sub = img[Y0:Y1, X0:X1]; c = fgc[Y0:Y1, X0:X1]; net = isnet(sub)
            if sheet in ('nodes','btn','medal','uif','mapbg'): a = np.clip((net-.35)/.3, 0, 1)
            elif sheet == 'cards':                                        # 札は角丸の四角として切る
                a = np.zeros(c.shape, np.float32); bx0, by0, bx1, by1 = CARD[nm]; rr = 40
                cv2.rectangle(a, (bx0-X0+rr, by0-Y0), (bx1-X0-rr, by1-Y0), 1, -1); cv2.rectangle(a, (bx0-X0, by0-Y0+rr), (bx1-X0, by1-Y0-rr), 1, -1)
                for px in (bx0+rr, bx1-rr):
                    for py_ in (by0+rr, by1-rr): cv2.circle(a, (px-X0, py_-Y0), rr, 1, -1)
            elif sheet in FILL: a = np.maximum(c, 0)
            else:
                a = np.maximum(np.minimum(c, np.clip(net*3,0,1)), np.maximum(np.clip((net-.5)/.35,0,1), np.clip((strong[Y0:Y1, X0:X1]-1.0)/.3,0,1)))   # 網とカラーの合わせ技
            if own is not None: a = a * cv2.GaussianBlur(own[i][1][Y0:Y1, X0:X1].astype(np.float32), (0,0), .7)
            if sheet == 'arena' and 'floor' not in nm:
                r = i//3; L = ARENA[nm.split('_')[1]]; xs = np.arange(X0, X1)
                top = np.interp(xs, *zip(*L[r-1])) if r else np.full(len(xs), -9.); bot = np.interp(xs, *zip(*L[r])) if r < 5 else np.full(len(xs), 9999.)
                yy = np.arange(Y0, Y1)[:,None]; a = a * ((yy > top[None])&(yy <= bot[None]))
            if nm == 'ui_clear': a[:100] = np.minimum(a[:100], c[:100])
            b = (a > .5).astype(np.uint8); n, cc, st, _ = cv2.connectedComponentsWithStats(b, 8)
            cxm, cym = (x0+x1)/2-X0, (y0+y1)/2-Y0
            big = 1+int(np.argmax(st[1:,4])); keep = np.zeros_like(b)
            for q in range(1, n):
                bx, by, bw, bh, ar = st[q]
                if sheet in ('evo','uif') and q != big and (by <= 3 or by+bh >= b.shape[0]-3 or bx <= 3 or bx+bw >= b.shape[1]-3): continue   # 隣の段から入りこんだ物
                mx, my = bx+bw/2, by+bh/2
                inside = x0-X0-4 <= mx <= x1-X0+4 and y0-Y0-4 <= my <= y1-Y0+4
                if q == big or (inside and ar > (60 if not touching else 160) and ar > st[big,4]*(.002 if not touching else .004)): keep[cc==q] = 1
            if sheet in FILL or sheet in ('mapbg','arena'):
                ct, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); full = np.zeros_like(keep); cv2.drawContours(full, ct, -1, 1, -1); a = np.maximum(a, cv2.erode(full,np.ones((3,3))).astype(np.float32)); keep = full
            else:                                                         # 小さな穴だけ埋める
                inv = 1-keep; n2, c2, s2, _ = cv2.connectedComponentsWithStats(inv, 4)
                for q in range(1, n2):
                    if s2[q,4] < 260 and s2[q,0] > 0 and s2[q,1] > 0: a[c2==q] = 1; keep[c2==q] = 1
            a = a * cv2.dilate(keep, np.ones((3,3))); a = cv2.GaussianBlur(a.astype(np.float32), (0,0), .7)
            finish(sub, a, nm, side)
if __name__ == "__main__": main()
