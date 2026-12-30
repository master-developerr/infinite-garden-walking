"""The founders as ink drawings for the people section: python tools/ink.py
Same photographs, same faces: black where it is dark, white where it is light, print dots in between, lines along the edges, one ink line round the figure."""
import sys
import numpy as np
from PIL import Image
K, PITCH = 2.5, 8.0
SRC = {'robin-philip': (1.05, .30), 'shuhaib': (.80, .35), 'asif-shan': (.92, .35)}                          # how light, how much modelling
def blur(a, s):
    p = int(3 * s) + 2; A = np.pad(a, p, mode='edge'); fy, fx = np.fft.fftfreq(A.shape[0])[:, None], np.fft.rfftfreq(A.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(A) * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), A.shape)[p:-p, p:-p].astype('float32')
def step(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
def robin(L, al, tone, x, y):
    """This photograph is burnt out, has a pale rim round the hair and trees in the glasses. What a pen would do about it: solid hair, two clean lenses, a face with shade, a calm jacket"""
    X, Y = (x - pad) / K, (y - pad) / K; T = tone.copy(); keep = np.ones_like(T)                          # X, Y: places in the photograph
    soft = blur(L, 2.2); near = blur(al, 9) < .93                                                         # near: the rim of the figure
    # the face and neck: the light parts get their shade back, the smile stays clear
    skin = step(blur(((Y < 300) & (soft > .34) & (np.abs(X - 188) < 84) & ((Y < 232) | (blur(L, 4) > .27))).astype('float32'), 5), .35, .75); b = np.clip(blur(np.clip(L, 0, 1), 5), 0, 1)
    side = np.clip((X - 208) / 56, 0, 1) ** 1.3 * .24 * (1 - step(Y, 225, 245)) + step(Y, 214, 238) * np.clip(1 - (Y - 238) / 62, 0, 1) * .34 + np.clip((X - 185) / 40, 0, 1) * step(Y, 225, 245) * .10
    T = T * (1 - skin) + skin * np.minimum(T, np.clip(b ** 1.25 * .97 - side, .30, 1))
    mouth = 1 - step(np.hypot((X - 192) / 32, (Y - 183) / 15), .78, 1.0); T = T * (1 - mouth) + mouth * step(blur(L, 4.2), .44, .60)
    # the hair: one black shape up to its edge
    hair = ((Y < 116) & (al > .5) & ((blur(L, 3) < .40) | near) & ~((np.abs(X - 188) < 62) & (Y > 60))).astype('float32'); hair = step(blur(hair, 5), .36, .56); T = T * (1 - hair)
    # the jacket: white with an even screen, darker to the right, folds only as lines
    cloth = step(blur(((Y > 212) & (blur(L, 6) > .205) & (al > .5) & (blur(L, 9) < .50) & ~((X > 120) & (X < 262 - np.clip(Y - 225, 0, 99) * .55) & (Y < 285))).astype('float32'), 4), .45, .65)
    fold = blur(L, 5) - blur(L, 40); J = .80 - np.clip((X - 190) / 330, 0, 1) * .30 + np.clip(fold * 2.2, -.16, .12); T = T * (1 - cloth) + J * cloth
    # the shirt: black
    shirt = step(blur(((Y > 225) & (blur(L, 5) <= .205) & (al > .9) & (X > 100) & (X < 285)).astype('float32'), 4), .4, .6); T = T * (1 - shirt)
    # the glasses: thin metal, dark glass, one glint each
    draw = np.zeros_like(T); white = np.zeros_like(T)
    for cx, cy, rx, ry, tilt in ((156.6, 125.4, 23.4, 21.6, -.06), (220.2, 121.2, 23.0, 21.6, -.06)):
        c, q = np.cos(tilt), np.sin(tilt); px, py = (X - cx) * c + (Y - cy) * q, -(X - cx) * q + (Y - cy) * c; e = np.hypot(px / rx, py / ry); m = min(rx, ry)
        ring = lambda a, b: step(e * m, a - .35, a + .35) * (1 - step(e * m, b - .35, b + .35))
        white = np.maximum(white, 1 - step(e * m, m + 1.9, m + 2.6)); draw = draw * step(e * m, m + 1.9, m + 2.6); draw = np.maximum(draw, np.maximum(1 - step(e * m, m - 1.5, m - .8), ring(m + 1.0, m + 2.2)))
        k = px * .80 + py * .60; glint = ((k > -13.5) & (k < -7.0)) | ((k > -4.8) & (k < -2.6)); glint = step(blur((glint & (e < .80)).astype('float32'), 1.6), .35, .65); draw = draw * (1 - glint)
    # the smile: teeth, and the line of the lip below them
    lip = 185.6 - ((X - 192.5) / 24.5) ** 2 * 7.2; teeth = ((np.abs(X - 192.5) < 23) & (Y > lip - 8.6 + ((X - 192.5) / 24.5) ** 2 * 3.5) & (Y < lip + 9 - ((X - 192.5) / 24.5) ** 2 * 6)).astype('float32'); teeth = step(blur(teeth, 1.8), .35, .65); line = (1 - step(np.abs(Y - lip), .25 + .45 * (1 - ((X - 192.5) / 26) ** 2), .75 + .45 * (1 - ((X - 192.5) / 26) ** 2))) * (np.abs(X - 192.5) < 25); white = np.maximum(white, np.maximum(teeth, line)); draw = np.maximum(draw * (1 - teeth), line)
    arm = np.abs((Y - 116.5) - (X - 245) * .16) * ((X > 245.5) & (X < 266)) + 9 * ~((X > 245.5) & (X < 266)); white = np.maximum(white, 1 - step(arm, 1.9, 2.4)); draw = np.maximum(draw * step(arm, 1.9, 2.4), 1 - step(np.abs(arm - 1.5), .3, .8))       # and one arm
    return T, hair, draw, white, cloth, skin
for name, (light, model) in SRC.items():
    if len(sys.argv) > 1 and name not in sys.argv[1:]: continue
    im = Image.open(f'reference/_team/{name}.webp').convert('RGBA'); w, h = [round(v * K) for v in im.size]; pad = 14
    im = im.resize((w, h), Image.LANCZOS); a = np.asarray(im, 'float32') / 255; al = a[..., 3]; L = a[..., :3] @ np.array([.3, .59, .11], 'float32')
    L = L * al + (1 - al) * .5; L = np.pad(L, ((pad, 0), (pad, pad)), constant_values=.5); al = np.pad(al, ((pad, 0), (pad, pad)))
    base = blur(L, 1.5); wide = blur(L, 34); tone = base + (base - wide) * model                       # local contrast, so faces keep their modelling
    lo, hi = np.percentile(tone[al > .9], [3, 94]); tone = np.clip((tone - lo) / (hi - lo), 0, 1) ** light
    y, x = np.mgrid[0:L.shape[0], 0:L.shape[1]].astype('float32'); u, v = (x + y) / 2 ** .5 / PITCH, (x - y) / 2 ** .5 / PITCH
    own = robin(L, al, tone, x, y) if name == 'robin-philip' else None
    if own: tone = own[0]
    d = np.hypot(u - np.round(u), v - np.round(v))                                                        # distance to the next dot of a screen at 45 degrees
    dark = np.clip((.70 - tone) / .40, 0, 1); r = .62 * dark ** .62; dots = step(r - d, -.05, .05) * (dark > .06)      # the darker, the bigger the dot; below the lower limit they close to black
    fine = np.clip(blur(np.abs(tone - blur(tone, 7)), 4), 0, 1); w_ = step(fine, .09, .17); dots = dots * (1 - w_) + (1 - step(tone, .40, .50)) * w_       # where the drawing is fine (eyes, glasses, mouth) a hard edge instead of dots
    g = blur(L, 1.4) - .985 * blur(L, 3.4); lines = 1 - step(g, -.030, -.010); lines = lines * step(blur(lines, 6), .12, .22)                              # pen lines along every edge
    ink = np.maximum(np.maximum(dots, lines), 1 - step(tone, .25, .31))
    if own: ink = np.where((own[5] > .5) & (blur(ink, 5) < .20) & (tone > .7), 0, ink)       # no crumbs on the skin
    if own: ink = np.where(own[1] > .5, np.maximum(ink, own[1]), ink); ink = ink * (1 - own[3]) + own[2] * own[3]
    solid = step(blur(al, 2.0), .45, .6); inside = step(blur(al, 3.4), .80, .90); ink = np.maximum(ink, 1 - inside)       # one line round the figure
    paper, black = np.array([255, 252, 248]), np.array([18, 20, 34]); rgb = paper + (black - paper) * ink[..., None]
    out = Image.fromarray(np.dstack([rgb, solid * 255]).round().astype('uint8'), 'RGBA'); out = out.crop((0, 0, out.width, round(out.height * .8))); s = 1180 / out.height; out = out.resize((round(out.width * s), 1180), Image.LANCZOS)       # cut below the waist, as the edge of the screen cuts them
    out.save(f'images/team/{name}-ink.webp', quality=82, method=6, alpha_quality=90); print(name, out.size)
