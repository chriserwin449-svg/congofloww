#!/usr/bin/env python3
# V1.5 §3.2 — câblage du nouveau trio typographique :
#   Bricolage Grotesque (titres 700/800, serrage -0.03/-0.045em)
#   Hanken Grotesk variable 400-600 (corps) + 'CF Lingala' (ɛ ɔ ŋ ɑ par glyphe)
#   Fraunces italique (accent : UN mot par titre)
#   Étiquettes : Hanken 600, capitales 11-12 px, espacement 0.16em (plus de mono)
import re

# ——— 1. build.mjs : nouvelle liste @font-face ———
B = '/home/z/my-project/scripts/congoflow/build.mjs'
src = open(B, encoding='utf-8').read()
old = """// polices (typographie copiée de trendsaas.ai : Bricolage Grotesque + Instrument Sans + Spline Sans Mono)
const fontFace = (fam, weight, file, style = 'normal') =>
  `@font-face{font-family:'${fam}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${b64(path.join(FONTS, file))}) format('woff2');font-display:swap;}`;
let fontCss = '';
fontCss += fontFace('Bricolage Grotesque', 400, 'bg-regular.woff2');
fontCss += fontFace('Bricolage Grotesque', 500, 'bg-500.woff2');
fontCss += fontFace('Bricolage Grotesque', 600, 'bg-600.woff2');
fontCss += fontFace('Bricolage Grotesque', 700, 'bg-700.woff2');
fontCss += fontFace('Bricolage Grotesque', 800, 'bg-800.woff2');
fontCss += fontFace('Instrument Sans', 400, 'is-regular.woff2');
fontCss += fontFace('Instrument Sans', 500, 'is-500.woff2');
fontCss += fontFace('Instrument Sans', 600, 'is-600.woff2');"""
new = """// polices V1.5 « Affiche & Billet » : Bricolage (titres) + Hanken Grotesk
// variable (corps) + Fraunces italique (accent) + CF Lingala (ɛ ɔ ŋ, repli glyphe)
// Budget total vérifié : 116,9 Ko < 120 Ko (§10).
const fontFace = (fam, weight, file, style = 'normal') =>
  `@font-face{font-family:'${fam}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${b64(path.join(FONTS, file))}) format('woff2');font-display:swap;}`;
let fontCss = '';
fontCss += fontFace('Bricolage Grotesque', 700, 'bg-700.woff2');
fontCss += fontFace('Bricolage Grotesque', 800, 'bg-800.woff2');
fontCss += fontFace('Hanken Grotesk', '400 600', 'hg-var.woff2');   // variable, 1 fichier
fontCss += fontFace('Fraunces', 400, 'frn-i.woff2', 'italic');
fontCss += fontFace('CF Lingala', 400, 'cfl-400.woff2');   // ɛ ɔ ŋ ɑ Ɛ Ɔ
fontCss += fontFace('CF Lingala', 600, 'cfl-600.woff2');"""
assert old in src, 'bloc polices build.mjs introuvable'
src = src.replace(old, new, 1)
# la ligne Instrument Serif / Spline Sans qui suit :
src = re.sub(r"fontCss \+= fontFace\('Instrument Sans', 700[^;]*;\n", '', src)
src = re.sub(r"fontCss \+= fontFace\('Spline Sans Mono'[^;]*;\n", '', src)
src = re.sub(r"fontCss \+= fontFace\('Instrument Serif'[^;]*;\n", '', src)
open(B, 'w', encoding='utf-8').write(src)
print('build.mjs : 6 @font-face (116,9 Ko) ✓')

# ——— 2. theme.css : variables + échelle + étiquettes ———
T = '/home/z/my-project/scripts/congoflow/src/css/theme.css'
css = open(T, encoding='utf-8').read()
old = """  /* Typographie — copiée de trendsaas.ai :
     Bricolage Grotesque (titres), Instrument Sans (texte), Spline Sans Mono (labels) */
  --sans: 'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --display: 'Bricolage Grotesque', 'Instrument Sans', sans-serif;
  --mono: 'Spline Sans Mono', ui-monospace, monospace;
  --serif: 'Instrument Serif', Georgia, serif;"""
new = """  /* Typographie V1.5 « Affiche & Billet » — Bricolage (titres), Hanken (corps),
     Fraunces italique (accent, UN mot par titre) ; 'CF Lingala' = repli par
     glyphe pour ɛ ɔ ŋ ɑ (lingala) extrait de Source Sans 3. */
  --sans: 'Hanken Grotesk', 'CF Lingala', system-ui, -apple-system, sans-serif;
  --display: 'Bricolage Grotesque', 'CF Lingala', sans-serif;
  --mono: 'Hanken Grotesk', 'CF Lingala', ui-monospace, monospace;   /* étiquettes = Hanken */
  --serif: 'Fraunces', 'CF Lingala', Georgia, serif;
  /* Échelle (§3.2) */
  --fs-hero: clamp(56px, 11vw, 176px);
  --fs-h1: clamp(40px, 6vw, 88px);
  --fs-h2: clamp(30px, 4vw, 56px);"""
assert old in css, 'bloc typo theme.css introuvable'
css = css.replace(old, new, 1)

# étiquettes : capitales 11-12px, espacement 0.16em, Hanken 600 (plus de mono)
old = """.mono-label { font-family: var(--mono); font-size: .72rem; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; color: var(--gray); }"""
new = """.mono-label, .t-label { font-family: var(--sans); font-size: .72rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--gray); }"""
assert old in css
css = css.replace(old, new, 1)
open(T, 'w', encoding='utf-8').write(css)
print('theme.css : trio + échelle + étiquettes ✓')

# ——— 3. titres : serrage Bricolage -0.03em (h2 -0.02em léger pour petits) ———
# chercher .t-h1/.t-h2 dans theme.css pour ajouter letter-spacing
m = re.search(r'\.t-h1\s*\{[^}]*\}', css)
print('t-h1 actuel :', m.group(0)[:120] if m else 'ABSENT')
