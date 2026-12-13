import math, colorsys, os
from PIL import Image

W = H = 64

def hex2rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def rgb2hex(c):
    return '#%02x%02x%02x' % tuple(max(0, min(255, int(round(v)))) for v in c)
def shade(h, f):
    r, g, b = hex2rgb(h)
    hh, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
    l = l * f if f < 1 else l + (1 - l) * (f - 1)
    r, g, b = colorsys.hls_to_rgb(hh, max(0, min(1, l)), s)
    return rgb2hex((r*255, g*255, b*255))
def desat(h, k):
    r, g, b = hex2rgb(h); y = 0.3*r + 0.59*g + 0.11*b
    return rgb2hex((r+(y-r)*k, g+(y-g)*k, b+(y-b)*k))

OUT = '#120e1e'; DARK = '#1a1430'
BODY = '#8fa6ff'; BELLY = '#fff0d4'; INNER = '#ff8f7e'; CHEEK = '#ffb3a3'
GOLD = '#e2b84a'; GOLD_HI = '#fbe7a1'; SILVER = '#c9ced6'; SWEAT = '#7fd8ff'

def ell(cx, cy, rx, ry, ang=0.0):
    m = set(); a = math.radians(ang); ca, sa = math.cos(a), math.sin(a)
    for y in range(H):
        for x in range(W):
            dx, dy = x + .5 - cx, y + .5 - cy
            u = dx*ca + dy*sa; v = -dx*sa + dy*ca
            if (u/rx)**2 + (v/ry)**2 <= 1: m.add((x, y))
    return m
def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1+1) for y in range(y0, y1+1) if 0 <= x < W and 0 <= y < H}
def boundary(m):
    return {(x, y) for (x, y) in m if any((x+dx, y+dy) not in m for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))}
def dilate(m, n=1):
    for _ in range(n):
        m = m | {(x+dx, y+dy) for (x, y) in m for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))}
    return m

class Pic:
    def __init__(s, d):
        s.d = d; s.px = {}; s.solid = set(); s.fx = []
    def C(s, h): return desat(h, s.d)
    def add(s, m, base, cx=None, cy=None, rx=None, ry=None, outline=True, shading=True, colorer=None):
        base = s.C(base)
        if cx is None:
            xs = [p[0] for p in m] or [0]; ys = [p[1] for p in m] or [0]
            cx, cy = (min(xs)+max(xs)+1)/2, (min(ys)+max(ys)+1)/2
            rx, ry = max(1, (max(xs)-min(xs)+1)/2), max(1, (max(ys)-min(ys)+1)/2)
        b = boundary(m)
        for (x, y) in m:
            col = base
            if colorer: col = s.C(colorer(x, y))
            if shading:
                v = ((x+.5-cx)/rx)*0.45 + ((y+.5-cy)/ry)*0.85
                if v > 0.5: col = shade(col, 0.82)
                elif v < -0.62: col = shade(col, 1.16)
            if outline and (x, y) in b: col = shade(col, 0.6)
            s.px[(x, y)] = col
        s.solid |= m
    def put(s, x, y, c, raw=False):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < W and 0 <= y < H: s.px[(x, y)] = c if raw else s.C(c)
    def later(s, fn): s.fx.append(fn)
    def finish(s, ground=None, shadow_w=12):
        ring = dilate(s.solid) - s.solid
        for p in ring:
            if 0 <= p[0] < W and 0 <= p[1] < H: s.px[p] = OUT
        for fn in s.fx: fn()
        if ground is not None:
            for x in range(32 - shadow_w, 32 + shadow_w):
                if (x, ground) not in s.px: s.px[(x, ground)] = '#26232e'
        return s.px

