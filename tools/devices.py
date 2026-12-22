#!/usr/bin/env python3
"""Render homepage device images: a real app capture inside an iPhone Pro
frame (titanium band, black bezel, Dynamic Island, side buttons), on a
transparent background so it sits on any section colour. Shadows are added in
CSS (filter: drop-shadow) so they suit each background.

    python3 tools/devices.py

Needs Pillow; the ClimbLog app repo's screenshot venv has it:
  ~/ClimbLogApp/store-screenshots/tools/.venv/bin/python tools/devices.py

Sources are 1206x2622 iPhone captures (402x874pt at 3x) from the @climblog
demo account, in ~/ClimbLogApp/store-screenshots/work/raw/. Output:
assets/img/devices/{name}-{480,960}.webp (frame width in px).
Never use captures that show airline logos (owner decision: names only).
"""
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.expanduser('~/ClimbLogApp/store-screenshots/work/raw')
OUT = os.path.join(ROOT, 'assets/img/devices')
WIDTHS = (480, 960)

SHOTS = {
    'globe': 'ios-01-map.png',
    'stats': 'ios-02-stats.png',
    'flights': 'ios-03-flights.png',
    'detail': 'ios-04-flight-detail.png',
    'passport-light': 'ios-05-passport.png',
    'passport-dark': 'ios-05-passport-dark.png',
    'friend-profile': 'ios-07-friends.png',
    'feed': 'ios-08-friend-feed.png',
    'lock': 'ios-09-notifications.png',
}

K = 3                      # px per pt in the captures
BEZEL = round(5.5 * K)     # black glass border around the display
BAND = round(3.6 * K)      # titanium frame
BTN = round(1.6 * K)       # how far buttons stand proud of the band
PAD = BTN + 2
SCREEN_RADIUS_PT = 55      # iPhone Pro display corner radius


def rounded(draw, box, r, fill):
    draw.rounded_rectangle(box, radius=r, fill=fill)


def titanium(size, radius):
    """Brushed dark titanium: a soft vertical sheen plus a lighter rim."""
    w, h = size
    grad = Image.new('RGB', (1, h))
    stops = [(0.0, (112, 116, 126)), (0.18, (74, 77, 86)), (0.5, (52, 54, 62)),
             (0.82, (70, 73, 82)), (1.0, (104, 108, 118))]
    for y in range(h):
        t = y / (h - 1)
        for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
            if t0 <= t <= t1:
                f = (t - t0) / (t1 - t0)
                grad.putpixel((0, y), tuple(int(c0[i] + (c1[i] - c0[i]) * f) for i in range(3)))
                break
    grad = grad.resize((w, h))
    mask = Image.new('L', size, 0)
    rounded(ImageDraw.Draw(mask), (0, 0, w - 1, h - 1), radius, 255)
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    out.paste(grad, (0, 0), mask)
    # bright hairline just inside the outer edge, dark hairline at the glass
    d = ImageDraw.Draw(out)
    d.rounded_rectangle((1, 1, w - 2, h - 2), radius=radius - 1, outline=(150, 154, 164, 255), width=2)
    return out


def render(src):
    shot = Image.open(src).convert('RGB')
    sw, sh = shot.size
    sr = SCREEN_RADIUS_PT * K
    body_w, body_h = sw + 2 * (BEZEL + BAND), sh + 2 * (BEZEL + BAND)
    body_r = sr + BEZEL + BAND
    W, H = body_w + 2 * PAD, body_h + 2 * PAD
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # side buttons first, so the band overlaps their inner ends
    btn_col = (78, 81, 90, 255)
    def left(y0, y1):
        rounded(d, (PAD - BTN, PAD + y0 * K, PAD + BAND, PAD + y1 * K), BTN, btn_col)
    def right(y0, y1):
        rounded(d, (PAD + body_w - BAND, PAD + y0 * K, PAD + body_w + BTN, PAD + y1 * K), BTN, btn_col)
    left(120, 152)    # action button
    left(186, 246)    # volume up
    left(262, 322)    # volume down
    right(208, 308)   # side button
    right(468, 528)   # camera control

    img.alpha_composite(titanium((body_w, body_h), body_r), (PAD, PAD))
    # black bezel
    rounded(d, (PAD + BAND, PAD + BAND, PAD + body_w - BAND - 1, PAD + body_h - BAND - 1),
            sr + BEZEL, (6, 6, 8, 255))
    # display
    m = Image.new('L', (sw, sh), 0)
    rounded(ImageDraw.Draw(m), (0, 0, sw - 1, sh - 1), sr, 255)
    ox, oy = PAD + BAND + BEZEL, PAD + BAND + BEZEL
    img.paste(shot, (ox, oy), m)
    # Dynamic Island (simctl captures omit it): 126 x 37pt, 11pt from the top
    iw, ih = 126 * K, 37 * K
    ix = ox + (sw - iw) // 2
    rounded(d, (ix, oy + 11 * K, ix + iw, oy + 11 * K + ih), ih // 2, (0, 0, 0, 255))
    # faint glass reflection along the top-left of the display
    gloss = Image.new('L', (W, H), 0)
    ImageDraw.Draw(gloss).polygon([(ox, oy), (ox + sw * 0.55, oy), (ox, oy + sh * 0.28)], fill=14)
    gloss = Image.composite(gloss, Image.new('L', (W, H), 0), _screen_mask(W, H, ox, oy, sw, sh, sr))
    img = Image.composite(Image.new('RGBA', (W, H), (255, 255, 255, 255)), img,
                          gloss.filter(ImageFilter.GaussianBlur(40)))
    return img


def _screen_mask(W, H, ox, oy, sw, sh, sr):
    m = Image.new('L', (W, H), 0)
    rounded(ImageDraw.Draw(m), (ox, oy, ox + sw - 1, oy + sh - 1), sr, 255)
    return m


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, file in SHOTS.items():
        dev = render(os.path.join(RAW, file))
        for w in WIDTHS:
            h = round(dev.height * w / dev.width)
            path = os.path.join(OUT, f'{name}-{w}.webp')
            dev.resize((w, h), Image.LANCZOS).save(path, 'WEBP', quality=86, method=6)
            print(f'{path}  {w}x{h}  {os.path.getsize(path) // 1024} KB')


if __name__ == '__main__':
    main()
