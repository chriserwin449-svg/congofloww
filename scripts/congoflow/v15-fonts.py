#!/usr/bin/env python3
# V1.5 §3.2 — télécharger Hanken Grotesk (400/500/600) + Fraunces italique (400),
# sous-ensembles latin + latin-ext, puis VÉRIFIER les lettres du lingala
# (ɛ U+025B, ɔ U+0254) et les accents français dans les 4 polices du trio.
import re, subprocess, os
from urllib.parse import unquote

CSS = open('/tmp/fonts.css').read()
OUT = '/home/z/my-project/scripts/congoflow/fonts'
os.makedirs(OUT, exist_ok=True)

# blocs @font-face : garder latin + latin-ext
blocks = re.findall(r'/\* ([a-z-]+) \*/\s*@font-face\s*\{([^}]+)\}', CSS)
wanted = []   # (famille, style, poids, subset, url)
for subset, body in blocks:
    if subset not in ('latin', 'latin-ext'):
        continue
    fam = re.search(r"font-family:\s*'([^']+)'", body).group(1)
    style = re.search(r'font-style:\s*(\w+)', body).group(1)
    weight = re.search(r'font-weight:\s*(\d+)', body).group(1)
    url = re.search(r'url\((https://[^)]+)\)', body).group(1)
    wanted.append((fam, style, weight, subset, url))

downloaded = []
for fam, style, weight, subset, url in wanted:
    ext = 'l' if subset == 'latin' else 'le'
    # noms courts : hg = Hanken Grotesk, fr = Fraunces
    base = 'hg' if 'Hanken' in fam else 'frn'
    fname = f'{base}-{weight}{"" if style == "normal" else "i"}-{ext}.woff2'
    path = os.path.join(OUT, fname)
    r = subprocess.run(['curl', '-sL', '--max-time', '60', url, '-o', path], capture_output=True)
    ok = os.path.exists(path) and os.path.getsize(path) > 5000
    downloaded.append((fname, subset, os.path.getsize(path) if ok else 0))
    print(f'{"✓" if ok else "✗"} {fname:22s} {subset:9s} {os.path.getsize(path)//1024 if ok else 0} Ko')

# fusionner latin + latin-ext en un seul fichier par police ? Google sert des
# fichiers DISTINCTS par sous-ensemble : on garde les deux @font-face avec
# unicode-range (c'est la méthode standard, le navigateur ne charge que ce
# qu'il faut). build.mjs lira ces fichiers.

print('\n=== Vérification glyphes : ɛ (U+025B), ɔ (U+0254), é è à ç ê ï ===')
from fontTools.ttLib import TTFont
TEST_CHARS = {0x025B: 'ɛ', 0x0254: 'ɔ', 0x00E9: 'é', 0x00E8: 'è', 0x00E0: 'à', 0x00E7: 'ç', 0x0153: 'œ', 0x2019: "'"}
FONTS = {
    'Bricolage Grotesque 800': f'{OUT}/bg-800.woff2',
    'Bricolage Grotesque 700': f'{OUT}/bg-700.woff2',
    'Hanken Grotesk 400 (latin)': f'{OUT}/hg-400-l.woff2',
    'Hanken Grotesk 400 (latin-ext)': f'{OUT}/hg-400-le.woff2',
    'Hanken Grotesk 500 (latin-ext)': f'{OUT}/hg-500-le.woff2',
    'Hanken Grotesk 600 (latin-ext)': f'{OUT}/hg-600-le.woff2',
    'Fraunces italique 400 (latin-ext)': f'{OUT}/frn-400i-le.woff2',
    'Instrument Sans (ancien, latin)': f'{OUT}/is-regular.woff2',
}
for name, path in FONTS.items():
    if not os.path.exists(path):
        print(f'- {name}: FICHIER ABSENT'); continue
    f = TTFont(path)
    cmap = f.getBestCmap()
    missing = [f'{ch} (U+{cp:04X})' for cp, ch in TEST_CHARS.items() if cp not in cmap]
    print(f'- {name}: {"TOUT OK" if not missing else "MANQUE : " + ", ".join(missing)}')
