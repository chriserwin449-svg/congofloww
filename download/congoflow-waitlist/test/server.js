#!/usr/bin/env node
// Serveur de test local : les handlers Vercel + un faux Postgres (pg-mem style minimal via better-sqlite3 si dispo, sinon sqlite natif)
// Objectif : tester les parcours complets sans Vercel ni Neon.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

// ——— base sqlite de test (implémente le sous-ensemble SQL utilisé) ———
const Database = require('better-sqlite3');
const dbFile = '/tmp/waitlist-test.db';
try { fs.unlinkSync(dbFile); } catch {}
const sqlite = new Database(dbFile);
sqlite.pragma('journal_mode = WAL');

function runSql(sql, params) {
  sql = sql.replace(/\bnow\(\)/g, "datetime('now')");
  sql = sql.replace(/\bFALSE\b/g, '0').replace(/\bTRUE\b/g, '1');
  // traduit les requêtes écrites pour Postgres en SQLite
  let s = sql.trim();
  // $1..$n -> ? (sqlite)
  s = s.replace(/\$(\d+)/g, '?');
  // types
  s = s.replace(/BIGSERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT');
  s = s.replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, "TEXT NOT NULL DEFAULT (datetime('now'))");
  s = s.replace(/::int/g, '');
  s = s.replace(/ILIKE/g, 'LIKE');
  s = s.replace(/to_char\(date_trunc\('day', created_at\), 'YYYY-MM-DD'\)/g, "substr(created_at, 1, 10)");
  if (/^SELECT count\(\*\)/i.test(s)) s = s.replace(/AS total/i, 'AS total');
  try {
    if (/^SELECT/i.test(s)) {
      const stmt = sqlite.prepare(s);
      return stmt.all(...params);
    }
    if (/RETURNING id$/i.test(s)) {
      const info = sqlite.prepare(s.replace(/RETURNING id$/i, '')).run(...params);
      return [{ id: Number(info.lastInsertRowid) }];
    }
    const mDel = s.match(/DELETE FROM signups WHERE (.*) RETURNING id/i);
    if (mDel) {
      const info = sqlite.prepare('DELETE FROM signups WHERE ' + mDel[1]).run(...params);
      return Array.from({ length: info.changes }, () => ({ id: 1 }));
    }
    sqlite.prepare(s).run(...params);
    return [];
  } catch (e) {
    // ON CONFLICT DO NOTHING sqlite : syntaxe différente
    if (/ON CONFLICT DO NOTHING/i.test(s)) {
      try {
        let s2 = s.replace(/RETURNING id/i, '');
        s2 = s2.replace(/ON CONFLICT DO NOTHING/i, "ON CONFLICT(email) DO NOTHING");
        // la table a 2 uniques (email, phone) : tester email puis phone
        try {
          const info = sqlite.prepare(s2).run(...params);
          return info.changes ? [{ id: Number(info.lastInsertRowid) }] : [];
        } catch (e2) {
          const s3 = s2.replace("ON CONFLICT(email) DO NOTHING", "ON CONFLICT(phone) DO NOTHING");
          const info = sqlite.prepare(s3).run(...params);
          return info.changes ? [{ id: Number(info.lastInsertRowid) }] : [];
        }
      } catch (e3) { throw e; }
    }
    throw e;
  }
}

