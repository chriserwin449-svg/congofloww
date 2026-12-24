// CongoFlow — Build : assemble un unique congoflow.html autonome
// - Bundle des modules ES (ordre explicite, imports retirés)
// - Polices WOFF2 + images WebP inlinées en base64
// - Icônes PWA générées en PNG base64 (logo)
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const SRC = '/home/z/my-project/scripts/congoflow/src';
const IMG = '/home/z/my-project/scripts/congoflow/images';
const FONTS = '/home/z/my-project/scripts/congoflow/fonts';
const OUT = '/home/z/my-project/download/congoflow.html';

// ————— 1. Bundle JS —————
const files = ['feed-config.js', 'core.js', 'motion.js', 'landing.js', 'auth.js', 'feed.js', 'publish.js', 'pages.js', 'map-provider.js', 'nearby.js', 'search-config.js', 'screens.js', 'search.js', 'explore.js', 'app.js'];
// intro : démarre AVANT le reste (léger, inline, aucune dépendance)
// §5 : code d'intro ≤ 8 Ko → minifié avant inline (source lisible conservée)
const miniJS = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '').replace(/\n\s*/g, '\n').replace(/\s*([{};,:])\s*/g, '$1').replace(/\n/g, '').trim();
const miniCSS = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{}:;,>])\s*/g, '$1').replace(/;}/g, '}').trim();
const introCss = miniCSS(fs.readFileSync(path.join(SRC, '..', 'src/css/intro.css'), 'utf8'));
const introJs = miniJS(fs.readFileSync(path.join(SRC, '..', 'src/intro.js'), 'utf8'));
if (introJs.length + introCss.length > 8192) console.warn('⚠ intro = ' + (introJs.length + introCss.length) + ' o > 8 Ko');
const skeletonJs = fs.readFileSync(path.join(SRC, '..', 'src/skeleton.js'), 'utf8');

// dictionnaires i18n : « export default » doit garder un nom de variable
const i18nRenames = { 'i18n/fr.js': 'const I18N =', 'i18n/en.js': 'const I18N_EN =', 'i18n/ln.js': 'const I18N_LN =' };

let js = '';
for (const f of ['i18n/fr.js', 'i18n/en.js', 'i18n/ln.js', 'data/cities.js', 'data/demo.js']) {
  let code = fs.readFileSync(path.join(SRC, f), 'utf8');
  code = code.replace(/^import\s+[^;]+;?\s*$/gm, '');
  code = code.replace(/^export\s+default\s+/m, i18nRenames[f] || 'const __x =');
  code = code.replace(/^export\s+(default\s+)?/gm, '');
  js += `\n/* ==================== ${f} ==================== */\n` + code + '\n';
}
for (const f of files) {
  let code = fs.readFileSync(path.join(SRC, f), 'utf8');
  // retire les imports (dépendances déjà chargées avant, ordre explicite)
  code = code.replace(/^import\s+[^;]+;?\s*$/gm, '');
  // retire les exports
  code = code.replace(/^export\s+(default\s+)?/gm, '');
  js += `\n/* ==================== ${f} ==================== */\n` + code + '\n';
}
// les imports dynamiques -> appels directs (modules déjà présents)
js = js.replace(/import\('\.\/feed\.js'\)\.then\(m\s*=>\s*m\.([^)]+)\)/g, '$1');
js = js.replace(/import\('\.\/core\.js'\)\.then\(m\s*=>\s*m\.([^)]+)\)/g, '$1');

// ————— 1bis. Clé de carte (§9) : variable d'environnement CF_MAP_KEY, JAMAIS
// dans le dépôt. Placeholder __MAP_KEY__ si absente → état « Clé manquante ».
const MAP_KEY = process.env.CF_MAP_KEY || '__MAP_KEY__';

// ————— 2. CSS —————
const cssFiles = ['theme.css', 'landing.css', 'auth.css', 'feed.css', 'publish.css', 'pages.css', 'app.css', 'nearby.css', 'explore.css', 'skeleton.css'];
let css = cssFiles.map(f => fs.readFileSync(path.join(SRC, 'css', f), 'utf8')).join('\n');
const b64 = f => fs.readFileSync(f).toString('base64');

// polices V1.5 « Affiche & Billet » : Bricolage (titres) + Hanken Grotesk
// variable (corps) + Fraunces italique (accent) + CF Lingala (ɛ ɔ ŋ, repli glyphe)
// Budget total vérifié : 116,9 Ko < 120 Ko (§10).
const fontFace = (fam, weight, file, style = 'normal') =>
  `@font-face{font-family:'${fam}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${b64(path.join(FONTS, file))}) format('woff2');font-display:swap;}`;
