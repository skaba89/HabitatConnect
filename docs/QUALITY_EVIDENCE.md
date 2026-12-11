# Preuves qualité

| Preuve | Résultat | Horodatage |
|--------|----------|------------|
| `pytest` apps/api (pré-V31) | 15 passed | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (+ immobilier) | 19 passed | 2026-12-11 (Europe/Paris) |
| `pytest -m "not rls_role"` | **22 passed** (superuser-friendly) | 2026-12-11 (Europe/Paris) |
| `pytest -m rls_role` | **4 passed** — isolation org sous **`habitalink_app`** (login + SET ROLE + WITH CHECK) | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (total) | **26 passed** | 2026-12-11 (Europe/Paris) |
| `ruff check app tests` | clean | 2026-12-11 |
| Alembic V31–V40 | `a7f3e91c2b44` | 2026-12-11 |
| Seed démo immobilier | programmes/parcelles/unités/registre synthétiques | 2026-12-11 |
| Sec-Fetch-Site middleware | inchangé (guard state-changing cross-site) | 2026-12-11 |
| **Playwright E2E** (`web-smoke`) | landing + connexion + validation client | 2026-12-11 (Europe/Paris) |
| **axe-core a11y** | landing + `/connexion` — 0 violation serious/critical WCAG 2.1 A/AA | 2026-12-11 (Europe/Paris) |
| CI job `api` | lint → ensure `habitalink_app` → pytest → **pytest `-m rls_role`** | 2026-12-11 |
| CI job `e2e` | build Next.js → `next start` `:3471` → Playwright Chromium | 2026-12-11 |
| **Perf budgets** (`perf`) | TTFB ≤ 2000 ms · FCP ≤ 4000 ms (médiane, warm-up + 3 samples) landing + `/connexion` | 2026-12-11 (Europe/Paris) |
| CI job `perf` | build Next.js → `next start` `:3473` → Playwright Performance API | 2026-12-11 |
| Score maturité | **58/100** (docs/MATURITY_SCORE.md) | 2026-12-11 |

## RLS sous rôle applicatif (leadership)

```bash
cd apps/api
export PYTHONPATH=.
export DATABASE_URL=postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink_test
python scripts/ensure_habitalink_app_role.py
export DATABASE_URL_APP=postgresql+psycopg://habitalink_app:habitalink_app_dev@127.0.0.1:5432/habitalink_test
pytest -q -m rls_role
```

DEV compose utilise encore `habitalink` (superuser → bypass RLS). La preuve d’enforcement est le step CI / marker `rls_role`, pas le runtime DEV par défaut. Détail : `docs/SECURITY_MODEL.md`.

## Budgets performance — pourquoi ces seuils

Mesure via **Performance API** (Navigation Timing TTFB + Paint Timing FCP), pas Lighthouse CI (trop flaky sur runners partagés).

| Métrique | Budget | Justification |
|----------|--------|---------------|
| TTFB | 2000 ms | `next start` répond typiquement ≪ 500 ms en local ; ×4 de marge pour contention GHA, tout en échouant une régression multi-secondes (middleware / cold path). |
| FCP | 4000 ms | First paint CSS/fonts souvent < 1,5 s local ; 4 s tolère le CPU steal CI sans masquer un bundle client / police bloquante. |

Stratégie anti-flake : 1 navigation warm-up jetée + médiane de 3 samples, workers=1, retries=0.

## Comment rejouer les E2E

```bash
cd apps/web
npm ci
npx playwright install chromium   # ou: npm run test:e2e:install
npm run build
npm run test:e2e                  # projet web-smoke uniquement (CI)
```

Login démo (API + seed requis) :

```bash
# API sur :8765 déjà démarrée et seedée
PLAYWRIGHT_API_READY=1 npm run test:e2e:api
```

## Comment rejouer les budgets perf

```bash
cd apps/web
npm ci
npx playwright install chromium
npm run build
npm run test:perf                 # port 3473, projet Playwright `perf`
```

Overrides optionnels : `PERF_BUDGET_TTFB_MS`, `PERF_BUDGET_FCP_MS`, `PERF_SAMPLES`.

## Périmètre CI vs local

| Suite | Projet Playwright | CI job | Besoin API |
|-------|-------------------|--------|------------|
| Smoke landing / connexion | `web-smoke` | `e2e` | non |
| axe landing / connexion | `web-smoke` | `e2e` | non |
| Budgets TTFB/FCP | `perf` | `perf` (:3473) | non |
| Login citoyen démo | `api-dependent` | **non** (services non branchés) | oui (seed) |

| Suite API | Marker | CI job `api` | Rôle DB |
|-----------|--------|--------------|---------|
| Fonctionnel / math / HTTP | *(sans `rls_role`)* | step `Test` | `habitalink` (superuser) |
| Isolation RLS org | `rls_role` | step `Test RLS as habitalink_app` | `habitalink_app` |

Aucun `test.skip` / test désactivé pour forcer le vert : le job CI n’invite simplement pas le projet `api-dependent`.

**Note a11y :** contraste des puces `<code>` démo sur `/connexion` corrigé (`text-foreground`) pour rendre le scan axe honnête. Les calques décoratifs `aria-hidden` sont neutralisés pendant le scan (échantillonnage couleur stable).

**Non couvert dans cette tranche :** budgets perf hors landing/connexion (ex. carte SIG, espaces authentifiés), bascule runtime compose vers `habitalink_app`, Lighthouse CI (volontairement omis — trop flaky pour un gate), login E2E API-dependent en CI, LCP/CLS/INP, déploiement PROD, partenariat AGUIFIL.
