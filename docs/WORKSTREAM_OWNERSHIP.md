# Propriété des fichiers — campagne AGUIFIL V71–V110

**Règle :** un propriétaire unique par fichier partagé. Les lots parallèles ne touchent pas les fichiers d’un autre lot sans coordination explicite.

## Fichiers sérialisés (owner = Équipe A / G0)

| Chemin | Owner |
|--------|-------|
| `apps/api/alembic/**` | A — Stabilisation |
| `apps/api/app/models/**` (partagés) | A (revue croisée B/C/F) |
| `apps/api/app/api/v1/router.py` | A |
| `apps/api/app/core/**` (auth) | A / I |
| `apps/api/app/db/rls.py` | A / I |
| `apps/web/package-lock.json` / `apps/api` lockfiles | A |
| `.github/workflows/**` | A / I |
| Design system / `globals.css` / shell nav | J (UX) avec revue A |

## Lots et branches

| Équipe | Périmètre | Branche |
|--------|-----------|---------|
| A | G0, PR #9/#19, CI, migrations | `cursor/v41-v50-recouvrement-api-c7cf` (PR #9) + docs G0 |
| B | V71–V74 instruction | `cursor/aguifil-v71-v74-instruction-c7cf` |
| C | V75–V80 commission / partenaires | `cursor/aguifil-v75-v80-financement-c7cf` |
| D | V81–V85 immobilier / SIG | `cursor/aguifil-v81-v85-immobilier-sig-c7cf` |
| E | V86–V90 attribution / patrimoine | `cursor/aguifil-v86-v90-attribution-c7cf` |
| F | V91–V95 finance / recouvrement | `cursor/aguifil-v91-v95-finance-c7cf` |
| G | V96–V100 risques / BI / reporting | `cursor/aguifil-v96-v100-pilotage-c7cf` |
| H | V101–V105 IA / interop / offline | `cursor/aguifil-v101-v105-ai-integration-c7cf` |
| I | V106–V109 sécurité / DevSecOps | `cursor/aguifil-v106-v109-security-c7cf` |
| J | UX premium + V110 qualification | `cursor/aguifil-premium-ux-c7cf` / `cursor/aguifil-v110-qualification-c7cf` |

## Base de branchement

Tant que PR #19 n’est pas fusionnée dans `main`, les nouvelles branches partent de  
`origin/cursor/v21-v30-financing-saas-c7cf` (tip) ou du tip collections une fois PR #9 mergeable.

## Interdictions

- Pas de push direct `main`
- Pas de force-push non autorisé
- Pas d’auto-merge / auto-approve
- Pas de modification VPS / autres dépôts DSIG
- Pas de revendication de partenariat AGUIFIL