def ear(P, bx, by, ang, L, w, fold=None):
    a = math.radians(ang); dx, dy = math.sin(a), -math.cos(a)
    cx, cy = bx + dx*L/2, by + dy*L/2; deg = math.degrees(math.atan2(dy, dx))
    P.add(ell(cx, cy, L/2, w, deg), BODY, cx, cy, L/2, w)
    P.add(ell(cx + dx*0.6, cy + dy*0.6, L/2*0.66, w*0.42, deg), INNER, outline=False, shading=False)
    if fold is not None:
        tx, ty = bx + dx*L*0.92, by + dy*L*0.92
        b2 = math.radians(fold); ex, ey = math.sin(b2), -math.cos(b2); L2 = L*0.45
        c2x, c2y = tx + ex*L2/2, ty + ey*L2/2
        P.add(ell(c2x, c2y, L2/2+0.5, w*0.95, math.degrees(math.atan2(ey, ex))), BODY, c2x, c2y, L2/2, w)

def limb(P, x1, y1, x2, y2, r, col=BODY, paw=True):
    cx, cy = (x1+x2)/2, (y1+y2)/2; L = math.hypot(x2-x1, y2-y1)
    deg = math.degrees(math.atan2(y2-y1, x2-x1))
    P.add(ell(cx, cy, L/2 + r*0.5, r, deg), col, cx, cy, L/2, r)
    if paw: P.add(ell(x2, y2, r+0.6, r+0.6), col, x2, y2, r+0.6, r+0.6)

def skel(ground=60, lift=0, s=1.0, sq=0.0, cx=32):
    bry = 9.5*s*(1-sq); brx = 11.5*s*(1+sq*0.6)
    bcy = ground - bry - 1 - lift
    hry = 11*s*(1-sq*0.25); hrx = 14*s*(1+sq*0.3)
    hcy = bcy - bry - hry + 5*s
    return dict(cx=cx, s=s, bcy=bcy, brx=brx, bry=bry, hcy=hcy, hrx=hrx, hry=hry, ground=ground, lift=lift,
                eL=(cx-6*s, hcy-hry+2.5*s), eR=(cx+6*s, hcy-hry+2.5*s),
                shL=(cx-8.5*s, bcy-bry*0.5), shR=(cx+8.5*s, bcy-bry*0.5),
                hipL=(cx-6*s, bcy+bry*0.5), hipR=(cx+6*s, bcy+bry*0.5))

def body(P, k, feet=True, belly=True):
    P.add(ell(k['cx'], k['bcy'], k['brx'], k['bry']), BODY, k['cx'], k['bcy'], k['brx'], k['bry'])
    if belly:
        P.add(ell(k['cx'], k['bcy']+1.5*k['s'], k['brx']*0.58, k['bry']*0.7), BELLY, outline=False)
    if feet:
        fy = k['ground'] - 1.3 - k['lift']
        for fx in (k['cx']-7*k['s'], k['cx']+7*k['s']):
            P.add(ell(fx, fy, 5*k['s'], 2.4*k['s']), BELLY)

def head(P, k):
    P.add(ell(k['cx'], k['hcy'], k['hrx'], k['hry']), BODY, k['cx'], k['hcy'], k['hrx'], k['hry'])

