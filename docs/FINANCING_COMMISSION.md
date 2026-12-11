# Commission, offres et décaissements (V75–V80)

Date de référence : 11 décembre 2026 (Europe/Paris).

## Périmètre

| Vague | Contenu | Statut technique |
|---|---|---|
| V75 | Séances, participants, ordre du jour, décisions, PV | Implémenté |
| V76 | Offres versionnées Decimal | Implémenté |
| V77 | Échanges partenaires (`channel=simulated`) | Stub explicite |
| V78 | Mainlevée / expiration garanties | Implémenté (extension) |
| V79 | Décaissements double contrôle | Implémenté |
| V80 | Parcours API testé bout-en-bout | Tests pytest |

## Hypothèses

- Aucun taux, plafond juridique ou règle AGUIFIL officielle n’est inventé.
- Les paramètres financiers sont configurables et doivent être validés institutionnellement.
- Les échanges bancaires utilisent un adaptateur **simulé** jusqu’à convention et qualification.

## Endpoints

Préfixe : `/api/v1/commission`

- `POST/GET /sessions`, `POST .../convene`, participants, agenda, decisions, minutes
- `POST/GET /offers`, `POST /offers/{id}/respond`
- `POST/GET /disbursements`, authorize / execute / cancel
- `POST /guarantees/{id}/release`
- `POST/GET /partner-exchanges`

## Séparation des responsabilités

- L’auteur d’une demande de décaissement ne peut pas l’autoriser.
- L’exécution exige le statut `authorized`.
- Aucune suppression silencieuse d’un décaissement exécuté.
