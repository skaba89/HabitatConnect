# Architecture — monolithe modulaire

## C4 — Contexte

Citoyens, agents, banques, promoteurs et direction interagissent avec HabitaLink 360. Intégrations futures : DSIG AI Gateway, Kora Finance, Tender360, SIG adressage, LogistiQ, CRM/ERP DSIG via API/événements (jamais d'accès direct aux BDD tierces).

## Conteneurs

- `habitalink-web` : Next.js (site vitrine + 8 espaces)
- `habitalink-api` : FastAPI versionnée `/api/v1`
- `habitalink-db` : PostgreSQL (+ PostGIS/pgvector prévus)
- `habitalink-redis` : cache / files
- `habitalink-worker` / `scheduler` : prévus campagne ultérieure

## Domaines backend

`identity`, `citizen`, `applications`, `finance`, `admin/audit` — frontières prêtes à l'extraction microservices.

## Décisions

- Pas de Kubernetes au démarrage
- Reverse proxy Caddy en cible REC/PROD
- RLS PostgreSQL : prévue ; isolation actuelle via filtres `organization_id` + contrôles d'espace (RLS policies à industrialiser V07 suite)
