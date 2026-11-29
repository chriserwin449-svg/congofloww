#!/usr/bin/env python3
# Adaptation waitlist simple : i18n 3 langues, validation, API, admin, sécurité (code 1010)
import json, re

BASE = '/home/z/my-project/scripts/congoflow-waitlist'

# ————— 1. i18n : textes simplifiés —————
I18N = {
 'fr': {
  'eta': 'Bientôt à Kinshasa, Lubumbashi, Boma et partout au Congo',
  'titleA': 'CongoFlow arrive.', 'titleB': 'Sois le', 'titleAccent': 'premier', 'titleC': 'à le savoir.',
  'subtitle': "Les événements de ta ville, au même endroit. Laisse ton nom, ton e-mail et ton numéro WhatsApp : on te prévient dès l'ouverture. Zéro spam, que du concret.",
  'cta': "Me prévenir à l'ouverture", 'sending': 'Un instant…',
  'nameLabel': 'Nom complet', 'namePh': 'Ex. Grace Kabila',
  'emailLabel': 'E-mail', 'emailPh': 'toi@exemple.com',
  'whatsappLabel': 'Numéro WhatsApp', 'whatsappPh': '+243 81 234 5678',
  'privacyNote': "On n'utilise tes coordonnées que pour te prévenir du lancement.",
  'privacy': 'Confidentialité',
  'errors': {
   'nameRequired': 'Entre ton nom', 'emailInvalid': "Cet e-mail ne semble pas valide",
   'phoneInvalid': 'Ce numéro ne semble pas valide',
   'offline': 'Oups, la connexion a coupé. On réessaie…', 'slow': 'La connexion est lente, patience…',
   'failed': "On n'a pas pu enregistrer ton inscription. Réessaie dans un instant.",
   'tooFast': "Trop d'envois d'un coup. Attends un instant puis réessaie."
  },
  'thanks': {
   'title': 'Merci {name} !',
   'text': "Tu es sur la liste. On te prévient dès que CongoFlow ouvre ses portes.",
   'line2': 'Garde un œil sur ton téléphone : on te contacte très bientôt.'
  },
  'admin': 'Administration',
 },
 'en': {
  'eta': 'Coming soon to Kinshasa, Lubumbashi, Boma and all over Congo',
  'titleA': 'CongoFlow is coming.', 'titleB': 'Be the', 'titleAccent': 'first', 'titleC': 'to know.',
  'subtitle': "Your city's events, all in one place. Leave your name, email and WhatsApp number — we'll tell you the moment we open. No spam, ever.",
  'cta': 'Notify me at launch', 'sending': 'One moment…',
  'nameLabel': 'Full name', 'namePh': 'e.g. Grace Kabila',
  'emailLabel': 'Email', 'emailPh': 'you@example.com',
  'whatsappLabel': 'WhatsApp number', 'whatsappPh': '+243 81 234 5678',
  'privacyNote': "We only use your details to tell you about the launch.",
  'privacy': 'Privacy',
  'errors': {
   'nameRequired': 'Enter your name', 'emailInvalid': "This email doesn't look valid",
   'phoneInvalid': "This number doesn't look valid",
   'offline': 'Oops, connection dropped. Retrying…', 'slow': 'Slow connection, hang on…',
   'failed': "We couldn't save your signup. Please try again shortly.",
   'tooFast': 'Too many submissions. Wait a moment and try again.'
  },
  'thanks': {
   'title': 'Thank you {name}!',
   'text': "You're on the list. We'll tell you as soon as CongoFlow opens its doors.",
   'line2': "Keep an eye on your phone: we'll be in touch very soon."
  },
  'admin': 'Administration',
 },
 'ln': {
  # ⚠️ TRADUCTION DE TRAVAIL — à faire relire par un locuteur natif de lingala
  'eta': 'Ekelaki na Kinshasa, Lubumbashi, Boma mpe na Congo mobimba',
  'titleA': 'CongoFlow euti.', 'titleB': 'Kala', 'titleAccent': 'ya liboso', 'titleC': 'oyeba yango.',
  'subtitle': 'Makambo ya ville na yo, na esika moko. Tika nkombo na yo, e-mail na yo mpe numéro ya WhatsApp : tobenga yo na ouverture. Ezali na spam te.',
  'cta': 'Benga ngai na ouverture', 'sending': 'Séko moke…',
  'nameLabel': 'Nkombo na yo mobimba', 'namePh': 'Ndakisa: Grace Kabila',
  'emailLabel': 'E-mail', 'emailPh': 'yo@ndakisa.com',
  'whatsappLabel': 'Numéro ya WhatsApp', 'whatsappPh': '+243 81 234 5678',
  'privacyNote': 'Tozali kosalela yo mpo na koyebisa yo ouverture nde.',
  'privacy': 'Bobombami',
  'errors': {
   'nameRequired': 'Kotisa nkombo na yo', 'emailInvalid': 'E-mail oyo ekoki kozala malamu te',
   'phoneInvalid': 'Numero oyo ekoki kozala malamu te',
   'offline': 'Aïe, connexion ekataki. Tozali komeka lisusu…', 'slow': 'Connexion malembu, zela moke…',
   'failed': 'Tokoki kobomba inscription na yo te. Meka lisusu na seko moke.',
   'tooFast': 'Bitindi ebele penza. Zela moke, meka lisusu.'
  },
  'thanks': {
   'title': 'Merci {name} !',
   'text': 'Ozali na liste. Toyebebisaka yo ntango CongoFlow efungwami.',
   'line2': 'Tala telefone na yo: tolingi kobenga yo mbala moko.'
  },
  'admin': 'Administration',
 }
}
# lib/i18n.js (commonjs pour tests) + public/i18n.js (var I18N pour le navigateur)
body = json.dumps(I18N, ensure_ascii=False, indent=2)
open(f'{BASE}/lib/i18n.js', 'w', encoding='utf-8').write(
  '// CongoFlow Waitlist — traductions. Le lingala (ln) est une traduction de travail :\n'
  '// ⚠️ À FAIRE RELIRE PAR UN LOCUTEUR NATIF avant mise en ligne.\nmodule.exports = ' + body + ';\n')
