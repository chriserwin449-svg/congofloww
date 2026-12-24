#!/usr/bin/env python3
# V1.5 P1 — §8 Dock (cellules indépendantes, verre sombre §3.8) + §2.2 Interdits
import re, sys
ROOT = '/home/z/my-project/scripts/congoflow'

def patch(path, pairs, count_check=True):
    src = open(path, encoding='utf-8').read()
    for old, new, n in pairs:
        assert old in src, f'ANCRE INTROUVABLE dans {path} :\n{old[:90]}'
        src = src.replace(old, new, n)
    open(path, 'w', encoding='utf-8').write(src)
    print(f'✓ {path.split("/")[-1]} : {len(pairs)} correctifs')

# ————————————————— A. theme.css —————————————————
patch(f'{ROOT}/src/css/theme.css', [
    # §8 : PLUS DE SURFACE COMMUNE derrière les cellules du dock
    (""".app-header, .app-dock, .xp-chip, .xp-nav-btn, .xp-sec-more, .xp-sheet,""",
     """.app-header, .xp-chip, .xp-nav-btn, .xp-sec-more, .xp-sheet,""", 1),
    # §8 : le renfort de flou du conteneur sur les cellules disparaît aussi
    ("""/* le dock : orbes de verre déjà en place — on renforce la saturation */
.app-dock .dock-cell::before {
  backdrop-filter: blur(16px) saturate(1.5);
  -webkit-backdrop-filter: blur(16px) saturate(1.5);
}
""", "", 1),
    # §2.2 : seul le bouton PRINCIPAL reste en pilule
    (""".btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border-radius: var(--r-pill); padding: 13px 26px;""",
     """.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border-radius: 12px; padding: 13px 26px;""", 1),
    (""".btn-primary { background: var(--red); color: #fff; box-shadow: 0 6px 20px rgba(155,28,40,.28); }""",
     """.btn-primary { background: var(--red); color: #fff; border-radius: var(--r-pill); box-shadow: 0 6px 20px rgba(155,28,40,.28); }""", 1),
    # §2.2 : varier les entrées (une seule animation partout = interdit)
    (""".reveal { opacity: 0; filter: blur(6px); transform: translateY(18px); }""",
     """.reveal { opacity: 0; filter: blur(6px); transform: translateY(18px); }
.reveal-title { opacity: 0; clip-path: inset(0 0 100% 0); transform: translateY(10px); }   /* titres : masque */
.reveal-title.in { opacity: 1; clip-path: inset(0 0 -8% 0); transform: none; transition: clip-path 700ms var(--ease-out), transform 700ms var(--ease-out), opacity 400ms; }
.reveal-img { opacity: 0; transform: scale(1.08); }                                       /* photos : 1.08 → 1 */
.reveal-img.in { opacity: 1; transform: scale(1); transition: opacity 600ms var(--ease-out), transform 900ms var(--ease-out); }
.reveal-txt { opacity: 0; filter: blur(8px); }                                           /* textes courts : flou → net */
.reveal-txt.in { opacity: 1; filter: blur(0); transition: opacity 500ms, filter 500ms var(--ease-out); }""", 1),
    # courbes §4.1 partagées
    ("""  --cf-ease: cubic-bezier(.22, 1, .36, 1);""",
     """  --cf-ease: cubic-bezier(.22, 1, .36, 1);
  --ease-out: cubic-bezier(.16, 1, .3, 1);
  --ease-in-out: cubic-bezier(.65, 0, .35, 1);
  --ease-spring: cubic-bezier(.34, 1.56, .64, 1);""", 1),
])

