#!/bin/bash
# Recherche de vraies photos (une par image CongoFlow à remplacer) — sortie JSON par requête
cd /home/z/my-project/scripts/congoflow
mkdir -p /tmp/imgsearch
declare -A Q=(
  [poster-club]="african nightlife club party colorful lights dancing crowd"
  [poster-conf]="business conference audience modern hall speaker stage"
  [poster-foot]="football match stadium crowd cheering players action"
  [poster-gastro]="african congolese food dishes table restaurant"
  [poster-gospel]="gospel choir singing stage microphones"
  [poster-rumba]="congolese rumba band musicians live guitars stage"
  [poster-wax]="african wax print fabric colorful fashion market"
  [poster-roof]="rooftop party sunset people drinks city skyline"
  [poster-boma]="Boma city Democratic Republic of Congo river"
  [poster-goma]="Goma city lake Kivu Democratic Republic of Congo"
  [poster-kisan]="Kisangani Congo city river landscape"
  [poster-kivu]="lake Kivu blue water boats hills Rwanda Congo"
  [poster-lubi]="Lubumbashi Democratic Republic of Congo city"
  [poster-matadi]="Matadi Congo river bridge port"
  [scene-crowd]="concert crowd hands raised stage lights silhouette"
  [scene-dancers]="african traditional dancers colorful performance"
  [scene-friends]="african friends laughing together outdoors happy"
  [scene-hall]="event hall decorated celebration wedding lights"
  [auth-concert]="live music concert singer stage red lights crowd"
  [auth-culture]="african cultural festival traditional attire dance"
  [auth-dance]="afrobeat party dancing people night"
  [auth-orga]="event organizer planning clipboard checklist venue"
  [auth-street]="colorful street mural art Kinshasa city life"
)
for k in "${!Q[@]}"; do
  (
    z-ai image-search -q "${Q[$k]}" -c 3 --gl us --no-rank -o "/tmp/imgsearch/$k.json" >/dev/null 2>&1
    echo "done $k"
  ) &
  # limite : 6 recherches simultanées
  while [ "$(jobs -rp | wc -l)" -ge 6 ]; do sleep 2; done
done
wait
echo "TOUTES RECHERCHES TERMINÉES"
ls /tmp/imgsearch/*.json 2>/dev/null | wc -l
