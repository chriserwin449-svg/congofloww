#!/usr/bin/env python3
# V1.5.1 — (1) accroche héros « sexy », (2) section « Comment ça marche »
# cinématique plein écran (numéros, bords arrondis, fondu blanc bas, scroll
# fluide), (3) bandeau redessiné (couleur + typo), (4) renumérotation sections.
import re
ROOT = '/home/z/my-project/scripts/congoflow'

def patch(path, pairs):
    src = open(path, encoding='utf-8').read()
    for old, new, n in pairs:
        assert old in src, f'ANCRE INTROUVABLE dans {path} :\n--- {old[:100]}'
        src = src.replace(old, new, n)
    open(path, 'w', encoding='utf-8').write(src)
    print(f'✓ {path.split("/")[-1]} : {len(pairs)} correctifs')

# ———————————————— 1. ACCROCHE HÉROS (valeur, pas d'explication) ————————————————
I18N = {
 'fr': {
   'top': 'Ta ville', 'boom': 'ne dort jamais.', 'l3': 'Suis le flow.',
   'sub': 'Soirées, concerts, matchs et rencontres — tout ce qui bouge à Kinshasa, Lubumbashi et Boma, dans ta poche.',
   'how': [
     ('Découvre', "Toutes les affiches de ta ville dans ta main. Swipe, garde, partage."),
     ('Publie', "Ton événement en ligne en 2 minutes, depuis ton téléphone."),
     ('Sors', "Le bon plan du soir, trouvé en trois gestes. Vas-y avec tes amis."),
   ],
 },
 'en': {
   'top': 'Your city', 'boom': 'never sleeps.', 'l3': 'Follow the flow.',
   'sub': 'Parties, concerts, matches and meet-ups — everything moving in Kinshasa, Lubumbashi and Boma, in your pocket.',
   'how': [
     ('Discover', "Every poster of your city in your hand. Swipe, save, share."),
     ('Post', "Your event live in 2 minutes, right from your phone."),
     ('Go out', "Tonight's plan, found in three swipes. Bring your friends."),
   ],
 },
 'ln': {
   'top': 'Enginda na yo', 'boom': 'ezali kolala te.', 'l3': 'Landela flow.',
   'sub': 'Soirée, miziki, match mpe makutani — nyonso oyo ezali kobeta na Kinshasa, Lubumbashi mpe Boma, na motinga na yo.',
   'how': [
     ('Monka', 'Ba affiche ya enginda na yo nyonso na maboko na yo. Swipe, gbaka, partaga.'),
     ('Banda', 'Evenement na yo na ligne na minute 2, na telefone na yo.'),
     ('Bima', 'Plan ya butu ya sika, na mimeke misato. Kende na baninga.'),
   ],
 },
}
for lg, d in I18N.items():
    p = f'{ROOT}/src/i18n/{lg}.js'
    s = open(p, encoding='utf-8').read()
    # accroche
    s = re.sub(r"heroTitleTop:\s*'[^']*'", f"heroTitleTop: '{d['top']}'", s, count=1)
    s = re.sub(r"heroTitleBoom:\s*'[^']*'", f"heroTitleBoom: '{d['boom']}'", s, count=1)
    s = re.sub(r"heroSubFull:\s*'[^']*'", f"heroSubFull: '{d['sub']}'", s, count=1)
    # steps « comment ça marche » (liste, comme pillars)
    steps = ',\n    '.join(f"{{ title: '{a}', text: '{b}' }}" for a, b in d['how'])
    if 'howSteps' not in s:
        m = re.search(r'(landing\s*:\s*\{)', s)
        assert m, f'landing introuvable {p}'
        s = s[:m.end()] + f"\n    howSteps: [\n    {steps},\n    ]," + s[m.end():]
    open(p, 'w', encoding='utf-8').write(s)
    print(f'✓ i18n/{lg}.js : accroche + howSteps')
print('Attention : lingala à faire relire (comme d\'habitude).')

