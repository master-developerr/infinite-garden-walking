# Packs the pictures of tools/stills.mjs: python tools/stills.py [folder of the png files]
import sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else 'reference'
for n in ('first', 'first-square', 'first-tall', 'numbers'):
    im = Image.open(f'{src}/_still_{n}.png').convert('RGB'); im.save(f'images/scene/{n}.webp', quality=86, method=6); print(n, im.size)
