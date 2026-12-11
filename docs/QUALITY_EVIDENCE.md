# Preuves qualité

| Preuve | Résultat | Horodatage |
|--------|----------|------------|
| `pytest` apps/api (tip + collections) | **50 passed** (à rejouer après merge G0) | 2026-12-11 (Europe/Paris) |
| `ruff check app tests` | clean | 2026-12-11 (Europe/Paris) |
| Alembic V41–V50 | `b8e4d2a1c903` | 2026-12-11 (Europe/Paris) |
| Seed démo recouvrement | dossier `COL-DEMO-001` | 2026-12-11 (Europe/Paris) |
| CI job `api` | lint → ensure `habitalink_app` → pytest → **pytest `-m rls_role`** | 2026-12-11 |
| CI job `e2e` | build Next.js → `next start` `:3471` → Playwright Chromium + axe | 2026-12-11 |
| **Perf budgets** (`perf`) | TTFB ≤ 2000 ms · FCP ≤ 4000 ms (médiane) landing + `/connexion` | 2026-12-11 (Europe/Paris) |
| CI job `perf` | build Next.js → `next start` `:3473` → Playwright Performance API | 2026-12-11 |
| Score maturité G0 | **65/100** (docs/MATURITY_SCORE.md) | 2026-12-11 (Europe/Paris) |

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

## Budgets performance — pourquoi ces seuils

Mesure via **Performance API** (Navigation Timing TTFB + Paint Timing FCP), pas Lighthouse CI (trop flaky sur runners partagés).

| Métrique | Budget | Justification |
|----------|--------|---------------|
| TTFB | 2000 ms | `next start` répond typiquement ≪ 500 ms en local ; ×4 de marge pour contention GHA |
| FCP | 4000 ms | First paint CSS/fonts souvent < 1,5 s local ; 4 s tolère le CPU steal CI |

Stratégie anti-flake : 1 navigation warm-up jetée + médiane de 3 samples, workers=1, retries=0.

## Comment rejouer les E2E

```bash
cd apps/web
npm ci
npx playwright install chromium
npm run build
npm run test:e2e
```

Login démo (API + seed requis) :

```bash
PLAYWRIGHT_API_READY=1 npm run test:e2e:api
```

## Comment rejouer les budgets perf

```bash
cd apps/web
npm ci
npx playwright install chromium
npm run build
npm run test:perf
```

## Périmètre CI vs local

| Suite | Projet Playwright | CI job | Besoin API |
|-------|-------------------|--------|------------|
| Smoke landing / connexion | `web-smoke` | `e2e` | non |
| axe landing / connexion | `web-smoke` | `e2e` | non |
| Budgets TTFB/FCP | `perf` | `perf` (:3473) | non |
| Login citoyen démo | `api-dependent` | **non** | oui (seed) |

| Suite API | Marker | CI job `api` | Rôle DB |
|-----------|--------|--------------|---------|
| Fonctionnel / math / HTTP | *(sans `rls_role`)* | step `Test` | `habitalink` (superuser) |
| Isolation RLS org | `rls_role` | step `Test RLS as habitalink_app` | `habitalink_app` |

**Non couvert :** bascule runtime compose vers `habitalink_app`, Lighthouse CI, login E2E API-dependent en CI, grand livre comptable, déploiement PROD, partenariat AGUIFIL.
