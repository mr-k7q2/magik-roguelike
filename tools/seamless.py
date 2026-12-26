# 景色の絵を、つなぎ目なく並べられるようにする
# 床: 端の帯だけ、半分ずらした自分とまぜる（中央はそのまま）。 マップ: 下に上下反転を足して、縦にくり返せる絵にする
# python3 -I seamless.py floor 入力 出力 [大きさ] / python3 -I seamless.py map 入力 出力 [横幅]
import sys, numpy as np
from PIL import Image
kind, src, dst = sys.argv[1:4]; size = int(sys.argv[4]) if len(sys.argv) > 4 else 0
im = Image.open(src).convert('RGB')
if kind == 'floor':
    a = np.asarray(im).astype(np.float32); h, w, _ = a.shape; r = np.roll(np.roll(a, w // 2, 1), h // 2, 0); k = max(8, w // 14)
    def ramp(n): x = np.arange(n, dtype=np.float32); return np.clip(np.minimum(x, n - 1 - x) / k, 0, 1)
    m = np.minimum(ramp(h)[:, None], ramp(w)[None, :])[..., None]; m = m * m * (3 - 2 * m)
    out = Image.fromarray((a * m + r * (1 - m)).clip(0, 255).astype(np.uint8))
    if size: out = out.resize((size, size), Image.LANCZOS)
else:
    if size: im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
    out = Image.new('RGB', (im.width, im.height * 2)); out.paste(im, (0, 0)); out.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (0, im.height))
out.save(dst, quality=82, method=4); print(dst, out.size)
