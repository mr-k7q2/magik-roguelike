"""鏡の大迷宮とカースの素材を切り出して docs/assets に書く。 python3 -I cut_mirror.py <mirrorフォルダ> - <モデル.onnx> <作業フォルダ> <docs/assets>"""
import sys, os, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut
SRC, _, _, OUT, DST = sys.argv[1:6]; K = 1920/1400                  # 箱は横1400に縮めた絵の座標で決めた
# 背景と色が近いガラス（座標は one() に渡す箱と同じ縮尺）
GLASS = {'boss_mirror_0': [[(1057,342),(1048,420),(1037,447),(995,398),(1010,350)],[(1503,400),(1500,480),(1420,550),(1393,548),(1412,440)],[(1560,546),(1557,610),(1517,677),(1489,625),(1510,565)],[(1008,541),(1027,580),(1022,600),(1000,570)],[(945,730),(988,752),(1006,864),(946,815)],[(1579,769),(1567,845),(1479,908),(1497,830)]],
 'en_mirror_shot': [[(323+54*np.cos(t), 580+54*np.sin(t)) for t in np.linspace(0, 6.28, 40)], [(464,824),(520,820),(570,852),(560,872),(516,872),(512,902),(432,893),(440,862)]]}
# ボスの足もとの魔法陣は光なので切り抜かない（ゲームの中で描く）。ここより外は捨てる
KEEP = {'boss_mirror_0': [(1000,150),(1480,150),(1480,840),(1506,915),(1500,952),(1420,991),(1300,1000),(1180,992),(1100,968),(1028,948),(1062,852),(1025,700)]}
def one(sheet, name, box, side, mode='soft', flip=False, q=86, K=K):
    img = cv2.imread(f'{SRC}/{sheet}.webp'); dc, dl = cut.bgdist(img); h, w = img.shape[:2]
    x0, y0, x1, y1 = [int(v*K) for v in box]; sub = img[y0:y1, x0:x1]; c = np.maximum(dc/22, np.maximum(-dl/75, dl/14))[y0:y1, x0:x1]; st = np.maximum(dc/15, -dl/90)[y0:y1, x0:x1]
    net = cut.isnet(img[max(0,y0-20):y1+20, max(0,x0-20):x1+20])[min(20,y0):, min(20,x0):][:y1-y0, :x1-x0]
    if mode == 'card':
        a = np.zeros(c.shape, np.float32); H, W = a.shape; r = 26; cv2.rectangle(a, (r,0), (W-r,H), 1, -1); cv2.rectangle(a, (0,r), (W,H-r), 1, -1)
        for p in ((r,r),(W-r,r),(r,H-r),(W-r,H-r)): cv2.circle(a, p, r, 1, -1)
    else:
        a = np.maximum(np.clip((net-.45)/.35,0,1), np.clip((st-1)/.35,0,1)) if mode != 'key' else np.clip((st-.75)/.4,0,1)
        b = (a > .5).astype(np.uint8); n, cc, s, _ = cv2.connectedComponentsWithStats(b, 8); big = s[1:,4].max(); keep = np.zeros_like(b)
        for i in range(1, n):
            if s[i,4] > max(150, big*.0035) and (mode != 'solid' or s[i,4] == big): keep[cc==i] = 1
        if mode != 'key':                                               # 大きなかけら・鏡の中の穴は埋める（キャラのすき間は残す）
            ct, hi = cv2.findContours(keep, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
            for j, t in enumerate(ct):
                if hi[0][j][3] >= 0 and (mode == 'solid' or cv2.contourArea(t) < 5200 and (name.startswith('boss') or cv2.contourArea(t) < 900)): cv2.drawContours(keep, [t], -1, 1, -1); m = np.zeros_like(keep); cv2.drawContours(m, [t], -1, 1, -1); a[m > 0] = 1
        a = a*cv2.dilate(keep, np.ones((3,3)))
        if mode == 'solid':                                             # 中まで詰まった物は、外の形だけで切る（鏡の面の色を変えない）
            m = np.zeros_like(keep); cv2.drawContours(m, [max(ct, key=cv2.contourArea)], -1, 1, -1); a = np.maximum(a*(1-m), cv2.erode(m, np.ones((3,3)))).astype(np.float32)
        if name in KEEP: m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32(KEEP[name])], 1); a = a*m[y0:y1, x0:x1]
        if name == 'en_mirror_shot': m = np.ones((h, w), np.uint8); cv2.fillPoly(m, [np.int32([(255,630),(330,634),(346,655),(346,702),(255,702)])], 0); a = a*m[y0:y1, x0:x1]   # 水晶玉の下の光の残り
        for t in GLASS.get(name, []):                                   # 背景と色が近いガラスは、形を手で決める
            m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32([[x*K*16, y*K*16] for x, y in t])], 1, cv2.LINE_8, 4); a = np.maximum(a, m[y0:y1, x0:x1].astype(np.float32))
    if mode == 'key':                                                   # 映りこみ用の街: 濃さをそのまま透け具合にする
        a = cv2.GaussianBlur(np.clip(np.maximum(dc/15, np.maximum(-dl/48, 0))[y0:y1, x0:x1]-.12, 0, 1).astype(np.float32), (0,0), 1.2); o = np.dstack([sub, (a*255).astype(np.uint8)]); cv2.imwrite(f'{DST}/{name}.webp', cv2.resize(o, None, fx=side/o.shape[1], fy=side/o.shape[1], interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, q]); return
    a = cv2.GaussianBlur(a.astype(np.float32), (0,0), .7); cut.finish(sub, a, name, side); o = cv2.imread(f'{OUT}/{name}.png', -1)
    if flip: o = o[:, ::-1]
    cv2.imwrite(f'{DST}/{name}.webp', o, [cv2.IMWRITE_WEBP_QUALITY, q])
