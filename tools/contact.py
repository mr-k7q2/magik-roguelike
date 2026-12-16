"""切り出し結果を暗い色と明るい色の上に並べて目で確かめる。 python3 -I contact.py <フォルダ> <出力jpg> <列数> 名前..."""
import sys, glob, os
from PIL import Image, ImageDraw
d, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); fs = [f for p in sys.argv[4:] for f in sorted(glob.glob(f'{d}/{p}'))]
c = 1800//n; s = Image.new('RGB', (1800, c*((len(fs)+n-1)//n)), '#3a5a48'); dr = ImageDraw.Draw(s)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGBA'); im.thumbnail((c-6, c-16)); x, y = i%n*c, i//n*c
    if i%2: dr.rectangle([x,y,x+c,y+c], fill='#2a2440')
    s.paste(im, (x+3, y+13), im); dr.text((x+3,y+1), os.path.basename(f)[:-4], fill='white')
s.save(out, quality=88)
