# the wordmark "mediahues": our own lettering, one line of even weight, drawn from circles and straight stems. The dot of the i carries the hue.
import math
W, X, UP = 19.5, 100, 144                                   # weight of the line, height of the small letters, height of d and h
r = (X - W) / 2; mid = -X / 2; top = -X + W / 2; low = -W / 2
f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
bowl = f'M{f(2*r)},{f(mid)}A{f(r)},{f(r)} 0 1 1 0,{f(mid)}A{f(r)},{f(r)} 0 1 1 {f(2*r)},{f(mid)}Z'
arch = lambda a, w: f'M{f(a)},{f(top+w/2)}A{f(w/2)},{f(w/2)} 0 0 1 {f(a+w)},{f(top+w/2)}V0'
t = math.radians(42)
G = {  # letter: (path, width of the centre line, left side, right side)   s = straight, o = round
 'm': (f'M0,0V{-X}' + arch(0, 62) + arch(62, 62), 124, 's', 's'),
 'e': (f'M0,{f(mid)}H{f(2*r)}A{f(r)},{f(r)} 0 1 0 {f(r+r*math.cos(t))},{f(mid+r*math.sin(t))}', 2*r, 'o', 'o'),
 'd': (bowl + f'M{f(2*r)},0V{-UP}', 2*r, 'o', 's'),
 'i': (f'M0,0V{-X}', 0, 's', 's'),
 'a': (bowl + f'M{f(2*r)},0V{-X}', 2*r, 'o', 's'),
 'h': (f'M0,0V{-UP}' + arch(0, 67), 67, 's', 's'),
 'u': (f'M0,{-X}V{f(low-33.5)}A33.5,33.5 0 0 0 67,{f(low-33.5)}V{-X}M67,0V{-X}', 67, 's', 's'),
 's': (f'M57,-72C53.5,-83.5 44,{f(top)} 30.5,{f(top)}C14,{f(top)} 3.5,-82.5 3.5,-71C3.5,-58.5 14.5,-54.5 30.5,-50.8C47.5,-46.8 59.5,-42 59.5,-29C59.5,-16.5 48,{f(low)} 30.5,{f(low)}C15,{f(low)} 4,-17 0,-30', 59.5, 'o', 'o'),
}
GAP = {'ss': 29, 'so': 21, 'os': 21, 'oo': 12.5}
def mark(cls='wm', label=True):
    x, out, prev, dot = W / 2, '', None, 0
    for c in 'mediahues':
        d, w, a, b = G[c]
        if prev: x += GAP[prev + a] + W
        out += f'<path transform="translate({f(x)})" d="{d}"/>'
        if c == 'i': dot = x
        x += w; prev = b
    total = x + W / 2
    who = 'role="img" aria-label="Media Hues"' if label else 'aria-hidden="true"'
    return f'<svg class="{cls}" viewBox="0 {-UP} {f(total)} {UP}" {who}><g fill="none" stroke="currentColor" stroke-width="{W}" stroke-linecap="butt" stroke-linejoin="miter">{out}</g><circle class="dot" cx="{f(dot)}" cy="{f(-UP+15.5)}" r="15.5"/></svg>'
if __name__ == '__main__': print(mark()[:120])
