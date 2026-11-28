// CongoFlow Waitlist — accès base de données (Neon serverless ou postgres standard)
// Les requêtes sont TOUJOURS paramétrées (aucune concaténation de chaîne SQL).
const { neon } = (() => {
  try { return require('@neondatabase/serverless'); } catch { return { neon: null }; }
})();
const { postgres } = (() => {
  try { return require('postgres'); } catch { return { postgres: null }; }
})();

let sql = null;

function init() {
  if (sql) return sql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL manquant');
  if (url.includes('neon.tech') && neon) {
    // Neon HTTP driver : serverless-friendly, pas de pool TCP à gérer
    const n = neon(url);
    sql = (strings, ...values) => n(strings.join('?'), values);
    sql.raw = n;
    return sql;
  }
  // Postgres standard (local / autre hébergeur) : pool avec limites raisonnables
  const pool = postgres(url, { max: 5, idle_timeout: 20, connect_timeout: 10 });
  sql = pool;
  return sql;
}

// Schéma : créé à la demande si absent (idempotent)
async function ensureSchema() {
  const db = init();
  await db`
    CREATE TABLE IF NOT EXISTS signups (
      id            BIGSERIAL PRIMARY KEY,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL,
      phone         TEXT NOT NULL,
      whatsapp      TEXT NOT NULL,
      city          TEXT NOT NULL,
      lang          TEXT NOT NULL DEFAULT 'fr',
      source        TEXT NOT NULL DEFAULT 'direct',
      contacted     BOOLEAN NOT NULL DEFAULT FALSE,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      consent_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  await db`CREATE UNIQUE INDEX IF NOT EXISTS signups_email_uniq ON signups (email)`;
  await db`CREATE UNIQUE INDEX IF NOT EXISTS signups_phone_uniq ON signups (phone)`;
  await db`CREATE INDEX IF NOT EXISTS signups_created_idx ON signups (created_at DESC)`;
  await db`CREATE INDEX IF NOT EXISTS signups_city_idx ON signups (city)`;
  // audience sans cookies : simple compteurs d'événements (visite / début / succès)
  await db`
    CREATE TABLE IF NOT EXISTS analytics_events (
      id       BIGSERIAL PRIMARY KEY,
      kind     TEXT NOT NULL,
      lang     TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
  await db`CREATE INDEX IF NOT EXISTS analytics_kind_idx ON analytics_events (kind, created_at DESC)`;
}

module.exports = { init, ensureSchema };
