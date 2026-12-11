# Statut projet — HabitaLink 360 (campagne AGUIFIL V71–V110)

- **Dépôt GitHub canonique :** https://github.com/skaba89/HabitatConnect
- **Date G0 :** 2026-12-11 (Europe/Paris)
- **Éditeur :** DSIG Consulting — DataSphere Innovation Guinée
- **Édition institutionnelle cible :** AGUIFIL (non contractuelle — aucun partenariat revendiqué)
- **Signature :** Le logement accessible. Le financement maîtrisé.

## GitHub (état réel)

| Élément | État |
|---------|------|
| `main` | V01–V20 (PR #1, #2, #17) — tip `6ee9161` |
| PR **#19** | `cursor/v21-v30-financing-saas-c7cf` → `main` — **MERGEABLE**, CI api/web/e2e/perf **SUCCESS** — validation humaine requise (ne pas auto-merge) |
| PR **#9** | Collections API — base financing — conflits **résolus** sur tip (merge G0) — CI à relancer |
| PR ouvertes | 2 (#9, #19) |
| Score tip consolidé G0 | **65/100** (`docs/MATURITY_SCORE.md`) |
| Score `main` seul | ≈ 28–35/100 (ne pas confondre) |

## Contenu tip financing (PR #19 head)

Fondations → citoyens → financement SaaS → immobilier/HITL → BI → SIG → interop stubs → admin ops → RLS CI → perf budgets → landing premium DSIG.

## Contenu collections (PR #9)

Paiements Decimal GNF, DPD, dossiers/actions HITL, stubs MM/virement, UI finance recouvrement, migration `b8e4d2a1c903`.

## Campagne suivante

V71–V110 — voir `docs/WORKSTREAM_OWNERSHIP.md` et `docs/WORKSTREAM_STATUS.json`.

**PROD interdite** tant que score < 90 — `docs/policies/NO_PRODUCTION_GATE.md`.
