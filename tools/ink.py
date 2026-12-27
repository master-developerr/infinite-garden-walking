"""The founders as ink drawings for the people section: python tools/ink.py
Same photographs, same faces: black where it is dark, white where it is light, print dots in between, lines along the edges, one ink line round the figure."""
import numpy as np
from PIL import Image
K, PITCH = 2.5, 8.0
SRC = {'robin-philip': (1.05, .30), 'shuhaib': (.80, .35), 'asif-shan': (.92, .35)}                          # how light, how much modelling
def blur(a, s):
    p = int(3 * s) + 2; A = np.pad(a, p, mode='edge'); fy, fx = np.fft.fftfreq(A.shape[0])[:, None], np.fft.rfftfreq(A.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(A) * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), A.shape)[p:-p, p:-p].astype('float32')
def step(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
for name, (light, model) in SRC.items():
    im = Image.open(f'reference/_team/{name}.webp').convert('RGBA'); w, h = [round(v * K) for v in im.size]; pad = 14
    im = im.resize((w, h), Image.LANCZOS); a = np.asarray(im, 'float32') / 255; al = a[..., 3]; L = a[..., :3] @ np.array([.3, .59, .11], 'float32')
    L = L * al + (1 - al) * .5; L = np.pad(L, ((pad, 0), (pad, pad)), constant_values=.5); al = np.pad(al, ((pad, 0), (pad, pad)))
    base = blur(L, 1.5); wide = blur(L, 34); tone = base + (base - wide) * model                       # local contrast, so faces keep their modelling
    lo, hi = np.percentile(tone[al > .9], [3, 94]); tone = np.clip((tone - lo) / (hi - lo), 0, 1) ** light
    y, x = np.mgrid[0:L.shape[0], 0:L.shape[1]].astype('float32'); u, v = (x + y) / 2 ** .5 / PITCH, (x - y) / 2 ** .5 / PITCH
    d = np.hypot(u - np.round(u), v - np.round(v))                                                        # distance to the next dot of a screen at 45 degrees
    dark = np.clip((.70 - tone) / .40, 0, 1); r = .62 * dark ** .62; dots = step(r - d, -.05, .05) * (dark > .06)      # the darker, the bigger the dot; below the lower limit they close to black
    fine = np.clip(blur(np.abs(tone - blur(tone, 7)), 4), 0, 1); w_ = step(fine, .09, .17); dots = dots * (1 - w_) + (1 - step(tone, .40, .50)) * w_       # where the drawing is fine (eyes, glasses, mouth) a hard edge instead of dots
    g = blur(L, 1.4) - .985 * blur(L, 3.4); lines = 1 - step(g, -.030, -.010); lines = lines * step(blur(lines, 6), .12, .22)                              # pen lines along every edge
    ink = np.maximum(np.maximum(dots, lines), 1 - step(tone, .25, .31))
    solid = step(blur(al, 2.0), .45, .6); inside = step(blur(al, 3.4), .80, .90); ink = np.maximum(ink, 1 - inside)       # one line round the figure
    paper, black = np.array([255, 252, 248]), np.array([18, 20, 34]); rgb = paper + (black - paper) * ink[..., None]
    out = Image.fromarray(np.dstack([rgb, solid * 255]).round().astype('uint8'), 'RGBA'); out = out.crop((0, 0, out.width, round(out.height * .8))); s = 1180 / out.height; out = out.resize((round(out.width * s), 1180), Image.LANCZOS)       # cut below the waist, as the edge of the screen cuts them
    out.save(f'images/team/{name}-ink.webp', quality=82, method=6, alpha_quality=90); print(name, out.size)
