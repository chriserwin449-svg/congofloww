// Utilitaire : génère le hash scrypt du code admin pour .env (ADMIN_ACCESS_CODE=scrypt$...)
// Usage : node lib/hash.js "MON_CODE_SECRET"
const crypto = require('crypto');
const code = process.argv[2];
if (!code || code.length < 8) { console.error('Donnez un code de 8 caractères minimum.'); process.exit(1); }
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(code, salt, 32);
console.log(`scrypt$${salt.toString('hex')}$${hash.toString('hex')}`);
