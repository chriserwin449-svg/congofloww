// CongoFlow — Authentification + onboarding (5 questions)
import { t, tx, state, save, uid, setLang, IMG } from './core.js';
import { COMMUNES } from './data/demo.js';

const authImgs = ['concert', 'dance', 'orga', 'street', 'culture'];
const imgAuth = (id, cls = '', alt = '') => `<img src="${IMG(id)}" class="${cls}" alt="${alt}" loading="lazy" decoding="async">`;

export function renderAuth(root, nav) {
  const s = state();
  let mode = 'login';        // login | signup
  let method = 'email';      // email | phone
  let step = 'form';         // form | code | forgot
  let showPwd = false;
  let timer = null;

  root.innerHTML = `
  <div class="auth-page">
    <a href="#/" class="auth-back" id="authBack">← ${t('common.back')}</a>
    <div class="auth-visual" aria-hidden="true">
      <div class="av-slides">
        ${authImgs.map((im, i) => `<div class="av-slide ${i === 0 ? 'on' : ''}" data-i="${i}">${imgAuth('w-authm-' + im)}</div>`).join('')}
      </div>
      <div class="av-msgs">
        ${t('auth.authMsgs').map((m, i) => `<div class="av-msg ${i === 0 ? 'on' : ''}" data-i="${i}">${m}</div>`).join('')}
      </div>
      <div class="av-logo">CongoFlow</div>
    </div>
    <div class="auth-panel">
      <div class="auth-card" id="authCard">
        <div class="auth-mode">
          <button class="am-btn on" data-mode="login" role="tab">${t('auth.login')}</button>
          <button class="am-btn" data-mode="signup" role="tab">${t('auth.signup')}</button>
          <span class="am-ink"></span>
        </div>
        <div id="authBody"></div>
      </div>
      <p class="auth-foot t-small">CongoFlow · Kinshasa 🇨🇩</p>
    </div>
  </div>`;

  const $ = (q) => root.querySelector(q);
  const body = $('#authBody');

  // Rotation des images (6 s) + messages forts
  let si = 0;
  const rot = setInterval(() => {
    si = (si + 1) % authImgs.length;
    root.querySelectorAll('.av-slide').forEach(el => el.classList.toggle('on', +el.dataset.i === si));
    root.querySelectorAll('.av-msg').forEach(el => el.classList.toggle('on', +el.dataset.i === si));
  }, 6000);

  // Basculage login/signup
  root.querySelectorAll('.am-btn').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.mode === mode) return;
    mode = b.dataset.mode;
    root.querySelectorAll('.am-btn').forEach(x => x.classList.toggle('on', x === b));
    $('.am-ink').style.transform = mode === 'login' ? 'translateX(0)' : 'translateX(100%)';
    step = 'form';
    renderForm();
  }));

  function fieldErr(name, msgKey) {
    const f = body.querySelector(`[data-field="${name}"]`);
    if (!f) return;
    const msgEl = f.querySelector('.field-msg');
    f.classList.add('invalid', 'cf-shake');
    setTimeout(() => f.classList.remove('cf-shake'), 400);
    msgEl.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> ${t(msgKey)}`;
    msgEl.classList.add('show');
    f.querySelector('input, [contenteditable]')?.focus();
  }
  function clearErrs() { body.querySelectorAll('.field.invalid').forEach(f => f.classList.remove('invalid')); body.querySelectorAll('.field-msg.show').forEach(m => m.classList.remove('show')); }

  // ————— Formulaire —————
  function renderForm() {
    clearErrs();
    const isSignup = mode === 'signup';
    body.innerHTML = `
      <h1 class="t-h2 auth-title">${isSignup ? t('auth.signupTitle') : t('auth.loginTitle')}</h1>

      <div class="method-tabs" role="tablist">
        <button class="mt-btn ${method === 'email' ? 'on' : ''}" data-m="email">${t('auth.methodEmail')}</button>
        <button class="mt-btn ${method === 'phone' ? 'on' : ''}" data-m="phone">${t('auth.methodPhone')}</button>
      </div>

      ${isSignup ? `
      <div class="field" data-field="name">
        <label for="f-name">${t('auth.name')}</label>
        <input id="f-name" type="text" placeholder="${t('auth.namePlaceholder')}" autocomplete="name">
        <p class="field-msg" role="alert"></p>
      </div>` : ''}

      ${method === 'email' ? `
      <div class="field" data-field="email">
        <label for="f-email">${t('auth.email')}</label>
        <input id="f-email" type="email" placeholder="${t('auth.emailPlaceholder')}" autocomplete="email" inputmode="email">
        <p class="field-msg" role="alert"></p>
      </div>` : `
      <div class="field" data-field="phone">
        <label for="f-phone">${t('auth.phone')}</label>
        <input id="f-phone" type="tel" placeholder="${t('auth.phonePlaceholder')}" autocomplete="tel" inputmode="tel">
        <p class="field-msg" role="alert"></p>
      </div>`}

      ${method === 'email' ? `
      <div class="field" data-field="password">
        <label for="f-pwd">${t('auth.password')}</label>
        <div class="pwd-wrap">
          <input id="f-pwd" type="${showPwd ? 'text' : 'password'}" placeholder="${t('auth.passwordPlaceholder')}" autocomplete="${isSignup ? 'new-password' : 'current-password'}">
          <button type="button" class="pwd-eye" id="pwdEye" aria-label="${showPwd ? t('auth.hidePassword') : t('auth.showPassword')}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">${showPwd
              ? '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.6" stroke="currentColor" stroke-width="1.8"/>'
              : '<path d="M4 4l16 16M9.9 5.7A10.6 10.6 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a17.6 17.6 0 0 1-3.2 3.9M6.6 7.2A17.3 17.3 0 0 0 2 12s3.5 6.5 10 6.5c1.2 0 2.3-.2 3.3-.6M10 10.2a2.7 2.7 0 0 0 3.8 3.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'}</svg>
          </button>
        </div>
        <p class="field-msg" role="alert"></p>
      </div>
      ${!isSignup ? `<button class="link-btn" id="forgotBtn">${t('auth.passwordForgot')}</button>` : ''}` : ''}

      ${isSignup ? `
      <div class="field" data-field="username">
        <label for="f-user">${t('auth.username')}</label>
        <input id="f-user" type="text" placeholder="grace.k" autocomplete="username">
        <p class="field-msg" role="alert"></p>
        <p class="t-small">${t('auth.usernameHint')}</p>
      </div>
      <label class="terms" data-field="terms">
        <input type="checkbox" id="f-terms">
        <span>${t('auth.acceptTerms')}</span>
      </label>
      <p class="field-msg" role="alert"></p>` : ''}

      <button class="btn btn-primary btn-block btn-lg mt-16" id="authGo">
        <span class="ago-label">${method === 'phone' ? t('auth.continueBtn') : (isSignup ? t('auth.signupBtn') : t('auth.loginBtn'))}</span>
      </button>
      <p class="slow-hint t-small" id="slowHint">${t('auth.errSlowNetwork')}</p>`;

    // Onglets méthode
    body.querySelectorAll('.mt-btn').forEach(b => b.addEventListener('click', () => {
      method = b.dataset.m;
      renderForm();
    }));

    // Afficher/masquer mot de passe
    body.querySelector('#pwdEye')?.addEventListener('click', () => { showPwd = !showPwd; renderForm(); const p = body.querySelector('#f-pwd'); if (p) p.focus(); });
    body.querySelector('#forgotBtn')?.addEventListener('click', () => { step = 'forgot'; renderForgot(); });

    body.querySelector('#authGo').addEventListener('click', () => {
      clearErrs();
      const get = id => (body.querySelector(id)?.value || '').trim();
      if (isSignup && get('#f-name').length < 2) return fieldErr('name', 'auth.errNameRequired');
      if (method === 'email') {
        const em = get('#f-email');
        if (!em) return fieldErr('email', 'auth.errEmailRequired');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return fieldErr('email', 'auth.errEmailInvalid');
        const pwd = body.querySelector('#f-pwd')?.value || '';
        if (!pwd) return fieldErr('password', 'auth.errPasswordRequired');
        if (pwd.length < 8) return fieldErr('password', 'auth.errPasswordShort');
        if (!/\d/.test(pwd)) return fieldErr('password', 'auth.errPasswordWeak');
      } else {
        const ph = get('#f-phone').replace(/[\s.-]/g, '');
        if (!ph) return fieldErr('phone', 'auth.errPhoneRequired');
        if (!/^\+?\d{9,15}$/.test(ph)) return fieldErr('phone', 'auth.errPhoneInvalid');
        if (isSignup && get('#f-name').length < 2) return fieldErr('name', 'auth.errNameRequired');
      }
      if (isSignup && !body.querySelector('#f-terms').checked) {
        const f = body.querySelector('[data-field="terms"]');
        f.classList.add('cf-shake'); setTimeout(() => f.classList.remove('cf-shake'), 400);
        const m = body.querySelector('[data-field="terms"] + .field-msg') || f.querySelector('.field-msg');
        return;
      }
      if (method === 'phone') { sendCode(get('#f-phone')); return; }
      goLogin(isSignup, get('#f-email'), body.querySelector('#f-pwd')?.value || '', get('#f-name'), get('#f-user'));
    });
  }

  // Mot de passe oublié
  function renderForgot() {
    body.innerHTML = `
      <h1 class="t-h2 auth-title">${t('auth.passwordReset')}</h1>
      <div class="field" data-field="email">
        <label for="f-email2">${t('auth.email')}</label>
        <input id="f-email2" type="email" placeholder="${t('auth.emailPlaceholder')}">
        <p class="field-msg" role="alert"></p>
      </div>
      <button class="btn btn-primary btn-block btn-lg mt-16" id="resetGo">${t('auth.passwordReset')}</button>
      <button class="link-btn mt-12 center" id="backBtn">${t('common.back')}</button>`;
    body.querySelector('#backBtn').addEventListener('click', () => { step = 'form'; renderForm(); });
    body.querySelector('#resetGo').addEventListener('click', () => {
      const em = (body.querySelector('#f-email2').value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return fieldErr('email', 'auth.errEmailInvalid');
      toast(t('auth.passwordResetSent'), 'ok');
      step = 'form'; renderForm();
    });
  }

  // Code SMS (simulation)
  let code = '', phone = '';
  function sendCode(ph) {
    phone = ph;
    code = String(Math.floor(100000 + Math.random() * 900000));
    step = 'code';
    renderCode();
    // Notification simulée du code (démo)
    setTimeout(() => toast(`SMS ${t('auth.phoneCode')}: ${code}`, ''), 900);
  }
  function renderCode(resendS = 30) {
    body.innerHTML = `
      <h1 class="t-h2 auth-title">${t('auth.phoneCode')}</h1>
      <p class="t-body">${t('auth.phoneCodeSent')} <strong>${phone}</strong>.</p>
      <p class="t-small mt-8">${t('auth.phoneCodeHint')}</p>
      <div class="field mt-16" data-field="code">
        <input id="f-code" type="text" inputmode="numeric" maxlength="6" placeholder="${t('auth.phoneCodePlaceholder')}" class="code-input" autocomplete="one-time-code">
        <p class="field-msg" role="alert"></p>
      </div>
      <button class="btn btn-primary btn-block btn-lg mt-16" id="verifyGo">${t('auth.verifyBtn')}</button>
      <button class="link-btn mt-12 center" id="resendBtn" ${resendS > 0 ? 'disabled' : ''}>${resendS > 0 ? t('auth.resendIn', { s: resendS }) : t('auth.resendCode')}</button>
      <button class="link-btn mt-8 center" id="backM">${t('common.back')}</button>`;
    body.querySelector('#f-code').focus();
    body.querySelector('#backM').addEventListener('click', () => { step = 'form'; renderForm(); });
    body.querySelector('#verifyGo').addEventListener('click', () => {
      const v = (body.querySelector('#f-code').value || '').trim();
      if (!v) return fieldErr('code', 'auth.errCodeRequired');
      if (v !== code) return fieldErr('code', 'auth.errCodeInvalid');
      // Connexion/réinscription par téléphone réussie
      finalize(mode === 'signup', phone + '@sms.cd', 'demo-' + Math.random().toString(36).slice(2, 6), 'Demo ' + phone.slice(-4), 'u' + phone.slice(-4));
    });
    const rs = body.querySelector('#resendBtn');
    if (resendS > 0) {
      timer = setInterval(() => {
        resendS--;
        if (resendS <= 0) { clearInterval(timer); rs.disabled = false; rs.textContent = t('auth.resendCode'); return; }
        rs.textContent = t('auth.resendIn', { s: resendS });
      }, 1000);
    } else rs.addEventListener('click', () => sendCode(phone));
  }

  // ————— Connexion / inscription (e-mail) —————
  function goLogin(isSignup, email, pwd, name, username) {
    const btn = body.querySelector('#authGo');
    const label = btn.querySelector('.ago-label');
    const started = Date.now();
    let slowT = setTimeout(() => body.querySelector('#slowHint')?.classList.add('show'), 4000);
    btn.disabled = true; label.style.display = 'none';
    btn.insertAdjacentHTML('afterbegin', '<span class="btn-spinner" aria-hidden="true"></span>');
    setTimeout(() => {
      clearTimeout(slowT);
      // Comptes démo : préremplis
      const s = state();
      const existing = s.user && s.user.email === email;
      const known = ['demo@congoflow.cd', 'grace@congoflow.cd'].includes(email.toLowerCase());
      const wrongPwd = pwd !== 'demo1234' && !existing;
      if (!isSignup && wrongPwd && !known && !existing) {
        // mot de passe incorrect → la carte vibre
        btn.querySelector('.btn-spinner')?.remove(); label.style.display = ''; btn.disabled = false;
        $('#authCard').classList.add('cf-vibrate');
        setTimeout(() => $('#authCard').classList.remove('cf-vibrate'), 500);
        const f = body.querySelector('[data-field="password"]') || body.querySelector('[data-field="email"]');
        const m = f.querySelector('.field-msg');
        m.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> ${t('auth.errWrongPassword')}`;
        m.classList.add('show'); f.classList.add('invalid');
        return;
      }
      // coche de réussite
      btn.querySelector('.btn-spinner')?.remove();
      btn.insertAdjacentHTML('afterbegin', '<svg class="check-draw play" width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5.5 5.5L20 6.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
      setTimeout(() => finalize(isSignup, email, pwd, name || 'Grâce Kabuya', username || ('u' + uid('x').slice(-6))), 650);
    }, 900 + Math.random() * 500);
  }

  function finalize(isSignup, email, pwd, name, userId) {
    const s = state();
    s.user = { id: 'me', name, username: (name || 'demo').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) + '.k', email, verified: false, followers: 0, following: 0, posts: 0, bio: { fr: '', en: '', ln: '' }, color: '#9B1C28', since: Date.now() };
    save();
    nav(isSignup ? 'onboarding' : 'feed');
  }

  renderForm();
  return () => { clearInterval(rot); clearInterval(timer); };
}

