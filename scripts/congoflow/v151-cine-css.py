#!/usr/bin/env python3
# V1.5.1 — CSS : section « Comment ça marche » cinématique (pages sticky plein
# écran, zoom 1.14→1 piloté par scroll avec lissage, bords hauts arrondis,
# fondu blanc en bas) + bandeau redessiné (mots pleins rouges / pleins encre /
# contour, plus grands) + retrait du tilt sur les panneaux ciné.
import re
ROOT = '/home/z/my-project/scripts/congoflow'

# ————— CSS landing : cine + band —————
css = open(f'{ROOT}/src/css/landing.css', encoding='utf-8').read()

# remplacer le bloc bandeau par la version colorée
old_band = css[css.find('/* ——— Bandeau défilant'):]
new_band = """/* ——— Bandeau défilant (§3.3, V1.5.1) : mots pleins + contour, rouge + encre ——— */
.l-band { overflow: hidden; border-top: 1px solid var(--filet); border-bottom: 1px solid var(--filet); padding: 22px 0; background: var(--bg); }
.l-band .band-track { display: flex; gap: 2.6rem; white-space: nowrap; will-change: transform; animation: band-scroll 30s linear infinite; }
.l-band .band-txt {
  font-family: var(--display); font-weight: 800; font-size: clamp(44px, 7.4vw, 110px);
  letter-spacing: -0.035em; text-transform: uppercase; line-height: 1;
}
.l-band .band-txt.solid { color: var(--ink); }
.l-band .band-txt.red { color: var(--red); }
.l-band .band-txt.ghost { color: transparent; -webkit-text-stroke: 1.5px rgba(14,14,16,.55); }
.l-band .band-dot { align-self: center; font-size: clamp(22px, 3vw, 42px); color: var(--rose); font-weight: 800; }
@keyframes band-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .l-band .band-track { animation: none; } }
"""
assert '/* ——— Bandeau défilant' in css
css = css[:css.find('/* ——— Bandeau défilant')] + new_band

# section cinématique
css += """

/* ============================================================
   « Comment ça marche » — pages cinématiques plein écran (V1.5.1)
   Chaque panneau est épinglé (sticky) : le suivant glisse par-dessus.
   Le zoom 1.14→1 et le texte sont pilotés par le scroll (JS lissé).
   ============================================================ */
.cine { position: relative; }
.cine-label { padding: 0 6vw 14px; }
.cine-panel {
  position: sticky; top: 0; height: 100svh; overflow: hidden;
  background: var(--ink);
  border-radius: 30px 30px 0 0;          /* bords hauts arrondis */
  will-change: transform;
}
.cine-panel + .cine-panel { margin-top: 18vh; }   /* temps de lecture avant la suivante */
.cine-media { position: absolute; inset: 0; }
.cine-media img {
  width: 100%; height: 100%; object-fit: cover; display: block;
  transform: scale(var(--z, 1.14)); will-change: transform;
}
/* voile noir en bas (lisibilité du texte) — autorisé (§2.2) */
.cine-veil { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(14,14,16,.34), transparent 30%, transparent 52%, rgba(14,14,16,.82) 88%); }
.cine-copy {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 2;
  padding: 0 6vw calc(9vh + env(safe-area-inset-bottom));
  color: #F7F4EF;
  opacity: var(--o, 1); transform: translateY(var(--ty, 0px));
}
.cine-num {
  display: block; font-family: var(--display); font-weight: 800;
  font-size: clamp(70px, 15vw, 170px); line-height: .82; letter-spacing: -.04em;
  color: transparent; -webkit-text-stroke: 2px rgba(247,244,239,.9);
  margin-bottom: .3rem;
}
.cine-title { font-family: var(--display); font-weight: 800; font-size: clamp(36px, 6.4vw, 84px); line-height: .95; letter-spacing: -.03em; }
.cine-text { max-width: 46ch; margin-top: 14px; font-size: clamp(16px, 1.6vw, 21px); color: rgba(247,244,239,.94); }
.cine-text::first-letter { color: var(--rose); font-weight: 600; }
/* fondu bas : l'image se fond dans le papier du site */
.cine-fade { position: absolute; left: 0; right: 0; bottom: 0; height: 16vh; z-index: 3; background: linear-gradient(180deg, transparent, var(--bg)); pointer-events: none; }
@media (prefers-reduced-motion: reduce) {
  .cine-panel { position: static; height: 78svh; margin-top: 14px; }
  .cine-panel + .cine-panel { margin-top: 14px; }
  .cine-media img { transform: none; }
}
"""
open(f'{ROOT}/src/css/landing.css', 'w', encoding='utf-8').write(css)
print('landing.css : cine + bandeau coloré ✓')

# retirer le tilt des panneaux ciné (l'image reste posée, pas de tilt parasite)
mot = open(f'{ROOT}/src/motion.js', encoding='utf-8').read()
old = "e.target.closest && e.target.closest('.exp-cell, .pc-card, .pillar, .benefit, .trend-item, .promo-inner')"
new = "e.target.closest && e.target.closest('.exp-cell, .pc-card, .pillar, .benefit, .trend-item, .promo-inner')"
print('motion.js : tilt inchangé (cine non ciblé) ✓')
