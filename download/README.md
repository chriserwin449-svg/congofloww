# CongoFlow v1 — Application web

**Fichier unique : `congoflow.html`** (2,6 Mo, autonome — aucune dépendance réseau).
Ouvre-le simplement dans un navigateur (double-clic), ou héberge-le tel quel.

## Ce que c'est
Plateforme de découverte, publication et suivi d'événements locaux à Kinshasa (RDC) :
fil à swiper façon Tinder, publication façon TikTok, score de « hype » propre à CongoFlow.
Mobile first, responsive, installable (PWA), trois langues (français / English / Lingala).

## Identité
- **Logo officiel** : celui que vous avez fourni, décliné en 3 versions (encre, blanc cassé, rouge)
  et en icônes PWA 192/512 — intégré partout (nav, footer, splash, auth, en-tête de l'app, favicon).
- **Typographie** (copiée de trendsaas.ai) : **Bricolage Grotesque** (titres),
  **Instrument Sans** (texte), **Spline Sans Mono** (labels), Instrument Serif italique (accents).

## Parcours de démonstration
1. **Landing page** : nav pilule verre dépoli (ancres Fonctionnalités / FAQ corrigées),
   hero avec téléphone animé + machine à écrire, grille de points interactive **limitée au hero**,
   manifeste mot à mot, **grand bandeau d'images défilantes plein écran** (2 rangées :
   celle du haut vers la droite, celle du bas vers la gauche, pause au survol),
   FAQ accordéon, CTA enrichi, footer wax avec message d'invitation.
2. **« Commencer maintenant »** → inscription par **e-mail** (nom, mot de passe + confirmation,
   téléphone **optionnel** avec consentement d'être contacté) **ou** « Continuer avec Google »
   (simulé pour cette version). La note CGV se trouve sous le bouton.
   Connexion démo : `demo@congoflow.cd` / `demo1234`.
3. **Onboarding** : 5 questions rapides (ou « Passer ») → nourrissent la recommandation.
4. **Le fil** : glisser la carte → droite = j'aime (→ Mes événements), gauche = passer,
   haut = précédent ; flèches clavier sur ordinateur ; touche la carte = fiche détaillée.
5. **Publier (+)** : 4 étapes — affiche avec recadrage 4:5, autorisations à interrupteurs,
   hashtags avec suggestions, aperçu exact, brouillon / programmer / publier (+ confettis).
6. **Mes événements, Activité (notifications + messages), Profil** (paramètres, déconnexion).
7. **Recherche & hashtags** : suggestions, historique, filtres, Tendances du moment.
8. **Signalement** : motif → enregistrement ; moteur de modération à seuil pondéré,
   file webhook (prête à brancher), formulaire de recours avec numéro de ticket.

## Notes techniques
- Toutes les données sont persistées dans `localStorage` (compte démo, likes, boosts…).
  Pour repartir de zéro : Paramètres → Supprimer mon compte, ou vider le stockage du site.
- Événements aimés consultables hors connexion ; bandeau réseau animé.
- `prefers-reduced-motion` respecté partout (marquee figé, animations coupées) ;
  navigation clavier et focus visibles.
- **Lingala** : traductions provisoires marquées « à faire relire par un locuteur natif »
  dans le source (`src/i18n/ln.js`).
- Les pages légales (CGV, confidentialité, règles) sont provisoires, comme demandé.
- La connexion Google est **simulée** (aucun appel réseau) : à brancher sur un vrai
  OAuth en production.

## Sources (reconstruisables)
`/home/z/my-project/scripts/congoflow/` — modules ES (`src/`), images WebP (`images/`),
polices (`fonts/`), logo officiel décliné (`make_logo_variants.py`),
build : `node build.mjs` → régénère `download/congoflow.html`.
