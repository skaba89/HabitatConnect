# Audit initial — campagne UI/UX premium HabitaLink 360

**Date :** 2026-12-11 (Europe/Paris)  
**Référence Git vérifiée :** `origin/cursor/v21-v30-financing-saas-c7cf` @ `908a52d`  
**Branche Cursor :** `cursor/habitalink-premium-ui-c7cf`  
**Worktree :** `/home/ubuntu/worktrees/hl-premium-ui`  
**Éditeur :** DSIG Consulting  

## 1. État Git & concurrence

| Élément | Constat |
|---------|---------|
| Tip actif (repo principal) | `cursor/v21-v30-financing-saas-c7cf` |
| PR ouverte | [#9 Collections API](https://github.com/skaba89/HabitatConnect/pull/9) (backend recouvrement) — **hors périmètre UI** |
| `main` | En retard (fondations) — ne pas baser la campagne dessus |
| Serveurs locaux | Next `:3456` (HabitatConnect), `:3461` (hl-admin), `:3467` (hl-ux), API `:8765` |
| Codex / worktrees | 13 worktrees (admin, api, bi, interop, perf, qa, recouv, recouv-ui, rls, sig, spaces, ux, v31) |

### Matrice de coordination Cursor / Codex

| Zone | Responsable | Action Cursor |
|------|-------------|----------------|
| `apps/web` marketing / landing / tokens / logo | **Cursor** | Refonte UX01–UX10 |
| `apps/web` shell (`app-shell`, page-header) | **Cursor** (léger) | Harmonisation tokens uniquement |
| `apps/web` spaces métier (citoyen, finance…) | Cursor (UX11 progressif) | Styles partagés ; pas de logique métier |
| `apps/api`, Alembic, RLS, contrats | Codex / autres | **Interdit** sans coordination |
| Admin ops / BI / SIG / collections API | Worktrees dédiés | **Ne pas toucher** |
| PR #9 | Codex/agent collections | **Ne pas rebase/merge** |

## 2. Inventaire pages web (41 routes)

**Public :** `/`, `/connexion`, `/inscription`  
**Citoyen :** `/citoyen`, demandes, documents, financement, notifications, profil, réclamations, simulation  
**Instructeur :** `/instructeur`, citoyens, documents, éligibilité, réclamations  
**Finance :** `/finance`, garanties, simulations (+ UI recouvrement sur branche dédiée)  
**Banque / Direction / Promoteur / Foncier / Patrimoine / Admin :** espaces présents  

Fonctionnalités **réellement opérationnelles en démo** (API + UI, données synthétiques) : auth multi-espace, dossiers citoyens, finance Decimal GNF, immobilier/foncier, BI lecture, admin multi-org, stubs interop.  
**Non revendiqué :** partenaires AGUIFIL, certifs, chiffres publics, démo ouverte.

## 3. Baseline UI (avant campagne)

Captures : `/opt/cursor/artifacts/baseline-landing.png`, `baseline-connexion.png`  
Constat : hero mono-écran ; pas de sections solutions / parcours / FAQ / contact ; contraste microcopy faible ; CTAs redondants ; pas d’i18n ; pas d’illustration immobilière.

**Score UI/UX justifié avant :** **42 / 100** (tokens partiels, a11y basique, landing incomplète, cohérence interne moyenne — aligné maturité UX doc 4/10).

## 4. Direction artistique cible

| Token | Valeur |
|-------|--------|
| Vert institutionnel | `#092820` |
| Vert principal | `#176B53` |
| Vert menthe | `#C5E8DC` |
| Or premium | `#C6A15B` |
| Fond clair | `#F5F7F4` |
| Texte | `#172B26` |
| Titres | Plus Jakarta Sans |
| Corps | Inter |

## 5. Gate

PROD **interdite** (maturité < 90). Aucune fusion automatique. Pas d’interruption des processus Codex.
