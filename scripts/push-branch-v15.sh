#!/bin/bash
# CongoFlow V1.5 — push sur la BRANCHE identite-v1-5 du dépôt Vercel (congofloww)
# → Vercel génère automatiquement un déploiement d'APERÇU (preview).
# La branche main n'est PAS touchée. Fusion seulement après tests.
set -euo pipefail
cd /home/z/my-project

MSG="${1:-CongoFlow V1.5 (identité — aperçu)}"
BR="identite-v1-5"
TOKEN=$(git -C scripts/congoflow-waitlist remote get-url origin | sed -E 's#.*:([^@]+)@.*#\1#')

# 1) reconstruire
if [ -f scripts/congoflow/build.mjs ]; then
  (cd scripts/congoflow && node build.mjs >/dev/null)
fi
cp download/congoflow.html index.html
cp download/congoflow.html congoflow.html

# 2) commit local
git add index.html congoflow.html download/congoflow.html
if ! git diff --cached --quiet; then
  git -c user.name="chriserwin449-svg" -c user.email="264239483+chriserwin449-svg@users.noreply.github.com" \
    commit -m "$MSG"
fi

# 3) pousser l'arbre courant SUR LA BRANCHE identite-v1-5 (créée si absente)
git push https://x-access-token:${TOKEN}@github.com/chriserwin449-svg/congofloww.git +HEAD:refs/heads/${BR} 2>&1 \
  | sed -E 's/ghp_[A-Za-z0-9]+/ghp_[REDACTÉ]/g'
echo "✓ Poussé sur congofloww (branche ${BR}) — aperçu Vercel : voir le dashboard Vercel → Deployments (Preview)."
