"""切り出したPNG → docs/assets の webp。床は上面をまっすぐに直してタイルにする。 python3 -I pack.py <素材フォルダ> <切り出し> <docs/assets>"""
import sys, os, glob, cv2, numpy as np
SRC, CUT, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
def w(name, im, q=86): cv2.imwrite(f'{OUT}/{name}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])
def fit(im, side):
    k = side/max(im.shape[:2]); return cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else im
for f in sorted(glob.glob(CUT+'/*.png')):
    n = os.path.basename(f)[:-4]
    if n.endswith('_floor') or n == '_': continue
    im = cv2.imread(f, -1); side = 9999
    if n.startswith('map_'): side = 600
    if n.startswith('frame_'): side = 460
    if n.startswith(('b_','evo_')): side = 170
    if n.startswith('f_'): side = 128
    if n.startswith('fx_'): side = 180
    if n.startswith(('bt_','ic_','node_')): side = 160
    w(n, fit(im, side))
A = cv2.imread(SRC+'/arena-materials.webp')
for c, k in zip(['forest','cave','desert','glacier','volcano','space'], [0,200,400,602,802,1003]):
    q = np.float32([[404,74+k],[560,135+k],[408,202+k],[248,139+k]]); S = 192
    w(c+'_floor', cv2.warpPerspective(A, cv2.getPerspectiveTransform(q, np.float32([[0,0],[S,0],[S,S],[0,S]])), (S,S), flags=cv2.INTER_CUBIC), 88)
def crop(src, name, x0, y0, x1, y1, side, q=84): w(name, fit(cv2.imread(f'{SRC}/{src}.webp')[y0:y1, x0:x1], side), q)
crop('scene-backgrounds','sc_shop',330,4,1480,440,1000); crop('scene-backgrounds','sc_rest',330,452,1480,862,1000); crop('scene-backgrounds','sc_event',330,874,1580,1276,1000)
crop('gameover-clear','sc_over',0,180,948,1080,900); crop('gameover-clear','sc_clear',972,180,1920,1080,900)
crop('tutorial','tu_move',0,0,944,640,640); crop('tutorial','tu_fire',972,0,1920,628,640); crop('tutorial','tu_fuse',0,664,944,1280,640); crop('tutorial','tu_map',972,656,1920,1280,640)
crop('key-visual','keyvisual',0,0,1920,1280,1500,86)
ic = cv2.imread(SRC+'/app-icon.webp')
for s in (512,192,180): cv2.imwrite(f'{OUT}/icon-{s}.png', cv2.resize(ic,(s,s),interpolation=cv2.INTER_AREA))
