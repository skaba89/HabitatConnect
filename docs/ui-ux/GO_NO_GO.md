# Rapport GO / NO-GO — campagne UI/UX premium

## Décision : **GO conditionnel** pour revue / merge de la PR UI

| Critère | Statut |
|---------|--------|
| Isolation branche / worktree | GO |
| Pas de modification API / migrations | GO |
| Tests lint/build/e2e/a11y/perf | GO |
| Lighthouse a11y ≥ 95 | GO (100) |
| Lighthouse perf ≥ 90 | GO (100) |
| Lighthouse SEO ≥ 95 | GO (100) |
| Aucun défaut a11y critique | GO |
| Pas de faux partenaires / chiffres | GO |
| Pas de démo publique | GO |
| Production | **NO-GO** (maturité globale < 90) |
| Merge automatique | **NO-GO** (revue humaine) |

## Conditions

1. Review de la PR `cursor/habitalink-premium-ui-c7cf`  
2. Ne pas merger tant que PR #9 (collections API) n’est pas arbitrée séparément  
3. Aucun déploiement production  
