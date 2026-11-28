# Calcul des seuils de rupture pour une waitlist 100% gratuite
# (page statique + 1 fonction API + petite base + Turnstile + rate-limiting Redis)

# --- Hypothèses de charge (pic) ---
pic_inscriptions_par_min = 100
visiteurs_simultanes = 1000

# --- Vercel Hobby (gratuit) ---
INVOCATIONS_MOIS = 1_000_000
FAST_DATA_TRANSFER_GB = 100
CDN_REQUESTS = 1_000_000
ACTIVE_CPU_H = 4
PROVISIONED_MEM_GBH = 360

# --- Neon Free ---
CU_H_MOIS = 100
CU_BASE = 0.25          # compute de base 0.25 CU (autoscale max 2 CU)
STOCKAGE_GB = 1
EGRESS_GB = 5

# --- Upstash Free ---
REDIS_COMMANDES_MOIS = 500_000

# --- Hypothèses de consommation par inscription ---
# POST /api/waitlist : verification Turnstile (I/O) + INSERT SQL
ms_cpu_par_inscription = 50          # CPU actif reel estime (I/O non compte)
ko_par_page_statique = 150           # HTML+CSS+JS (KB), assets mis en cache ensuite
requetes_cdn_par_premiere_vue = 5    # HTML + assets non caches
octets_par_ligne_inscription = 500   # email + uuid + created_at
ko_egress_par_inscription = 2        # requete + reponse SQL + TLS
commandes_redis_par_inscription = 3  # INCR + EXPIRE + lecture (rate-limit)
secondes_fonction_par_inscription = 0.5

print("=== PIC : 100 inscriptions/min ===")
invoc_h = pic_inscriptions_par_min * 60
print(f"Invocations fonction API : {invoc_h}/h  -> {invoc_h*24:,}/jour si 24h en continu")
cpu_h_par_heure = pic_inscriptions_par_min * 60 * ms_cpu_par_inscription / 1000 / 3600
print(f"CPU actif : {cpu_h_par_heur:.3f}" if False else f"CPU actif estime : {cpu_h_par_heure:.4f} CPU-h par heure de pic")
heures_pic_max_cpu = ACTIVE_CPU_H / cpu_h_par_heure if cpu_h_par_heure > 0 else 0
print(f"  -> 4 CPU-h/mois tiennent ~{heures_pic_max_cpu:.0f} heures de pic continu a 100 insc/min")
heures_pic_max_invoc = INVOCATIONS_MOIS / invoc_h
print(f"  -> 1M invocations/mois tiennent ~{heures_pic_max_invoc:.0f} heures de pic continu")

# Neon pendant le pic : compute actif en continu a 0.25 CU
cu_h_par_heure_pic = CU_BASE
heures_pic_max_neon = CU_H_MOIS / cu_h_par_heure_pic
print(f"Neon : 100 CU-h / 0.25 CU = {heures_pic_max_neon:.0f} h de compute actif/mois (mois = 720 h)")
cu_h_pour_1h_pic = CU_BASE * 1
print(f"  -> 1 h de pic continu = {cu_h_pour_1h_pic} CU-h ; 100 CU-h = {CU_H_MOIS/cu_h_pour_1h_pic:.0f} h de pic")

# Upstash pendant le pic
cmd_h = pic_inscriptions_par_min * 60 * commandes_redis_par_inscription
print(f"Redis : {cmd_h:,} commandes/h au pic -> 500K tient {REDIS_COMMANDES_MOIS/cmd_h:.1f} h de pic continu")

print()
print("=== PIC : 1000 visiteurs simultanes (page statique) ===")
gb_par_vague = visiteurs_simultanes * ko_par_page_statique / 1_048_576
req_cdn_par_vague = visiteurs_simultanes * requetes_cdn_par_premiere_vue
print(f"1 vague de 1000 visiteurs = {gb_par_vague:.2f} GB de bande passante + {req_cdn_par_vague:,} requetes CDN")
print(f"  -> 100 GB/mois = {100/gb_par_vague:.0f} vagues de 1000 visiteurs")
print(f"  -> 1M requetes CDN/mois = {1_000_000/req_cdn_par_vague:.0f} vagues de 1000 visiteurs")
print("  NB: la page statique ne consomme AUCUNE invocation de fonction (servie par le CDN)")

print()
print("=== Capacites mensuelles maximales (usage continu) ===")
insc_max_invocations = INVOCATIONS_MOIS
insc_max_cpu = ACTIVE_CPU_H * 3600 / (ms_cpu_par_inscription / 1000)
insc_max_mem = PROVISIONED_MEM_GBH * 3600 / (secondes_fonction_par_inscription * 2)  # 2 GB par defaut
insc_max_redis = REDIS_COMMANDES_MOIS / commandes_redis_par_inscription
insc_max_stockage_neon = STOCKAGE_GB * 1_073_741_824 / octets_par_ligne_inscription
insc_max_egress_neon = EGRESS_GB * 1_048_576 / ko_egress_par_inscription
print(f"Vercel invocations : {insc_max_invocations:,} inscriptions/mois")
print(f"Vercel CPU actif (~50ms/insc) : {insc_max_cpu:,.0f} inscriptions/mois")
print(f"Vercel memoire provisionnee : {insc_max_mem:,.0f} inscriptions/mois")
print(f"Upstash 500K commandes (3/insc) : {insc_max_redis:,.0f} inscriptions/mois")
print(f"Neon stockage 1 GB (~500 o/insc) : {insc_max_stockage_neon:,.0f} inscriptions")
print(f"Neon egress 5 GB (~2 KB/insc) : {insc_max_egress_neon:,.0f} inscriptions/mois")

goulot = min(insc_max_invocations, insc_max_cpu, insc_max_redis, insc_max_egress_neon)
print(f"=> Goulot technique : {goulot:,.0f} inscriptions/mois (Upstash Redis)")

print()
print("=== Ce que couterait le depassement (PAYG) ===")
# Upstash PAYG : 0.20 $ / 100K commandes ; Vercel Pro : 20 $/mois/siege
prix_upstash_1M = 0.20 * 10
print(f"Upstash PAYG au-dela de 500K : 0,20 $/100K -> 1M commandes = +{prix_upstash_1M:.2f} $")
insc_100k = 100_000
cout_upstash_100k_insc = (insc_100k * commandes_redis_par_inscription - REDIS_COMMANDES_MOIS) / 100_000 * 0.20
print(f"  Ex: 100 000 inscriptions/mois = 300K commandes -> reste sous 500K (0 $)")
print(f"Vercel Pro : 20 $/mois par siege (obligatoire des que l'usage est commercial)")
