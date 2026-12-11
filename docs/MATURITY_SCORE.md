# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 59 / 100**

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 19 | + paiements GNF, allocation échéances, DPD/arriérés, dossiers de recouvrement + actions humaines |
| Qualité données / finance | 15 | 12 | Decimal HALF_UP partout ; waterfall intérêts→principal testé ; pas encore de grand livre comptable |
| Sécurité | 15 | 7 | + RLS sur tables collections ; audit write-off / décisions sensibles ; CI encore souvent superuser DEV |
| Tests | 15 | 12 | **28 passed** (math DPD/allocation + API isolation org + stubs) ; E2E Playwright absent |
| UX/UI a11y | 10 | 2 | Pas d’UI recouvrement dans cette tranche API |
| Performance | 5 | 0 | Non mesurée |
| Infra DevSecOps | 5 | 1 | Compose/CI écrits ; Docker/CI forge encore partiels |
| Interop / IA | 5 | 1 | Contrats adaptateurs Mobile Money / virement (STUB, zero credentials live) |
| Documentation | 5 | 5 | Roadmap, data model, FR, evidence mis à jour pour V41–V50 |

**Limites :** pas d’UI recouvrement, pas d’E2E, pas de credentials partenaires, données synthétiques uniquement, **PROD interdite (<90)**. Aucune revendication de partenariat AGUIFIL.

## Gate production

Déploiement PROD **interdit** tant que score < 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`).
