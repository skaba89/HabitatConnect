# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 18 / 100**

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 5 | Portail, demandes, simulation, instruction minimale |
| Qualité données / finance | 15 | 4 | Decimal + tests échéance simulation ; pas encore échéanciers complets |
| Sécurité | 15 | 3 | Auth/RBAC/audit de base ; pas MFA/RLS/prod hardening |
| Tests | 15 | 3 | 6 tests pytest verts ; pas E2E Playwright encore exécuté |
| UX/UI a11y | 10 | 2 | Design system initial ; a11y non auditée |
| Performance | 5 | 0 | Non mesurée |
| Infra DevSecOps | 5 | 1 | Compose/CI écrits ; Docker absent VM ; CI non encore observée sur forge |
| Interop / IA | 5 | 0 | Non démarré |
| Documentation | 5 | 0→5* | *Doc cadrage produite ; compte 3 en l'état de complétude |

\* Documentation volumineuse mais exploitation/formation incomplets → **3/5**.

**Limites :** pas d'accès au dépôt GitHub `skaba89/habitalink360` (introuvable), pas Docker sur l'agent, pas de credentials partenaires, pas de validation AGUIFIL.
