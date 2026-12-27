# python3 tools/wind_masks.py — タイトルの風でたなびく部分だけの「局所マスク」を作る（docs/assets/wind_<絵>.webp、劣化なし）。
#   R = たなびく強さ（体につながる側が0、先ほど1）、G = 位相（0〜255 → 0〜2π）、B = その部分の強さ。顔・足・胴は0のまま動かない。
#   部分は 長方形（絵の幅・高さに対する割合）＋ 色の条件 ＋ 付け根（x/y/点）で決める。風は右（鏡）から左へ吹く。
import numpy as np, colorsys, sys
from PIL import Image, ImageFilter
A = 'docs/assets/'
def hsv(a):
    r, g, b = [a[..., i] / 255 for i in range(3)]; mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6; return h, d / (mx + 1e-6), mx
COL = {
    'yellow': lambda h, s, v: (h > .09) & (h < .17) & (s > .35) & (v > .55),
    'brown':  lambda h, s, v: ((h < .10) | (h > .95)) & (s > .25) & (v < .72) & (v > .18),
    'purple': lambda h, s, v: (h > .58) & (h < .85) & (s > .12),
    'red':    lambda h, s, v: ((h < .04) | (h > .95)) & (s > .38) & (v > .35),
    'orange': lambda h, s, v: (h > .02) & (h < .10) & (s > .55) & (v > .6),
    'green':  lambda h, s, v: (h > .14) & (h < .40) & (s > .25),
    'cream':  lambda h, s, v: (s < .30) & (v > .70),
    'darkp':  lambda h, s, v: (h > .60) & (h < .95) & (s > .08) & (v < .60),
    'any':    lambda h, s, v: np.ones_like(h, bool),
}
# [長方形 x0,y0,x1,y1] 色  付け根  位相  強さ
SPEC = {
  'hero_ground': [([0, .37, .64, .73], 'yellow', ('x', .66), .0, 1.0),     # マフラー
                  ([0, .36, .46, .51], 'brown', ('x', .50), 1.3, .85),     # 三つ編み
                  ([.06, .56, .76, .81], 'purple', ('y', .55), 2.2, .7),   # マントのすそ
                  ([0, .07, .36, .31], 'purple', ('x', .40), 3.4, .6)],    # 帽子の先
  'c_pair_wait': [([0, .47, .26, .79], 'red', ('x', .28), .7, 1.0),        # ゴーグルのマフラー
                  ([.03, .0, .31, .40], 'orange', ('x', .36), 2.0, .35),   # 髪の先
                  ([.73, .04, .87, .24], 'cream', ('y', .26), 4.0, .45),   # ユキの帽子の羽（帽子の毛皮は動かさない）
                  ([.50, .64, .70, .79], 'any', ('y', .64), 5.1, .35)],    # ユキのすそ（杖を持つ手は入れない）
  'c_trio_wait': [([.11, .04, .31, .21], 'green', ('x', .32), 1.1, .55),   # モカの帽子の葉
                  ([.02, .50, .29, .74], 'brown', ('x', .30), 2.6, .8),    # モカのマントのすそ
                  ([.13, .30, .22, .52], 'brown', ('y', .30), 3.7, .45),   # モカの髪の先
                  ([.80, .44, .98, .86], 'darkp', ('x', .79), .4, .9),     # ネコのマントのすそ
                  ([.52, .80, .74, .95], 'green', ('p', .55, .70), 5.0, .35)],  # 地面に広がるキノコの髪
}
def build(name, spec, dil=6):
    im = Image.open(A + name + '.webp').convert('RGBA'); W, H = im.size; a = np.asarray(im).astype(float)
    h, s, v = hsv(a[..., :3]); alpha = a[..., 3] > 40; R = np.zeros((H, W)); G = np.zeros((H, W)); B = np.zeros((H, W))
    yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
    for (x0, y0, x1, y1), col, anc, ph, st in spec:
        m = (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1) & alpha & COL[col](h, s, v)
        if anc[0] == 'x': w = np.abs(anc[1] - xx) / max(abs(anc[1] - x0), abs(anc[1] - x1))
        elif anc[0] == 'y': w = np.abs(yy - anc[1]) / max(abs(y0 - anc[1]), abs(y1 - anc[1]))
        else: w = np.hypot(xx - anc[1], yy - anc[2]); w = w / w[m].max() if m.any() else w
        w = np.clip(w, 0, 1) ** 1.25 * m; take = w > R; R = np.where(take, w, R); G = np.where(take, ph / (2 * np.pi), G); B = np.where(take, st, B)
    img = lambda X, f: Image.fromarray((np.clip(X, 0, 1) * 255).astype(np.uint8)).filter(f)
    # 風下（左）へだけ広げる: 布や髪の先が、大きくたなびいて絵の外へ出られるように（顔や胴の方へは広げない）
    D = int(W * .09); Rd = R.copy()
    for k in range(1, D): Rd[:, :-k] = np.maximum(Rd[:, :-k], R[:, k:] * (1 - k / D))
    r = img(Rd, ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(dil * .6))
    Gd, Bd = G.copy(), B.copy()
    for k in range(1, D): Gd[:, :-k] = np.where(Gd[:, :-k] == 0, G[:, k:], Gd[:, :-k]); Bd[:, :-k] = np.maximum(Bd[:, :-k], B[:, k:])
    g = img(Gd, ImageFilter.MaxFilter(3)); b = img(Bd, ImageFilter.MaxFilter(3))
    out = Image.merge('RGB', (r, g, b)).resize((W // 2, H // 2), Image.BILINEAR); out.save(A + 'wind_' + name + '.webp', lossless=True)
    return np.asarray(r) / 255
if __name__ == '__main__':
    for k, v in SPEC.items():
        R = build(k, v); print(k, 'たなびく部分', f'{(R > .05).mean() * 100:.1f}%')
        if '--look' in sys.argv:
            im = Image.open(A + k + '.webp').convert('RGBA'); bg = Image.new('RGBA', im.size, (70, 70, 70, 255)); bg.alpha_composite(im)
            ov = np.asarray(bg).astype(float); ov[..., 0] = ov[..., 0] * (1 - R) + 255 * R; ov[..., 1] *= (1 - R * .6); ov[..., 2] *= (1 - R * .6)
            Image.fromarray(ov.astype(np.uint8)).convert('RGB').save(f'/tmp/wind_{k}.jpg')
