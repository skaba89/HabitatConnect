# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 48 / 100**

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 16 | + programmes, parcelles, logements, attributions HITL, registre foncier |
| Qualité données / finance | 15 | 9 | Decimal GNF sur prix logements + surfaces ; pas encore de valorisation comptable |
| Sécurité | 15 | 6 | + RLS policies sur tables immobilier ; double contrôle attribution ; CI encore souvent superuser DEV |
| Tests | 15 | 9 | pytest immobilier (CRUD isolation, HITL, Decimal) + suites antérieures ; E2E Playwright absent |
| UX/UI a11y | 10 | 2 | Pas de UI carte SIG / promoteur livrée dans cette tranche API |
| Performance | 5 | 0 | Non mesurée |
| Infra DevSecOps | 5 | 1 | Compose/CI écrits ; Docker/CI forge encore partiels |
| Interop / IA | 5 | 0 | Non démarré |
| Documentation | 5 | 5 | Roadmap, data model, FR, evidence mis à jour pour V31–V40 |

**Limites :** pas d’UI SIG, pas d’E2E, pas de credentials partenaires, données synthétiques uniquement, **PROD interdite (<90)**. Aucune revendication de partenariat AGUIFIL.

## Gate production

Déploiement PROD **interdit** tant que score < 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`).
