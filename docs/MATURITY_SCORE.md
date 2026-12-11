# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 54 / 100** (+1 interop stubs vs 53 — E2E/a11y CI déjà inclus)

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 16 | + programmes, parcelles, logements, attributions HITL, registre foncier |
| Qualité données / finance | 15 | 9 | Decimal GNF sur prix logements + surfaces ; pas encore de valorisation comptable |
| Sécurité | 15 | 6 | + RLS policies sur tables immobilier ; double contrôle attribution ; CI encore souvent superuser DEV |
| Tests | 15 | **12** | pytest immobilier + suites antérieures ; **+ Playwright web-smoke (landing/connexion) en CI** |
| UX/UI a11y | 10 | **4** | **+ axe-core WCAG 2.1 A/AA (serious/critical) sur landing + connexion** ; pas de UI carte SIG |
| Performance | 5 | 0 | Non mesurée (Lighthouse omis volontairement — fiabilité CI) |
| Infra DevSecOps | 5 | **2** | Compose/CI + **job `e2e`** (build → `next start` :3471) ; Docker/forge encore partiels |
| Interop / IA | 5 | 1 | Contrats + stubs registre (`/integrations`) — zero live, pas d'IA payante |
| Documentation | 5 | 5 | Roadmap, data model, FR, evidence + rails E2E documentés |

**Limites :** pas d’UI SIG, login E2E API-dependent hors CI (pas de stack Postgres+API dans le job `e2e`), pas de credentials partenaires, données synthétiques uniquement, **PROD interdite (<90)**. Aucune revendication de partenariat AGUIFIL.

## Gate production

Déploiement PROD **interdit** tant que score < 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`).
