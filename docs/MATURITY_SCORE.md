# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 28 / 100**

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 9 | + KYC/GED, règles éligibilité, notifications, réclamations |
| Qualité données / finance | 15 | 4 | Decimal + tests simulation ; échéanciers toujours absents |
| Sécurité | 15 | 3 | Auth/RBAC/audit de base ; pas MFA/RLS/prod hardening |
| Tests | 15 | 5 | 11 tests pytest (éligibilité + GED/claims) ; E2E Playwright non encore en CI |
| UX/UI a11y | 10 | 2 | Design system initial ; a11y non auditée |
| Performance | 5 | 0 | Non mesurée |
| Infra DevSecOps | 5 | 1 | Compose/CI écrits ; Docker absent VM ; CI non encore observée sur forge |
| Interop / IA | 5 | 0 | Non démarré |
| Documentation | 5 | 3 | Cadrage à jour ; guides utilisateur/exploitation encore incomplets |

**Limites :** Docker absent sur l'agent, pas de credentials partenaires, pas de validation AGUIFIL. GitHub canonique : `skaba89/HabitatConnect`.