// lib/db mock : renvoie une fonction tagged template qui enchaîne runSql
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://test:test@localhost/test';
const dbModule = path.join(__dirname, '..', 'lib', 'db.js');
const dbCode = fs.readFileSync(dbModule, 'utf8');
const mockDb = `
const runSql = global.__runSql;
function makeSql() {
  const fn = (strings, ...values) => runSql(strings.join('?').replace(/\\?/g, m => m), values);
  fn.unsafe = (q, p) => runSql(q.replace(/\\$(\\d+)/g, '?'), p || []);
  return fn;
}
let _sql = null;
module.exports = {
  init() { if (!_sql) _sql = makeSql(); return _sql; },
  ensureSchema: global.__ensureSchema,
};
`;
global.__runSql = runSql;
// ensureSchema réel traduit :
const ensureSchema = async () => {
  runSql(`CREATE TABLE IF NOT EXISTS signups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, whatsapp TEXT NOT NULL,
    city TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'fr', source TEXT NOT NULL DEFAULT 'direct',
    contacted BOOLEAN NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')),
    consent_at TEXT NOT NULL DEFAULT (datetime('now')))`, []);
  for (const [name, uniq] of [['signups_email_uniq','email'],['signups_phone_uniq','phone']]) {
    try { runSql(`CREATE UNIQUE INDEX IF NOT EXISTS ${name} ON signups (${uniq})`, []); } catch {}
  }
  runSql(`CREATE INDEX IF NOT EXISTS signups_created_idx ON signups (created_at DESC)`, []);
  runSql(`CREATE TABLE IF NOT EXISTS analytics_events (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, lang TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`, []);
};
global.__ensureSchema = ensureSchema;

// ——— charge les handlers avec le db mocké ———
const Module = require('module');
const origResolve = Module._resolveFilename;
const handlers = {};
function loadHandler(rel) {
  // remplace lib/db par le mock à la volée; les autres require résolvent
  // relativement au RÉEL dossier du handler
  const file = path.join(__dirname, '..', rel);
  const handlerDir = path.dirname(file);
  let code = fs.readFileSync(file, 'utf8');
  code = code.replace(/require\('\.\.\/lib\/db'\)/g, '__getMockDb()');
  code = code.replace(/require\('\.\.\/\.\.\/lib\/db'\)/g, '__getMockDb()');
  const m = { exports: {} };
  const localRequire = (spec) => {
    if (spec.startsWith('.')) return require(path.resolve(handlerDir, spec));
    return require(spec);
  };
  const fn = new Function('module', 'exports', 'require', '__getMockDb', code);
  fn(m, m.exports, localRequire, () => ({ init: () => mockSqlInstance(), ensureSchema }));
  return m.exports;
}
function mockSqlInstance() {
  const fn = (strings, ...values) => runSql(strings.join('?'), values);
  fn.unsafe = (q, p) => runSql(q.replace(/\$(\d+)/g, '?'), p || []);
  return fn;
}

handlers['/api/subscribe'] = loadHandler('api/subscribe.js');
handlers['/api/analytics'] = loadHandler('api/analytics.js');
handlers['/api/admin/login'] = loadHandler('api/admin/login.js');
handlers['/api/admin/signups'] = loadHandler('api/admin/signups.js');
handlers['/api/admin/export'] = loadHandler('api/admin/export.js');

// ——— serveur HTTP ———
// ADMIN_ACCESS_CODE est optionnel : sans elle, le code admin par défaut (1010) s'applique.
if (!process.env.ADMIN_ACCESS_CODE) { console.warn('[test] ADMIN_ACCESS_CODE absente → code admin par défaut 1010'); }
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'secret-de-test-32-caracteres-minimum!!';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml' };

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname.replace(/\/$/, '') || '/';
  // API
  if (handlers[p]) {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 16384) req.destroy(); });
    req.on('end', async () => {
      const parsed = body && req.headers['content-type']?.includes('json') ? JSON.parse(body) : {};
      // query string
      const query = Object.fromEntries(u.searchParams);
      // simulate Vercel
      const fakeReq = { method: req.method, headers: req.headers, body: parsed, query };
      const fakeRes = {
        statusCode: 200, headers: {},
        setHeader(k, v) { this.headers[k] = v; },
        status(c) { this.statusCode = c; return this; },
        json(o) { res.writeHead(this.statusCode, this.headers); res.end(JSON.stringify(o)); },
        send(s) { res.writeHead(this.statusCode, this.headers); res.end(s); },
      };
      try { await handlers[p](fakeReq, fakeRes); }
      catch (e) { console.error('[handler]', p, e); res.writeHead(500); res.end('{}'); }
    });
    return;
  }
  // statiques
  let file = path.join(__dirname, '..', 'public', p === '/' ? 'index.html' : p);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('404'); return; }
  const ext = path.extname(file);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(8788, () => console.log('serveur test : http://localhost:8788'));
