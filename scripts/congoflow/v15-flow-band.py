#!/usr/bin/env python3
# V1.5 P1 — §3.5 motif flow (arcs concentriques du logo) + §3.3 bandeau texte
# contour + filets/numérotation + remplacement wax (sauf fine bande footer).
ROOT = '/home/z/my-project/scripts/congoflow'

def patch(path, pairs):
    src = open(path, encoding='utf-8').read()
    for old, new, n in pairs:
        assert old in src, f'ANCRE INTROUVABLE ({path}) :\n{old[:90]}'
        src = src.replace(old, new, n)
    open(path, 'w', encoding='utf-8').write(src)
    print(f'✓ {path.split("/")[-1]} : {len(pairs)} correctifs')

# ——— motif flow : arcs concentriques dérivés du logo (point + anneau + grand arc) ———
# tuile 120×120 : arcs aux 4 coins + point central ; rouge sur transparent.
FLOW = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E"
        "%3Cg fill='none' stroke='%239B1C28' stroke-width='1.4' stroke-linecap='round'%3E"
        "%3Cpath d='M-14 30 a44 44 0 0 1 44 -44'/%3E%3Cpath d='M-24 40 a54 54 0 0 1 54 -54'/%3E"
        "%3Cpath d='M134 90 a44 44 0 0 1 -44 44'/%3E%3Cpath d='M144 100 a54 54 0 0 1 -54 54'/%3E"
        "%3Cpath d='M96 -24 a40 40 0 0 1 40 40'/%3E"
        "%3Cpath d='M0 96 a48 48 0 0 0 48 48'/%3E"
        "%3C/g%3E%3Cg fill='%239B1C28'%3E%3Ccircle cx='60' cy='60' r='2.4'/%3E%3C/g%3E%3C/svg%3E")
FLOW_LIGHT = FLOW.replace('%239B1C28', '%23F7F4EF')

patch(f'{ROOT}/src/css/theme.css', [
    # variables du motif (juste après --wax-light, avant la fermeture :root)
    ("""  --wax-light: url("data:image/svg+xml,""", """  /* ——— Motif « flow » V1.5 (§3.5) : arcs concentriques du logo ——— */
  --flow: url("""" + FLOW + """");
  --flow-light: url("""" + FLOW_LIGHT + """");
  --wax-light: url("data:image/svg+xml,""", 1),
    # usages du motif : filigrane sombre, séparateur, états vides, couverture
    ("""* { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }""",
     """/* ——— Motif flow (§3.5) : filigrane 4-6 % sur sections sombres, séparateurs,
       états vides, couverture de profil ; jamais en papier peint plein écran ——— */
.flow-watermark { background-image: var(--flow-light); background-size: 120px 120px; opacity: .05; pointer-events: none; }
.flow-sep { height: 34px; background-image: var(--flow); background-size: 120px 120px; background-repeat: repeat-x; background-position: center; opacity: .5; border-top: 1px solid var(--filet); border-bottom: 1px solid var(--filet); }
.state-box .state-illu { background-image: var(--flow); background-size: 96px 96px; background-repeat: no-repeat; background-position: center; }
/* filets visibles + numérotation (§3.3) */
.l-rule { border: 0; border-top: 1px solid var(--filet); margin: 0; }
.l-num { font-family: var(--sans); font-weight: 600; font-size: .72rem; letter-spacing: .16em; color: var(--gray); }
.l-num b { color: var(--red); font-weight: 800; }
/* §3.3 : marges 5 vw, gouttière 24 px, grille 12 colonnes disponible */
.l-shell { width: min(1280px, calc(100% - 10vw)); margin-inline: auto; }
@media (min-width: 860px) { .l-grid12 { display: grid; grid-template-columns: repeat(12, 1fr); gap: 24px; } }
* { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }""", 1),
    # variable filet
    ("""  --dot: #DAD5CC;""",
     """  --dot: #DAD5CC;
  --filet: #D9D3C8;   /* §3.1 : filets visibles */""", 1),
])

# ——— couverture profil/événement : wax → flow ———
patch(f'{ROOT}/src/css/pages.css', [
    (""".pc-wax { position: absolute; inset: 0; background-image: var(--wax); opacity: .5; }""",
     """.pc-wax { position: absolute; inset: 0; background-image: var(--flow); background-size: 120px 120px; opacity: .35; }   /* §3.5 : motif flow */""", 1),
])

# ——— footer : wax devient une FINE bande (§3.5) ———
patch(f'{ROOT}/src/css/landing.css', [
    (""".footer::before { content: ''; position: absolute; inset: 0; background-image: var(--wax-light); opacity: .5; pointer-events: none; }""",
     """.footer::before { content: ''; position: absolute; left: 0; right: 0; top: 24px; height: 34px; background-image: var(--wax-light); background-size: 88px 88px; background-repeat: repeat-x; opacity: .5; pointer-events: none; }   /* §3.5 : fine bande wax */""", 1),
])

