// CongoFlow V1.5 — Micro-interactions signatures (§4.3), derrière réglage.
// 1  Bouton magnétique (CTAs principaux, + du dock) — pointeur précis uniquement
// 2  Onglet glissant ÉLASTIQUE (deux temps : bord avant puis bord arrière)
// 4  Bouton → barre de progression : window.__cfProgress(btn, promesse)
// 7  Inclinaison des cartes selon la VITESSE du pointeur (ordinateur)
// 8  Cœur liquide : window.__cfLiquidHeart(élémentCœur, aimé)
// Tout respecte prefers-reduced-motion (désactivé) et se coupe entièrement via
// localStorage cf_motion_off=1 (§0 : réglage facile à désactiver).
(function () {
  'use strict';
  const CFG = { magnet: false, elastic: true, tilt: true, heart: true, progress: true };  // magnet retiré (demande utilisateur)
  try {
    if (localStorage.getItem('cf_motion_off') === '1') Object.keys(CFG).forEach(k => { CFG[k] = false; });
  } catch (e) {}
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const SPRING = 'cubic-bezier(.34,1.56,.64,1)';

  // ————— 1. Bouton magnétique —————
  if (CFG.magnet && FINE && !REDUCED) {
    const R = 80, MAX = 10;
    document.addEventListener('pointermove', e => {
      document.querySelectorAll('.btn-magnet').forEach(btn => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) - Math.max(r.width, r.height) / 2;
        if (d < R) {
          const k = 1 - Math.max(0, d) / R;                       // 1 à contact → 0 au bord
          const tx = Math.max(-MAX, Math.min(MAX, dx * k * 0.18 * 6));
          const ty = Math.max(-MAX, Math.min(MAX, dy * k * 0.18 * 6));
          btn.classList.add('magnet-on');
          btn.style.setProperty('--mx', tx.toFixed(1) + 'px');    // le bouton suit
          btn.style.setProperty('--my', ty.toFixed(1) + 'px');
          btn.style.setProperty('--mtx', (tx * 1.6).toFixed(1) + 'px');   // le texte suit 1,6×
          btn.style.setProperty('--mty', (ty * 1.6).toFixed(1) + 'px');
        } else if (btn.classList.contains('magnet-on')) {
          btn.classList.remove('magnet-on');                      // retour avec rebond 400 ms (CSS)
          btn.style.removeProperty('--mx'); btn.style.removeProperty('--my');
          btn.style.removeProperty('--mtx'); btn.style.removeProperty('--mty');
        }
      });
    }, { passive: true });
  }

  // ————— 2. Onglet élastique : le bord AVANT part (260 ms), le bord ARRIÈRE
  // le rattrape avec 90 ms de retard → étirement puis contraction.
  // window.__cfElasticInk(indicateur, rectAvant, rectAprès) — transform seul.
  if (CFG.elastic && !REDUCED) {
    window.__cfElasticInk = function (ink, from, to) {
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
    };
  }

  // ————— 4. Bouton → barre de progression (puis coche, puis libellé) —————
  window.__cfProgress = function (btn, work) {
    if (!btn || !work || !CFG.progress || REDUCED || !btn.isConnected) return work;
    const label = btn.innerHTML;
    const w = Math.round(btn.getBoundingClientRect().width);
    btn.classList.add('is-progress');
    btn.style.minWidth = w + 'px';
    btn.innerHTML = '<span class="cfp-bar" aria-hidden="true"></span>';
    const bar = btn.querySelector('.cfp-bar');
    try {
      bar.animate([{ width: '0%' }, { width: '84%' }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
    } catch (e) {}
    const restore = html => {
      btn.innerHTML = html;
      btn.classList.remove('is-progress');
      btn.style.minWidth = '';
    };
    return Promise.resolve(work).then(
      res => {
        try {
          bar.animate([{ width: '84%' }, { width: '100%' }], { duration: 160, fill: 'forwards' });
        } catch (e) {}
        setTimeout(() => {
          const done = window.__CF_T ? window.__CF_T()('common.done') : 'Terminé';
          btn.classList.remove('is-progress');
          btn.classList.add('is-done');
          btn.innerHTML = '<svg class="cfp-check" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg> ' + done;
          setTimeout(() => restore(label), 800);
        }, 180);
        return res;
      },
      err => { restore(label); throw err; }
    );
  };

  // ————— 7. Inclinaison selon la vitesse du pointeur —————
  if (CFG.tilt && FINE && !REDUCED) {
    let vx = 0, vy = 0, lx = null, ly = null, lt = 0;
    document.addEventListener('pointermove', e => {
      const now = performance.now();
      if (lx != null) {
        const dt = Math.max(8, now - lt);
        vx = (e.clientX - lx) / dt;    // px/ms (vitesse)
        vy = (e.clientY - ly) / dt;
      }
      lx = e.clientX; ly = e.clientY; lt = now;
    }, { passive: true });
    setInterval(() => { vx *= 0.75; vy *= 0.75; }, 90);   // amortit quand le pointeur s'arrête
    document.addEventListener('pointerover', e => {
      const card = e.target.closest && e.target.closest('.exp-cell, .pc-card, .pillar, .benefit, .trend-item, .promo-inner');
      if (!card) return;
      const rx = Math.max(-8, Math.min(8, vy * 11));
      const ry = Math.max(-8, Math.min(8, vx * 11));
      const sk = Math.max(-3, Math.min(3, vx * 4));
      card.style.transition = '';
      card.style.transform = `perspective(700px) rotateX(${(-rx).toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) skewX(${sk.toFixed(1)}deg)`;
      clearTimeout(card._tiltT);
      card._tiltT = setTimeout(() => {                     // retour en ressort (raideur ~170, amortissement ~14)
        card.style.transition = `transform 460ms ${SPRING}`;
        card.style.transform = '';
        setTimeout(() => { card.style.transition = ''; }, 480);
      }, 130);
    }, { passive: true });
  }

  // ————— 8. Cœur liquide : un liquide rouge sombre monte avec un bord ondulé —————
  window.__cfLiquidHeart = function (el, liked) {
    if (!el || !CFG.heart || REDUCED) return;
    if (!liked) {                                          // retrait : se vide en 400 ms
      try { el.animate([{ opacity: 1 }, { opacity: .8 }, { opacity: 1 }], { duration: 400 }); } catch (e) {}
      return;
    }
    try {
      el.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
        { duration: 900, easing: SPRING }
      );
      const liq = el.querySelector('.cf-liquid');
      if (liq) {                                           // vague : monte, oscille 2×, se pose
        liq.animate([
          { transform: 'translateY(105%)' },
          { transform: 'translateY(22%) skewX(-8deg)' },
          { transform: 'translateY(30%) skewX(6deg)' },
          { transform: 'translateY(24%) skewX(-4deg)' },
          { transform: 'translateY(26%) skewX(2deg)' },
          { transform: 'translateY(25%) skewX(0)' }
        ], { duration: 900, easing: 'ease-in-out', fill: 'forwards' });
      }
    } catch (e) {}
  };
})();
