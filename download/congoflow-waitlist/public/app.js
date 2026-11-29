// CongoFlow Waitlist — logique de la page (simple) :
// textes i18n, points d'arrière-plan, validation, envoi avec reprises, remerciement.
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
    $('whatsappLabel').textContent = T.whatsappLabel;
    $('whatsapp').placeholder = T.whatsappPh;
    $('ctaLabel').textContent = T.cta;
    $('privacyNote').innerHTML = '';
    $('privacyNote').append(T.privacyNote + ' ');
    var a = document.createElement('a'); a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T.privacy;
    $('privacyNote').append(a);
    $('privacyLink').textContent = T.privacy;
    $('adminLink').textContent = T.admin;
    document.title = T.titleA + ' ' + T.titleB + ' ' + T.titleAccent + ' ' + T.titleC;
  }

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

  // ——— Validation navigateur (le serveur revalide tout) ———
  function setErr(id, msg) {
    var el = $(id); if (!el) return;
    el.textContent = msg || '';
    var field = $(id.replace('err-', ''));
    if (field) { field.classList.toggle('invalid', !!msg); if (msg) field.focus({ preventScroll: true }); }
  }
  function validEmailLocal(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
  function validPhoneLocal(v) { return v.replace(/[^0-9]/g, '').length >= 8; }

  function validateAll() {
    var ok = true;
    if ($('name').value.trim().length < 2) { setErr('err-name', T.errors.nameRequired); ok = false; } else setErr('err-name');
    if (!validEmailLocal($('email').value)) { setErr('err-email', T.errors.emailInvalid); ok = false; } else setErr('err-email');
    if (!validPhoneLocal($('whatsapp').value)) { setErr('err-whatsapp', T.errors.phoneInvalid); ok = false; } else setErr('err-whatsapp');
    return ok;
  }

  // ——— Source (utm_source / ref) ———
  function getSource() {
    try {
      var u = new URL(location.href);
      var s = u.searchParams.get('utm_source') || u.searchParams.get('ref');
      if (s) { sessionStorage.setItem('cfwl_src', s); }
      else s = sessionStorage.getItem('cfwl_src');
      return (s || 'direct').replace(/[^a-zA-Z0-9_.:-]/g, '').slice(0, 60) || 'direct';
    } catch (e) { return 'direct'; }
  }

  // identifiant appareil anonyme (rate-limit serveur), pas un traceur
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

  function showError(msg) {
    setSending(false);
    var el = $('err-global');
    if (!el) {
      el = document.createElement('p'); el.id = 'err-global';
      el.className = 'form-err'; el.style.textAlign = 'center';
      $('cta').after(el);
    }
    el.textContent = msg || '';
  }

  async function submitForm(ev) {
    ev.preventDefault();
    if (sending) return;
    if (!validateAll()) return;

    var payload = {
      name: $('name').value.trim(),
      email: $('email').value.trim(),
      whatsapp: $('whatsapp').value.trim(),   // indicatif +243 ajouté côté serveur si absent
      lang: lang,
      source: getSource(),
      device: deviceId(),
      website: $('form').querySelector('[name=website]').value, // honeypot
    };

    setSending(true);
    $('slowNote').classList.remove('show');
    var slowTimer = setTimeout(function () { $('slowNote').textContent = T.errors.slow; $('slowNote').classList.add('show'); }, 4000);

    var delays = [800, 1600, 3200];
    for (var attempt = 0; attempt <= 3; attempt++) {
      try {
        if (!navigator.onLine) throw { offline: true };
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
        if (data && data.error) {
          var map = { nameRequired: 'err-name', emailInvalid: 'err-email', phoneInvalid: 'err-whatsapp' };
          var key = data.error;
          if (map[key]) setErr(map[key], T.errors[key]);
          else showError(T.errors[key] || T.errors.failed);
          return;
        }
        throw new Error('http ' + r.status);
      } catch (e) {
        if (e && e.offline) { $('slowNote').textContent = T.errors.offline; $('slowNote').classList.add('show'); }
        if (attempt === 3) break;
        await new Promise(function (res) { setTimeout(res, delays[attempt] || 3200); });
      }
    }
    clearTimeout(slowTimer);
    $('slowNote').classList.remove('show');
    // échec définitif : les données saisies RESTENT dans le formulaire
    showError(T.errors.failed);
  }

  // ——— Remerciement ———
  function showThanks() {
    var first = $('name').value.trim().split(/\s+/)[0] || '';
    $('thanksTitle').textContent = T.thanks.title.replace('{name}', first);
    $('thanksText').textContent = T.thanks.text;
    $('thanksLine2').textContent = T.thanks.line2;
    $('form').style.display = 'none';
    $('thanks').classList.add('show');
    try { sessionStorage.removeItem('cfwl_dev'); } catch (e) {}
  }

  $('form').addEventListener('submit', submitForm);

  // ——— Mesure d'audience sans cookies (visite / début / succès) ———
  function track(kind) {
    try {
      fetch('/api/analytics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: kind, lang: lang }) }).catch(function () {});
    } catch (e) {}
  }
  track('visit');
  var trackedStart = false;
  $('form').addEventListener('input', function () {
    if (!trackedStart) { trackedStart = true; track('start'); }
  });

  // ——— Grille de points interactive (seule animation d'ambiance) ———
  function dots() {
    var cv = $('dots');
    if (!cv) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cv.style.display = 'none'; return; }
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) { cv.style.display = 'none'; return; }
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
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(draw);
    });
  }

  // ——— Init ———
  applyTexts();
  renderLangs();
  dots();

  addEventListener('offline', function () { $('slowNote').textContent = T.errors.offline; $('slowNote').classList.add('show'); });
  addEventListener('online', function () { $('slowNote').classList.remove('show'); });

  window.__cfwl = { submit: submitForm };
})();