# ————————————————— B. app.css (dock) —————————————————
patch(f'{ROOT}/src/css/app.css', [
    # conteneur : AUCUNE surface partagée (padding 0, ni fond ni ombre)
    (""".app-dock {
  position: fixed; bottom: calc(10px + env(safe-area-inset-bottom)); left: 50%;
  transform: translateX(-50%);
  z-index: 70;
  display: flex; align-items: center; gap: 12px;  /* cellules jamais collées */
  padding: 6px;
  transition: transform 300ms var(--cf-ease), opacity 300ms;
}""",
     """.app-dock {
  position: fixed; bottom: calc(10px + env(safe-area-inset-bottom)); left: 50%;
  transform: translateX(-50%);
  z-index: 70;
  display: flex; align-items: center; gap: 12px;  /* §8 : cellules seules, 12 px d'espace */
  padding: 0;   /* AUCUNE surface commune : ni fond, ni flou, ni ombre */
  background: none; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none;
  transition: transform 300ms var(--cf-ease), opacity 300ms;
}""", 1),
    # cellule : verre sombre §3.8 (fond translucide, flou 10 px, bordure 1.4, reflet intérieur)
    (""".dock-cell {
  position: relative;
  width: 56px; height: 56px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  color: rgba(247,244,239,.92);
  background: rgba(14,14,16,.62);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(247,244,239,.16);
  box-shadow: 0 8px 22px rgba(14,14,16,.28), inset 0 1px 0 rgba(255,255,255,.14);
  transition: transform 220ms var(--cf-ease), background 260ms var(--cf-ease), box-shadow 260ms, color var(--t-fast);
  will-change: transform;
}""",
     """.dock-cell {
  position: relative;
  width: 56px; height: 56px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  color: rgba(247,244,239,.92);
  /* §3.8 verre sombre : translucide, flou léger 10 px, bordure 1.4, reflet intérieur */
  background: rgba(14,14,16,.52);
  backdrop-filter: blur(10px) saturate(1.4); -webkit-backdrop-filter: blur(10px) saturate(1.4);
  border: 1.4px solid rgba(247,244,239,.18);
  box-shadow: 0 8px 22px rgba(14,14,16,.3), inset 0 1px 1px rgba(255,255,255,.1);
  transition: transform 220ms var(--cf-ease), background 260ms var(--cf-ease), box-shadow 260ms, color var(--t-fast);
  will-change: transform;
}""", 1),
    # bulle active : lueur supprimée (§2.2 — pas d'effet lumineux gratuit)
    ("""  box-shadow: 0 10px 26px rgba(155,28,40,.42), 0 0 22px rgba(155,28,40,.38), inset 0 1px 0 rgba(255,255,255,.22);""",
     """  box-shadow: 0 10px 26px rgba(155,28,40,.42), inset 0 1px 1px rgba(255,255,255,.16);""", 1),
    # anneau actif : lueur réduite à un indice discret
    ("""  box-shadow: 0 0 12px rgba(155,28,40,.5);""",
     """  box-shadow: 0 0 8px rgba(155,28,40,.4);""", 1),
    # bouton + : lueur gratuite supprimée
    ("""  box-shadow: 0 12px 30px rgba(155,28,40,.5), 0 0 22px rgba(155,28,40,.3), inset 0 1px 0 rgba(255,255,255,.25);""",
     """  box-shadow: 0 12px 30px rgba(155,28,40,.45), inset 0 1px 1px rgba(255,255,255,.2);""", 1),
    # médias : padding conteneur 0 partout
    ("""  .app-dock { bottom: 6px; padding: 4px; gap: 8px; }""",
     """  .app-dock { bottom: 6px; padding: 0; gap: 10px; }""", 1),
    ("""  .app-dock { gap: 6px; padding: 4px; }""",
     """  .app-dock { gap: 10px; padding: 0; }""", 1),
])

# ————————————————— C. feed.css (lueur ≤ 25 %, fond décoratif supprimé) —————————————————
patch(f'{ROOT}/src/css/feed.css', [
    (""".ambient-glow {
  position: absolute; inset: -8% -14%; z-index: 0; pointer-events: none;
  border-radius: 40px;
  background:
    radial-gradient(ellipse 60% 45% at 12% 8%, rgba(94,15,26,.12), transparent 70%),
    radial-gradient(ellipse 55% 45% at 88% 92%, rgba(242,221,214,.55), rgba(217,138,43,.14) 60%, transparent 75%);
  filter: blur(10px);
  transition: background-image 900ms var(--cf-ease);
}""",
     """.ambient-glow {
  position: absolute; inset: -8% -14%; z-index: 0; pointer-events: none;
  border-radius: 40px;
  background: none;   /* §2.2 : seule la lueur de l'affiche en cours est autorisée */
  transition: background-image 900ms var(--cf-ease);
}""", 1),
    ("""  filter: blur(46px) saturate(1.25);
  opacity: .35;""",
     """  filter: blur(46px) saturate(1.25);
  opacity: .25;   /* §2.2 : 25 % maximum */""", 1),
], )

