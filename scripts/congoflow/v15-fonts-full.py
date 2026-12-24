#!/usr/bin/env python3
# V1.5 §3.2 — Polices complètes (github google/fonts) : vérifier ɛ/ɔ, puis si OK
# fabriquer des sous-ensembles woff2 auto-hébergés (latin + latin-ext + lingala).
import subprocess, os
from fontTools.ttLib import TTFont

RAW = '/tmp/v15fonts'
os.makedirs(RAW, exist_ok=True)
OUT = '/home/z/my-project/scripts/congoflow/fonts'
BASE = 'https://raw.githubusercontent.com/google/fonts/main/ofl'

FILES = {
  'hanken': f'{BASE}/hankengrotesk/HankenGrotesk%5BYTFD,wdth,wght%5D.ttf',
  'bricolage': f'{BASE}/bricolagegrotesque/BricolageGrotesque%5Bopsz,wdth,wght%5D.ttf',
  'fraunces-i': f'{BASE}/fraunces/Fraunces-Italic%5BSOFT,WONK,opsz,wght%5D.ttf',
}
for name, url in FILES.items():
    p = f'{RAW}/{name}.ttf'
    if not os.path.exists(p):
        subprocess.run(['curl', '-sL', '--max-time', '90', url, '-o', p], check=True)
    print(f'✓ {name}.ttf {os.path.getsize(p)//1024} Ko')

TEST = {0x025B: 'ɛ', 0x0254: 'ɔ', 0x0251: 'ɑ', 0x014B: 'ŋ', 0x00E9: 'é', 0x00E8: 'è',
        0x00E0: 'à', 0x00E7: 'ç', 0x0153: 'œ', 0x00EF: 'ï', 0x00EA: 'ê', 0x2019: '’'}
for name in FILES:
    f = TTFont(f'{RAW}/{name}.ttf')
    cmap = f.getBestCmap()
    missing = [ch for cp, ch in TEST.items() if cp not in cmap]
    print(f'- {name:10s}: {"TOUT OK (ɛ ɔ é è à ç œ ï ê ’)" if not missing else "MANQUE : " + ", ".join(missing)}')
