# Preuves qualité

| Preuve | Résultat | Horodatage |
|--------|----------|------------|
| `pytest` apps/api (pré-V31) | 15 passed | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (+ immobilier) | 19 passed | 2026-12-11 (Europe/Paris) |
| `pytest` apps/api (+ collections V41–V50) | **28 passed** | 2026-12-11 (Europe/Paris) |
| `ruff check app tests` | clean | 2026-12-11 (Europe/Paris) |
| Alembic V31–V40 | `a7f3e91c2b44` | 2026-12-11 |
| Alembic V41–V50 | `b8e4d2a1c903` | 2026-12-11 (Europe/Paris) |
| Seed démo immobilier | programmes/parcelles/unités/registre synthétiques | 2026-12-11 |
| Seed démo recouvrement | prêt + échéances en retard + dossier `COL-DEMO-001` | 2026-12-11 (Europe/Paris) |
| Sec-Fetch-Site middleware | inchangé (guard state-changing cross-site) | 2026-12-11 |
| Score maturité | 59/100 (docs/MATURITY_SCORE.md) | 2026-12-11 (Europe/Paris) |

**Couvert dans cette tranche :** Decimal allocation, DPD math, isolation org, audit décisions sensibles, stubs paiement sans credentials.

**Non couvert dans cette tranche :** UI recouvrement, E2E Playwright, déploiement PROD, partenariat AGUIFIL, grand livre comptable.
