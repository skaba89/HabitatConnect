# Statut projet

- Dépôt GitHub : https://github.com/skaba89/HabitatConnect
- Branche API : `cursor/v41-v50-recouvrement-api-c7cf` (rebase sur tip `cursor/v21-v30-financing-saas-c7cf` ; PR #9)
- Campagne : 5 — Finance / compta & recouvrement (V41–V50) — **tranche API** (+ UI #13 sur la même branche)
- Score tip avant collections : 56/100 (RLS CI + interop)
- Score actuel : **63/100** (vérifié — collections + RLS CI + E2E/interop tip) ; UI bump après commit UI
- **PROD interdite** tant que score < 90 — voir `docs/policies/NO_PRODUCTION_GATE.md`
- Positionnement : SaaS institutionnel DSIG Consulting, **pas un MVP**
- Tests API : voir `QUALITY_EVIDENCE.md` (recalculés post-rebase)
- Livré (API) : `PaymentRecording` + allocations Decimal GNF, DPD/arriérés, dossiers recouvrement + actions, stubs MM/virement, seed `COL-DEMO-001`, RLS collections ; router : `collections` + `analytics` + `integrations`
- **Admin / ops (V61)** : console `/admin` déjà sur tip
- Écarts connus : grand livre comptable non démarré, login E2E API-dependent hors CI, runtime DEV souvent superuser, pas de partenariat AGUIFIL revendiqué