# ———————————————— 2. SECTION CINÉMATIQUE dans landing.js ————————————————
patch(f'{ROOT}/src/landing.js', [
    # construire la section après le bandeau
    ("""  // §3.3 : bandeau défilant en gros caractères contour (FÊTES · CONCERTS · …)
  const bandWords = t('landing.bandWords').split('·').map(w => w.trim()).filter(Boolean);""",
     """  // §3.3 : bandeau défilant — mots alternés pleins/contour (rouge + encre)
  const bandWords = t('landing.bandWords').split('·').map(w => w.trim()).filter(Boolean);
  // « Comment ça marche » : pages cinématiques plein écran, une image par étape
  const howSteps = t('landing.howSteps');
  const howImgs = ['w-scene-crowd', 'w-scene-hall', 'w-scene-dancers'];""", 1),
    # bandeau : classes alternées (couleur)
    ("""  const bandHTML = `<div class="l-band" aria-hidden="true"><div class="band-track">${(bandWords.length ? bandWords : ['FÊTES']).map(w =>
    `<span class="band-txt">${w}</span><span class="band-dot">·</span>`).join('').repeat(2)}</div></div>`;""",
     """  const bandLooks = ['solid', 'red', 'ghost'];
  const bandHTML = `<div class="l-band" aria-hidden="true"><div class="band-track">${(bandWords.length ? bandWords : ['FÊTES']).map((w, i) =>
    `<span class="band-txt ${bandLooks[i % bandLooks.length]}">${w}</span><span class="band-dot">·</span>`).join('').repeat(2)}</div></div>`;
  const cineHTML = `
  <section class="cine" id="how">
    <div class="cine-label l-num reveal-txt"><b>02</b> — ${t('landing.numHow')}</div>
    <div class="cine-track" id="cineTrack">
      ${howSteps.map((st, i) => `
      <article class="cine-panel" style="--i:${i}">
        <div class="cine-media"><img src="${IMG(howImgs[i] || 'w-scene-crowd')}" alt="" decoding="async"></div>
        <div class="cine-veil" aria-hidden="true"></div>
        <div class="cine-copy">
          <span class="cine-num" aria-hidden="true">0${i + 1}</span>
          <h3 class="cine-title">${st.title}</h3>
          <p class="cine-text">${st.text}</p>
        </div>
        <div class="cine-fade" aria-hidden="true"></div>
      </article>`).join('')}
    </div>
  </section>`;""", 1),
    # insérer la section juste après le bandeau
    ("""    ${bandHTML}

    <section class="manifesto" id="manifesto">
      <div class="l-num reveal-txt"><b>01</b> — ${t('landing.numManifesto')}</div>""",
     """    ${bandHTML}
    ${cineHTML}

    <section class="manifesto" id="manifesto">
      <div class="l-num reveal-txt"><b>01</b> — ${t('landing.numManifesto')}</div>""", 1),
    # CTA secondaire du héros → #how
    ("""<a href="#features" class="btn btn-ghost btn-lg">${t('landing.heroCta2')}</a>""",
     """<a href="#how" class="btn btn-ghost btn-lg">${t('landing.heroCta2')}</a>""", 1),
    # renuméroter pourquoi/faq (03/04) — manifeste reste 01
    ("""<div class="l-num reveal-txt" style="margin-bottom:10px"><b>02</b> — ${t('landing.numWhy')}</div>""",
     """<div class="l-num reveal-txt" style="margin-bottom:10px"><b>03</b> — ${t('landing.numWhy')}</div>""", 1),
    ("""<div class="l-num reveal-txt" style="margin-bottom:10px"><b>03</b> — ${t('landing.numFaq')}</div>""",
     """<div class="l-num reveal-txt" style="margin-bottom:10px"><b>04</b> — ${t('landing.numFaq')}</div>""", 1),
])

# i18n : numHow (libellé de la section)
NUMHOW = {'fr': 'COMMENT ÇA MARCHE', 'en': 'HOW IT WORKS', 'ln': 'NDENGE EZA KOSALEMA'}
for lg, v in NUMHOW.items():
    p = f'{ROOT}/src/i18n/{lg}.js'
    s = open(p, encoding='utf-8').read()
    if 'numHow' not in s:
        m = re.search(r"numWhy:\s*'[^']*'", s)
        assert m, f'numWhy introuvable {p}'
        s = s.replace(m.group(0), m.group(0) + f"\n  numHow: '{v}',", 1)
        open(p, 'w', encoding='utf-8').write(s)
        print(f'✓ i18n/{lg}.js : numHow')
