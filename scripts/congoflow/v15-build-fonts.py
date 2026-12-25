#!/usr/bin/env python3
# V1.5 §3.2 — jeu de polices DÉFINITIF, budget < 120 Ko :
#   bg-700 + bg-800 (Bricolage, titres) • hg-var 400-600 (Hanken, 1 fichier
#   variable latin) • frn-i (Fraunces italique, mots d'accent) • cfl-400/600
#   (ɛ ɔ ŋ ɑ Ɛ Ɔ extraits de Source Sans 3 = couche lingala).
#   Spline Sans Mono est retirée : les étiquettes deviennent Hanken 600 en
#   capitales espacées (spec 3.2) — plus besoin de mono auto-hébergée.
import os
from fontTools.subset import Subsetter, Options
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

RAW = '/tmp/v15fonts'
OUT = '/home/z/my-project/scripts/congoflow/fonts'

# latin complet (accents fr + œ dans U+00A0-00FF/U+0152-0153) — pas de latin-ext
LATIN = 'U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
# Fraunces : lettres + accents + ponctuation d'accent (mots courts)
FRN = 'U+0041-005A,U+0061-007A,U+00C0-00FF,U+0152-0153,U+0020,U+0027,U+002D,U+002E,U+002C,U+003A,U+003B,U+0021,U+003F,U+2019,U+2013-2014,U+2026'
LINGALA = 'U+025B,U+0254,U+0251,U+014B,U+0190,U+0186,U+014A'

def parse_unicodes(spec):
    out = set()
    for part in spec.split(','):
        part = part.strip().replace('U+', '')
        if not part: continue
        if '-' in part:
            a, b = part.split('-'); out.update(range(int(a, 16), int(b, 16) + 1))
        else:
            out.add(int(part, 16))
    return sorted(out)

def subset(src, dst, unicodes, pin=None, limits=None):
    f = TTFont(src)
    if limits:
        instantiateVariableFont(f, limits, inplace=True)
        f.save(dst + '.tmp.ttf'); f = TTFont(dst + '.tmp.ttf')
    if pin:
        instantiateVariableFont(f, pin, inplace=True)
    opt = Options()
    opt.flavor = 'woff2'
    opt.layout_features = ['kern', 'liga', 'ccmp']
    opt.name_IDs = [1, 2, 3, 4, 6]
    opt.notdef_outline = True
    opt.drop_tables += ['FFTM']
    s = Subsetter(options=opt)
    s.populate(unicodes=parse_unicodes(unicodes))
    s.subset(f)
    f.save(dst)
    if os.path.exists(dst + '.tmp.ttf'): os.remove(dst + '.tmp.ttf')
    return os.path.getsize(dst)

total = {}
# Hanken variable, axe limité 400-600, latin seul
total['hg-var.woff2'] = subset(f'{RAW}/hanken.ttf', f'{OUT}/hg-var.woff2', LATIN, limits={'wght': [400, 600]})
# Fraunces italique 400 statique, sous-ensemble d'accent
total['frn-i.woff2'] = subset(f'{RAW}/fraunces-i.ttf', f'{OUT}/frn-i.woff2', FRN,
                              pin={'wght': 400, 'SOFT': 0, 'WONK': 0, 'opsz': 40})
# couche lingala (repli par glyphe, Source Sans 3 harmonieuse)
total['cfl-400.woff2'] = subset(f'{RAW}/ss3.ttf', f'{OUT}/cfl-400.woff2', LINGALA, pin={'wght': 400})
total['cfl-600.woff2'] = subset(f'{RAW}/ss3.ttf', f'{OUT}/cfl-600.woff2', LINGALA, pin={'wght': 600})
# Bricolage titres : fichiers existants conservés (21 Ko chacun, déjà propres)
total['bg-700.woff2'] = os.path.getsize(f'{OUT}/bg-700.woff2')
total['bg-800.woff2'] = os.path.getsize(f'{OUT}/bg-800.woff2')

print('=== Jeu de polices V1.5 (définitif) ===')
for name, size in sorted(total.items()):
    print(f'  {name:18s} {size/1024:6.1f} Ko')
t = sum(total.values())
print(f'  {"TOTAL":18s} {t/1024:6.1f} Ko (budget 120 Ko) → {"✓ OK" if t < 120*1024 else "✗ DÉPASSE"}')

# vérification glyphes finale
for name, cps in [('hg-var.woff2', [0x00E9, 0x00E8, 0x0153]), ('frn-i.woff2', [0x00E9, 0x2019]),
                  ('cfl-400.woff2', [0x025B, 0x0254, 0x014B, 0x0190])]:
    f = TTFont(f'{OUT}/{name}')
    cmap = f.getBestCmap()
    miss = [hex(c) for c in cps if c not in cmap]
    print(f'  {name}: {"OK" if not miss else "MANQUE " + str(miss)}' + (' | variable' if 'fvar' in f else ''))
