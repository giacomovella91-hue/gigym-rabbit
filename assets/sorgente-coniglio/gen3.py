import math, os
from PIL import Image
from gen2 import *
import gen2

def foot(P, x, y, s=1.0):
    P.add(ell(x, y, 5*s, 2.4*s), BELLY)

def n_cuscino():
    P = Pic(0.55); k = skel(sq=0.1)
    ear(P, *k['eL'], -72, 15, 3.6); ear(P, *k['eR'], 72, 15, 3.6)
    body(P, k); head(P, k)
    P.add(ell(32, k['bcy'] - 0.5, 10, 6.5), '#d8d2f2')
    P.add(ell(23, k['bcy'] - 3, 2.6, 2.3), BODY); P.add(ell(41, k['bcy'] - 3, 2.6, 2.3), BODY)
    P.later(lambda: (face(P, 32, k['hcy'] + 1, 'sleep', 'flat'), zed(P, 50, 16, 4, SILVER),
                     [P.put(x, int(k['bcy']) - 1, shade('#d8d2f2', .8)) for x in range(28, 37, 2)]))
    return P.finish(60)

def n_carota():
    P = Pic(0.38); k = skel()
    ear(P, *k['eL'], -62, 15, 3.6); ear(P, *k['eR'], 30, 16, 3.8)
    body(P, k); head(P, k)
    my = k['hcy'] + 5
    P.add(ell(40, my + 4, 9, 2.8, 35), '#ff9a3c')
    P.add(ell(48, my + 11, 1.8, 4, 10), '#57c06a'); P.add(ell(51, my + 10, 1.6, 3.6, 55), '#57c06a')
    limb(P, *k['shR'], 40, my + 6, 2.4)
    P.add(ell(23, k['bcy'] - 1, 2.6, 2.3), BODY)
    P.later(lambda: (face(P, 32, k['hcy'], 'half', 'flat'),
                     [P.put(x, my + 3 + (x - 36) * 0.7, shade('#ff9a3c', .7), True) for x in (38, 41, 44)]))
    return P.finish(60)

def n_tazza():
    P = Pic(0.2); k = skel()
    ear(P, *k['eL'], -24, 16, 3.8); ear(P, *k['eR'], 26, 16, 3.8)
    body(P, k); head(P, k)
    y0 = int(k['bcy'] - 6)
    P.add(rect(27, y0, 36, y0 + 8), '#ece6da')
    ring = ell(38.5, y0 + 4, 3, 3) - ell(38.5, y0 + 4, 1.4, 1.4)
    P.add(ring, '#ece6da', shading=False)
    P.add(ell(25.5, y0 + 4, 2.6, 2.3), BODY); P.add(ell(37.5, y0 + 7, 2.6, 2.3), BODY)
    def steam():
        for i, (x, y) in enumerate(((29, y0 - 2), (30, y0 - 3), (29, y0 - 4), (33, y0 - 2), (34, y0 - 3), (33, y0 - 4))):
            P.put(x, y, SILVER, True)
        for x in range(28, 36): P.put(x, y0 + 1, '#8a5a3a', True)
    P.later(lambda: (face(P, 32, k['hcy'] - 1, 'half', 'smile'), steam()))
    return P.finish(60)

def n_stretch():
    P = Pic(0.06); k = skel()
    ear(P, *k['eL'], 18, 16, 3.8); ear(P, *k['eR'], 36, 16, 3.8)
    body(P, k); head(P, k)
    top = k['hcy'] - k['hry']
    limb(P, *k['shL'], 20, top + 1, 2.5, paw=False)
    limb(P, 20, top + 1, 40, top - 4, 2.4)
    limb(P, *k['shR'], 45, k['bcy'] + 1, 2.4)
    P.later(lambda: face(P, 32, k['hcy'], 'happy', 'smile', cheeks=True))
    return P.finish(60)

def n_camminata():
    P = Pic(0.0); k = skel(lift=0)
    ear(P, *k['eL'], -10, 16, 3.8); ear(P, *k['eR'], 10, 16, 3.8)
    body(P, k); head(P, k)
    bx0, by0 = 41, int(k['bcy']) + 1
    P.add(rect(bx0, by0, bx0 + 15, by0 + 8), '#ff8f7e')
    strap = ell(bx0 + 7.5, by0, 4.5, 4.5) - ell(bx0 + 7.5, by0, 3, 3)
    P.add({p for p in strap if p[1] <= by0}, shade('#ff8f7e', .7), shading=False)
    limb(P, *k['shR'], bx0 + 7, by0 - 4, 2.4)
    limb(P, *k['shL'], 14, k['bcy'] - 16, 2.4)
    def extra():
        for x in range(bx0 + 1, bx0 + 15): P.put(x, by0 + 3, GOLD, True)
        face(P, 32, k['hcy'], 'open', 'smile', cheeks=True)
    P.later(extra)
    return P.finish(60)

