"""The walker inside the suit: joints, a slow wade through grass, and round-cone volumes the cloth collides with. numpy only.
Metres. x = his right, y up, he faces -z. phase 0..1 is one full stride (two steps)."""
import numpy as np
F = np.float32
GRAVITY = 0.5                                                # 1 = earth. Cloth, bounce, stride, arms and footfall all follow it
LIGHT = 1-GRAVITY; T, SPEED = 1.36, 0.80*(1+.20*LIGHT)       # seconds per stride, metres per second: a lighter walker covers more ground with each step
JOINTS = {'Hips': (0, 1.00, 0), 'Chest': (0, 1.24, 0), 'Neck': (0, 1.50, .01), 'Head': (0, 1.60, 0),
          'ShoulderR': (.185, 1.435, .01), 'ElbowR': (.397, 1.243, .015), 'WristR': (.584, 1.083, .0),
          'ShoulderL': (-.185, 1.435, .01), 'ElbowL': (-.397, 1.243, .015), 'WristL': (-.584, 1.083, .0),
          'HipR': (.092, .955, 0), 'KneeR': (.125, .515, -.012), 'AnkleR': (.150, .105, .02),
          'HipL': (-.092, .955, 0), 'KneeL': (-.125, .515, -.012), 'AnkleL': (-.150, .105, .02)}
J0 = {k: np.array(v, float) for k, v in JOINTS.items()}
BONES = ['Hips', 'Chest', 'Head', 'UpperR', 'ForeR', 'HandR', 'UpperL', 'ForeL', 'HandL', 'ThighR', 'ShinR', 'FootR', 'ThighL', 'ShinL', 'FootL']

def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def smooth(t): t = np.clip(t, 0, 1); return t*t*(3-2*t)
def curve(p, keys):                                           # periodic smooth interpolation (phase, value)
    k = np.array(keys, float); x = np.concatenate([k[:, 0]-1, k[:, 0], k[:, 0]+1]); y = np.tile(k[:, 1], 3); i = np.searchsorted(x, p, 'right')-1
    m = lambda j: (y[j+1]-y[j-1])/(x[j+1]-x[j-1]); h = x[i+1]-x[i]; t = (p-x[i])/h; a, b = m(i)*h, m(i+1)*h
    return (2*t**3-3*t*t+1)*y[i]+(t**3-2*t*t+t)*a+(-2*t**3+3*t*t)*y[i+1]+(t**3-t*t)*b
def frame(d, ref):                                            # rotation taking bind axis -y / ref plane to direction d
    y = -d/np.linalg.norm(d); x = np.cross(y, ref); x /= np.linalg.norm(x); return np.stack([x, y, np.cross(x, y)], 1)

STANCE = .63-.12*LIGHT                                       # less weight to carry: each foot is on the ground for a shorter share of the stride
def foot(p):
    """ankle z, height, sole pitch (toe down positive) for one leg"""
    p = p % 1; reach = SPEED*T*STANCE
    if p < STANCE:
        z = -reach*.50+SPEED*T*p; q = smooth((p-STANCE*.6)/(STANCE*.4)); return z, .105+.085*q*q, .62*q*q-.20*(1-smooth(p/.09))
    q = (p-STANCE)/(1-STANCE); z = reach*.5-(reach)*smooth(q*.96+.02); return z, .105+.085*(1-q)**2+(.150+.12*LIGHT)*np.sin(np.pi*q**.8)*(1-.35*q), .62*(1-smooth(q/.45))-.20*smooth((q-.6)/.4)

