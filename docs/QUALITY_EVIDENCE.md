# Preuves qualité

| Preuve | Résultat | Horodatage |
|--------|----------|------------|
| `pytest` apps/api (tip + collections) | **50 passed** | 2026-12-11 (Europe/Paris) |
| `ruff check app tests` | clean | 2026-12-11 (Europe/Paris) |
| Alembic V41–V50 | `b8e4d2a1c903` | 2026-12-11 (Europe/Paris) |
| Seed démo recouvrement | dossier `COL-DEMO-001` | 2026-12-11 (Europe/Paris) |
| CI job `api` | lint → ensure `habitalink_app` → pytest → **pytest `-m rls_role`** | 2026-12-11 |
| CI job `e2e` | Playwright web-smoke + axe | 2026-12-11 |
| Score maturité | **64/100** (docs/MATURITY_SCORE.md) | 2026-12-11 (Europe/Paris) |

## RLS sous rôle applicatif (leadership)

```bash
cd apps/api
export PYTHONPATH=.
export DATABASE_URL=postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink_test
python scripts/ensure_habitalink_app_role.py
export DATABASE_URL_APP=postgresql+psycopg://habitalink_app:habitalink_app_dev@127.0.0.1:5432/habitalink_test
pytest -q -m rls_role
```

DEV compose utilise encore `habitalink` (superuser → bypass RLS). La preuve d’enforcement est le step CI / marker `rls_role`. Détail : `docs/SECURITY_MODEL.md`.

**Couvert collections :** Decimal allocation, DPD math, isolation org, audit, stubs paiement, tables RLS collections.

**Non couvert :** bascule runtime compose vers `habitalink_app`, Lighthouse CI, login E2E API-dependent en CI, déploiement PROD, partenariat AGUIFIL, grand livre comptable.
