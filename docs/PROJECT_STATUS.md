# Statut projet

- Dépôt GitHub : https://github.com/skaba89/HabitatConnect
- Branche API : `cursor/v41-v50-recouvrement-api-c7cf` (rebase sur tip `cursor/v21-v30-financing-saas-c7cf` ; PR #9)
- Campagne : 5 — Finance / compta & recouvrement (V41–V50) — API + UI #13
- Score tip avant collections : 56/100
- Score actuel : **64/100** (vérifié)
- **PROD interdite** tant que score < 90 — voir `docs/policies/NO_PRODUCTION_GATE.md`
- Positionnement : SaaS institutionnel DSIG Consulting, **pas un MVP**
- Tests API : **50 passed** (`ruff` clean) — voir `QUALITY_EVIDENCE.md`
- Livré : collections API (paiements, DPD, dossiers, stubs) + UI recouvrement ; router `collections` + `analytics` + `integrations` ; RLS tables collections
- Tip déjà inclus : admin ops V61, RLS CI `habitalink_app`, interop stubs, SIG, E2E
- Écarts connus : grand livre comptable non démarré, login E2E API-dependent hors CI, runtime DEV souvent superuser, pas de partenariat AGUIFIL revendiqué
