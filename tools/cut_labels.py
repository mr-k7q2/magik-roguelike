# 名前札の下にキャラが並ぶシートを、札ごとに切り出す（札は除く）。札の位置をたよりに、離れた飾り（花びら・弾など）もそのキャラにまとめる
# python3 -I cut_labels.py シート.png 出力フォルダ 名前1 名前2 …（上段左から、下段左から）
import sys, cv2, numpy as np
from PIL import Image
src, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
F = np.array(Image.open(src).convert('RGBA')); A = (F[..., 3] > 40).astype(np.uint8); H, W = A.shape
# 1) 札をさがす: 横に強くつなぐと、文字の行は「横長で低い」かたまりになる
m = cv2.dilate(A, np.ones((7, 41), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
labels = [st[i] for i in range(1, n) if 18 < st[i, 3] < 95 and st[i, 2] > 110 and st[i, 2] / st[i, 3] > 2.4]
labels.sort(key=lambda s: (round((s[1] + s[3] / 2) / (H / 4)), s[0]))
import os
if os.environ.get('BANDS'):  # 札がキャラにくっついているとき: 札の段（y0:y1）を指定して、段の中を横に分けて札とする
    labels = []
    for b in os.environ['BANDS'].split(','):
        y0, y1 = map(int, b.split(':')); col = A[y0:y1].any(0).astype(np.uint8); col = cv2.dilate(col[None], np.ones((1, 15), np.uint8))[0]
        d = np.diff(np.concatenate([[0], col, [0]])); xs, xe = np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]
        labels += [np.array([a, y0, e - a, y1 - y0, 0]) for a, e in zip(xs, xe) if e - a > int(os.environ.get('MINW', 100))]
if len(labels) != len(names): sys.exit(f'札の数が合わない {len(labels)} != {len(names)} {[(int(s[0]),int(s[1]),int(s[2]),int(s[3])) for s in labels]}')
lmask = np.zeros_like(A)
for x, y, w, h, _ in labels: lmask[max(0, y - 4):y + h + 4, max(0, x - 4):x + w + 4] = 1
# 2) 札以外のかたまりを、すぐ下の札（いちばん近い行の、いちばん近い札）に割りあてる
B = A * (1 - lmask); n2, lab2, st2, cen = cv2.connectedComponentsWithStats(cv2.dilate(B, np.ones((3, 3), np.uint8)), 8)
own = {k: [] for k in range(len(labels))}
for i in range(1, n2):
    x, y, w, h, area = st2[i]
    if area < 150: continue
    cx, bot = x + w / 2, y + h
    cand = [(k, s) for k, s in enumerate(labels) if s[1] + 30 > bot - 40]  # 札が、かたまりの下にある
    if not cand: continue
    top = min(s[1] for _, s in cand); row = [(k, s) for k, s in cand if s[1] < top + 120]
    k = min(row, key=lambda t: abs(t[1][0] + t[1][2] / 2 - cx))[0]; own[k].append(i)
for k, nm in enumerate(names):
    msk = np.isin(lab2, own[k]) & (B > 0)
    ys, xs = np.nonzero(msk)
    c = F.copy(); c[..., 3] = np.where(msk, F[..., 3], 0); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    im = Image.fromarray(c); im.thumbnail((320, 320)); im.save(f'{out}/{nm}.png'); print(nm, im.size, len(own[k]))
