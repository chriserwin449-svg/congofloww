// CongoFlow V1.5.1 — ÉCRAN D'OUVERTURE, chorégraphie exacte :
// ① le point tombe du dessus, rebondit légèrement, se fixe ;
// ② l'anneau intérieur arrive depuis la DROITE à vitesse normale ;
// ③ le grand arc arrive depuis la GAUCHE, même vitesse ;
// ④ les deux tournent comme une roue TRÈS VITE puis ralentissent lentement
//    (fantômes 25 %/12 % pour la sensation de vitesse) ;
// ⑤ « CongoFlow » apparaît à la fin, lettre par lettre ;
// ⑥ on entre dans la LP : cercle qui révèle la page, logo glisse vers la barre.
// Une fois par session, ignorable (clic/toucher/Échap), version courte si
// mouvement réduit / économie de données / appareil faible.
// Réglages : localStorage cf_splash_off=1 ou ?intro=off ; ?intro=premium force.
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
        '<div class="cfi-logo">' + ARCS(0) + '</div>' +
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

    // « CongoFlow » : lettre par lettre (35 ms de décalage)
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
      }
    }
    function skip() { if (!relayed) relay(320); }   // ignorable : clic/toucher/Échap
    L.addEventListener('click', skip);
    addEventListener('keydown', function (e) { if (e.key === 'Escape') skip(); });

    // ——— ⑥ entrée dans la LP : cercle qui révèle la page + logo vers la barre ———
    function relay(dur) {
      if (relayed) return; relayed = true;
      dur = dur || 700;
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
      if (app) {
        try {
          app.style.position = 'relative'; app.style.zIndex = '10000';
          app.animate([
            { clipPath: 'circle(0% at 50% 44%)', filter: 'blur(10px)', transform: 'scale(1.04)' },
            { clipPath: 'circle(150vmax at 50% 44%)', filter: 'blur(0px)', transform: 'scale(1)' }
          ], { duration: dur, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
        } catch (e) {}
      }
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
      // ① 0 → 0,5 s : le point tombe du dessus, rebondit légèrement, se fixe
      dot.animate([
        { transform: 'translateY(-14vh) scale(.6)', opacity: 0 },
        { transform: 'translateY(0) scale(1)', opacity: 1, offset: .8 },
        { transform: 'translateY(-3vh) scale(1.05,.9)', opacity: 1, offset: .9 },
        { transform: 'translateY(0) scale(.94,1.12)', opacity: 1 },
        { transform: 'translateY(0) scale(1)', opacity: 1 }
      ], { duration: 500, easing: 'cubic-bezier(.55,0,.7,.4)', fill: 'forwards' });
      // ② 0,55 → 1 s : l'anneau arrive depuis la DROITE (vitesse normale)
      T(550, function () {
        ring.animate([
          { transform: 'translateX(64px)', opacity: 0 },
          { transform: 'translateX(0)', opacity: 1 }
        ], { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
      });
      // ③ 1,05 → 1,5 s : le grand arc arrive depuis la GAUCHE (même vitesse)
      T(1050, function () {
        arc.animate([
          { transform: 'translateX(-64px)', opacity: 0 },
          { transform: 'translateX(0)', opacity: 1 }
        ], { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
      });
      // ④ 1,55 → 3,05 s : la roue tourne TRÈS VITE puis ralentit lentement
      //    (fort départ, longue décélération — orientation finale = logo exact)
      T(1550, function () {
        var E = 'cubic-bezier(.14,.58,.16,1)';
        [ring].concat(ghosts.map(function (g) { return g.querySelector('.cfi-ring'); })).forEach(function (el) {
          el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(1080deg)' }], { duration: 1500, easing: E, fill: 'forwards' });
        });
        [arc].concat(ghosts.map(function (g) { return g.querySelector('.cfi-arc'); })).forEach(function (el) {
          el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-720deg)' }], { duration: 1500, easing: E, fill: 'forwards' });
        });
        ghosts.forEach(function (g) { g.style.opacity = g.classList.contains('gh1') ? .25 : .12; });
      });
      // ⑤ 3,0 → 3,45 s : « CongoFlow » apparaît À LA FIN, lettre par lettre
      T(3000, function () { word.classList.add('go'); });
      // ⑥ 3,45 s : entrée dans la LP — page prête ? sinon respiration (max 6 s)
      T(3450, function () {
        if (document.readyState === 'complete' || document.querySelector('.l-band, .hero')) relay();
        else {
          logo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 1500, iterations: 3, easing: 'ease-in-out' });
          var waited = 0;
          (function breathe() {
            if (done) return;
            if (document.readyState === 'complete' || waited >= 2550) relay();
            else { waited += 250; setTimeout(breathe, 250); }
          })();
        }
      });
      T(6000, function () { relay(320); });   // garde-fou absolu
    }
  } catch (e) {}
})();
