"""The clients' logos: from the pictures they were sent as to one ink on nothing, cut to the edge and brought to the same weight for the eye.
python tools/logos.py <folder with the originals, named as below>  ->  images/brands/*.webp, and the sizes for index.html"""
import sys, numpy as np
from PIL import Image
INK, AREA, SHARP = (20, 33, 58), 74, 4      # AREA: side of the square every logo is as large as, in page pixels; SHARP: picture pixels for one page pixel
#       file, out, ground ('white' or 'black'), from and to: how far a dot must be from the ground to begin to count, and to count fully; its own factor in size
LIST = [('nmc', 'NMC', 'white', .10, .34, 1), ('atlantis', 'Atlantis The Royal, Dubai', 'white', .25, .62, 1.16), ('emaar', 'Emaar', 'white', .22, .78, .84), ('art-realty', 'Art Realty', 'black', .10, .62, 1),
        ('pagani-residences', 'Pagani Residences', 'white', .16, .62, 1.02), ('almaeeni-group', 'Almaeeni Group', 'white', .10, .32, 1.06), ('ph-general-trading', 'PH General Trading', 'black', .12, .55, 1)]
for name, title, ground, lo, hi, own in LIST:
    m = Image.open(f'{sys.argv[1]}/{name}.jpg').convert('RGB'); k = max(1, round(1400 / m.width)); m = m.resize((m.width * k, m.height * k), Image.LANCZOS)
    a = np.asarray(m).astype(float) / 255; g = np.median(a[:6].reshape(-1, 3), axis=0) if ground == 'black' or name.startswith('pagani') else np.ones(3); d = np.abs(a - g).max(axis=2); t = np.clip((d - lo) / (hi - lo), 0, 1); t = t * t * (3 - 2 * t)
    ys, xs = np.where(t > .3); t = t[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = t.shape; f = AREA * own / (w * h) ** .5; W, H = round(w * f), round(h * f)
    o = Image.new('RGBA', (w, h), INK + (0,)); o.putalpha(Image.fromarray((t * 255).astype('uint8'))); al = o.getchannel('A').resize((W * SHARP, H * SHARP), Image.LANCZOS); out = Image.new('RGBA', al.size, INK + (0,)); out.putalpha(al); out.save(f'images/brands/{name}.webp', lossless=True, method=6)
    print(f'<li><img src="./images/brands/{name}.webp" alt="{title}" loading="lazy" decoding="async" fetchpriority="low" width="{W}" height="{H}"></li>')
