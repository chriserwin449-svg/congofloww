#!/usr/bin/env python3
# Génère les assets visuels de la waitlist : og-1200x630.png, posters webp (3), icon-192.png
from PIL import Image, ImageDraw, ImageFont
import os

OUT = '/home/z/my-project/scripts/congoflow-waitlist/public'
os.makedirs(OUT, exist_ok=True)

BG = (247, 244, 239)     # blanc cassé
INK = (14, 14, 16)       # noir
RED = (155, 28, 40)      # rouge sombre
ROSE = (242, 221, 214)   # rose poudré
GRAY = (90, 90, 98)

def font(size, bold=True, serif=False):
    base = '/usr/share/fonts/truetype/'
    try:
        if serif:
            p = base + 'noto-serif-sc/NotoSerifSC-Bold.otf'
            if os.path.exists(p): return ImageFont.truetype(p, size)
        p = base + 'chinese/NotoSansSC-Bold.ttf' if bold else base + 'chinese/NotoSansSC-Regular.ttf'
        if os.path.exists(p): return ImageFont.truetype(p, size)
    except Exception:
        pass
    return ImageFont.load_default()

# ——— 1. Image Open Graph 1200×630 ———
W, H = 1200, 630
im = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(im)
# halos
for cx, cy, r, col in [(140, 90, 260, (232, 205, 197)), (1080, 560, 300, (240, 224, 216))]:
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
# grain léger : petits points
import random
random.seed(42)
for _ in range(900):
    x, y = random.randint(0, W - 1), random.randint(0, H - 1)
    d.point((x, y), fill=(226, 222, 214))
# pastille étiquette
d.rounded_rectangle([70, 120, 460, 164], radius=22, fill=(242, 221, 214))
f_lab = font(26, bold=True)
d.text((92, 132), 'Bientôt à Kinshasa · Lubumbashi · Boma', font=f_lab, fill=RED)
# titre
f_t = font(84, bold=True)
d.text((70, 210), 'CongoFlow arrive.', font=f_t, fill=INK)
# 2e ligne avec serif italique simulé (sans police italique : même famille, couleur rouge)
d.text((70, 320), 'Sois le premier', font=f_t, fill=INK)
d.text((70, 428), 'à le savoir.', font=f_t, fill=INK)
f_s = font(27, bold=False)
d.text((74, 540), 'Les événements de ta ville, au même endroit.', font=f_s, fill=GRAY)
# flamme stylisée à droite
d.ellipse([880, 140, 1130, 390], fill=RED)
f_fl = font(160, bold=True)
d.text((945, 195), 'C', font=f_fl, fill=(247, 244, 239))
im.save(f'{OUT}/og-1200x630.png', optimize=True)
print('og-1200x630.png', im.size)

# ——— 2. Trois affiches événements (portrait 4:5, très légères) ———
def poster(name, c1, c2, label, day):
    w, h = 560, 700
    p = Image.new('RGB', (w, h), c1)
    dp = ImageDraw.Draw(p)
    # dégradé vertical simple par bandes
    for i in range(h):
        t = i / h
        dp.line([(0, i), (w, i)], fill=tuple(int(a + (b - a) * t) for a, b in zip(c1, c2)))
    # grain
    random.seed(hash(name) % 9999)
    for _ in range(500):
        x, y = random.randint(0, w - 1), random.randint(0, h - 1)
        dp.point((x, y), fill=(255, 255, 255, 12) if random.random() > .5 else (0, 0, 0, 12))
    # vignette bas
    for i in range(220):
        a = int(180 * (i / 220))
        dp.line([(0, h - 220 + i), (w, h - 220 + i)], fill=(a // 3, a // 3, a // 4))
    # bloc date billet
    dp.rounded_rectangle([36, 36, 148, 128], radius=18, fill=(247, 244, 239))
    f_d1 = font(52, bold=True); f_d2 = font(22, bold=True)
    dts = dp.textbbox((0, 0), day, font=f_d2)
    dp.text((92 - (dts[2]-dts[0])//2, 46), day, font=f_d2, fill=INK)
    dp.text((92 - 14, 64), '28', font=f_d1, fill=RED)
    # titre de l'événement
    f_e = font(44, bold=True)
    dp.text((40, h - 200), label[0], font=f_e, fill=(255, 255, 255))
    dp.text((40, h - 148), label[1], font=font(26, bold=False), fill=(235, 230, 224))
    # badge hype
    dp.rounded_rectangle([w - 150, 44, w - 36, 84], radius=20, fill=(247, 244, 239))
    dp.text((w - 138, 55), 'HYPE', font=font(22, bold=True), fill=(155, 90, 20))
    # guillemet / flamme stylisée
    f_g = font(120, bold=True)
    dp.text((w - 190, 150), 'C', font=f_g, fill=(255, 255, 255, 40) if False else (240, 235, 228))
    p.save(f'{OUT}/{name}', 'WEBP', quality=72, method=6)
    return p

poster('poster-1.webp', (155, 28, 40), (60, 12, 18), ('Nuit Congolaise', 'Concert live · Gombe'), 'NOV')
poster('poster-2.webp', (60, 52, 36), (22, 18, 14), ('Jazz au Sunset', 'Quartet · Bandal'), 'DEC')
poster('poster-3.webp', (35, 60, 70), (12, 26, 32), ('Match des Léopards', 'Stade des Martyrs'), 'DEC')
print('posters webp OK')

# ——— 3. Icône 192 ———
ic = Image.new('RGB', (192, 192), RED)
di = ImageDraw.Draw(ic)
di.ellipse([56, 24, 136, 104], fill=(242, 221, 214))
f_c = font(86, bold=True)
di.text((76, 50), 'C', font=f_c, fill=BG)
di.rounded_rectangle([44, 128, 148, 160], radius=16, fill=(247, 244, 239))
ic.save(f'{OUT}/icon-192.png', optimize=True)
print('icon-192.png OK')
