#!/usr/bin/env python3
"""Generate assets/img/og.png (1200x630), the social card for every page and
for /u/{username} invites. Real app capture in a phone frame on the right.

    python3 tools/og.py <screen.png> [inter.ttf]

Needs Pillow. The ClimbLog app repo's store-screenshot venv has it:
  ~/ClimbLogApp/store-screenshots/tools/.venv/bin/python tools/og.py \
    ~/ClimbLogApp/store-screenshots/work/raw/ios-01-map.png
Inter (variable) is looked up in common places if not given.
Colours mirror tokens.css: passport indigo background, brand blue accent.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1200, 630
INDIGO_A, INDIGO_B, INDIGO_C = (17, 12, 82), (28, 20, 114), (14, 8, 64)
BRAND = (79, 142, 247)

def find_inter(arg):
    for p in [arg, os.path.expanduser('~/Library/Fonts/Inter.ttf'), '/Library/Fonts/Inter.ttf',
              '/Applications/1Password for Safari.app/Contents/Resources/Inter.ttf']:
        if p and os.path.exists(p): return p
    sys.exit('Inter.ttf not found; pass its path as the second argument')

def font(path, size, weight):
    f = ImageFont.truetype(path, size)
    try: f.set_variation_by_name(weight)
    except Exception: pass
    return f

def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def main():
    screen = Image.open(sys.argv[1]).convert('RGB')
    inter = find_inter(sys.argv[2] if len(sys.argv) > 2 else None)

    bg = Image.new('RGB', (W, H)); px = bg.load()
    for y in range(H):
        for x in range(W):
            t = (x / W) * 0.6 + (y / H) * 0.4
            px[x, y] = lerp(INDIGO_A, INDIGO_B, t / 0.55) if t < 0.55 else lerp(INDIGO_B, INDIGO_C, (t - 0.55) / 0.45)
    glow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(glow).ellipse((700, -40, 1180, 560), fill=110)
    glow = glow.filter(ImageFilter.GaussianBlur(90))
    bg = Image.composite(Image.new('RGB', (W, H), BRAND), bg, glow)

    # Phone: screen scaled to 300px wide, frame + rounded corners, bleeding off the bottom.
    sw = 300; sh = int(screen.height * sw / screen.width)
    scr = screen.resize((sw, sh), Image.LANCZOS)
    bezel = 12; fw, fh = sw + bezel * 2, sh + bezel * 2
    px0, py0 = 820, 70
    shadow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((px0 + 10, py0 + 24, px0 + fw + 10, py0 + fh + 24), 56, fill=150)
    bg.paste((5, 3, 30), mask=shadow.filter(ImageFilter.GaussianBlur(28)))
    frame = Image.new('RGBA', (fw, fh), (0, 0, 0, 0))
    ImageDraw.Draw(frame).rounded_rectangle((0, 0, fw - 1, fh - 1), 54, fill=(22, 22, 30, 255), outline=(70, 70, 92, 255), width=2)
    m = Image.new('L', (sw, sh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, sw - 1, sh - 1), 44, fill=255)
    frame.paste(scr, (bezel, bezel), m)
    bg.paste(frame, (px0, py0), frame)

    d = ImageDraw.Draw(bg)
    icon = Image.open(os.path.join(ROOT, 'assets/img/icon-512.png')).convert('RGBA').resize((60, 60), Image.LANCZOS)
    im = Image.new('L', (60, 60), 0); ImageDraw.Draw(im).rounded_rectangle((0, 0, 59, 59), 14, fill=255)
    bg.paste(icon, (90, 82), im)
    d.text((166, 111), 'ClimbLog', font=font(inter, 32, 'Bold'), fill='white', anchor='lm')

    big = font(inter, 66, 'Extra Bold')
    d.text((88, 250), 'Your flights,', font=big, fill='white', anchor='ls')
    d.text((88, 330), 'logged and shared', font=big, fill=BRAND, anchor='ls')
    d.text((90, 392), 'Every flight on one map, with friends along for the ride.', font=font(inter, 25, 'Regular'), fill=(205, 205, 230), anchor='ls')

    chip = font(inter, 18, 'Semi Bold'); x = 90
    for label in ['FLIGHT LOG', 'ROUTE MAP', 'FRIENDS', 'FLIGHT PASSPORT']:
        tw = d.textlength(label, font=chip)
        d.rounded_rectangle((x, 452, x + tw + 40, 496), 22, fill=(46, 40, 128), outline=(96, 90, 170), width=2)
        d.text((x + 20, 474), label, font=chip, fill=(235, 235, 250), anchor='lm')
        x += tw + 52
    d.text((90, 560), 'climblog.co  ·  iPhone and Android  ·  No ads, ever', font=font(inter, 20, 'Medium'), fill=(160, 160, 200), anchor='ls')

    out = os.path.join(ROOT, 'assets/img/og.png')
    bg.save(out, optimize=True); print('wrote', out, os.path.getsize(out) // 1024, 'KB')

main()
