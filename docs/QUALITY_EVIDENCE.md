# Preuves qualité

| Preuve | Résultat | Horodatage |
|--------|----------|------------|
| `pytest` apps/api (pré-V31) | 15 passed | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (+ immobilier) | **19 passed** | 2026-12-11 (Europe/Paris) |
| `ruff check app tests` | clean | 2026-12-11 |
| Alembic V31–V40 | `a7f3e91c2b44` | 2026-12-11 |
| Seed démo immobilier | programmes/parcelles/unités/registre synthétiques | 2026-12-11 |
| Sec-Fetch-Site middleware | inchangé (guard state-changing cross-site) | 2026-12-11 |
| **Playwright E2E** (`web-smoke`) | landing + connexion + validation client | 2026-12-11 (Europe/Paris) |
| **axe-core a11y** | landing + `/connexion` — 0 violation serious/critical WCAG 2.1 A/AA | 2026-12-11 (Europe/Paris) |
| CI job `e2e` | build Next.js → `next start` `:3471` → Playwright Chromium | 2026-12-11 |
| Score maturité | 53/100 (docs/MATURITY_SCORE.md) | 2026-12-11 |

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

Aucun `test.skip` / test désactivé pour forcer le vert : le job CI n’invite simplement pas le projet `api-dependent`.

**Note a11y :** contraste des puces `<code>` démo sur `/connexion` corrigé (`text-foreground`) pour rendre le scan axe honnête. Les calques décoratifs `aria-hidden` sont neutralisés pendant le scan (échantillonnage couleur stable).

**Non couvert dans cette tranche :** UI carte SIG, Lighthouse CI (volontairement omis — trop flaky pour un gate), login E2E API-dependent en CI, déploiement PROD, partenariat AGUIFIL.