def dumbbell_v(P, x, y):
    P.add(rect(x - 1, y - 4, x, y + 4), SILVER, shading=False)
    P.add(rect(x - 3, y - 7, x + 2, y - 4), GOLD); P.add(rect(x - 3, y + 4, x + 2, y + 7), GOLD)

def n_manubri():
    P = Pic(0.0); k = skel()
    ear(P, *k['eL'], -8, 16, 3.8); ear(P, *k['eR'], 8, 16, 3.8)
    body(P, k); head(P, k)
    hy = k['bcy'] - 8
    limb(P, *k['shL'], 10, hy, 2.4); limb(P, *k['shR'], 54, hy, 2.4)
    dumbbell_v(P, 8, int(hy)); dumbbell_v(P, 57, int(hy))
    P.later(lambda: face(P, 32, k['hcy'], 'brow', 'flat', cheeks=True))
    return P.finish(60)

def n_yoga():
    P = Pic(0.0); k = skel(lift=1)
    ear(P, *k['eL'], -6, 16, 3.8); ear(P, *k['eR'], 6, 16, 3.8)
    hip = k['hipR']
    knee = (47, k['bcy'] + 2)
    limb(P, *hip, *knee, 2.8, paw=False)
    limb(P, *knee, 37, k['bcy'] + 5, 2.6, col=BODY, paw=False)
    body(P, k, feet=False)
    foot(P, 30, 58.2)
    P.add(ell(36, k['bcy'] + 5, 3.2, 2.2), BELLY)
    head(P, k)
    top = k['hcy'] - k['hry']
    for side in (-1, 1):
        sh = k['shL'] if side < 0 else k['shR']
        el = (32 + side * 18, k['hcy'] - 2)
        limb(P, *sh, *el, 2.3, paw=False)
        limb(P, *el, 32 + side * 1.5, top - 6, 2.2, paw=(side > 0))
    def mat():
        for x in range(12, 53):
            P.put(x, 60, '#7a66c7', True); P.put(x, 61, shade('#7a66c7', .7), True)
    P.later(lambda: (face(P, 32, k['hcy'], 'sleep', 'smile', cheeks=True), mat()))
    return P.finish(None)

def n_squat():
    P = Pic(0.0); k = skel(lift=-4, sq=0.12)
    ear(P, *k['eL'], -10, 16, 3.8); ear(P, *k['eR'], 10, 16, 3.8)
    for side in (-1, 1):
        hip = (32 + side * 7, k['bcy'] + 3)
        kn = (32 + side * 19, k['bcy'] + 1)
        limb(P, *hip, *kn, 3.0, paw=False)
        limb(P, *kn, 32 + side * 19, 57, 2.8, paw=False)
        foot(P, 32 + side * 19, 58.6, 0.85)
    body(P, k, feet=False); head(P, k)
    limb(P, *k['shL'], 30, k['bcy'] - 5, 2.4, paw=False); limb(P, *k['shR'], 33, k['bcy'] - 5, 2.4)
    P.later(lambda: (headband(P, k), face(P, 32, k['hcy'] + 1, 'brow', 'grit'), drop(P, 52, int(k['hcy']) - 4)))
    return P.finish(60)

def n_corsa():
    P = Pic(0.0); k = skel(lift=3)
    ear(P, *k['eL'], -28, 16, 3.8); ear(P, *k['eR'], -12, 16, 3.8)
    knee = (17, k['bcy'] + 4)
    limb(P, *k['hipL'], *knee, 3.0, paw=False)
    limb(P, *k['hipR'], 39, 57, 2.8, paw=False)
    body(P, k, feet=False)
    foot(P, 40, 58.4, 0.9)
    limb(P, *knee, 18, k['bcy'] + 10, 2.6, paw=False)
    P.add(ell(18, k['bcy'] + 11.5, 3.8, 2.2), BELLY)
    head(P, k)
    limb(P, *k['shL'], 18, k['bcy'] + 2, 2.4); limb(P, *k['shR'], 44, k['bcy'] - 10, 2.4)
    bib = rect(28, int(k['bcy']) - 1, 36, int(k['bcy']) + 5)
    P.add(bib, '#ffffff', shading=False)
    def extra():
        by = int(k['bcy'])
        for x in (30, 31, 32, 33): P.put(x, by + 1, DARK, True)
        for y in range(by + 2, by + 5): P.put(33, y, DARK, True)
        for (x, y) in ((4, 28), (4, 33), (56, 40), (56, 45)):
            for i in range(4): P.put(x + i, y, SILVER, True)
        headband(P, k); face(P, 32, k['hcy'] + 1, 'brow', 'grin', cheeks=True); drop(P, 52, int(k['hcy']) - 6)
    P.later(extra)
    return P.finish(61)

