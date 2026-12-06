// CongoFlow Waitlist — sécurité : en-têtes, code admin, limitation de débit.
// Aucun secret n'est jamais envoyé au navigateur.

const crypto = require('crypto');

// ——— En-têtes de sécurité appliqués à TOUTES les réponses ———
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

function securityHeaders(extra = {}) {
  return { ...SECURITY_HEADERS, ...extra };
}

// ——— Accès admin : le code est envoyé à CHAQUE requête (header X-Admin-Code) ———
// Pas de cookie, pas de session, donc aucune variable d'environnement requise.
// La page admin garde le code en mémoire (sessionStorage) après connexion.
function adminCodeOk(req) {
  const code = req && req.headers && req.headers['x-admin-code'];
  return verifyAdminCode(typeof code === 'string' ? code : '');
}

// ——— Vérification du code admin : scrypt en temps constant ———
// ADMIN_ACCESS_CODE (Vercel) contient soit le code, soit un hash hex "scrypt$<salt>$<hash>".
// Si la variable n'est pas configurée, le code par défaut est 1010 — l'admin reste
// accessible même sans toucher aux variables d'environnement.
function verifyAdminCode(code) {
  if (typeof code !== 'string' || code.length < 4 || code.length > 128) return false;
  const stored = process.env.ADMIN_ACCESS_CODE || '1010';
  if (stored.startsWith('scrypt$')) {
    const [, saltHex, hashHex] = stored.split('$');
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(code, salt, 32);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  }
  const a = Buffer.from(code), b = Buffer.from(stored);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// ——— Limitation de débit : fenêtre glissante en mémoire (par instance) ———
// Suffisant pour absorber les pics (chaque instance Vercel limite sa part du trafic).
const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now - b.start > windowMs) { b = { start: now, count: 0 }; buckets.set(key, b); }
  b.count++;
  if (buckets.size > 5000) { // nettoyage périodique
    for (const [k, v] of buckets) if (now - v.start > windowMs) buckets.delete(k);
  }
  return { allowed: b.count <= limit, retryAfter: Math.ceil((b.start + windowMs - now) / 1000) };
}

// ——— Blocage admin après échecs : 5 essais → 15 min, délai croissant ———
const attempts = new Map();
function adminAttempt(ip) {
  const k = ip || 'global';
  const now = Date.now();
  let a = attempts.get(k);
  if (!a || now > a.lockedUntil && a.count >= 5) { a = { count: 0, firstAt: now, lockedUntil: 0 }; attempts.set(k, a); }
  if (a.lockedUntil > now) {
    return { blocked: true, retryAfter: Math.ceil((a.lockedUntil - now) / 1000) };
  }
  return { blocked: false, record: () => {
    a.count++;
    if (a.count >= 5) {
      a.lockedUntil = now + 15 * 60 * 1000;
      a.count = 0;
      console.warn(`[admin] IP ${k} bloquée 15 min (5 échecs)`);
    } else {
      // délai croissant entre les essais : 0.5s, 1s, 2s, 4s
      a.lockedUntil = now + Math.round(500 * Math.pow(2, a.count - 1));
    }
  }};
}

// ——— IP cliente (Vercel transmet les x-forwarded-for) ———
function clientIp(req) {
  const xff = req.headers && req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff) return xff.split(',')[0].trim();
  return (req.headers && req.headers['x-real-ip']) || 'unknown';
}

module.exports = { securityHeaders, adminCodeOk, verifyAdminCode, rateLimit, adminAttempt, clientIp };
