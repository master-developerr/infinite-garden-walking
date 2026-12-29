"""The Media Hues logo (2027): thin MEDIA, bold HUES, the E as three bars of colour. Drawn from the owner's picture, 418 x 30 units.
python tools/logo.py -> images/logo.svg, images/logo-white.svg, images/icon.svg and the piece of svg that index.html uses"""
import re
INK, RED, VIO, BLU = '#14213a', '#d2482f', '#8b3d9f', '#1f38d3'
R = lambda x, y, w, h: f'M{x} {y}h{w}v{h}h{-w}z'
W = 2.2                                                                                     # weight of the thin letters
def media():
    p = [f'M0 30V0h2l12 17.4L26 0h2v30h-{W}V4.6L14.8 21h-1.6L{W} 4.6V30z',                 # M
         f'M57 0h21.4v2H{57+W}v11.7h17v2h-17V28h19.4v2H57z',                                # E
         f'M105 0h11.2c9 0 15 6.4 15 15s-6 15-15 15H105zM{105+W} 2v26h9c7.700 0 12.700-5.500 12.700-13s-5-13-12.700-13z', # D
         R(159.2, 0, W, 30),                                                                  # I
         f'M202.400 0h2.200l14.200 30h-2.500l-3.900-8.300h-17.900l-3.900 8.300h-2.400zM203.500 2.600l-8.100 17.100h16.100z']   # A
    return ''.join(p)
def hues():
    H = 'M244 0h7.100v11.800h12.700V0h7.100v30h-7.100V18.100h-12.700V30H244z'
    U = 'M296.200 0h7.100v16.800c0 4.700 2.300 7.300 6.500 7.300s6.500-2.500 6.500-7.200V0h7.100v16.700c0 9.100-5.200 13.800-13.700 13.800s-13.500-4.700-13.500-13.700z'
    S = 'M393.5 25.33L397.7 20.31C400.6 22.72 403.6 24.17 407.2 24.17C410.1 24.17 411.8 23.01 411.8 21.18C411.8 19.44 410.7 18.48 405.3 17.12C398.8 15.48 394.6 13.74 394.6 7.95C394.6 2.83 398.9 -0.45 404.8 -0.45C409.1 -0.45 412.7 0.9 415.7 3.22L412 8.53C409.4 6.79 406.9 5.63 404.6 5.63C402.2 5.63 401 6.7 401 8.14C401 10.08 402.3 10.75 407.8 12.2C414.3 13.84 418.1 16.16 418.1 21.37C418.1 27.26 413.5 30.45 407 30.45C402.4 30.45 397.9 28.81 393.5 25.33z'
    return H+U+S
BARS = [(347, 0, 23.8, 5.8, RED), (347, 12.1, 22.200, 5.8, VIO), (347, 24.2, 23.8, 5.8, BLU)]
def body(ink='currentColor', cls=True): return f'<path fill="{ink}" fill-rule="evenodd" d="{media()}{hues()}"/>'+''.join(f'<rect{" class=bar" if cls else ""} x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/>' for x, y, w, h, c in BARS)
BOX = '-1 -1 421 32.500'
def svg(ink): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{BOX}" width="842" height="65">{body(ink, False)}</svg>\n'
# the small sign: the three bars alone, on white
def icon(): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#fff"/><rect x="13" y="13" width="38" height="9.300" fill="{RED}"/><rect x="13" y="27.350" width="35" height="9.300" fill="{VIO}"/><rect x="13" y="41.700" width="38" height="9.300" fill="{BLU}"/></svg>\n'
if __name__ == '__main__':
    for n, s in (('logo', svg(INK)), ('logo-white', svg('#ffffff')), ('icon', icon())): open(f'images/{n}.svg', 'w', encoding='utf8', newline='\n').write(s)
