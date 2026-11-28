// CongoFlow Waitlist — validation serveur (la validation serveur fait foi)
// Longueurs maximales strictes, formats, normalisation du téléphone.

const CITIES = ['Kinshasa','Lubumbashi','Boma','Matadi','Goma','Bukavu','Kisangani',
  'Mbuji-Mayi','Kolwezi','Likasi','Kananga','Mbandaka','Tshikapa','Butembo','Uvira','Autre'];
const LANGS = ['fr','en','ln'];
const DIALS = ['+243','+242','+244','+250','+257','+255','+257','+237','+225','+221','+33','+32','+1','+44'];
const MAX = { name: 80, email: 254, phone: 20, city: 40, lang: 2, source: 60 };

// Normalisation E.164 : indicatif +243 + 9 chiffres → +243XXXXXXXXX
function normalizePhone(dial, raw) {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const d = String(dial || '+243');
  // si le numéro commence déjà par l'indicatif saisi, on le retire
  if (d.startsWith('+')) {
    const dPlain = d.slice(1);
    if (digits.startsWith('0')) digits = digits.slice(1);          // 0 local → retirer
    else if (digits.startsWith(dPlain)) digits = digits.slice(dPlain.length);
  }
  if (!/^\d{6,12}$/.test(digits)) return null;                     // 6 à 12 chiffres locaux
  return d + digits;
}

function validEmail(v) {
  if (typeof v !== 'string') return null;
  const e = v.trim().toLowerCase();
  if (e.length < 5 || e.length > MAX.email) return null;
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e)) return null;
  return e;
}

// Valide le corps complet d'une inscription. Retourne { ok, data } ou { ok:false, field, key }
function validateSignup(body) {
  if (!body || typeof body !== 'object') return { ok: false, key: 'badRequest' };
  // champ piège : tout robot qui le remplit est rejeté silencieusement (réponse 200 factice)
  if (typeof body.website === 'string' && body.website.trim() !== '') return { ok: false, honeypot: true };

  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > MAX.name) return { ok: false, field: 'name', key: 'nameRequired' };

  const email = validEmail(body.email);
  if (!email) return { ok: false, field: 'email', key: 'emailInvalid' };

  const phone = normalizePhone(body.dial, body.phone);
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

  return { ok: true, data: { name, email, phone, whatsapp, city, lang, source } };
}

module.exports = { validateSignup, normalizePhone, validEmail, CITIES, DIALS };