open(f'{BASE}/public/i18n.js', 'w', encoding='utf-8').write(
  '// CongoFlow Waitlist — traductions navigateur.\n'
  '// Le lingala (ln) est une traduction de travail : ⚠️ à faire relire par un locuteur natif.\n'
  'var I18N = ' + body + ';\n')
print('i18n OK')

# ————— 2. validate.js : 3 champs (nom, e-mail, WhatsApp) —————
v = open(f'{BASE}/lib/validate.js', encoding='utf-8').read()
v = v.replace("""  const phone = normalizePhone(body.dial, body.phone);
  if (!phone) return { ok: false, field: 'phone', key: 'phoneInvalid' };

  let whatsapp = phone;
  if (body.sameWhatsapp === false) {
    whatsapp = normalizePhone(body.dial, body.whatsapp);
    if (!whatsapp) return { ok: false, field: 'whatsapp', key: 'phoneInvalid' };
  }

  const city = CITIES.includes(body.city) ? body.city : null;
  if (!city) return { ok: false, field: 'city', key: 'cityRequired' };

  if (body.consent !== true) return { ok: false, field: 'consent', key: 'consentRequired' };

  const lang = LANGS.includes(body.lang) ? body.lang : 'fr';
  let source = typeof body.source === 'string' ? body.source.trim().slice(0, MAX.source) : 'direct';
  if (!/^[a-zA-Z0-9_.:-]{1,60}$/.test(source)) source = 'direct';

  return { ok: true, data: { name, email, phone, whatsapp, city, lang, source } };""",
"""  // WhatsApp = numéro principal (indicatif +243 ajouté si absent)
  const phone = normalizePhone(body.dial, body.whatsapp || body.phone);
  if (!phone) return { ok: false, field: 'whatsapp', key: 'phoneInvalid' };

  const lang = LANGS.includes(body.lang) ? body.lang : 'fr';
  let source = typeof body.source === 'string' ? body.source.trim().slice(0, MAX.source) : 'direct';
  if (!/^[a-zA-Z0-9_.:-]{1,60}$/.test(source)) source = 'direct';

  return { ok: true, data: { name, email, phone, whatsapp: phone, city: '', lang, source } };""")
