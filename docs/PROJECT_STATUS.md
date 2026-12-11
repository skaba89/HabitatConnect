# Statut projet

- Dépôt GitHub : https://github.com/skaba89/HabitatConnect
- Branche API : `cursor/v31-v40-immobilier-api-c7cf` (base `cursor/v21-v30-financing-saas-c7cf`)
- Campagne : 4 — Immobilier / foncier (V31–V40) — **tranche API**
- Score précédent : 38/100
- Score actuel : **48/100** (vérifié, non gonflé)
- **PROD interdite** tant que score < 90 — voir `docs/policies/NO_PRODUCTION_GATE.md`
- Positionnement : SaaS institutionnel DSIG Consulting, **pas un MVP**
- Tests API : **19 passed** (`ruff` clean) — voir `QUALITY_EVIDENCE.md`
- Livré (API) : programmes immobiliers, parcelles, logements (Decimal GNF), attributions HITL, registre foncier, seed synthétique, RLS policies
- **Admin / ops (V61, space 8)** : console `/admin` (orgs, users, rôles, santé intégrations soft-fetch) — branche `cursor/v61-admin-ops-c7cf`
- Écarts connus : UI carte SIG absente, E2E Playwright absent, CI sur rôle `habitalink_app` encore partielle, pas de partenariat AGUIFIL revendiqué
