#!/usr/bin/env python3
# V1.5.1 — (4) boutons pilule partout, (2bis) plus d'aimant sur le bouton +,
# (5) onde du cœur liquide qui SE POSE (animation finie), (6) onglet élastique
# directionnel (bord avant part, l'arrière rattrape), (7) dates Explorer :
# choisir un jour mène automatiquement à la liste du jour.
import re
ROOT = '/home/z/my-project/scripts/congoflow'

def patch(path, pairs, label=''):
    src = open(path, encoding='utf-8').read()
    for old, new, n in pairs:
        assert old in src, f'ANCRE INTROUVABLE ({label}) dans {path} :\n--- {old[:110]}'
        src = src.replace(old, new, n)
    open(path, 'w', encoding='utf-8').write(src)
    print(f'✓ {path.split("/")[-1]} ({label}) : {len(pairs)} correctifs')

# ————— (4) boutons : TOUS en pilule, comme avant —————
patch(f'{ROOT}/src/css/theme.css', [
    (""".btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border-radius: 12px; padding: 13px 26px;""",
     """.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border-radius: var(--r-pill); padding: 13px 26px;""", 1),
], 'boutons pilule')

# ————— (2bis) plus d'animation magnétique sur le bouton + —————
patch(f'{ROOT}/src/motion.js', [
    ("document.querySelectorAll('.btn-magnet, .dock-add').forEach(btn => {",
     "document.querySelectorAll('.btn-magnet').forEach(btn => {", 1),
], 'démagnétise le +')
patch(f'{ROOT}/src/css/theme.css', [
    (".btn-magnet, .dock-add { will-change: transform; }",
     ".btn-magnet { will-change: transform; }", 1),
    (""".btn-magnet.magnet-on, .dock-add.magnet-on {""",
     """.btn-magnet.magnet-on {""", 1),
    (""".btn-magnet.magnet-on > *, .dock-add.magnet-on > * { transform: translate(var(--mtx, 0), var(--mty, 0)); }""",
     """.btn-magnet.magnet-on > * { transform: translate(var(--mtx, 0), var(--mty, 0)); }""", 1),
    (""".btn-magnet:not(.magnet-on), .dock-add:not(.magnet-on) { transition: transform 400ms cubic-bezier(.2,.9,.3,1.3); }""",
     """.btn-magnet:not(.magnet-on) { transition: transform 400ms cubic-bezier(.2,.9,.3,1.3); }""", 1),
], 'CSS aimant')

# ————— (5) cœur liquide : l'onde oscille puis SE POSE (animation finie) —————
patch(f'{ROOT}/src/css/theme.css', [
    ("""  border-radius: 45%;
  animation: cf-wave 1.1s ease-in-out infinite;   /* bord ondulé qui oscille */
}
@keyframes cf-wave { 0% { transform: rotate(0deg); } 25% { transform: rotate(3deg); } 50% { transform: rotate(-1deg); } 75% { transform: rotate(2deg); } 100% { transform: rotate(0deg); } }
@media (prefers-reduced-motion: reduce) { .cf-liquid::before { animation: none; } }""",
     """  border-radius: 45%;
  /* le liquide monte, oscille deux fois, puis se pose (animation FINIE) */
  animation: cf-wave 1.9s cubic-bezier(.45,0,.3,1) 1 forwards;
}
@keyframes cf-wave {
  0% { transform: rotate(0deg); }
  12% { transform: rotate(4deg); }     /* monte, penche à droite */
  30% { transform: rotate(-3.5deg); }   /* oscillation 1 */
  46% { transform: rotate(2.5deg); }    /* oscillation 2, plus faible */
  60% { transform: rotate(-1.2deg); }   /* s'amortit… */
  75% { transform: rotate(.5deg); }     /* …et se pose */
  100% { transform: rotate(0deg); }     /* immobile */
}
@media (prefers-reduced-motion: reduce) { .cf-liquid::before { animation: none; } }""", 1),
], 'cœur se pose')