let fontCss = '';
fontCss += fontFace('Bricolage Grotesque', 700, 'bg-700.woff2');
fontCss += fontFace('Bricolage Grotesque', 800, 'bg-800.woff2');
fontCss += fontFace('Hanken Grotesk', '400 600', 'hg-var.woff2');   // variable, 1 fichier
fontCss += fontFace('Fraunces', 400, 'frn-i.woff2', 'italic');
fontCss += fontFace('CF Lingala', 400, 'cfl-400.woff2');   // ɛ ɔ ŋ ɑ Ɛ Ɔ
fontCss += fontFace('CF Lingala', 600, 'cfl-600.woff2');
// ————— 3. Images base64 —————
const webpIds = fs.readdirSync(IMG).filter(f => f.endsWith('.webp')).map(f => f.replace('.webp', ''));
let imgs = '';
for (const id of webpIds) {
  imgs += `CF_IMG['${id}']='data:image/webp;base64,${b64(path.join(IMG, id + '.webp'))}';\n`;
}
// logos officiels (SVG vectorisés : ink / cream / red — nets à toute taille)
const LOGO_DIR = path.join(SRC, '..', 'logo');
for (const lg of ['logo-ink', 'logo-cream', 'logo-red']) {
  const psvg = path.join(LOGO_DIR, lg + '.svg');
  if (fs.existsSync(psvg)) {
    imgs += `CF_IMG['${lg}']='data:image/svg+xml;base64,${b64(psvg)}';\n`;
  } else {
    const p = path.join(IMG, lg + '.png');
    if (fs.existsSync(p)) imgs += `CF_IMG['${lg}']='data:image/png;base64,${b64(p)}';\n`;
  }
}

// ————— 4. Icônes PWA (PNG base64, générées via canvas headless -> utilise un PNG simple du disque) —————
// On génère les icônes avec Python PIL séparément (build_icons.py) ; ici on les lit.
let icon192 = '', icon512 = '';
const p192 = path.join(IMG, 'icon-192.png'), p512 = path.join(IMG, 'icon-512.png');
if (fs.existsSync(p192)) icon192 = `data:image/png;base64,${b64(p192)}`;
if (fs.existsSync(p512)) icon512 = `data:image/png;base64,${b64(p512)}`;

// ————— 5. HTML final —————
const iconData = icon192 || 'data:,';
const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#9B1C28">
<meta name="description" content="CongoFlow — Ta ville bouge, suis le flow. Découvre, aime et publie les événements de Kinshasa, Lubumbashi, Goma, Boma et tout le Congo. Gratuit.">
<meta name="keywords" content="événements Congo, Kinshasa, sorties, concerts, soirées, RDC, agenda">
<meta property="og:type" content="website">
<meta property="og:site_name" content="CongoFlow">
<meta property="og:title" content="CongoFlow — Ta ville bouge. Suis le flow.">
<meta property="og:description" content="Swipe, aime et sors. Les événements de ta ville au même endroit, et publie les tiens en quelques minutes.">
<meta property="og:image" content="${iconData}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="CongoFlow — Ta ville bouge. Suis le flow.">
<meta name="twitter:description" content="Les événements du Congo, au même endroit.">
<title>CongoFlow — Ta ville bouge. Suis le flow.</title>
<link rel="icon" href="${iconData}">
<link rel="apple-touch-icon" href="${icon512 || iconData}">
<style>
${fontCss}
${css}
${introCss}
</style>
</head>
<body>
<div id="app"></div>
<script>
// Intro « tourbillon » : avant tout le reste, ne retarde pas la page
${introJs}
</script>
<script>
// composant skeleton (chargements de page/section)
${skeletonJs}
</script>
<script>
// Images inline (WebP + icônes PNG, base64)
const CF_IMG = {};
window.__CF_MAP_KEY = '${MAP_KEY}';
${imgs}
${icon192 ? `CF_IMG['icon-192']='${icon192}';` : ''}
${icon512 ? `CF_IMG['icon-512']='${icon512}';` : ''}
</script>
<script>
${js}
boot();
</script>
</body>
</html>`;

fs.writeFileSync(OUT, html);
console.log('OK ->', OUT, (fs.statSync(OUT).size / 1024 / 1024).toFixed(2), 'MB');
console.log('images inline:', webpIds.length, '| icon192:', !!icon192, '| icon512:', !!icon512);
