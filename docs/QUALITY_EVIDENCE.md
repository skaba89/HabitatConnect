# Preuves qualité

| Preuve | Résultat | Horodatage |
|--------|----------|------------|
| `pytest` apps/api (pré-V31) | 15 passed | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (+ immobilier) | **19 passed** | 2026-12-11 (Europe/Paris) |
| `ruff check app tests` | clean | 2026-12-11 |
| Alembic V31–V40 | `a7f3e91c2b44` | 2026-12-11 |
| Seed démo immobilier | programmes/parcelles/unités/registre synthétiques | 2026-12-11 |
| Sec-Fetch-Site middleware | inchangé (guard state-changing cross-site) | 2026-12-11 |
| Score maturité | 48/100 (docs/MATURITY_SCORE.md) | 2026-12-11 |

**Non couvert dans cette tranche :** UI carte SIG, E2E Playwright, déploiement PROD, partenariat AGUIFIL.
