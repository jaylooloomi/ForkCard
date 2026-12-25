"""Builds what stands around the card on the website. Run it again only when a theme, a material or a title changes.

  python scripts/prepare-site-assets.py rooms   <wide dir>
      wide/<theme>.png  the panorama on the back, about 1434 x 332
  python scripts/prepare-site-assets.py prints  <tall dir>
      tall/<theme>.png  the ink on the front, on a clear ground, 420 x 564
      (both come from the shipping scenes: node scripts/qa/plates.mjs <out> [wide|tall]; a theme whose
      picture is not in the folder keeps what it has, so a new one can be done alone)
  python scripts/prepare-site-assets.py fonts   <fontsource dir>
      the unpacked npm packages @fontsource/{marcellus,cactus-classical-serif,shippori-mincho,gowun-batang}
  python scripts/prepare-site-assets.py grain
      the film grain over the rooms, one small tile that repeats without a seam

Needs numpy, opencv-python, pillow, fonttools and brotli. Output: src/assets/site/ and src/site-fonts.css"""
import glob, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'src', 'assets', 'site')
CATALOG = open(os.path.join(ROOT, 'src', 'assets', 'catalog.ts'), encoding='utf-8').read()


def ids(axis):
    found = re.findall(r'id:"([^"]+)"', CATALOG.split(f'export const {axis}:')[1].split(']\n')[0])
    assert len(found) == (62 if axis == 'themes' else 60), (axis, len(found))
    return found


def write(path, text):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def optics():
    import cv2
    import numpy as np
    lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
    enc = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 0, None) ** (1 / 2.4) - .055)
    def disc(r, rim=.35):  # an aperture: a disc with the slightly brighter rim that real lenses leave
        n = int(r) + 2
        y, x = np.mgrid[-n:n + 1, -n:n + 1]
        d = np.hypot(x, y)
        k = np.clip(r - d + .5, 0, 1) * (1 + rim * np.clip((d - r * .72) / (r * .28), 0, 1))
        return (k / k.sum()).astype(np.float32)

    lens = lambda im, r: np.dstack([cv2.filter2D(im[..., i], -1, disc(r), borderType=cv2.BORDER_REFLECT) for i in range(im.shape[2])])
    return np, cv2, lin, enc, lens


