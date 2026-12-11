# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 56 / 100** (+3 vs 53 — interop stubs +1, preuve RLS sous `habitalink_app` +2)

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 16 | + programmes, parcelles, logements, attributions HITL, registre foncier |
| Qualité données / finance | 15 | 9 | Decimal GNF sur prix logements + surfaces ; pas encore de valorisation comptable |
| Sécurité | 15 | **8** | +2 : policies RLS + **CI `rls_role` sous `habitalink_app` (NOBYPASSRLS)** ; DEV compose reste souvent superuser |
| Tests | 15 | 12 | pytest + marker `rls_role` dédié ; Playwright web-smoke CI inchangé |
| UX/UI a11y | 10 | 4 | axe-core WCAG 2.1 A/AA (serious/critical) landing + connexion ; carte SIG SVG démo |
| Performance | 5 | 0 | Non mesurée (Lighthouse omis volontairement — fiabilité CI) |
| Infra DevSecOps | 5 | 2 | Compose/CI + job `e2e` ; bootstrap rôle app dans job `api` |
| Interop / IA | 5 | 1 | Contrats + stubs registre (`/integrations`) — zero live, pas d'IA payante |
| Documentation | 5 | 5 | SECURITY_MODEL DEV vs CI, evidence RLS, roadmap |

**Limites :** runtime DEV encore souvent connecté en superuser (RLS non forcée hors step `rls_role`), login E2E API-dependent hors CI, pas de credentials partenaires, données synthétiques uniquement, **PROD interdite (<90)**. Aucune revendication de partenariat AGUIFIL.

## Gate production

Déploiement PROD **interdit** tant que score < 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`).
