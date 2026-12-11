# HabitaLink 360

Plateforme souveraine de financement du logement et de gestion immobilière institutionnelle.

**Éditeur :** DSIG Consulting — DataSphere Innovation Guinée  
**Signature :** Le logement accessible. Le financement maîtrisé.  
**Édition cible (non contractuelle) :** AGUIFIL

> Les données de démonstration sont **synthétiques**. Ce dépôt ne revendique aucun partenariat agréé avec l'AGUIFIL.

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

## Documentation

Voir `docs/` — vision, contexte AGUIFIL, benchmark, architecture, score de maturité, risques.

## Dépôts

- Travail courant : Origin `sekouna-kaba/habitat-connecter`
- Cible GitHub déclarée `skaba89/habitalink360` : non accessible / introuvable au 2026-12-11
