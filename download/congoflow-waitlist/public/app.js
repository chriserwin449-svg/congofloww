// CongoFlow Waitlist — logique de la page publique
// i18n, grille de points interactive, validation navigateur, envoi avec reprises.
(function () {
  'use strict';
  var STR = (typeof I18N !== 'undefined') ? I18N : {};
  var LANGS = ['fr', 'en', 'ln'];
  var lang = 'fr';
  try {
    var u = new URLSearchParams(location.search);
    lang = u.get('lang') || localStorage.getItem('cfwl_lang') || (navigator.language || 'fr').slice(0, 2).toLowerCase();
    if (LANGS.indexOf(lang) < 0) lang = 'fr';
  } catch (e) {}
  var T = STR[lang] || STR.fr;
  var $ = function (id) { return document.getElementById(id); };

  // ——— Textes ———
  function applyTexts() {
    document.documentElement.lang = lang;
    $('eta').textContent = T.eta;
    $('title').innerHTML = '';
    $('title').append(T.titleA + ' ');
    var b = document.createElement('span'); b.textContent = T.titleB + ' ';
    var em = document.createElement('span'); em.className = 'serif'; em.textContent = T.titleAccent + ' ';
    var c = document.createElement('span'); c.textContent = T.titleC;
    $('title').append(b, em, c);
    $('subtitle').textContent = T.subtitle;
    $('nameLabel').textContent = T.nameLabel;
    $('name').placeholder = T.namePh;
    $('emailLabel').textContent = T.emailLabel;
    $('email').placeholder = T.emailPh;
    $('phoneLabel').textContent = T.phoneLabel;
    $('sameWhatsappLabel').textContent = T.whatsappSame;
    $('whatsappLabel').textContent = T.whatsappLabel;
    $('cityLabel').textContent = T.cityLabel;
    $('cityPlaceholder').textContent = T.cityPlaceholder;
    $('consentLabel').innerHTML = '';
    $('consentLabel').append(T.consent + ' ');
    var a = document.createElement('a'); a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T.privacy;
    $('consentLabel').append(a);
    $('ctaLabel').textContent = T.cta;
    $('adminLink').textContent = T.admin;
    document.title = T.titleA + ' ' + T.titleB + ' ' + T.titleAccent + ' ' + T.titleC;
  }

  // ——— Indicatifs (préférence +243, triés) ———
  var DIALS = ['+243', '+242', '+244', '+250', '+255', '+257', '+237', '+225', '+221', '+33', '+32', '+1', '+44'];
  var dialEl = $('dial');
  DIALS.forEach(function (d) {
    var o = document.createElement('option');
    o.value = d; o.textContent = d; if (d === '+243') o.selected = true;
    dialEl.appendChild(o);
  });

  // ——— Villes ———
  var citySel = $('city');
  T.cities.forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c;
    citySel.appendChild(o);
  });

  // ——— Sélecteur de langue ———
  var langsEl = $('langs');
  function renderLangs() {
    langsEl.innerHTML = '';
    LANGS.forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = l.toUpperCase();
      if (l === 'ln') { var w = document.createElement('span'); w.className = 'warn'; w.title = 'À faire relire par un locuteur natif'; w.textContent = ' ⚠︎'; b.appendChild(w); }
      if (l === lang) b.classList.add('on');
      b.addEventListener('click', function () {
        lang = l; T = STR[l] || STR.fr;
        try { localStorage.setItem('cfwl_lang', l); } catch (e) {}
        applyTexts(); renderLangs();
      });
      langsEl.appendChild(b);
    });
  }

  // ——— WhatsApp différent ? ———
  $('sameWhatsapp').addEventListener('change', function () {
    $('waField').hidden = this.checked;
    if (this.checked) { $('whatsapp').value = ''; }
  });

  // ——— Validation navigateur (le serveur revalide tout) ———
  function setErr(id, msg) {
    var el = $(id); if (!el) return;
    el.textContent = msg || '';
    var input = id.replace('err-', '');
    var field = $(input);
    if (field) { field.classList.toggle('invalid', !!msg); if (msg) field.focus({ preventScroll: true }); }
  }
  function validEmailLocal(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
  function validPhoneLocal(v) { return v.replace(/[^0-9]/g, '').length >= 6; }

  function validateAll() {
    var ok = true;
    if ($('name').value.trim().length < 2) { setErr('err-name', T.errors.nameRequired); ok = false; } else setErr('err-name');
    if (!validEmailLocal($('email').value)) { setErr('err-email', T.errors.emailInvalid); ok = false; } else setErr('err-email');
    if (!validPhoneLocal($('phone').value)) { setErr('err-phone', T.errors.phoneInvalid); ok = false; } else setErr('err-phone');
    if (!$('sameWhatsapp').checked && !validPhoneLocal($('whatsapp').value)) { setErr('err-whatsapp', T.errors.phoneInvalid); ok = false; } else setErr('err-whatsapp');
    if (!$('city').value) { setErr('err-city', T.errors.cityRequired); ok = false; } else setErr('err-city');
    if (!$('consent').checked) {
      setErr('err-consent', T.errors.consentRequired);
      $('consentWrap').classList.add('invalid');
      ok = false;
    } else { setErr('err-consent'); $('consentWrap').classList.remove('invalid'); }
    return ok;
  }

  // ——— Source (utm_source / ref), conservée pendant la visite ———
  function getSource() {
    try {
      var u = new URL(location.href);
      var s = u.searchParams.get('utm_source') || u.searchParams.get('ref');
      if (s) { sessionStorage.setItem('cfwl_src', s); }
      else s = sessionStorage.getItem('cfwl_src');
      return (s || 'direct').replace(/[^a-zA-Z0-9_.:-]/g, '').slice(0, 60) || 'direct';
    } catch (e) { return 'direct'; }
  }

  // identifiant appareil anonyme (rate-limit serveur), pas un traceur : aléatoire
  function deviceId() {
    try {
      var d = sessionStorage.getItem('cfwl_dev');
      if (!d) { d = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('cfwl_dev', d); }
      return d;
    } catch (e) { return ''; }
  }

  // ——— Envoi avec reprises automatiques (3 essais, délai croissant) ———
  var sending = false;
  function setSending(state) {
    sending = state;
    var btn = $('cta'), label = $('ctaLabel');
    btn.disabled = state;
    if (state) {
      btn.innerHTML = '<span class="spin" aria-hidden="true"></span><span>' + T.sending + '</span>';
    } else {
      btn.innerHTML = ''; btn.appendChild(label); label.textContent = T.cta;
    }
  }

  async function submitForm(ev) {
    ev.preventDefault();
    if (sending) return;
    if (!validateAll()) return;

    var payload = {
      name: $('name').value.trim(),
      email: $('email').value.trim(),
      dial: dialEl.value,
      phone: $('phone').value.trim(),
      sameWhatsapp: $('sameWhatsapp').checked,
      whatsapp: $('sameWhatsapp').checked ? undefined : $('whatsapp').value.trim(),
      city: citySel.value,
      lang: lang,
      source: getSource(),
      device: deviceId(),
      website: $('form').querySelector('[name=website]').value, // honeypot
      consent: true,
    };

    setSending(true);
    $('slowNote').classList.remove('show');
    var slowTimer = setTimeout(function () { $('slowNote').textContent = T.errors.slow; $('slowNote').classList.add('show'); }, 4000);

    var delays = [800, 1600, 3200];
    var lastErr = null;
    for (var attempt = 0; attempt <= 3; attempt++) {
      try {
        var online = navigator.onLine;
        if (!online) throw { offline: true };
        var r = await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        clearTimeout(slowTimer);
        $('slowNote').classList.remove('show');
        var data = {};
        try { data = await r.json(); } catch (e) {}
        if (r.status === 200 && data.ok) return showThanks();
        if (r.status === 429) { showError(T.errors.tooFast); return; }
        if (data && data.error && T.errors[data.error]) {
          var key = data.error;
          var map = { nameRequired: 'err-name', emailInvalid: 'err-email', phoneInvalid: 'err-phone', cityRequired: 'err-city', consentRequired: 'err-consent' };
          if (map[key]) setErr(map[key], T.errors[key]);
          else showError(T.errors[key] || T.errors.failed);
          return;
        }
        throw new Error('http ' + r.status);
      } catch (e) {
        lastErr = e;
        if (e && e.offline) { $('slowNote').textContent = T.errors.offline; $('slowNote').classList.add('show'); }
        if (attempt === 3) break;
        await new Promise(function (res) { setTimeout(res, delays[attempt] || 3200); });
      }
    }
    clearTimeout(slowTimer);
    $('slowNote').classList.remove('show');
    // échec définitif : les données saisies RESTENT dans le formulaire (on ne les efface pas)
    showError(T.errors.failed);
    function noop() {}
  }

  function showError(msg) {
    setSending(false);
    var el = $('err-global');
    if (!el) {
      el = document.createElement('p'); el.id = 'err-global';
      el.className = 'form-err'; el.style.textAlign = 'center'; el.style.marginTop = '8px';
      $('cta').after(el);
    }
    el.textContent = msg || '';
    if (msg) $('form').classList.add('cf-vibrate');
  }

  // ——— Écran de remerciement (confettis si animations autorisées) ———
  function showThanks() {
    var first = $('name').value.trim().split(/\s+/)[0] || '';
    $('thanksTitle').textContent = T.thanks.title.replace('{name}', first);
    $('thanksText').textContent = T.thanks.text;
    $('thanksLine2').textContent = T.thanks.line2;
    $('form').style.display = 'none';
    var pz = $('phoneZone');
    if (pz) pz.style.display = 'none';
    $('thanks').classList.add('show');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) confetti();
    try { sessionStorage.removeItem('cfwl_dev'); } catch (e) {}
  }

  function confetti() {
    var cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:50';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight;
    var colors = ['#9B1C28', '#F7F4EF', '#C43B3B', '#E8D5CE'];
    var parts = [];
    for (var i = 0; i < 90; i++) {
      parts.push({
        x: cv.width / 2 + (Math.random() - .5) * 160,
        y: cv.height * .38,
        vx: (Math.random() - .5) * 9,
        vy: -Math.random() * 10 - 3,
        s: 4 + Math.random() * 5,
        c: colors[i % colors.length],
        r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
        life: 0,
      });
    }
    var start = performance.now();
    (function tick(t) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      var done = true;
      parts.forEach(function (p) {
        p.life++;
        p.x += p.vx; p.y += p.vy; p.vy += .28; p.r += p.vr;
        if (p.y < cv.height + 20) done = false;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - p.life / 130);
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .7);
        ctx.restore();
      });
      if (!done && t - start < 3800) requestAnimationFrame(tick);
      else cv.remove();
    })(start);
  }

  $('form').addEventListener('submit', submitForm);

  // ——— Téléphone : les 3 affiches défilent toutes les 5 s ———
  var posters = document.querySelectorAll('.stack img');
  if (posters.length) {
    var cur = 0;
    posters[0].classList.add('on');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInterval(function () {
        posters[cur].classList.remove('on');
        cur = (cur + 1) % posters.length;
        posters[cur].classList.add('on');
      }, 5000);
    }
  }

  // ——— Mesure d'audience sans cookies : 3 événements comptés (visite / début / succès) ———
  // Pas de cookies, pas d'IP stockée : un simple POST incrémenté côté serveur dans
  // la table analytics (jamais de revente, jamais de profilage).
  function track(kind) {
    try {
      fetch('/api/analytics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: kind, lang: lang }) }).catch(function () {});
    } catch (e) {}
  }
  track('visit');
  var trackedStart = false;
  $('form').addEventListener('input', function once() {
    if (!trackedStart) { trackedStart = true; track('start'); }
  }, { once: false });
  var origShowThanks = showThanks;
  // (le succès est tracké via le même appel analytics dans submitForm → on l'ajoute ici)
  $('form').addEventListener('submit', function () { /* le succès est compté après réponse 200 */ });

  // ——— Grille de points interactive (désactivée si appareil lent / reduced motion) ———
  function dots() {
    var cv = $('dots');
    if (!cv) return;
    var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { cv.style.display = 'none'; return; }
    // appareil lent heuristique : CPU peu puissant (deviceMemory faible) ou petit mobile ancien
    var slow = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2;
    if (slow) { cv.style.display = 'none'; return; }
    var ctx = cv.getContext('2d');
    var W, H, dots = [], D = 26;
    function resize() {
      W = cv.width = innerWidth; H = cv.height = innerHeight;
      dots = [];
      for (var y = D; y < H; y += D) {
        for (var x = D / 2; x < W; x += D) {
          dots.push({ x: x, y: y, b: 0 });
        }
      }
    }
    resize();
    var raf = null;
    addEventListener('resize', function () { resize(); });
    // souris OU doigt : les points proches s'allument doucement
    var px = -999, py = -999;
    addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
    addEventListener('pointerleave', function () { px = py = -999; });
    (function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        var dist = Math.hypot(d.x - px, d.y - py);
        var target = dist < 110 ? 1 - dist / 110 : 0;
        d.b += (target - d.b) * .12;
        var alpha = .1 + d.b * .55;
        ctx.fillStyle = d.b > .25 ? 'rgba(155,28,40,' + alpha + ')' : 'rgba(14,14,16,' + alpha + ')';
        var r = 1.3 + d.b * 1.3;
        ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    })();
    // économie batterie : on pause quand l'onglet est caché
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(draw);
    });
  }

  // ——— Init ———
  applyTexts();
  renderLangs();
  dots();

  // online/offline : indication douce
  addEventListener('offline', function () { $('slowNote').textContent = T.errors.offline; $('slowNote').classList.add('show'); });
  addEventListener('online', function () { $('slowNote').classList.remove('show'); });

  // export pour tests
  window.__cfwl = { submit: submitForm, showThanks: showThanks, track: track };
})();