# ——— bandeau texte contour (§3.3) : entre héros et manifeste ———
BAND_CSS = """
/* ——— Bandeau défilant en gros caractères contour (§3.3) ——— */
.l-band { overflow: hidden; border-top: 1px solid var(--filet); border-bottom: 1px solid var(--filet); padding: 18px 0; background: var(--bg); }
.l-band .band-track { display: flex; gap: 3rem; white-space: nowrap; will-change: transform; animation: band-scroll 26s linear infinite; }
.l-band .band-txt {
  font-family: var(--display); font-weight: 800; font-size: clamp(40px, 7vw, 96px);
  letter-spacing: -0.03em; text-transform: uppercase; line-height: 1;
  color: transparent; -webkit-text-stroke: 1.5px rgba(14,14,16,.82);
}
.l-band .band-dot { color: var(--red); -webkit-text-stroke: 0; align-self: center; font-size: clamp(20px, 3vw, 40px); }
@keyframes band-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .l-band .band-track { animation: none; } }   /* statique */
@media (prefers-reduced-motion: reduce) { .l-band .band-txt { -webkit-text-stroke-width: 1.2px; } }
"""
src = open(f'{ROOT}/src/css/landing.css', encoding='utf-8').read()
src += BAND_CSS
open(f'{ROOT}/src/css/landing.css', 'w', encoding='utf-8').write(src)
print('✓ landing.css : bandeau contour + reduced-motion')

# ——— landing.js : insérer le bandeau après le héros + numéros de sections ———
patch(f'{ROOT}/src/landing.js', [
    # bandeau : le construire dynamiquement avec les mots traduits
    ("""  const marqueePool = ['w-scene-crowd', 'w-scene-friends', 'w-scene-dancers', 'w-scene-hall', 'w-poster-rumba', 'w-poster-foot', 'w-poster-wax', 'w-poster-gospel'];""",
     """  const marqueePool = ['w-scene-crowd', 'w-scene-friends', 'w-scene-dancers', 'w-scene-hall', 'w-poster-rumba', 'w-poster-foot', 'w-poster-wax', 'w-poster-gospel'];
  // §3.3 : bandeau défilant en gros caractères contour (FÊTES · CONCERTS · …)
  const bandWords = t('landing.bandWords').split('·').map(w => w.trim()).filter(Boolean);
  const bandHTML = `<div class="l-band" aria-hidden="true"><div class="band-track">${(bandWords.length ? bandWords : ['FÊTES']).map(w =>
    `<span class="band-txt">${w}</span><span class="band-dot">·</span>`).join('').repeat(2)}</div></div>`;""", 1),
    # insérer le bandeau après le héros (avant la section manifeste)
    ("""    <section class="manifesto" id="manifesto">""",
     """    ${bandHTML}

    <section class="manifesto" id="manifesto">
      <div class="l-num reveal-txt"><b>01</b> — ${t('landing.numManifesto')}</div>""", 1),
    # numéros des sections suivantes
    ("""    <section class="why" id="features">""",
     """    <section class="why" id="features">
      <div class="l-num reveal-txt" style="margin-bottom:10px"><b>02</b> — ${t('landing.numWhy')}</div>""", 1),
    ("""    <section class="faq" id="faq">""",
     """    <section class="faq" id="faq">
      <div class="l-num reveal-txt" style="margin-bottom:10px"><b>03</b> — ${t('landing.numFaq')}</div>""", 1),
])

# ——— i18n : mots du bandeau + libellés de section (fr/en/ln) ———
import re
I18N = {
 'fr': ("  bandWords: 'FÊTES · CONCERTS · MATCHS · CONFÉRENCES · SOIRÉES',\n  numManifesto: 'LE MANIFESTE',\n  numWhy: 'POURQUOI CONGOFLOW',\n  numFaq: 'QUESTIONS FRÉQUENTES',\n", 'landing'),
 'en': ("  bandWords: 'PARTIES · CONCERTS · MATCHES · CONFERENCES · NIGHTS',\n  numManifesto: 'THE MANIFESTO',\n  numWhy: 'WHY CONGOFLOW',\n  numFaq: 'COMMON QUESTIONS',\n", 'landing'),
 'ln': ("  bandWords: 'BASIKUFI · MIZIKI · MATCH · CONFERENCE · MAKAMBO YA NKOWA',\n  numManifesto: 'MONYENGI',\n  numWhy: 'MBE PO NA CONGOFLOW',\n  numFaq: 'MITUNA YA SOLO',\n", 'landing'),
}
for lg, (block, sec) in I18N.items():
    p = f'{ROOT}/src/i18n/{lg}.js'
    src = open(p, encoding='utf-8').read()
    m = re.search(r'landing\s*:\s*{', src)
    assert m, f'landing introuvable dans {p}'
    src = src[:m.end()] + '\n' + block + src[m.end():]
    open(p, 'w', encoding='utf-8').write(src)
    print(f'✓ i18n/{lg}.js : bandeau + numéros')
