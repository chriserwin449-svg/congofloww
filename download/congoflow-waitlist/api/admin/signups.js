// CongoFlow Waitlist — GET /api/admin/signups  (liste paginée, stats)
// POST /api/admin/signups?action=toggle   (marquer contacté / non contacté)
// POST /api/admin/signups?action=delete   (suppression sur demande RGPD — saisie du nom requise)
// Chaque requête vérifie la session côté serveur : sans session valide, RIEN n'est accessible.
const { init, ensureSchema } = require('../../lib/db');
const { verifySessionCookie, securityHeaders } = require('../../lib/security');

function auth(req, res) {
  const sess = verifySessionCookie(req.headers && req.headers.cookie);
  if (!sess) { res.status(401).json({ ok: false, error: 'noSession' }); return null; }
  return sess;
}

function cleanStr(v, max = 60) {
  return typeof v === 'string' ? v.replace(/[%_\\]/g, ' ').trim().slice(0, max) : '';
}

module.exports = async function handler(req, res) {
  Object.entries(securityHeaders({
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  })).forEach(([k, v]) => res.setHeader(k, v));

  if (!auth(req, res)) return;
  if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ ok: false }); }

  try {
    await ensureSchema();
    const db = init();

    if (req.method === 'POST') {
      const action = req.body && req.body.action;
      const id = parseInt(req.body && req.body.id, 10);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ ok: false });
      if (action === 'toggle') {
        await db`UPDATE signups SET contacted = NOT contacted WHERE id = ${id}`;
        return res.status(200).json({ ok: true });
      }
      if (action === 'delete') {
        // suppression volontaire : exiger le nom exact (double confirmation)
        const name = cleanStr(req.body.name, 80);
        if (!name) return res.status(400).json({ ok: false, error: 'nameRequired' });
        const rows = await db`DELETE FROM signups WHERE id = ${id} AND lower(name) = lower(${name}) RETURNING id`;
        return res.status(200).json({ ok: true, deleted: rows.length });
      }
      return res.status(400).json({ ok: false, error: 'badAction' });
    }

    // ——— GET : filtres, recherche, tri, pagination ———
    const q = req.query || {};
    const search = cleanStr(q.q, 60);
    const city = cleanStr(q.city, 40);
    const contacted = q.contacted === 'yes' ? true : q.contacted === 'no' ? false : null;
    const sortOk = { newest: 'created_at DESC', oldest: 'created_at ASC', name: 'name ASC', city: 'city ASC' };
    const order = sortOk[q.sort] || sortOk.newest;
    const page = Math.max(1, parseInt(q.page, 10) || 1);
    const perPage = 50;

    const where = [];
    const params = [];
    if (search) { where.push('(name ILIKE $' + (params.length + 1) + ' OR email ILIKE $' + (params.length + 1) + ' OR phone ILIKE $' + (params.length + 1) + ')'); params.push('%' + search + '%'); }
    if (city) { where.push('city = $' + (params.length + 1)); params.push(city); }
    if (contacted !== null) { where.push('contacted = $' + (params.length + 1)); params.push(contacted); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';

    // requêtes séparées, toujours paramétrées
    const list = await db.unsafe(`SELECT id, name, email, phone, whatsapp, city, lang, source, contacted, created_at
      FROM signups ${whereSql} ORDER BY ${order} LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`, params);
    const [{ total }] = await db.unsafe(`SELECT count(*)::int AS total FROM signups ${whereSql}`, params);
    const byLang = await db`SELECT lang, count(*)::int AS n FROM signups GROUP BY lang ORDER BY n DESC`;
    const byDay = await db`SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::int AS n
      FROM signups GROUP BY 1 ORDER BY 1 DESC LIMIT 30`;
    const [{ total: grandTotal }] = await db`SELECT count(*)::int AS total FROM signups`;

    return res.status(200).json({
      ok: true, page, perPage, total, grandTotal,
      rows: list, byLang, byDay,
    });
  } catch (e) {
    console.error('[admin/signups]', e && e.message);
    return res.status(500).json({ ok: false, error: 'serverError' });
  }
};
