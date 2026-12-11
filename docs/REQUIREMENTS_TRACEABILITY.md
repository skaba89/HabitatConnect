# Traçabilité exigences

| Exigence | Implémentation | Test |
|----------|----------------|------|
| Auth citoyen | `/api/v1/auth/*` + UI | test_api_flow |
| Demandes logement | applications routes + UI | test_api_flow |
| Simulation GNF Decimal | finance_math + API | test_finance_math |
| Isolation espace | require_spaces | test inbox 403 |
| Anti CSRF cross-site | SecFetchSiteGuard | test_cross_site_mutation_blocked |
| Audit | audit_logs | seed + API admin |