// ———————————————————— Onboarding : 5 questions ————————————————————
export function renderOnboarding(root, nav) {
  const s = state();
  const cats = Object.keys(t('feed.categories'));
  const catNames = t('feed.categories');
  const answers = { cats: [], area: '', when: '', budget: '', role: '' };
  let q = 0;

  root.innerHTML = `
  <div class="onboarding">
    <div class="ob-head">
      <div class="ob-dots" id="obDots">${[0, 1, 2, 3, 4].map(i => `<span class="${i === 0 ? 'on' : ''}"></span>`).join('')}</div>
      <button class="link-btn" id="obSkip">${t('onboarding.skip')}</button>
    </div>
    <div class="ob-card card" id="obCard"></div>
  </div>`;

  const $ = (q) => root.querySelector(q);
  const card = $('#obCard');
  const dots = () => root.querySelectorAll('.ob-dots span').forEach((d, i) => d.classList.toggle('on', i === q));

  const questions = [
    // Q1 : types d'événements (choix multiples)
    () => { card.innerHTML = `
      <h2 class="t-h2 ob-title">${t('onboarding.q1')}</h2>
      <p class="t-body">${t('onboarding.q1hint')}</p>
      <div class="ob-chips wrap">${cats.map(c => `<button class="tag-chip ob-cat" data-c="${c}">${catNames[c]}</button>`).join('')}</div>
      <button class="btn btn-primary btn-block btn-lg mt-24" id="obNext">${t('common.next')}</button>`;
      card.querySelectorAll('.ob-cat').forEach(b => b.addEventListener('click', () => {
        b.classList.toggle('sel');
        const c = b.dataset.c;
        answers.cats = answers.cats.includes(c) ? answers.cats.filter(x => x !== c) : [...answers.cats, c];
      }));
      $('#obNext').addEventListener('click', next); },
    // Q2 : commune
    () => { card.innerHTML = `
      <h2 class="t-h2 ob-title">${t('onboarding.q2')}</h2>
      <div class="ob-chips wrap">${COMMUNES.map((c, i) => `<button class="tag-chip ob-com" data-c="${c}">${c}</button>`).join('')}</div>
      <button class="btn btn-primary btn-block btn-lg mt-24" id="obNext">${t('common.next')}</button>`;
      card.querySelectorAll('.ob-com').forEach(b => b.addEventListener('click', () => {
        card.querySelectorAll('.ob-com').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); answers.area = b.dataset.c;
      }));
      $('#obNext').addEventListener('click', next); },
    // Q3 : semaine / week-end
    () => { card.innerHTML = `
      <h2 class="t-h2 ob-title">${t('onboarding.q3')}</h2>
      <div class="ob-big-choices">${[['week', t('onboarding.q3week')], ['weekend', t('onboarding.q3weekend')], ['both', t('onboarding.q3both')]].map(([v, l]) => `<button class="ob-big" data-v="${v}">${l}</button>`).join('')}</div>
      <button class="btn btn-primary btn-block btn-lg mt-24" id="obNext">${t('common.next')}</button>`;
      card.querySelectorAll('.ob-big').forEach(b => b.addEventListener('click', () => { card.querySelectorAll('.ob-big').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); answers.when = b.dataset.v; }));
      $('#obNext').addEventListener('click', next); },
    // Q4 : budget
    () => { card.innerHTML = `
      <h2 class="t-h2 ob-title">${t('onboarding.q4')}</h2>
      <div class="ob-big-choices">${[['free', t('onboarding.q4free')], ['small', t('onboarding.q4small')], ['premium', t('onboarding.q4premium')]].map(([v, l]) => `<button class="ob-big" data-v="${v}">${l}</button>`).join('')}</div>
      <button class="btn btn-primary btn-block btn-lg mt-24" id="obNext">${t('common.next')}</button>`;
      card.querySelectorAll('.ob-big').forEach(b => b.addEventListener('click', () => { card.querySelectorAll('.ob-big').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); answers.budget = b.dataset.v; }));
      $('#obNext').addEventListener('click', next); },
    // Q5 : participer / organiser
    () => { card.innerHTML = `
      <h2 class="t-h2 ob-title">${t('onboarding.q5')}</h2>
      <div class="ob-big-choices">${[['attend', t('onboarding.q5attend')], ['organize', t('onboarding.q5organize')], ['both', t('onboarding.q5both')]].map(([v, l]) => `<button class="ob-big" data-v="${v}">${l}</button>`).join('')}</div>
      <button class="btn btn-primary btn-block btn-lg mt-24" id="obFinish">${t('onboarding.finish')}</button>`;
      card.querySelectorAll('.ob-big').forEach(b => b.addEventListener('click', () => { card.querySelectorAll('.ob-big').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); answers.role = b.dataset.v; }));
      $('#obFinish').addEventListener('click', finish); },
  ];

  function show() { dots(); card.classList.remove('ob-in'); void card.offsetWidth; card.classList.add('ob-in'); questions[q](); }
  function next() { if (q < 4) { q++; show(); } }
  function finish() {
    s.onboarding = answers; save();
    toast(t('onboarding.savedToast'), 'ok');
    nav('feed');
  }
  $('#obSkip').addEventListener('click', () => { s.onboarding = null; save(); toast(t('onboarding.skippedToast')); nav('feed'); });

  show();
}
