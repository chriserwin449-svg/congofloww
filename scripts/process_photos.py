#!/usr/bin/env python3
# Télécharge les vraies photos trouvées par image-search, recadre aux formats
# CongoFlow et remplace les w-*.webp (mêmes noms de fichiers).
import json, glob, os, io, urllib.request
from PIL import Image

IMG = '/home/z/my-project/scripts/congoflow/images'
TARGET = {
    'poster': (750, 937),   # affiches 4:5
    'scene':  (960, 640),   # scènes paysage
    'auth':   (750, 1000),  # auth portrait
}

def parse_results(path):
    raw = open(path, encoding='utf-8', errors='ignore').read()
    i = raw.find('{')
    if i < 0: return []
    # le JSON peut être suivi de rien ; essaie de décoder progressivement
    try:
        return json.loads(raw[i:])['results']
    except Exception:
        # prend le plus long préfixe décodable
        for end in range(len(raw), i, -1):
            try:
                return json.loads(raw[i:end])['results']
            except Exception:
                continue
    return []

def best_image(results):
    # première image assez grande et orientée comme la cible
    return results[0] if results else None

def process(name, res, tw, th):
    for r in res:
        url = r.get('original_url')
        if not url: continue
        try:
            data = urllib.request.urlopen(url, timeout=30).read()
            im = Image.open(io.BytesIO(data)).convert('RGB')
            w, h = im.size
            if w < 400 or h < 400:
                continue
            # recadrage centré au ratio cible
            tr = tw / th
            r_im = w / h
            if r_im > tr:  # trop large → couper les côtés
                nw = int(h * tr); x = (w - nw) // 2
                im = im.crop((x, 0, x + nw, h))
            else:          # trop haute → couper haut/bas
                nh = int(w / tr); y = (h - nh) // 2
                im = im.crop((0, y, w, y + nh))
            im = im.resize((tw, th), Image.LANCZOS)
            out = f'{IMG}/w-{name}.webp'
            im.save(out, 'WEBP', quality=72, method=6)
            kb = os.path.getsize(out) // 1024
            print(f'✓ {name} ← {r.get("source","?")} ({kb} Ko)')
            return True
        except Exception as e:
            continue
    print(f'✗ {name} : aucune image exploitable')
    return False

ok = fail = 0
for f in sorted(glob.glob('/tmp/imgsearch/*.txt')):
    name = os.path.basename(f)[:-4]
    if name == 'run' or name == 'test': continue
    res = parse_results(f)
    kind = 'poster' if name.startswith('poster-') else 'scene' if name.startswith('scene-') else 'auth'
    tw, th = TARGET[kind]
    if process(name, res, tw, th): ok += 1
    else: fail += 1
print(f'\nRÉSULTAT : {ok} remplacées, {fail} échecs')
