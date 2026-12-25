// CongoFlow V1.5 — ÉCRAN D'OUVERTURE (§5, timeline exacte) — « le billet qui s'ouvre »
// 0,0-0,5 point tombe + rebond • 0,5-0,85 anneau « boum » • 0,85-1,2 grand arc •
// 1,2-2,5 rotation +1080°/-720° (fantômes 25 %/12 %) • 2,5-2,75 boum + onde •
// 2,65-3,15 mot lettre par lettre • 3,15-3,85 relais : cercle clip-path révèle la
// page, logo glisse vers la barre • 3,9 fin. Une fois par session, ignorable
// (clic/toucher/Échap), version courte 1,2 s si mouvement réduit / économie de
// données / appareil faible. Réglages : localStorage cf_splash_off=1 ou ?intro=off.
(function () {
  'use strict';
  try {
    var q = location.search || '';
    var FORCE = /intro=(premium|simple|off)/.exec(q);
    if (localStorage.getItem('cf_splash_off') === '1' && !FORCE) return;
    if (FORCE && FORCE[1] === 'off') return;
    var hash = location.hash || '#/';
    if (hash !== '#/' && hash !== '#' && hash !== '') return;   // splash = landing uniquement
    if (sessionStorage.getItem('cf_splash_v15') && !FORCE) return;
    sessionStorage.setItem('cf_splash_v15', '1');

    var conn = navigator.connection || {};
    var weak = matchMedia('(prefers-reduced-motion: reduce)').matches
      || conn.saveData || (navigator.deviceMemory || 4) <= 2 || (navigator.hardwareConcurrency || 4) <= 2;
    var SHORT = FORCE ? (FORCE[1] === 'simple') : weak;   // ?intro=… SURVOLE la détection
    var PREM = !SHORT && (!FORCE || FORCE[1] === 'premium');

    function ARCS(rot) {
      return '<svg viewBox="0 0 200 200" style="transform:rotate(' + rot + 'deg)">' +
        '<circle class="cfi-dot" cx="100" cy="100" r="13"/>' +
        '<circle class="cfi-ring" cx="100" cy="100" r="37"/>' +
        '<path class="cfi-arc" d="M42 158 A74 74 0 1 1 158 158" stroke-linecap="round"/>' +
      '</svg>';
    }
    var L = document.createElement('div');
    L.id = 'cf-intro';
    L.setAttribute('aria-hidden', 'true');
    L.innerHTML =
      '<div class="cfi-stage">' +
        '<div class="cfi-ghost gh2">' + ARCS(12) + '</div>' +
        '<div class="cfi-ghost gh1">' + ARCS(6) + '</div>' +
        '<div class="cfi-logo">' + ARCS(0) + '<span class="cfi-wave"></span></div>' +
        '<div class="cfi-word" id="cfiWord"></div>' +
      '</div>';
    document.documentElement.style.overflow = 'hidden';
    (document.body || document.documentElement).prepend(L);
    var dot = L.querySelector('.cfi-logo .cfi-dot');
    var ring = L.querySelector('.cfi-logo .cfi-ring');
    var arc = L.querySelector('.cfi-logo .cfi-arc');
    var logo = L.querySelector('.cfi-logo');
    var ghosts = [].slice.call(L.querySelectorAll('.cfi-ghost'));
    var word = L.querySelector('#cfiWord');
    var app = document.getElementById('app');
    var done = false, relayed = false;

    // ——— le mot, lettre par lettre (35 ms de décalage, animation CSS) ———
    'CongoFlow'.split('').forEach(function (ch, i) {
      var s = document.createElement('span');
      s.textContent = ch;
      s.style.animationDelay = (i * 35) + 'ms';
      word.appendChild(s);
    });

    function finish() {
      if (done) return; done = true;
      L.remove();
      document.documentElement.style.overflow = '';
      if (app) {
        app.style.clipPath = ''; app.style.zIndex = ''; app.style.position = '';
        try { app.getAnimations().forEach(a => a.cancel()); } catch (e) {}   // sécurité : zéro effet résiduel
      }
    }
    // ignorable : clic, toucher (le clic couvre le toucher), Échap
    function skip() { if (!relayed) relay(320); }
    L.addEventListener('click', skip);
    addEventListener('keydown', function (e) { if (e.key === 'Escape') skip(); });

    // ——— relais (§5, 3,15→3,85) : cercle qui révèle la page, logo vers la barre ———
    function relay(dur) {
      if (relayed) return; relayed = true;
      dur = dur || 700;
      try { app.style.position = 'relative'; app.style.zIndex = '9998'; } catch (e) {}
      try {
        var nav = document.querySelector('.lnav-logo svg') || document.querySelector('.lnav-logo');
        var lr = logo.getBoundingClientRect();
        if (nav && PREM) {
          var nr = nav.getBoundingClientRect();
          var sc = Math.max(12, nr.width) / Math.max(1, lr.width);
          logo.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: 'translate(' + (nr.left + nr.width / 2 - (lr.left + lr.width / 2)) + 'px,' + (nr.top + nr.height / 2 - (lr.top + lr.height / 2)) + 'px) scale(' + sc.toFixed(3) + ')', opacity: .95 }
          ], { duration: dur, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
        } else {
          logo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, fill: 'forwards' });
        }
        word.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.min(300, dur), fill: 'forwards' });
      } catch (e) {}
      // l'app apparaît en douceur (aucun effet résiduel sur #app) et le calque
      // splash s'efface : entrée dans la LP garantie, quelle que soit la hauteur de page
      if (app) {
        try {
          app.animate([
            { opacity: 0, transform: 'scale(1.015)', filter: 'blur(6px)' },
            { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }
          ], { duration: dur, easing: 'cubic-bezier(.65,0,.35,1)' });
        } catch (e) {}
      }
      try {
        L.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      } catch (e) {}
      setTimeout(finish, dur + 60);
    }

    // ——— horloge unique ———
    var T = function (ms, fn) { setTimeout(fn, ms); };
    if (SHORT) {
      // version courte (1,2 s) : point + logo, révélation en fondu
      [dot, ring, arc].forEach(function (el) { el.style.opacity = '1'; });
      logo.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' });
      T(360, function () { relay(840); });
    } else {
      // 0,00 → 0,50 : le point tombe de 14 vh, rebondit une fois (écrasement), se pose
      dot.animate([
        { transform: 'translateY(-14vh) scale(.6)', opacity: 0 },
        { transform: 'translateY(0) scale(1)', opacity: 1, offset: .8 },
        { transform: 'translateY(-3vh) scale(1.05,.9)', opacity: 1, offset: .9 },
        { transform: 'translateY(0) scale(.94,1.12)', opacity: 1 },
        { transform: 'translateY(0) scale(1)', opacity: 1 }
      ], { duration: 500, easing: 'cubic-bezier(.55,0,.7,.4)', fill: 'forwards' });
      // 0,50 → 0,85 : anneau intérieur (boum printanier)
      T(500, function () { ring.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }); });
      // 0,85 → 1,20 : grand arc (deuxième position)
      T(850, function () { arc.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' }); });
      // 1,20 → 2,50 : rotations — UNE SEULE animation chacune, sens inverses
      T(1200, function () {
        var E = 'cubic-bezier(.7,0,.2,1)';
        [ring].concat(ghosts.map(function (g) { return g.querySelector('.cfi-ring'); })).forEach(function (el) {
          el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(1080deg)' }], { duration: 1300, easing: E, fill: 'forwards' });
        });
        [arc].concat(ghosts.map(function (g) { return g.querySelector('.cfi-arc'); })).forEach(function (el) {
          el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-720deg)' }], { duration: 1300, easing: E, fill: 'forwards' });
        });
        ghosts.forEach(function (g) { g.style.opacity = g.classList.contains('gh1') ? .25 : .12; });
      });
      // 2,50 → 2,75 : boum (échelle 1→1,07→1) + onde rouge sombre + fantômes s'effacent
      T(2500, function () {
        logo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: .5 }, { transform: 'scale(1)' }], { duration: 250, easing: 'ease-out' });
        ghosts.forEach(function (g) { g.animate([{ opacity: getComputedStyle(g).opacity }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); });
        L.querySelector('.cfi-wave').animate([{ transform: 'scale(1)', opacity: .7 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
      });
      // 2,65 → 3,15 : « CongoFlow » lettre par lettre
      T(2650, function () { word.classList.add('go'); });
      // 3,15 → 3,85 : relais — si la page n'est pas prête : respiration (max 6 s)
      T(3150, function () {
        if (document.readyState === 'complete' || document.querySelector('.l-band, .hero')) relay();
        else {
          logo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 1500, iterations: 3, easing: 'ease-in-out' });
          var waited = 0;
          (function breathe() {
            if (done) return;
            if (document.readyState === 'complete' || waited >= 2850) relay();
            else { waited += 250; setTimeout(breathe, 250); }
          })();
        }
      });
      T(6000, function () { relay(320); });   // garde-fou absolu
    }
  } catch (e) {}
})();