def face(P, hx, hy, eyes, mouth, cheeks=False, s=1.0):
    ex1, ex2 = int(round(hx - 6*s)), int(round(hx + 4*s)); ey = int(round(hy - 1))
    def eye(x0):
        if eyes in ('open', 'brow'):
            for dx in (0, 1):
                for dy in (0, 1, 2): P.put(x0+dx, ey+dy, DARK, raw=True)
            P.put(x0, ey, '#ffffff', raw=True)
            if eyes == 'brow':
                if x0 == ex1: P.put(x0-1, ey-3, DARK, True); P.put(x0, ey-3, DARK, True); P.put(x0+1, ey-2, DARK, True)
                else: P.put(x0+2, ey-3, DARK, True); P.put(x0+1, ey-3, DARK, True); P.put(x0, ey-2, DARK, True)
        elif eyes == 'half':
            for dx in (-1, 0, 1, 2): P.put(x0+dx, ey+1, shade(BODY, 0.5))
            for dx in (0, 1): P.put(x0+dx, ey+2, DARK, True)
        elif eyes == 'sleep':
            for (dx, dy) in ((-1,1),(0,2),(1,2),(2,1)): P.put(x0+dx, ey+dy, DARK, True)
        elif eyes == 'squeeze':
            if x0 == ex1:
                for (dx, dy) in ((-1,0),(0,1),(1,2),(0,3),(-1,4)): P.put(x0+dx+1, ey+dy-1, DARK, True)
            else:
                for (dx, dy) in ((2,0),(1,1),(0,2),(1,3),(2,4)): P.put(x0+dx-1, ey+dy-1, DARK, True)
        elif eyes == 'happy':
            for (dx, dy) in ((-1,2),(0,1),(1,1),(2,2)): P.put(x0+dx, ey+dy, DARK, True)
        elif eyes == 'star':
            for (dx, dy) in ((0,-1),(1,-1),(-1,0),(0,0),(1,0),(2,0),(-1,1),(0,1),(1,1),(2,1),(0,2),(1,2)):
                P.put(x0+dx, ey+dy, GOLD, True)
            P.put(x0, ey, '#ffffff', True)
    eye(ex1); eye(ex2)
    nx = int(round(hx - 1)); ny = ey + 4
    P.put(nx, ny, INNER); P.put(nx+1, ny, INNER)
    my = ny + 1
    if mouth == 'smile':
        for (dx, dy) in ((-1,0),(0,1),(1,1),(2,0)): P.put(nx+dx, my+dy, DARK, True)
    elif mouth == 'flat':
        for dx in (-1, 0, 1, 2): P.put(nx+dx, my+1, DARK, True)
    elif mouth == 'yawn':
        for dx in (-1, 0, 1, 2):
            for dy in (0, 1, 2, 3): P.put(nx+dx, my+dy, DARK, True)
        for dx in (0, 1): P.put(nx+dx, my+3, INNER)
    elif mouth == 'grin':
        for dx in range(-2, 4): P.put(nx+dx, my, DARK, True)
        for dx in range(-1, 3): P.put(nx+dx, my+1, DARK, True)
        P.put(nx, my+1, INNER); P.put(nx+1, my+1, INNER)
    elif mouth == 'grit':
        for dx in range(-2, 4): P.put(nx+dx, my, DARK, True); P.put(nx+dx, my+2, DARK, True)
        for dx in range(-2, 4): P.put(nx+dx, my+1, '#ffffff', True)
    if cheeks:
        for dx in (0, 1): P.put(hx - 11*s + dx, ey+3, CHEEK); P.put(hx + 9*s + dx, ey+3, CHEEK)

def headband(P, k):
    by = int(round(k['hcy'] - k['hry']*0.55))
    hm = ell(k['cx'], k['hcy'], k['hrx'], k['hry'])
    for (x, y) in hm:
        if y in (by, by+1) and (x+1, y) in hm and (x-1, y) in hm:
            P.put(x, y, GOLD if y == by else shade(GOLD, 0.75), True)

def zed(P, x, y, s, c):
    for i in range(s): P.put(x+i, y, c, True); P.put(x+i, y+s-1, c, True); P.put(x+s-1-i, y+i, c, True)
def spark(P, x, y, c, r=2):
    P.put(x, y, '#ffffff', True)
    for i in range(1, r+1):
        for (dx, dy) in ((i,0),(-i,0),(0,i),(0,-i)): P.put(x+dx, y+dy, c, True)
def drop(P, x, y):
    for (dx, dy) in ((0,0),(0,1),(-1,1),(1,1),(-1,2),(0,2),(1,2),(0,3)): P.put(x+dx, y+dy, SWEAT, True)
    P.put(x, y+1, '#ffffff', True)

