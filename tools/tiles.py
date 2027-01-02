"""The clients' logos on canvases of one and the same size, each centred and never stretched, so that the page treats all of them alike.
python tools/tiles.py  ->  images/brands/<name>-tile.webp, from images/brands/<name>.webp (tools/logos.py)
A file is kept for a year by browsers: when a tile changes, give it a new ending here and in index.html."""
from PIL import Image
CANVAS = (600, 320)
# the width each logo gets on the canvas. Wide, light names run to the same side margins; solid and tall signs are kept smaller, so that all weigh the same for the eye
WIDTH = {'nmc': 404, 'atlantis': 336, 'emaar': 200, 'art-realty': 480, 'pagani-residences': 476, 'almaeeni-group': 214, 'ph-general-trading': 258}
for name, w in WIDTH.items():
    m = Image.open(f'images/brands/{name}.webp').convert('RGBA'); h = round(m.height * w / m.width)
    assert w <= m.width and h <= CANVAS[1] * .84, (name, m.size, w, h)       # only ever made smaller, and never up to the edge
    a = m.getchannel('A').resize((w, h), Image.LANCZOS); o = Image.new('RGBA', CANVAS, (20, 33, 58, 0)); layer = Image.new('L', CANVAS, 0); layer.paste(a, ((CANVAS[0] - w) // 2, (CANVAS[1] - h) // 2)); o.putalpha(layer)
    o.save(f'images/brands/{name}-tile.webp', lossless=True, method=6); print(f'{name:20} {w}x{h}  kept in shape to {abs(w / h - m.width / m.height) / (m.width / m.height):.2%}')
