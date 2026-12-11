# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 63 / 100** (tip 56 + collections API ; RLS CI `habitalink_app` + E2E/interop tip conservés)

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 19 | Immobilier/HITL + paiements GNF, DPD/arriérés, dossiers recouvrement + actions humaines ; SIG carte sur tip |
| Qualité données / finance | 15 | 12 | Decimal HALF_UP ; waterfall intérêts→principal testé ; pas encore de grand livre comptable |
| Sécurité | 15 | **8** | Policies RLS (immobilier + **collections**) + **CI `rls_role` sous `habitalink_app`** ; DEV compose encore souvent superuser |
| Tests | 15 | **12** | pytest collections + tip ; marker `rls_role` ; Playwright web-smoke CI |
| UX/UI a11y | 10 | **4** | axe landing/connexion ; UI recouvrement hors score de ce commit API |
| Performance | 5 | 0 | Non mesurée (Lighthouse omis volontairement — fiabilité CI) |
| Infra DevSecOps | 5 | **2** | Compose/CI + job `e2e` ; bootstrap rôle app dans job `api` |
| Interop / IA | 5 | 1 | Registre `/integrations` + stubs paiement MM/virement — zero live |
| Documentation | 5 | 5 | SECURITY_MODEL DEV vs CI, evidence RLS, roadmap collections |

**Limites :** runtime DEV encore souvent superuser (RLS hors step `rls_role`), login E2E API-dependent hors CI, pas de credentials partenaires, données synthétiques uniquement, **PROD interdite (<90)**. Aucune revendication de partenariat AGUIFIL.

## Gate production

Déploiement PROD **interdit** tant que score < 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`).
