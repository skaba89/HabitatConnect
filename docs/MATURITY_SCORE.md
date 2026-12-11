# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Score global estimé : 38 / 100**

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 13 | + prêts, échéanciers, banques, garanties, subventions |
| Qualité données / finance | 15 | 8 | Échéanciers Decimal + intégrité principal + plafonds garantie |
| Sécurité | 15 | 5 | + policies RLS org + rôle habitalink_app (CI app encore superuser DEV) |
| Tests | 15 | 7 | 15 tests pytest incl. amortissement/lending ; E2E Playwright encore absent |
| UX/UI a11y | 10 | 2 | Design system initial ; a11y non auditée |
| Performance | 5 | 0 | Non mesurée |
| Infra DevSecOps | 5 | 1 | Compose/CI écrits ; Docker absent VM ; CI non encore observée sur forge |
| Interop / IA | 5 | 0 | Non démarré |
| Documentation | 5 | 3 | Cadrage à jour ; guides utilisateur/exploitation encore incomplets |

**Limites :** Docker absent sur l'agent, pas de credentials partenaires, pas de validation AGUIFIL. GitHub canonique : `skaba89/HabitatConnect`.


## Gate production

Déploiement PROD **interdit** tant que score < 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`).
