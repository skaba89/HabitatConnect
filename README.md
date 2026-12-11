# HabitaLink 360

Plateforme institutionnelle internationale de financement du logement et de gestion immobilière.

**Éditeur :** DSIG Consulting — société internationale de conseil et d’ingénierie numérique  
**Signature :** Le logement accessible. Le financement maîtrisé.  
**Empreinte :** Afrique de l’Ouest (marché pilote / démo) · Europe (France) · déploiements sur cadrage contractuel  
**Édition cible (non contractuelle) :** AGUIFIL

> Les données de démonstration sont **synthétiques**. Ce dépôt ne revendique aucun partenariat agréé avec l'AGUIFIL ni exclusivité territoriale.

## Stack

- `apps/web` — Next.js 16, TypeScript, Tailwind, shadcn/ui
- `apps/api` — FastAPI, SQLAlchemy, Alembic, PostgreSQL
- Redis, Docker Compose, GitHub Actions CI

## Démarrage local (sans Docker)

```bash
# PostgreSQL + Redis déjà requis
cd apps/api
python -m venv ../../.venv && source ../../.venv/bin/activate
pip install -r requirements.txt
export PYTHONPATH=.
alembic upgrade head
python -m app.db.seed
uvicorn app.main:app --host 127.0.0.1 --port 8765

# autre terminal
cd apps/web
npm install
npm run dev -- -H 127.0.0.1 -p 3456
```

Comptes démo (mot de passe `HabitaLink!2026`) :

- `citoyen@demo.habitalink.local`
- `instructeur@demo.habitalink.local`
- `direction@demo.habitalink.local`
- `admin@demo.habitalink.local`

## Qualité (E2E + perf)

```bash
cd apps/web
npm ci && npm run test:e2e:install
npm run build
npm run test:e2e          # web-smoke + axe (port 3471) — job CI `e2e`
npm run test:perf         # budgets TTFB/FCP (port 3473) — job CI `perf`
# API seedée sur :8765 :
PLAYWRIGHT_API_READY=1 npm run test:e2e:api
```

Preuves : `docs/QUALITY_EVIDENCE.md`.

## Documentation

Voir `docs/` — vision, contexte AGUIFIL, benchmark, architecture, score de maturité, risques.

## Dépôts

- GitHub canonique : https://github.com/skaba89/HabitatConnect
- Origin (agent) : `sekouna-kaba/habitat-connecter`


## Politique DSIG

- Produit : **SaaS institutionnel**, pas un MVP (`docs/policies/SAAS_PRODUCT_STANDARD.md`)
- **Aucun déploiement production** avant maturité ≥ 90/100 (`docs/policies/NO_PRODUCTION_GATE.md`)
- Compte banque démo : `banque@demo.habitalink.local` / `HabitaLink!2026`