open(f'{BASE}/lib/validate.js', 'w', encoding='utf-8').write(v)
print('validate OK')

# ————— 3. subscribe.js : mapping simplifié —————
s = open(f'{BASE}/api/subscribe.js', encoding='utf-8').read()
s = s.replace("""      INSERT INTO signups (name, email, phone, whatsapp, city, lang, source, consent_at)
      VALUES (${d.name}, ${d.email}, ${d.phone}, ${d.whatsapp}, ${d.city}, ${d.lang}, ${d.source}, now())""",
"""      INSERT INTO signups (name, email, phone, whatsapp, city, lang, source, consent_at)
      VALUES (${d.name}, ${d.email}, ${d.phone}, ${d.whatsapp}, ${d.city}, ${d.lang}, ${d.source}, now())""")
# (le mapping reste identique : d.phone = numéro WhatsApp normalisé)
open(f'{BASE}/api/subscribe.js', 'w', encoding='utf-8').write(s)
print('subscribe OK (inchangé)')

# ————— 4. security.js : code admin dès 4 caractères (ex. 1010) —————
sec = open(f'{BASE}/lib/security.js', encoding='utf-8').read()
sec = sec.replace("if (typeof code !== 'string' || code.length < 8 || code.length > 128) return false;",
                  "if (typeof code !== 'string' || code.length < 4 || code.length > 128) return false;")
open(f'{BASE}/lib/security.js', 'w', encoding='utf-8').write(sec)
print('security OK (min 4 → 1010 accepté)')

# ————— 5. admin/signups.js : stats par langue au lieu de ville —————
a = open(f'{BASE}/api/admin/signups.js', encoding='utf-8').read()
a = a.replace("const byCity = await db`SELECT city, count(*)::int AS n FROM signups GROUP BY city ORDER BY n DESC`;",
              "const byLang = await db`SELECT lang, count(*)::int AS n FROM signups GROUP BY lang ORDER BY n DESC`;")
a = a.replace("rows: list, byCity, byDay,", "rows: list, byLang, byDay,")
open(f'{BASE}/api/admin/signups.js', 'w', encoding='utf-8').write(a)
print('admin API OK')

# ————— 6. admin/index.html : colonnes WhatsApp + carte par langue + filtre ville retiré —————
h = open(f'{BASE}/public/admin/index.html', encoding='utf-8').read()
h = h.replace("""      <thead><tr>
        <th>Nom</th><th>E-mail</th><th>Téléphone</th><th>WhatsApp</th><th>Ville</th>
        <th>Langue</th><th>Source</th><th>Contacté</th><th>Date</th><th></th>
      </tr></thead>""",
"""      <thead><tr>
        <th>Nom</th><th>E-mail</th><th>WhatsApp</th>
        <th>Langue</th><th>Source</th><th>Contacté</th><th>Date</th><th></th>
      </tr></thead>""")
h = h.replace("""      return '<tr>' +
        '<td>' + esc(r.name) + '</td>' +
        '<td>' + esc(r.email) + '</td>' +
        '<td class="phone">' + esc(r.phone) + '</td>' +
        '<td>' + esc(r.whatsapp) + '</td>' +
        '<td>' + esc(r.city) + '</td>' +
        '<td>' + r.lang.toUpperCase() + '</td>' +""",
"""      return '<tr>' +
        '<td>' + esc(r.name) + '</td>' +
        '<td>' + esc(r.email) + '</td>' +
        '<td class="phone">' + esc(r.whatsapp || r.phone) + '</td>' +
        '<td>' + r.lang.toUpperCase() + '</td>' +""")
