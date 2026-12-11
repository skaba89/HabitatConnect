# Score de maturité (vérifié)

**Date :** 2026-12-11 (Europe/Paris)  
**Baseline G0 consolidée (PR #9 rebase tip financing) : 65 / 100**

| Domaine | Points max | Score | Justification |
|---------|------------|-------|---------------|
| Couverture fonctionnelle | 25 | 19 | Immobilier/HITL + paiements GNF, DPD/arriérés, dossiers recouvrement + actions ; SIG + admin ops + landing premium sur tip |
| Qualité données / finance | 15 | 12 | Decimal HALF_UP ; waterfall intérêts→principal testé ; pas encore de grand livre comptable |
| Sécurité | 15 | **8** | RLS immobilier + collections + **CI `rls_role` sous `habitalink_app`** ; DEV compose encore souvent superuser |
| Tests | 15 | **12** | pytest collections + tip (+ marker `rls_role`) ; Playwright web-smoke CI |
| UX/UI a11y | 10 | **5** | axe landing/connexion + UI finance recouvrement ; landing premium DSIG ; axe non étendu à toutes les pages métier |
| Performance | 5 | **2** | Budgets TTFB≤2s / FCP≤4s (job CI `perf` :3473) landing+connexion |
| Infra DevSecOps | 5 | **2** | Compose/CI + jobs `e2e` / `perf` ; bootstrap rôle app dans job `api` |
| Interop / IA | 5 | 1 | Registre `/integrations` + stubs paiement MM/virement — zero live |
| Documentation | 5 | 5 | SECURITY_MODEL DEV vs CI, evidence RLS + perf, roadmap collections |

**Limites :** runtime DEV encore souvent superuser (RLS hors step `rls_role`), login E2E API-dependent hors CI, pas de credentials partenaires, données synthétiques uniquement, **PROD interdite (<90)**. Aucune revendication de partenariat AGUIFIL. Score **main** seul (V01–V20) ≈ 28–35 — ne pas confondre avec ce tip.

## Gate production

Déploiement PROD **interdit** tant que score < 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`).
