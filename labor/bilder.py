"""Testlabor: macht aus sauberen Seiten Bilder, wie sie ein Handy liefert.
Aufruf: python3 -I bilder.py <ordner mit png> <zielordner>"""
import sys, os, random
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageFilter, ImageChops, ImageEnhance

def coeffs(dst, src):
    """Perspektive: acht Unbekannte aus vier Punktpaaren (Gauß)."""
    a = []
    for (x, y), (u, v) in zip(dst, src):
        a.append([x, y, 1, 0, 0, 0, -u * x, -u * y, u]); a.append([0, 0, 0, x, y, 1, -v * x, -v * y, v])
    for i in range(8):
        p = max(range(i, 8), key=lambda r: abs(a[r][i])); a[i], a[p] = a[p], a[i]
        a[i] = [z / a[i][i] for z in a[i]]
        for r in range(8):
            if r != i: a[r] = [z - a[r][i] * w for z, w in zip(a[r], a[i])]
    return [r[8] for r in a]

def photo(im, seed, skew, light, blur, noise, out=(2268, 3024), warm=0):
    """Blatt auf einem Tisch, schräg von oben, mit Schatten."""
    rnd = random.Random(seed); w, h = im.size; W, H = out; m = .05
    j = lambda s: rnd.uniform(-s, s)
    k = min(W * (1 - 2 * m) / w, H * (1 - 2 * m) / h); pw, ph = w * k, h * k; x0, y0 = (W - pw) / 2, (H - ph) / 2
    q = [(x0 + skew * W * .5 + j(20), y0 + j(30)), (x0 + pw - skew * W * .5 + j(20), y0 + skew * H * .25 + j(30)), (x0 + pw + j(20), y0 + ph + j(30)), (x0 + j(20), y0 + ph - skew * H * .1 + j(30))]
    c = coeffs(q, [(0, 0), (w, 0), (w, h), (0, h)])
    desk = Image.new('RGB', out, (92, 74, 58)); page = im.transform(out, Image.PERSPECTIVE, c, Image.BICUBIC)
    mask = Image.new('L', im.size, 255).transform(out, Image.PERSPECTIVE, c, Image.BICUBIC); desk.paste(page, (0, 0), mask)
    sh = Image.linear_gradient('L').resize(out).rotate(90 * (seed % 4), expand=False).point(lambda v: int(255 * (light + (1 - light) * v / 255)))
    r = ImageChops.multiply(desk, Image.merge('RGB', (sh, sh, sh)))
    if warm: r = Image.merge('RGB', [b.point(lambda v, f=f: int(v * f)) for b, f in zip(r.split(), (1, .93, .78))])
    if blur: r = r.filter(ImageFilter.GaussianBlur(blur))
    if noise:
        n = Image.effect_noise(out, noise).convert('L'); r = Image.blend(r, Image.merge('RGB', (n, n, n)), .06)
    return r

def make(args):
    src, dst, n, name = args; im = Image.open(os.path.join(src, name + '.png')).convert('RGB'); w, h = im.size
    res = lambda W: im.resize((W, round(h * W / w)), Image.LANCZOS)
    def save(k, i, q): i.save(os.path.join(dst, f'{name}.{k}.jpg'), quality=q)
    save('1klar', res(1240), 90)
    save('2klein', res(800), 72)
    save('3foto', photo(im, n, .05, .72, .7, 30), 82)
    save('4schlecht', photo(im, n + 7, .11, .42, 1.3, 60, warm=1), 70)
    scr = Image.new('RGB', (1170, 2532), (28, 28, 30)); p = res(1170); scr.paste(p.crop((0, 0, 1170, min(p.height, 1900))), (0, 300)); save('5screenshot', scr, 88)
    save('6quer', photo(im, n + 3, .04, .7, .7, 30).rotate(90, expand=True), 82)

if __name__ == '__main__':
    src, dst = sys.argv[1:3]; l = sorted(f[:-4] for f in os.listdir(src) if f.endswith('.png'))
    with ProcessPoolExecutor(4) as ex: list(ex.map(make, [(src, dst, i, n) for i, n in enumerate(l)]))
    print(len(os.listdir(dst)), 'Bilder')
