#!/usr/bin/env node
// CongoFlow — injection de la clé de carte au déploiement Vercel (§9).
// Build Command Vercel : `node vercel-inject-key.mjs`
// Lit CF_MAP_KEY (Environment Variable) et remplace le marqueur __MAP_KEY__
// dans congoflow.html ET index.html. La clé ne JAMAIS écrite dans le dépôt :
// ce fichier ne contient que le marqueur.
import fs from 'fs';

const KEY = process.env.CF_MAP_KEY || '';
if (!KEY) {
  console.log('ℹ CF_MAP_KEY absente — la carte affichera « Clé de carte manquante » (comportement voulu).');
  process.exit(0);
}
for (const f of ['congoflow.html', 'index.html']) {
  if (!fs.existsSync(f)) continue;
  const html = fs.readFileSync(f, 'utf8');
  if (html.includes('__MAP_KEY__')) {
    fs.writeFileSync(f, html.replaceAll('__MAP_KEY__', KEY));
    console.log(`✓ ${f} : clé injectée (marqueur remplacé).`);
  } else {
    console.log(`ℹ ${f} : aucun marqueur (déjà injecté ?).`);
  }
}