# ---------------- states ----------------
def s1():
    P = Pic(0.7)
    # curled, lying, under a blanket
    ear(P, 17, 44, 70, 15, 3.6); ear(P, 21, 45, 88, 15, 3.6)
    P.add(ell(38, 53, 15, 7), BODY)
    P.add(ell(18, 50, 10.5, 8.5), BODY, 18, 50, 10.5, 8.5)
    stripes = lambda x, y: '#b07a9a' if (y // 3) % 2 else '#8e5f7d'
    P.add({p for p in ell(39, 55, 16, 7.5) if p[1] >= 48}, '#6f8f9e', colorer=stripes)
    P.later(lambda: face(P, 19, 50, 'sleep', 'none'))
    P.later(lambda: (zed(P, 32, 30, 6, SILVER), zed(P, 41, 21, 5, shade(SILVER, .8)), zed(P, 48, 13, 4, shade(SILVER, .62))))
    return P.finish(61, 16)

def s2():
    P = Pic(0.62); k = skel(sq=0.16)
    ear(P, *k['eL'], -105, 15, 3.6); ear(P, *k['eR'], 105, 15, 3.6)
    body(P, k); head(P, k)
    for x in (k['cx']-7, k['cx']+7): P.add(ell(x, k['bcy']-1, 2.6, 2.3), BODY)
    top = k['hcy'] - k['hry']
    P.add(ell(k['cx']+6, top-1, 11, 4.2, 22), '#7a66c7')
    P.add(ell(k['cx']+15, top+6, 2.8, 2.8), '#ffffff')
    P.add(ell(k['cx'], top+2.5, 11, 2.4), '#ffffff', shading=False)
    P.later(lambda: face(P, k['cx'], k['hcy']+1, 'sleep', 'flat'))
    P.later(lambda: zed(P, 52, 18, 5, SILVER))
    return P.finish(60, 13)

def s3():
    P = Pic(0.45)
    # lying on the belly, chin on paws
    ear(P, 18, 37, 118, 15, 3.6); ear(P, 24, 37, 104, 15, 3.6)
    P.add(ell(38, 52, 15, 6.5), BODY)
    P.add(ell(53, 48, 3.2, 3.2), BELLY)
    for fx in (46, 51):
        P.add(ell(fx, 57, 3.2, 2), BELLY)
    P.add(ell(21, 45, 12, 9.5), BODY, 21, 45, 12, 9.5)
    for x in (15, 25): P.add(ell(x, 55, 3.6, 2.2), BELLY)
    P.later(lambda: face(P, 22, 45, 'half', 'flat'))
    return P.finish(59, 18)

def s4():
    P = Pic(0.3); k = skel()
    ear(P, *k['eL'], -38, 16, 3.8); ear(P, *k['eR'], 38, 16, 3.8)
    body(P, k); head(P, k)
    top = k['hcy'] - k['hry']
    limb(P, *k['shL'], k['cx']-15, top-2, 2.5)
    limb(P, *k['shR'], k['cx']+15, top-2, 2.5)
    P.later(lambda: face(P, k['cx'], k['hcy'], 'squeeze', 'yawn'))
    return P.finish(60)

def s5():
    P = Pic(0.1); k = skel(s=1.0)
    ear(P, *k['eL'], -6, 16, 3.8); ear(P, *k['eR'], 8, 14, 3.8, fold=95)
    body(P, k); head(P, k)
    # bottle in the right paw
    bx = int(k['cx'] + 13); by = int(k['bcy'] - 12)
    P.add(rect(bx, by+2, bx+4, by+13), SILVER)
    P.add(rect(bx+1, by, bx+3, by+1), GOLD, shading=False)
    limb(P, *k['shR'], bx+1, by+8, 2.4)
    P.later(lambda: [P.put(bx+1, y, '#ffffff', True) for y in range(by+4, by+11)])
    P.later(lambda: face(P, k['cx'], k['hcy'], 'open', 'smile'))
    return P.finish(60)

def s6():
    P = Pic(0.0); k = skel(lift=5)
    ear(P, *k['eL'], -10, 16, 3.8); ear(P, *k['eR'], 10, 16, 3.8)
    body(P, k); head(P, k)
    hl = (k['cx']-17, k['bcy']+3); hr = (k['cx']+17, k['bcy']+3)
    limb(P, *k['shL'], *hl, 2.4); limb(P, *k['shR'], *hr, 2.4)
    def rope():
        cy = hl[1]; ry = 62 - cy
        for t in range(0, 181, 2):
            a = math.radians(t); x = 32 - 17*math.cos(a); y = cy + ry*math.sin(a)
            P.put(x, y, GOLD, True); P.put(x, y-1 if t not in (0, 180) else y, GOLD, True)
        for h in (hl, hr):
            for dy in (-3, -2, -1, 0, 1):
                P.put(h[0], h[1]+dy, SILVER, True); P.put(h[0]+(1 if h is hr else -1), h[1]+dy, shade(SILVER, .7), True)
    P.later(rope)
    P.later(lambda: face(P, k['cx'], k['hcy'], 'open', 'smile', cheeks=True))
    return P.finish(None)

def s7():
    P = Pic(0.0); k = skel()
    ear(P, *k['eL'], -8, 16, 3.8); ear(P, *k['eR'], 8, 16, 3.8)
    body(P, k); head(P, k)
    bar_y = int(k['hcy'] - k['hry'] - 4)
    limb(P, *k['shL'], k['cx']-14, bar_y+1, 2.5); limb(P, *k['shR'], k['cx']+14, bar_y+1, 2.5)
    P.add(rect(4, bar_y, 59, bar_y+1), SILVER, shading=False)
    for x0 in (3, 56):
        P.add(rect(x0, bar_y-6, x0+4, bar_y+7), GOLD)
    P.later(lambda: (headband(P, k), face(P, k['cx'], k['hcy']+1, 'brow', 'grit'), drop(P, 50, int(k['hcy'])-2)))
    return P.finish(60)

def s8():
    P = Pic(0.0); k = skel()
    ear(P, *k['eL'], -6, 16, 3.8); ear(P, *k['eR'], 6, 16, 3.8)
    body(P, k); head(P, k)
    for side in (-1, 1):
        sh = k['shL'] if side < 0 else k['shR']
        el = (k['cx'] + side*19, k['bcy'] - 8)
        fi = (k['cx'] + side*19, k['bcy'] - 18)
        limb(P, *sh, *el, 2.7, paw=False)
        P.add(ell(k['cx'] + side*15.5, k['bcy'] - 10, 3.6, 3), BODY)
        limb(P, *el, *fi, 2.5)
    P.later(lambda: (headband(P, k), face(P, k['cx'], k['hcy']+1, 'brow', 'grin', cheeks=True),
                     drop(P, 9, 30), drop(P, 54, 26), spark(P, 6, 12, SILVER), spark(P, 57, 9, SILVER)))
    return P.finish(60)

def s9():
    P = Pic(0.0); k = skel(lift=6)
    ear(P, *k['eL'], -22, 16, 3.8); ear(P, *k['eR'], 22, 16, 3.8)
    for side in (-1, 1):
        hip = k['hipL'] if side < 0 else k['hipR']
        limb(P, *hip, k['cx'] + side*17, k['bcy'] + 15, 2.8, col=BODY, paw=False)
        P.add(ell(k['cx'] + side*18, k['bcy'] + 16.5, 4.2, 2.4), BELLY)
    body(P, k, feet=False); head(P, k)
    for side in (-1, 1):
        sh = k['shL'] if side < 0 else k['shR']
        limb(P, *sh, k['cx'] + side*22, k['hcy'] - 8, 2.5)
    def lines():
        for (x, y) in ((5, 30), (5, 34), (56, 30), (56, 34)):
            for i in range(3): P.put(x+i, y, SILVER, True)
        for x in range(22, 43, 3): P.put(x, 62, shade(SILVER, .7), True)
    P.later(lambda: (headband(P, k), face(P, k['cx'], k['hcy']+1, 'happy', 'grin', cheeks=True), lines(),
                     spark(P, 8, 10, SILVER), spark(P, 56, 6, SILVER, 1)))
    return P.finish(None)

def s10():
    P = Pic(0.0); k = skel(ground=50, s=0.84)
    ear(P, *k['eL'], -4, 16*0.84, 3.4); ear(P, *k['eR'], 4, 16*0.84, 3.4)
    body(P, k); head(P, k)
    for side in (-1, 1):
        sh = k['shL'] if side < 0 else k['shR']
        limb(P, *sh, k['cx'] + side*17, k['hcy'] - 9, 2.2)
    P.add(rect(15, 50, 48, 63), GOLD)
    def extra():
        # "1" on the podium
        for y in range(53, 61): P.put(31, y, '#7a5a12', True); P.put(32, y, '#7a5a12', True)
        P.put(30, 54, '#7a5a12', True); P.put(29, 55, '#7a5a12', True)
        for x in range(29, 35): P.put(x, 60, '#7a5a12', True)
        # medal
        mx, my = int(k['cx']), int(k['bcy'] - 1)
        for (dx, dy) in ((-2,-4),(2,-4),(-1,-3),(1,-3)): P.put(mx+dx, my+dy, INNER, True)
        for dx in range(-2, 3):
            for dy in range(-1, 3):
                if abs(dx) + abs(dy - 0.5) <= 3: P.put(mx+dx, my+dy, GOLD, True)
        P.put(mx-1, my, GOLD_HI, True); P.put(mx, my, GOLD_HI, True)
        face(P, k['cx'], k['hcy'], 'star', 'grin', cheeks=True, s=0.84)
        for (x, y, r) in ((6, 10, 2), (57, 14, 2), (10, 34, 1), (54, 36, 1), (50, 4, 1)): spark(P, x, y, GOLD, r)
    P.later(extra)
    px = P.finish(None)
    aura = dilate(P.solid - rect(15, 50, 48, 63), 3) - dilate(P.solid, 2)
    for (x, y) in aura:
        if 0 <= x < W and 0 <= y < 50 and (x, y) not in px:
            px[(x, y)] = GOLD if (x // 2 + y // 2) % 3 else GOLD_HI
    return px

STATES = [(1,'letargo',s1),(2,'assonnato',s2),(3,'pigro',s3),(4,'risveglio',s4),(5,'sveglio',s5),
          (6,'attivo',s6),(7,'carico',s7),(8,'in_forma',s8),(9,'atletico',s9),(10,'leggenda',s10)]

def to_svg(px):
    rows = {}
    for (x, y), c in px.items():
        if 0 <= x < W and 0 <= y < H: rows.setdefault(y, {})[x] = c
    out = []
    for y in sorted(rows):
        xs = sorted(rows[y]); i = 0
        while i < len(xs):
            x0 = xs[i]; c = rows[y][x0]; j = i
            while j + 1 < len(xs) and xs[j+1] == xs[j] + 1 and rows[y][xs[j+1]] == c: j += 1
            out.append(f'<rect x="{x0}" y="{y}" width="{xs[j]-x0+1}" height="1" fill="{c}"/>'); i = j + 1
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" shape-rendering="crispEdges">' + ''.join(out) + '</svg>'

if __name__ == '__main__':
    os.makedirs('out2', exist_ok=True)
    Z = 5
    sheet = Image.new('RGB', (W*Z*5, H*Z*2), (10, 10, 12))
    for i, (n, key, fn) in enumerate(STATES):
        px = fn()
        open(f'out2/{n:02d}_{key}.svg', 'w').write(to_svg(px))
        im = Image.new('RGB', (W, H), (10, 10, 12))
        for (x, y), c in px.items():
            if 0 <= x < W and 0 <= y < H: im.putpixel((x, y), hex2rgb(c))
        sheet.paste(im.resize((W*Z, H*Z), Image.NEAREST), ((i % 5)*W*Z, (i // 5)*H*Z))
    sheet.save('out2/sheet.png')
    px = s8()
    sil = {p: ('#2c2c34' if c != '#26232e' else c) for p, c in px.items()}
    open('out2/sil_08.svg', 'w').write(to_svg(sil))
