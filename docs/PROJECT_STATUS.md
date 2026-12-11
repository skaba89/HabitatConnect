# Statut projet

- Dépôt GitHub : https://github.com/skaba89/HabitatConnect
- Branche API : `cursor/v41-v50-recouvrement-api-c7cf` (base `cursor/v31-complete-c7cf`)
- Campagne : 5 — Finance / compta & recouvrement (V41–V50) — **tranche API**
- Score précédent : 48/100
- Score actuel : **59/100** (vérifié, non gonflé)
- **PROD interdite** tant que score < 90 — voir `docs/policies/NO_PRODUCTION_GATE.md`
- Positionnement : SaaS institutionnel DSIG Consulting, **pas un MVP**
- Tests API : **28 passed** (`ruff` clean) — voir `QUALITY_EVIDENCE.md`
- Livré (API) : `PaymentRecording` + allocations Decimal GNF, service DPD/arriérés déterministe, dossiers de recouvrement + actions humaines journalisées, stubs Mobile Money / virement, seed arriérés synthétiques, RLS + audit
- Écarts connus : UI recouvrement absente, E2E Playwright absent, grand livre comptable non démarré, CI sur rôle `habitalink_app` encore partielle, pas de partenariat AGUIFIL revendiqué
