# Exigences techniques

## Stack retenue (versions vérifiées dans l'environnement agent)

- Next.js 16.5 / React 19 / TypeScript / Tailwind 4 / shadcn (base-nova)
- FastAPI 0.128 / SQLAlchemy 2.0 / Alembic / Pydantic 2 / PostgreSQL 16 / Redis 7
- Argon2 pour mots de passe ; JWT HS256 (secret à remplacer hors DEV)
- Tests : pytest (+ TestClient), Playwright prévu

## Non-fonctionnel

- Accessibilité : objectif WCAG 2.2 AA (non qualifié)
- PWA : manifeste initial
- i18n : FR principal, EN prévu
- Observabilité : configs Prometheus/Grafana préparées ; non déployées ici
- Docker : fichiers fournis ; **Docker absent de la VM agent** — exécution locale Postgres/Redis