def n_trofeo():
    P = Pic(0.0); k = skel()
    ear(P, *k['eL'], -34, 15, 3.8); ear(P, *k['eR'], 34, 15, 3.8)
    body(P, k); head(P, k)
    top = k['hcy'] - k['hry']
    cy = int(round(top - 9))
    cup = {p for p in ell(32, cy - 1, 7, 6) if p[1] >= cy - 3}
    P.add(cup, GOLD)
    P.add(ell(24.5, cy, 2.2, 2.4) - ell(24.5, cy, 0.9, 1.1), GOLD, shading=False)
    P.add(ell(39.5, cy, 2.2, 2.4) - ell(39.5, cy, 0.9, 1.1), GOLD, shading=False)
    P.add(rect(31, cy + 4, 32, cy + 6), GOLD, shading=False)
    P.add(rect(28, cy + 7, 35, cy + 8), shade(GOLD, .8), shading=False)
    for side in (-1, 1):
        sh = k['shL'] if side < 0 else k['shR']
        el = (32 + side * 18, k['hcy'] + 1)
        limb(P, *sh, *el, 2.4, paw=False)
        limb(P, *el, 32 + side * 8, cy + 5, 2.3)
    def conf():
        for (x, y, c) in ((8, 14, GOLD), (12, 26, INNER), (54, 12, SILVER), (50, 28, GOLD), (6, 40, SILVER), (57, 38, INNER), (16, 6, SILVER), (46, 4, GOLD)):
            P.put(x, y, c, True); P.put(x + 1, y, c, True); P.put(x, y + 1, c, True); P.put(x + 1, y + 1, c, True)
        P.put(30, cy - 2, GOLD_HI, True); P.put(29, cy - 1, GOLD_HI, True)
        face(P, 32, k['hcy'] + 1, 'happy', 'grin', cheeks=True)
    P.later(conf)
    return P.finish(60)

def with_d(fn, d):
    old = Pic.__init__
    def init(s, _d): old(s, d)
    Pic.__init__ = init
    try: return fn()
    finally: Pic.__init__ = old

ALL = [
 (1, 'letargo', 'Letargo', s1, .70), (2, 'assonnato', 'Assonnato', s2, .62),
 (3, 'cuscino', 'Cuscino', n_cuscino, .55), (4, 'pigro', 'Pigro', s3, .46),
 (5, 'spuntino', 'Spuntino', n_carota, .38), (6, 'risveglio', 'Risveglio', s4, .30),
 (7, 'te_caldo', 'Tè caldo', n_tazza, .20), (8, 'borraccia', 'Borraccia', s5, .10),
 (9, 'allungamento', 'Allungamento', n_stretch, .04), (10, 'borsa', 'Borsa pronta', n_camminata, 0),
 (11, 'corda', 'Corda', s6, 0), (12, 'manubri', 'Manubri', n_manubri, 0),
 (13, 'albero', 'Albero', n_yoga, 0), (14, 'bilanciere', 'Bilanciere', s7, 0),
 (15, 'squat', 'Squat', n_squat, 0), (16, 'bicipite', 'Bicipite', s8, 0),
 (17, 'corsa', 'Corsa', n_corsa, 0), (18, 'stella', 'Salto a stella', s9, 0),
 (19, 'trofeo', 'Trofeo', n_trofeo, 0), (20, 'leggenda', 'Leggenda', s10, 0),
]

if __name__ == '__main__':
    os.makedirs('out3', exist_ok=True)
    Z = 4
    sheet = Image.new('RGB', (W*Z*5, H*Z*4), (10, 10, 12))
    for i, (n, key, name, fn, d) in enumerate(ALL):
        px = with_d(fn, d)
        open(f'out3/{n:02d}_{key}.svg', 'w').write(to_svg(px))
        sil = {p: ('#2c2c34' if c != '#26232e' else c) for p, c in px.items()}
        open(f'out3/sil_{n:02d}.svg', 'w').write(to_svg(sil))
        im = Image.new('RGB', (W, H), (10, 10, 12))
        for (x, y), c in px.items():
            if 0 <= x < W and 0 <= y < H: im.putpixel((x, y), hex2rgb(c))
        sheet.paste(im.resize((W*Z, H*Z), Image.NEAREST), ((i % 5)*W*Z, (i // 5)*H*Z))
    sheet.save('out3/sheet.png')