C, M, U = 'mirror-characters', 'mirror-materials', 'curse'
one(C, 'en_mirror_rush', (462,292,808,782), 320); one('mirror-fix', 'en_mirror_shot', (232,300,780,1015), 320, K=1); one('mirror-fix', 'boss_mirror_0', (925,155,1600,1010), 480, K=1)
one(M, 'mirror_wall', (936,48,1156,368), 260, 'solid'); one(M, 'mirror_brk', (1156,66,1382,392), 260, 'solid')
one(M, 'mirror_shard', (424,560,517,712), 200, 'solid')
one(U, 'frame_curse', (66,160,486,785), 460, 'solid')
for i, n in enumerate(['heart','chain','eye','crown','flame','star','blood','mirror']):
    x, y = [540,745,950,1152][i%4], [268,482][i//4]; one(U, 'cu_'+n, (x,y,x+190,y+(210 if i < 4 else 232)), 150, 'solid')
A = cv2.imread(f'{SRC}/{M}.webp')
for n, q in (('mirror_floor', [(648,112),(862,90),(905,290),(686,322)]), ('mirror_floor2', [(58,598),(312,544),(382,794),(112,848)])):   # 床は上面をまっすぐに直す
    S = 192; w = cv2.warpPerspective(A, cv2.getPerspectiveTransform(np.float32(q)*np.float32(K), np.float32([[0,0],[S,0],[S,S],[0,S]])), (S,S), flags=cv2.INTER_AREA); cv2.imwrite(f'{DST}/{n}.webp', w, [cv2.IMWRITE_WEBP_QUALITY, 88])
# 白い宮殿: アリーナの奥の景色・マップの背景・コースカードの絵
W = cv2.imread(f'{SRC}/white-palace.webp'); sv = lambda n, im, q=84: cv2.imwrite(f'{DST}/{n}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])
sv('mirror_palace', cv2.resize(W, (1200,800), interpolation=cv2.INTER_AREA)); sv('map_mirror', cv2.resize(W, (1080,720), interpolation=cv2.INTER_AREA))
g = cv2.createCLAHE(3.0, (6,6)).apply(cv2.cvtColor(cv2.resize(W, (900,600), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)).astype(np.float32); lo, hi = np.percentile(g, 3), np.percentile(g, 97); t = (np.clip((g-lo)/(hi-lo), 0, 1)**1.25)[..., None]
sv('mirror_floorscape', (np.float32([122,66,34])*(1-t) + np.float32([226,196,164])*t).astype(np.uint8))       # 床に映る宮殿（白い絵のままだと床で見えないので、青の濃淡にする）
c = cv2.imread(f'{DST}/card_space.webp', -1); x0, y0, x1, y1, S = 37, 25, 386, 372, 4                       # ほかのコースと同じ粘土の枠。窓の中だけ宮殿に入れかえる
pw, ph = x1-x0, y1-y0; H0, W0 = W.shape[:2]; cw = int(H0*pw/ph); ox = min(W0-cw, 560); pic = cv2.resize(W[:, ox:ox+cw], (pw, ph), interpolation=cv2.INTER_AREA).astype(np.float32)
m = np.zeros((ph*S, pw*S), np.uint8); r = 33*S; cv2.rectangle(m, (r,0), (pw*S-r,ph*S), 255, -1); cv2.rectangle(m, (0,r), (pw*S,ph*S-r), 255, -1)
for p in ((r,r),(pw*S-r,r),(r,ph*S-r),(pw*S-r,ph*S-r)): cv2.circle(m, p, r, 255, -1)
m = cv2.resize(m, (pw, ph), interpolation=cv2.INTER_AREA).astype(np.float32)/255; sh = np.clip(cv2.GaussianBlur(np.pad(m, 12), (0,0), 5)[12-4:12-4+ph, 12-2:12-2+pw], 0, 1)
pic = np.clip((pic-128)*1.18+112, 0, 255)*(.5 + .5*np.clip(sh*1.35-.35, 0, 1))[..., None]                      # 少しくっきりさせて、くぼみの影を付ける
c[y0:y1, x0:x1, :3] = (pic*m[..., None] + c[y0:y1, x0:x1, :3]*(1-m[..., None])).astype(np.uint8); sv('card_mirror', c, 88)
