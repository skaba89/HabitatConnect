# Preuves qualité

| Preuve | Résultat | Horodatage |
|--------|----------|------------|
| `pytest` apps/api (pré-V31) | 15 passed | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (+ immobilier) | 19 passed | 2026-12-11 (Europe/Paris) |
| `pytest -m "not rls_role"` (tip) | 22 passed (superuser-friendly) | 2026-12-11 (Europe/Paris) |
| `pytest -m rls_role` | 4 passed — isolation org sous **`habitalink_app`** | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (tip + collections) | **recalculé post-rebase** | 2026-12-11 (Europe/Paris) |
| `ruff check app tests` | clean | 2026-12-11 (Europe/Paris) |
| Alembic V31–V40 | `a7f3e91c2b44` | 2026-12-11 |
| Alembic V41–V50 | `b8e4d2a1c903` | 2026-12-11 (Europe/Paris) |
| Seed démo immobilier | programmes/parcelles/unités/registre synthétiques | 2026-12-11 |
| Seed démo recouvrement | prêt + échéances en retard + dossier `COL-DEMO-001` | 2026-12-11 (Europe/Paris) |
| Sec-Fetch-Site middleware | inchangé (guard state-changing cross-site) | 2026-12-11 |
| **Playwright E2E** (`web-smoke`) | landing + connexion + validation client | 2026-12-11 (Europe/Paris) |
| **axe-core a11y** | landing + `/connexion` — 0 violation serious/critical WCAG 2.1 A/AA | 2026-12-11 (Europe/Paris) |
| CI job `api` | lint → ensure `habitalink_app` → pytest → **pytest `-m rls_role`** | 2026-12-11 |
| CI job `e2e` | build Next.js → `next start` `:3471` → Playwright Chromium | 2026-12-11 |
| Score maturité | **63/100** (docs/MATURITY_SCORE.md) | 2026-12-11 (Europe/Paris) |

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

## Périmètre CI vs local

| Suite | Projet Playwright | CI job `e2e` | Besoin API |
|-------|-------------------|--------------|------------|
| Smoke landing / connexion | `web-smoke` | oui | non |
| axe landing / connexion | `web-smoke` | oui | non |
| Login citoyen démo | `api-dependent` | **non** (services non branchés) | oui (seed) |

| Suite API | Marker | CI job `api` | Rôle DB |
|-----------|--------|--------------|---------|
| Fonctionnel / math / HTTP | *(sans `rls_role`)* | step `Test` | `habitalink` (superuser) |
| Isolation RLS org | `rls_role` | step `Test RLS as habitalink_app` | `habitalink_app` |

Aucun `test.skip` / test désactivé pour forcer le vert : le job CI n’invite simplement pas le projet `api-dependent`.

**Note a11y :** contraste des puces `<code>` démo sur `/connexion` corrigé (`text-foreground`) pour rendre le scan axe honnête. Les calques décoratifs `aria-hidden` sont neutralisés pendant le scan (échantillonnage couleur stable).

**Couvert collections :** Decimal allocation, DPD math, isolation org, audit décisions sensibles, stubs paiement sans credentials, tables RLS collections.

**Non couvert :** bascule runtime compose vers `habitalink_app`, Lighthouse CI, login E2E API-dependent en CI, déploiement PROD, partenariat AGUIFIL, grand livre comptable.