# ————————————————— D. pages.css + landing.css (taches décoratives) —————————————————
patch(f'{ROOT}/src/css/pages.css', [
    (""".pc-wax::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 80% 110%, rgba(217,138,43,.22), transparent 55%); }""",
     """.pc-wax::after { content: none; }""", 1),
])
patch(f'{ROOT}/src/css/landing.css', [
    (""".hero-glow {
  position: absolute; top: 42%; left: 50%; width: 480px; height: 480px; transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(155,28,40,.28), rgba(217,138,43,.12) 55%, transparent 70%);
  filter: blur(16px); z-index: 0; pointer-events: none;
}""",
     """.hero-glow { display: none; }   /* §2.2 : halo décoratif supprimé */""", 1),
])

# ————————————————— E. landing.js (pastille au-dessus du titre + entrées variées) —————————————————
patch(f'{ROOT}/src/landing.js', [
    # §2.2 : pastille AU-DESSUS du titre supprimée
    ("""          <p class="hero-badge mono-label reveal">${icon('sparkle', 14)} ${t('landing.heroBadge')}</p>
""", "", 1),
    ("""          <div class="hero-glow"></div>
""", "", 1),
    # entrées variées : titre en masque, texte en flou→net
    ("""          <h1 class="t-display reveal">""",
     """          <h1 class="t-display reveal-title">""", 1),
    ("""          <p class="hero-typeline reveal">""",
     """          <p class="hero-typeline reveal-txt">""", 1),
])

# ————————————————— F. feed.js (émojis → icônes SVG) —————————————————
patch(f'{ROOT}/src/feed.js', [
    ("""      <button class="btn ${liked ? 'btn-dark' : 'btn-primary'}" id="dLike">${liked ? '♥ ' + t('detail.likedEvent') : '♡ ' + t('detail.likeEvent')}</button>""",
     """      <button class="btn ${liked ? 'btn-dark' : 'btn-primary'}" id="dLike">${icon('heart', 16)} ${liked ? t('detail.likedEvent') : t('detail.likeEvent')}</button>""", 1),
    ("""    else { s.myLikes.push(e.id); bumpStat(e.id, 'likes'); this.innerHTML = '♥ ' + t('detail.likedEvent'); this.classList.replace('btn-primary', 'btn-dark'); this.classList.add('heart-pop'); toast(t('feed.addedToMine') + ' ♥', 'ok'); }""",
     """    else { s.myLikes.push(e.id); bumpStat(e.id, 'likes'); this.innerHTML = icon('heart', 16) + ' ' + t('detail.likedEvent'); this.classList.replace('btn-primary', 'btn-dark'); this.classList.add('heart-pop'); toast(t('feed.addedToMine'), 'ok'); }""", 1),
    ("""    toast(t('feed.addedToMine') + ' ♥', 'ok');""",
     """    toast(t('feed.addedToMine'), 'ok');""", 1),
    ("""  const text = t('detail.shareText') + ' ' + tx(e.title) + ' 🎉 ' + url;""",
     """  const text = t('detail.shareText') + ' ' + tx(e.title) + ' — ' + url;""", 1),
])

# ————————————————— G. pages.js (réponse rapide 👍 → texte localisé) —————————————————
patch(f'{ROOT}/src/pages.js', [
    ("""        c.messages.push({ id: uid('m'), from: c.user, text: { fr: '👍', en: '👍', ln: '👍' }, t: 0 });""",
     """        c.messages.push({ id: uid('m'), from: c.user, text: { fr: 'Bien reçu, à très vite !', en: 'Got it, see you soon!', ln: 'Nazwaki bien, tala mbala ya sika !' }, t: 0 });""", 1),
    ("""          scopeC().querySelector("#convMsgs").insertAdjacentHTML('beforeend', `<div class="cm"><span>👍</span><small></small></div>`);""",
     """          scopeC().querySelector("#convMsgs").insertAdjacentHTML('beforeend', `<div class="cm"><span>Bien reçu, à très vite !</span><small></small></div>`);""", 1),
])

print('\nTous les correctifs §8 + §2.2 appliqués.')
