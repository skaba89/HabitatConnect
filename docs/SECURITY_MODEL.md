# Modèle de sécurité

Références : OWASP ASVS, OWASP API Security Top 10, principes ISO 27001. **Aucune certification n'est revendiquée.**

## Contrôles présents

- Argon2 password hashing
- JWT bearer (+ cookie httpOnly optionnel)
- RBAC par espace applicatif
- Isolation organisationnelle sur requêtes applicatives (`organization_id`)
- **RLS Postgres** : policies `*_org_isolation` (ENABLE + FORCE) sur les tables tenant ; session GUC `app.current_org_id` via `set_current_org`
- Rôle applicatif **`habitalink_app`** : `NOSUPERUSER` + `NOBYPASSRLS` (créé en migration V07 + helper CI)
- Journal d'audit append
- Guard `Sec-Fetch-Site` sur mutations
- Secrets via env (secret DEV non production)

## RLS — DEV vs CI

| Environnement | Rôle DB typique | RLS réellement appliqué ? | Preuve |
|---------------|-----------------|---------------------------|--------|
| **DEV** (docker-compose) | `habitalink` (superuser / owner) | **Non** — les superusers bypassent RLS même avec `FORCE` | Policies présentes après migrate ; pas d’enforcement tant que l’API pointe sur le superuser |
| **CI** job `api` | bootstrap `habitalink` pour schéma + suites classiques | Suites `not rls_role` : comportement historique (bypass) | Vert = régression fonctionnelle |
| **CI** step `Test RLS as habitalink_app` | login / `SET ROLE` **`habitalink_app`** | **Oui** — isolation org prouvée | Marker pytest `rls_role` + `DATABASE_URL_APP` |
| **REC / PROD** (cible) | connexion applicative = `habitalink_app` (ou équivalent) | **Oui** (objectif) | Hors périmètre de cette tranche ; PROD toujours gateée |

### Comment rejouer la preuve RLS

```bash
cd apps/api
export PYTHONPATH=.
export DATABASE_URL=postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink_test
python scripts/ensure_habitalink_app_role.py
export DATABASE_URL_APP=postgresql+psycopg://habitalink_app:habitalink_app_dev@127.0.0.1:5432/habitalink_test
pytest -q -m rls_role
```

Les mots de passe ci-dessus sont **DEV/CI uniquement** (jamais un secret production).

## Contrôles à renforcer (roadmap)

- MFA profils sensibles
- Brancher l’API runtime (compose/REC) sur `habitalink_app` plutôt que le superuser DEV
- Rotation clés, scan dépendances CI, Trivy, double validation financière
- RLS sur tables non-tenant restantes si exposition croisée (ex. jointures `organizations`)
