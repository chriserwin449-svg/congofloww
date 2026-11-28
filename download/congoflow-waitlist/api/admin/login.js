// CongoFlow Waitlist — POST /api/admin/login
// Le code est vérifié UNIQUEMENT ici (côté serveur). Aucun code dans le navigateur.
const { verifyAdminCode, adminAttempt, clientIp, securityHeaders, createSessionCookie } = require('../../lib/security');

module.exports = async function handler(req, res) {
  Object.entries(securityHeaders({ 'Cache-Control': 'no-store' })).forEach(([k, v]) => res.setHeader(k, v));
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }

  const ip = clientIp(req);
  const att = adminAttempt(ip);
  if (att.blocked) {
    res.setHeader('Retry-After', String(att.retryAfter));
    return res.status(429).json({ ok: false, error: 'locked', retryAfter: att.retryAfter });
  }

  const code = req.body && typeof req.body.code === 'string' ? req.body.code : '';
  // petit délai artificiel : rend le brute-force moins rentable
  await new Promise(r => setTimeout(r, 300));
  if (!verifyAdminCode(code)) {
    att.record();
    console.warn(`[admin] échec code IP=${ip}`);
    return res.status(401).json({ ok: false, error: 'badCode' });
  }
  // succès : session httpOnly 20 min
  res.setHeader('Set-Cookie', createSessionCookie());
  return res.status(200).json({ ok: true });
};
