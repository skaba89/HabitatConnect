# Workflow financement / instruction (V71–V74)

## Étapes `instruction_stage`

`draft` → `submitted` → `prequalification` → `document_check` → `instruction` ⇄ `complement_requested` → `financial_analysis` → `hierarchical_review` → `commission_ready` → `decided` → `closed`

Transitions strictement contrôlées côté API (`INSTRUCTION_TRANSITIONS`). Chaque transition crée un `InstructionEvent` + audit.

## API

| Méthode | Chemin | Rôle |
|---------|--------|------|
| GET/PATCH | `/api/v1/instruction/dossiers/{id}` | dossier unifié |
| POST | `/api/v1/instruction/dossiers/{id}/transition` | changement d’étape |
| GET | `/api/v1/instruction/dossiers/{id}/events` | historique |
| POST/GET | `/api/v1/instruction/dossiers/{id}/analysis` | analyse Decimal |

## Données dossier (V71)

Champs ajoutés sur `housing_applications` : emploi, ancienneté, autres dettes, apport, prix du bien, type/description projet, composition ménage JSON, étape, instructeur assigné.

## Migration

`c7f1a71b0001` — après `a7f3e91c2b44`.

## Suite V75–V80

Après `commission_ready` : séance de commission → décision humaine → offre versionnée → acceptation → contrat / échéancier existant → décaissement (double contrôle). Voir `docs/FINANCING_COMMISSION.md` et migration `d8e2b82c0002`.