def pose(ph):
    """-> dict bone -> (R, t) that carries bind-pose points to this moment"""
    c, s = np.cos(2*np.pi*ph), np.sin(2*np.pi*ph)             # right heel strikes at 0
    side = np.sin(2*np.pi*(ph-.04)); hip = np.array([.024*side, .972-.010*LIGHT+.016*(1+2*LIGHT)*np.cos(4*np.pi*(ph-STANCE*.5+.005)), 0.])
    Rh = ry(-.085*c)@rz(.045*side)@rx(-.05); Rc = ry(.075*c)@rz(-.030*side)@rx(-.105-.05*LIGHT+.012*np.cos(4*np.pi*ph)); Rn = ry(-.52+.02*c)@rz(-.03)@rx(-.03)
    B = {'Hips': (Rh, hip-Rh@J0['Hips'])}
    ch = hip+Rh@(J0['Chest']-J0['Hips']); B['Chest'] = (Rc, ch-Rc@J0['Chest']); nk = ch+Rc@(J0['Neck']-J0['Chest']); B['Head'] = (Rn, nk-Rn@J0['Neck'])
    for S, k, off in (('R', 1, 0.), ('L', -1, .5)):
        # legs: two-bone reach to the ankle path
        z, y, pitch = foot(ph+off); a = B['Hips'][0]@J0['Hip'+S]+B['Hips'][1]; e = np.array([.100*k, y, z]); l1 = np.linalg.norm(J0['Knee'+S]-J0['Hip'+S]); l2 = np.linalg.norm(J0['Ankle'+S]-J0['Knee'+S])
        d = e-a; n = min(np.linalg.norm(d), (l1+l2)*.996); d = d/np.linalg.norm(d); e = a+d*n; h = (l1*l1-l2*l2+n*n)/(2*n); fwd = np.array([.10*k, 0, -1.]); fwd -= d*(fwd@d); fwd /= np.linalg.norm(fwd); kn = a+d*h+fwd*np.sqrt(max(l1*l1-h*h, 0))
        for b, p0, p1, q0, q1 in (('Thigh', J0['Hip'+S], J0['Knee'+S], a, kn), ('Shin', J0['Knee'+S], J0['Ankle'+S], kn, e)):
            R = frame(q1-q0, np.array([0, 0, 1.]))@frame(p1-p0, np.array([0, 0, 1.])).T; B[b+S] = (R, q0-R@p0)
        R = ry(-.10*k)@rx(-pitch); B['Foot'+S] = (R, e-R@J0['Ankle'+S])
        # arms: both hang loose and swing against the legs, the right one a touch less
        sw = np.cos(2*np.pi*(ph+off)); a = Rc@J0['Shoulder'+S]+B['Chest'][1]; amp = (.215 if k > 0 else .24)*(1+.25*LIGHT)
        u = ry(0)@rx(.03-amp*sw)@rz((.215+.26*LIGHT) if k > 0 else -(.21+.26*LIGHT))@np.array([0, -1., 0]); bend = (.31 if k > 0 else .34)+.34*LIGHT-.10*sw; f = rx(bend)@u if False else None
        l1 = np.linalg.norm(J0['Elbow'+S]-J0['Shoulder'+S]); l2 = np.linalg.norm(J0['Wrist'+S]-J0['Elbow'+S]); el = a+u*l1; ax = np.array([1., 0, 0]); c1, s1 = np.cos(bend), np.sin(bend); v = u*c1+np.cross(ax, u)*s1+ax*(ax@u)*(1-c1); v = v+np.array([-.10*k if k < 0 else -.085, 0, 0]); v /= np.linalg.norm(v); w = el+v*l2
        for b, p0, p1, q0, q1 in (('Upper', J0['Shoulder'+S], J0['Elbow'+S], a, el), ('Fore', J0['Elbow'+S], J0['Wrist'+S], el, w)):
            R = Rc@frame(Rc.T@(q1-q0), np.array([0, 0, 1.]))@frame(p1-p0, np.array([0, 0, 1.])).T; B[b+S] = (R, q0-R@p0)
        R = B['Fore'+S][0]; B['Hand'+S] = (R, w-R@J0['Wrist'+S])
    return B
BIND = {b: (np.eye(3), np.zeros(3)) for b in BONES}
def mix(A, B, k):
    out = {}
    for b in BONES:
        R = A[b][0]*(1-k)+B[b][0]*k; u, _, v = np.linalg.svd(R); out[b] = (u@v, A[b][1]*(1-k)+B[b][1]*k)
    return out

# round cones: bone of each end, end points in the bind pose, radii
def cones():
    L = [('Chest', 'Chest', (-.085, 1.37, .005), (.085, 1.37, .005), .118, .118), ('Chest', 'Chest', (-.06, 1.22, .0), (.06, 1.22, .0), .115, .115), ('Hips', 'Hips', (-.055, 1.08, 0), (.055, 1.08, 0), .108, .108), ('Hips', 'Hips', (-.066, .965, .008), (.066, .965, .008), .115, .115)]
    for S, k in (('R', 1), ('L', -1)):
        j = lambda n: J0[n+S]; L += [('Chest', 'Upper'+S, (.13*k, 1.42, .005), j('Shoulder'), .075, .072), ('Upper'+S, 'Upper'+S, j('Shoulder'), j('Elbow'), .066, .052), ('Fore'+S, 'Fore'+S, j('Elbow'), j('Wrist'), .051, .040),
            ('Thigh'+S, 'Thigh'+S, j('Hip'), j('Knee'), .096, .066), ('Shin'+S, 'Shin'+S, j('Knee'), j('Ankle'), .064, .062), ('Shin'+S, 'Shin'+S, (.137*k, .33, .004), j('Ankle'), .074, .072), ('Foot'+S, 'Foot'+S, (.150*k, .075, .05), (.157*k, .06, -.12), .062, .050)]
    return L
