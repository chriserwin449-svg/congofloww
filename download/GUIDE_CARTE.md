# Guide — Activer la vraie carte CongoFlow (§9)

La carte « Près de chez toi » utilise Google Maps JavaScript API (meilleures
données pour Kinshasa et Lubumbashi). **Sans clé, la page affiche « Clé de carte
manquante » et ne dessine jamais une fausse carte** — la liste reste utilisable.

## 1. Créer la clé (5 minutes)

1. Va sur https://console.cloud.google.com/ (compte Google).
2. En haut : « Sélectionner un projet » → **Nouveau projet** → nom `congoflow` → Créer.
3. Menu ☰ → **API et services → Bibliothèque** → cherche **「Maps JavaScript API」** → **Activer**.
4. Menu ☰ → **API et services → Identifiants** → **Créer des identifiants → Clé API**.
5. Copie la clé (elle commence par `AIza…`).

## 2. Restreindre la clé (important, sécurité)

Sur la ligne de la clé → **Modifier la clé API** :
- **Restrictions d'application** → Référes (HTTP) → ajoute :
  - `https://congoflow-on.vercel.app/*`
  - `https://congoflow-on.vercel.app` (et le domaine personnalisé si tu en prends un, plus `http://localhost:*` pour tes tests).
- **Restrictions d'API** → limiter à **Maps JavaScript API** uniquement.
- Enregistrer. La clé ne peut plus être utilisée depuis un autre site ni pour une autre API.

## 3. La brancher dans Vercel (sans jamais l'écrire dans le dépôt)

Dans Vercel → ton projet CongoFlow → **Settings → Environment Variables** :
- Nom : `CF_MAP_KEY` — Valeur : `AIza…` — Environnements : Production + Preview.
- Puis **Settings → Build & Output Settings → Build Command** :
  `node vercel-inject-key.mjs`
  (ce script remplace le marqueur `__MAP_KEY__` dans `congoflow.html` par ta variable
  d'environnement, sans jamais écrire la clé dans un fichier du dépôt).
- Redéploye. La carte apparaît.

**Pour tester vite sans redéployer :** ouvre l'app avec
`https://congoflow-on.vercel.app/?mapkey=AIza…` — la clé est mémorisée sur cet
appareil (localStorage) et utilisée immédiatement.

## 4. Coûts estimés (Google Maps, Dynamic Maps)

| Affichages de carte / mois | Coût estimé |
|---|---|
| 1 000 | ≈ **28 $** (couvert par le crédit gratuit de 200 $/mois → **0 $**) |
| 10 000 | ≈ **280 $** (≈ 80 $ après le crédit) |
| 100 000 | ≈ **2 800 $** (≈ 2 600 $ après le crédit) |

Google facture le « chargement de carte » (une session avec la carte ouverte),
pas chaque marqueur. Budget de départ réaliste : le crédit couvre ~7 000
sessions/mois.

**Alternative quasi gratuite : MapLibre + MapTiler** (fonds de carte très
corrects pour Kinshasa) : clé sur maptiler.com → plan gratuit ≈ 0 € jusqu'à
~100 000 tuiles/mois (1 000/10 000 affichages ≈ 0 € ; 100 000 ≈ 50-100 €).
Pour l'utiliser : mets simplement la clé MapTiler (elle ne commence PAS par
`AIza`) — le module détecte et bascule tout seul.

## 5. En cas de problème

- « Clé de carte manquante » : la variable `CF_MAP_KEY` n'est pas passée au build, ou le Build Command n'est pas configuré.
- Carte grise + console : `InvalidKeyMapError` → la clé n'est pas restreinte au bon domaine ou l'API n'est pas activée.
- Le module cartographique est isolé dans `src/map-provider.js` : changer de fournisseur = modifier ce seul fichier.