def report(folder):
    sizes = [os.path.getsize(p) for p in glob.glob(f'{OUT}/{folder}/*.webp')]
    print(folder, len(sizes), 'files', sum(sizes) // 1024, 'KB, largest', max(sizes) // 1024, 'KB')


def prints(tall):
    """The picture on the front, sharp and out of focus: it is there before the card under it is finished."""
    from PIL import Image
    np, cv2, lin, enc, lens = optics()
    os.makedirs(os.path.join(OUT, 'prints'), exist_ok=True)
    for i in ids('themes'):
        if not os.path.exists(f'{tall}/{i}.png'):
            assert os.path.exists(f'{OUT}/prints/{i}.webp'), i
            continue
        f = cv2.imread(f'{tall}/{i}.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
        a = f[..., 3:]
        s = lin(f[..., :3]) * a
        glow = s * (1 + 5 * np.clip((s.max(2, keepdims=True) - .5) / .5, 0, 1) ** 2)
        soft = np.clip(lens(np.dstack([glow, a]).astype(np.float32), 17), 0, None)
        soft[..., :3] /= np.maximum(1, soft[..., :3].max(2, keepdims=True) ** .6) * np.maximum(soft[..., 3:], 1e-3)
        soft = np.dstack([enc(np.clip(soft[..., :3], 0, 1)), soft[..., 3:].clip(0, 1)])
        for name, picture, quality in ((i, f, 60), (i + '-soft', cv2.resize(soft, (140, 188), interpolation=cv2.INTER_AREA), 55)):
            # The last breath of ink costs much and shows as rings, so it ends a little earlier here and in fine steps.
            picture = np.dstack([picture[..., :3], np.clip((picture[..., 3:] - .04) / .96, 0, 1)])
            rgba = (picture * 255).round().astype(np.uint8)[..., [2, 1, 0, 3]]
            Image.fromarray(rgba, 'RGBA').save(f'{OUT}/prints/{name}.webp', quality=quality, alpha_quality=75, method=6)
    report('prints')


def rooms(wide):
    """Every theme lights the page with its own world, seen through a lens that is focused on the card."""
    np, cv2, lin, enc, lens = optics()
    W, H = 960, 600
    LUM = np.array([.2126, .7152, .0722])
    # Hand-picked: where to stand in the scene (0 left .. 1 right), exposure in stops, colour of the
    # light and of the cast in OKLCH degrees. Everything that is not listed is measured.
    HAND = {
        'red-core': dict(hue=18, cast=8, tint=.64, ev=-.62),
        'dust-rover': dict(hue=72, cast=52, tint=.38),
        'coffee': dict(x=.86), 'ocean': dict(x=.32, hue=205, cast=236, tint=1.5), 'cyberpunk': dict(x=.42, hue=190), 'astronomy': dict(x=.95), 'florist': dict(x=.12, cast=150, hue=95),
        'travel': dict(x=.645, cast=352, hue=62, tint=.95), 'japanese-zen': dict(x=.62, hue=70), 'ai-robots': dict(x=.1), 'law': dict(x=.1, cast=262, hue=75), 'accounting': dict(cast=150),
        'industrial-pc': dict(cast=245), 'illustration': dict(cast=45, x=.2), 'insurance': dict(cast=240), 'climbing': dict(cast=305), 'photography': dict(ev=-.5, hue=40),
        'dentistry': dict(x=.75, cast=195), 'origami': dict(x=.95), 'game-development': dict(x=.9), 'software': dict(hue=235), 'music': dict(hue=330),
    }

    def oklch(rgb):
        m1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
        m2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
        lab = np.cbrt(np.clip(rgb @ m1.T, 0, None)) @ m2.T
        return lab[..., 0], np.hypot(lab[..., 1], lab[..., 2]), np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360

    def from_oklch(L, C, h):
        a, b = C * np.cos(np.radians(h)), C * np.sin(np.radians(h))
        l, m, s = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.2914855480 * b) ** 3
        return np.array([4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s])

    def hexof(L, C, h):
        while True:
            c = from_oklch(L, C, h)
            if c.min() >= -1e-3 and c.max() <= 1.001 or C < .002:
                break
            C -= .004
        return '#' + ''.join('%02x' % int(round(float(v) * 255)) for v in np.clip(enc(np.clip(c, 0, 1)), 0, 1))

    # Text stands on the left, at the top and along the bottom. Light there never passes CAP: white on .155 is 5.1:1.
    yy, xx = np.mgrid[0:H, 0:W] / np.array([H, W]).reshape(2, 1, 1)
    smooth = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
    free = smooth(.27, .46, xx) * smooth(.10, .24, yy) * (1 - smooth(.60, .76, yy))
    CAP = .155 + (.40 - .155) * free
    os.makedirs(os.path.join(OUT, 'rooms'), exist_ok=True)
    with open(f'{OUT}/rooms.json', encoding='utf-8') as f:
        before = json.load(f)
    colours, worst = {}, []
    for i in ids('themes'):
        h = HAND.get(i, {})
        if not os.path.exists(f'{wide}/{i}.png'):
            colours[i] = before[i]
            continue
        im = lin(cv2.imread(f'{wide}/{i}.png')[..., ::-1].astype(np.float32) / 255).astype(np.float32)
        im = im[int(im.shape[0] * .055):int(im.shape[0] * .975)]                       # the bevel shadow of the window
        sh, sw = im.shape[:2]
        cw = int(sh * W / H)
        x0 = int((sw - cw) * h.get('x', .5))
        c = cv2.resize(im[:, x0:x0 + cw], (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
        key = float(np.clip((np.log2((im @ LUM).mean() + 1e-4) + 5.2) / 4, 0, 1))       # 0 = night scene, 1 = white clinic
        m = c.max(2, keepdims=True)
        hdr = c * (1 + 7 * smooth(.55, 1, m) * (1 - .55 * key))                         # lamps and windows get their energy back
        L, C, hu = oklch(im[::2, ::2])
        dom = h.get('cast', float(np.degrees(np.angle((C ** 1.1 * np.exp(1j * np.radians(hu))).sum())) % 360))
        cast = np.clip(from_oklch(.8, .075, dom), .02, None)
        cast /= cast @ LUM
        hdr = hdr * (1 + (cast - 1) * max(.55 * key, h.get('tint', 0)))                 # bright rooms get evening light, so white walls turn coloured, not grey
        b = lens(hdr.astype(np.float32), W * .0175)
        b += (lens(hdr.astype(np.float32), W * .025) - b) * (1 - free)[..., None] * .8  # further out of focus where text stands
        Y = b @ LUM
        b = b * ((Y / np.percentile(Y, 72)).clip(.02, 8) ** (.55 * key))[..., None]
        Y = b @ LUM
        b = b * ((.050 + .090 * key) * 2 ** h.get('ev', 0) / np.percentile(Y, 72))
        Y = b @ LUM
        b = b * (CAP * (1 - np.exp(-Y / CAP)) / np.maximum(Y, 1e-6))[..., None]
        g = (b @ LUM)[..., None]
        b = g + (b - g) * (1.14 + .26 * key)
        path = f'{OUT}/rooms/{i}.webp'
        cv2.imwrite(path, (enc(np.clip(b, 0, 1)).clip(0, 1) * 255).round().astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88])
        w = np.where(L > np.percentile(L, 82), C ** 1.2, 0)
        hue = h.get('hue', float(np.degrees(np.angle((w * np.exp(1j * np.radians(hu))).sum())) % 360))
        cm = float(np.clip((w * C).sum() / max(w.sum(), 1e-6) * 1.1, .03, .095))
        ink = hexof(.975, .010, hue)
        colours[i] = dict(lamp=hexof(.885, cm, hue), ink=ink, shade=hexof(.195, .034, dom))
        back = lin(cv2.imread(path)[..., ::-1] / 255.) @ LUM
        t = lin(np.array([int(ink[k:k + 2], 16) for k in (1, 3, 5)]) / 255.) @ LUM + .05
        worst.append((round(float(t / (back[free < .02].max() + .05)), 2), i))
    write(f'{OUT}/rooms.json', '{\n' + ',\n'.join(f' {json.dumps(k)}:{json.dumps(v, separators=(",", ":"))}' for k, v in colours.items()) + '\n}\n')
    # The lightness of a stock decides how much lamp stands behind the card; its shade is the side of the slab.
    atlas = cv2.imread(f'{ROOT}/src/assets/swatches/materials.webp')[..., ::-1].astype(np.float32) / 255
    stocks = {}
    for n, i in enumerate(ids('materials')):
        t = lin(atlas[(n // 10) * 168:(n // 10) * 168 + 168, (n % 10) * 216:(n % 10) * 216 + 216].reshape(-1, 3))
        L, C, hu = oklch(np.median(t, 0))
        stocks[i] = dict(light=round(float((t @ LUM).mean()), 3), edge=hexof(float(np.clip(L * .72, .22, .72)), float(C) * .9, float(hu)))
    write(f'{OUT}/stocks.json', '{\n' + ',\n'.join(f' {json.dumps(k)}:{json.dumps(v, separators=(",", ":"))}' for k, v in stocks.items()) + '\n}\n')
    worst.sort()
    print('lowest contrast of page text on its backdrop:', worst[:4])
    assert worst[0][0] >= 4.5
    report('rooms')


def fonts(src):
    """Titles are set in one display face per script, cut down to the characters the titles use."""
    from fontTools import subset
    from fontTools.merge import Merger
    from fontTools.ttLib import TTFont
    book = {l: json.load(open(f'{ROOT}/src/locales/works/{l}.json', encoding='utf-8')) for l in ('zh-TW', 'en', 'ja', 'ko', 'de', 'fr', 'es', 'pt')}
    copy = open(f'{ROOT}/src/site-copy.ts', encoding='utf-8').read()
    ui = {l: m.group(1) for l in book for m in [re.search(r"^ '?" + l + r"'?:\{(.*)\}", copy, re.M)] if m}
    assert len(ui) == 8, sorted(ui)
    # The names of the print finishes are titles too, on the customise page.
    finishes = open(f'{ROOT}/src/text-finish.ts', encoding='utf-8').read()
    for l in ui:
        ui[l] += ''.join(re.search(r"^ '?" + l + r"'?:\[(.*)\]", finishes, re.M).group(1))
    profile = json.load(open(f'{ROOT}/profile.json', encoding='utf-8'))
    names = {l: (profile.get('localized', {}).get(l, {}) or {}).get('name', '') for l in book}
    names['en'] += profile.get('name', '')
    wide = lambda text: {ord(c) for c in text if ord(c) > 0x2e00}
    titles = lambda l, *axes: ''.join(v[0] for a in axes for v in book[l][a].values())
    # Headings of the save, showcase and customise pages use the same face, so their words count too.
    # So are the names of the languages and the samples of print, each in the face of its own language.
    own = {'zh-TW': '方寸繁體中文', 'ja': '方寸日本語', 'ko': '한국어명함'}
    first = wide(titles('zh-TW', 'themes') + ui['zh-TW'] + names['zh-TW'] + own['zh-TW'])
    first_ja = wide(titles('ja', 'themes') + ui['ja'] + names['ja'] + own['ja'])
    sets = {
        'zh': first, 'zh-more': wide(titles('zh-TW', 'materials', 'effects')) - first,
        'ja': first_ja, 'ja-more': wide(titles('ja', 'materials', 'effects')) - first_ja,
        'ko': wide(titles('ko', 'materials', 'themes', 'effects') + ui['ko'] + names['ko'] + own['ko']),
    }
    latin = {ord(c) for l in ('en', 'de', 'fr', 'es', 'pt') for c in titles(l, 'materials', 'themes', 'effects') + ui[l] + names[l]} | set(range(0x20, 0x7f)) | {ord(c) for c in '’‘“”«»–—…·×&¡¿'}
    latin = {c for c in latin if c < 0x2e00}
    os.makedirs(f'{OUT}/fonts', exist_ok=True)

    def build(name, package, weight, need, layout):
        folder, parts, left = f'{src}/{package}', [], set(need)
        css = open(f'{folder}/{weight}.css' if os.path.exists(f'{folder}/{weight}.css') else f'{folder}/index.css', encoding='utf-8').read()
        for file, ranges in re.findall(r"url\(\./files/([^)]+\.woff2)\).*?unicode-range: ([^;]+);", css, re.S):
            have = set()
            for u in ranges.split(','):
                a, *b = u.strip()[2:].split('-')
                have |= set(range(int(a, 16), int(b[0] if b else a, 16) + 1))
            if not left & have:
                continue
            f = TTFont(f'{folder}/files/{file}')
            # The ranges promise more than some files hold (œ is in one file and in the range of two).
            glyphs = left & have & set(f.getBestCmap())
            if not glyphs:
                continue
            s = subset.Subsetter(subset.Options(layout_features=layout, notdef_outline=True, hinting=False))
            s.populate(unicodes=glyphs)
            s.subset(f)
            f.flavor = None
            part = f'{OUT}/fonts/part-{len(parts)}.ttf'
            f.save(part)
            parts.append(part)
            left -= glyphs
        assert not left, name + ' lacks ' + ''.join(map(chr, sorted(left)))
        merged = Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
        merged.flavor = 'woff2'
        merged.save(f'{OUT}/fonts/{name}.woff2')
        for part in parts:
            os.remove(part)
        print(name, len(need), 'characters', os.path.getsize(f'{OUT}/fonts/{name}.woff2') // 1024, 'KB')

    build('title-latin', 'marcellus', '400', latin, ['kern', 'liga'])
    for name, package, weight in (('zh', 'cactus-classical-serif', '400'), ('zh-more', 'cactus-classical-serif', '400'), ('ja', 'shippori-mincho', '500'), ('ja-more', 'shippori-mincho', '500'), ('ko', 'gowun-batang', '400')):
        build(f'title-{name}', package, weight, sets[name], ['vert', 'vrt2'])
    spans = lambda s: ','.join('U+%X' % c for c in sorted(s))
    face = "@font-face{font-family:'%s';src:url('./assets/site/fonts/%s.woff2') format('woff2');font-weight:400;font-display:swap%s}\n"
    write(f'{ROOT}/src/site-fonts.css', '/* Generated by scripts/prepare-site-assets.py: local OFL subsets, no font service. */\n'
          + face % ('Title Latin', 'title-latin', '')
          + face % ('Title Han', 'title-zh', ';unicode-range:' + spans(sets['zh'])) + face % ('Title Han', 'title-zh-more', ';unicode-range:' + spans(sets['zh-more']))
          + face % ('Title Kana', 'title-ja', ';unicode-range:' + spans(sets['ja'])) + face % ('Title Kana', 'title-ja-more', ';unicode-range:' + spans(sets['ja-more'])) + face % ('Title Hangul', 'title-ko', ''))


def grain():
    """Black and white specks of two strengths each: four colours are all this needs, so 160 x 160 take 6 KB."""
    import struct, zlib
    import numpy as np
    n = 160
    noise = np.random.default_rng(7).normal(size=(n, n))
    for axis in (0, 1):  # a grain is a little wider than a pixel; rolling keeps the edges seamless
        noise = noise + .11 * (np.roll(noise, 1, axis) + np.roll(noise, -1, axis))
    noise = (noise - noise.mean()) / noise.std()
    # The best four steps for noise, a touch strong because fine screens stretch the tile and soften it.
    tone = (noise > -.98).astype(np.uint8) + (noise > 0) + (noise > .98)
    alpha = [round(5.4 * a) for a in (1.51, .47, .47, 1.51)]
    rows = b''.join(b'\0' + bytes(row[0::4] << 6 | row[1::4] << 4 | row[2::4] << 2 | row[3::4]) for row in tone)
    chunk = lambda name, data: struct.pack('>I', len(data)) + name + data + struct.pack('>I', zlib.crc32(name + data))
    with open(f'{OUT}/grain.png', 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 2, 3, 0, 0, 0)) + chunk(b'PLTE', bytes([0] * 6 + [255] * 6))
                + chunk(b'tRNS', bytes(alpha)) + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b''))
    print('grain', os.path.getsize(f'{OUT}/grain.png'), 'bytes')


if __name__ == '__main__':
    {'rooms': rooms, 'prints': prints, 'fonts': fonts, 'grain': grain}[sys.argv[1]](*sys.argv[2:])