h = h.replace("""        '<div class="phone-big">' + esc(r.phone) + '</div>' +
        '<div class="meta">' + esc(r.email) + '<br>WhatsApp : ' + esc(r.whatsapp) + ' · ' + esc(r.city) + ' · ' + r.lang.toUpperCase() + '<br>' + esc(r.source) + ' · ' + fmtDate(r.created_at) + '</div>' +""",
"""        '<div class="phone-big">' + esc(r.whatsapp || r.phone) + '</div>' +
        '<div class="meta">' + esc(r.email) + ' · ' + r.lang.toUpperCase() + '<br>' + esc(r.source) + ' · ' + fmtDate(r.created_at) + '</div>' +""")
h = h.replace("""    <select id="fcity"><option value="">Toutes villes</option></select>
    <select id="fcontacted">""", """    <select id="fcontacted">""")
h = h.replace("""  ['fcity', 'fcontacted', 'fsort'].forEach""", """  ['fcontacted', 'fsort'].forEach""")
h = h.replace("""    var qs = new URLSearchParams({
      q: $('fq').value, city: $('fcity').value, contacted: $('fcontacted').value,
      sort: $('fsort').value, page: state.page
    });""", """    var qs = new URLSearchParams({
      q: $('fq').value, contacted: $('fcontacted').value,
      sort: $('fsort').value, page: state.page
    });""")
h = h.replace("""    <div class="chart"><h3>Répartition par ville</h3><div id="cityChart"></div></div>""",
              """    <div class="chart"><h3>Répartition par langue</h3><div id="langChart"></div></div>""")
h = h.replace("""    var maxC = Math.max.apply(null, state.byCity.map(function (c) { return c.n; }).concat([1]));
    $('cityChart').innerHTML = state.byCity.map(function (c) {
      return '<div class="brow"><span class="lab">' + c.city + '</span>' +""",
"""    var maxC = Math.max.apply(null, state.byLang.map(function (c) { return c.n; }).concat([1]));
    $('langChart').innerHTML = state.byLang.map(function (c) {
      return '<div class="brow"><span class="lab">' + c.lang.toUpperCase() + '</span>' +""")
h = h.replace("""    var sel = $('fcity'), cur = sel.value;
    var cities = state.byCity.map(function (c) { return c.city; });
    sel.innerHTML = '<option value="">Toutes villes</option>' + cities.map(function (c) {
      return '<option ' + (c === cur ? 'selected' : '') + '>' + c + '</option>';
    }).join('');
""", "")
h = h.replace("""      var txt = row.name + ' · ' + row.phone + ' · ' + row.email + ' · ' + row.city;""",
              """      var txt = row.name + ' · WhatsApp ' + (row.whatsapp || row.phone) + ' · ' + row.email;""")
open(f'{BASE}/public/admin/index.html', 'w', encoding='utf-8').write(h)
print('admin HTML OK')

# ————— 7. .env.example : exemple de code 1010 —————
e = open(f'{BASE}/.env.example', encoding='utf-8').read()
e = e.replace("""# Code d'accès admin (8 caractères minimum), stocké UNIQUEMENT ici.""",
              """# Code d'accès admin (ton choix actuel : 1010 — court, change-le si tu veux plus sûr).""")
open(f'{BASE}/.env.example', 'w', encoding='utf-8').write(e)
print('.env.example OK')

# ————— 8. suppression du téléphone + affiches (page simple) —————
import os
for f in ['public/phone.css', 'public/poster-1.webp', 'public/poster-2.webp', 'public/poster-3.webp']:
    p = f'{BASE}/{f}'
    if os.path.exists(p): os.remove(p); print('supprimé', f)
print('FINI')
