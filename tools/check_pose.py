"""stick-figure sheet of the walk: python tools/check_pose.py"""
import body as b, numpy as np
from PIL import Image, ImageDraw
W = Image.new('RGB', (1600, 800), 'white'); D = ImageDraw.Draw(W); C = b.cones()
for i in range(8):
    P = b.pose(i/8)
    for row, (ax, sg) in enumerate(((2, -1), (0, 1))):
        for A, B, p, q, r0, r1 in C:
            for t in np.linspace(0, 1, 9):
                a = P[A][0]@np.array(p)+P[A][1]; c = P[B][0]@np.array(q)+P[B][1]; m = a+(c-a)*t; r = r0+(r1-r0)*t; x = 100+i*200+m[ax]*190*sg; y = 390+row*400-m[1]*190; r *= 190
                col = (200, 80, 60) if A.endswith('R') else (60, 90, 200) if A.endswith('L') else (120, 120, 120); D.ellipse([x-r, y-r, x+r, y+r], outline=col)
W.save('../reference/_pose.png')