# ————— (6) onglet élastique DIRECTIONNEL : l'avant part, l'arrière rattrape —————
patch(f'{ROOT}/src/motion.js', [
    ("""    window.__cfElasticInk = function (ink, from, to) {
      if (!ink || !from || !to) return;
      try {
        const dx = from.left - to.left;
        const sx = from.width / to.width;
        ink.animate([
          { transform: `translateX(${dx}px) scaleX(${sx})`, transformOrigin: 'left center', offset: 0 },
          { transform: `translateX(${dx * 0.2}px) scaleX(${(from.width + (to.width - from.width) * 0.8) / to.width})`, transformOrigin: 'left center', offset: 0.55 },
          { transform: 'translateX(0) scaleX(1)', transformOrigin: 'left center', offset: 1 }
        ], { duration: 350, easing: 'cubic-bezier(.3,.9,.3,1)' });
      } catch (e) {}
    };""",
     """    window.__cfElasticInk = function (ink, from, to) {
      if (!ink || !from || !to) return;
      try {
        const right = to.left > from.left + 1;    // vers la droite ?
        const dx = from.left - to.left;
        const sx = from.width / to.width;
        // vers la droite : le bord AVANT (droit) part le premier — l'arrière
        // reste en place ; vers la gauche : le bord gauche part le premier.
        const mid = right
          ? { transform: `translateX(${dx}px) scaleX(${(to.width - dx) / to.width})` }   // arrière immobile, avant au nouveau bord
          : { transform: `translateX(0px) scaleX(${(from.width + -dx) / to.width})` };  // avant (gauche) déjà parti
        ink.animate([
          { transform: `translateX(${dx}px) scaleX(${sx})`, offset: 0 },
          { ...mid, offset: 0.62 },
          { transform: 'translateX(0) scaleX(1)', offset: 1 }
        ], { duration: 340, easing: 'cubic-bezier(.3,.9,.3,1)' });
      } catch (e) {}
    };""", 1),
], 'encre directionnelle')

# ————— (7) Explorer : choisir une date → la liste du jour s'affiche et
#           l'écran y glisse automatiquement —————
patch(f'{ROOT}/src/explore.js', [
    ("""  root.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
    const d = new Date(b.dataset.day + 'T12:00:00');
    selDate = d;
    root.querySelectorAll('[data-day]').forEach(x => {
      const on = x.dataset.day === dayKey(selDate);
      x.classList.toggle('on', on); x.setAttribute('aria-selected', on);
    });
    renderDay();
  }));""",
     """  root.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
    const d = new Date(b.dataset.day + 'T12:00:00');
    selDate = d;
    root.querySelectorAll('[data-day]').forEach(x => {
      const on = x.dataset.day === dayKey(selDate);
      x.classList.toggle('on', on); x.setAttribute('aria-selected', on);
    });
    renderDay();
    // la date choisie mène automatiquement à la LISTE des événements du jour
    const sheet = $('#xpSheet');
    if (sheet) {
      sheet.scrollIntoView({ behavior: 'smooth', block: 'start' });
      sheet.classList.remove('pulse');
      void sheet.offsetWidth;
      sheet.classList.add('pulse');
    }
  }));""", 1),
], 'date → liste du jour')
# CSS : petit accent pulsé sur la feuille quand on choisit une date
css = open(f'{ROOT}/src/css/explore.css', encoding='utf-8').read()
css += """
/* date choisie → la feuille du jour se signalent doucement */
.xp-sheet.pulse { animation: xp-pulse 700ms var(--ease-out) 1; }
@keyframes xp-pulse { 0% { box-shadow: 0 -8px 30px rgba(14,14,16,.08), inset 0 2px 0 rgba(155,28,40,.32); } 100% { box-shadow: 0 -8px 30px rgba(14,14,16,.08); } }
@media (prefers-reduced-motion: reduce) { .xp-sheet.pulse { animation: none; } }
"""
open(f'{ROOT}/src/css/explore.css', 'w', encoding='utf-8').write(css)
print('✓ explore.css : pulse feuille du jour')
