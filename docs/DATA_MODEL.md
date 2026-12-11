# Modèle de données

## Cœur (V04+)

Tables : `organizations`, `users`, `roles`, `user_roles`, `citizen_profiles`, `households`, `housing_applications`, `financing_simulations`, `audit_logs`.

## Citoyens / dossiers (V11–V20)

`documents`, `eligibility_rule_sets`, `eligibility_evaluations`, `notifications`, `claims`.

## Financement (V21–V30)

`bank_partners`, `guarantee_funds`, `subsidy_programs`, `loan_applications`, `loan_agreements`, `installment_schedules`, `guarantee_commitments`, `subsidy_awards`, `bank_case_transfers`.

## Immobilier / foncier (V31–V40)

| Table | Rôle |
|-------|------|
| `housing_programs` | Programme immobilier org-scopé (code unique/org) |
| `land_parcels` | Parcelle cadastrale liée au programme (`area_m2` Numeric) |
| `housing_units` | Logement (typologie, surface, `price_gnf` Numeric(18,2)) |
| `unit_attributions` | Proposition d’attribution ; décision humaine approve/reject |
| `land_registry_records` | Titre / mutation / survey / encumbrance |

## Recouvrement / paiements (V41–V50)

| Table | Rôle |
|-------|------|
| `payment_recordings` | Paiement reçu (GNF Decimal, canal, référence externe unique/org) |
| `payment_allocations` | Ventilation vers principal / intérêts d’une échéance |
| `collection_cases` | Dossier d’impayés (DPD, arriérés, statuts) |
| `collection_actions` | Actions humaines journalisées (rappel tracé, pas de spam) |

Échéancier enrichi : `installment_schedules.paid_principal_gnf` / `paid_interest_gnf`.

Exigences respectées :
- UUID PK (`gen_random_uuid`)
- FK + uniques org-scopées
- Montants / surfaces `Numeric` / Decimal (jamais float)
- Devise GNF explicite sur programmes, logements et paiements
- Timestamps timezone-aware
- Policies RLS org (`*_org_isolation`) sur tables tenant
- Migration Alembic `a7f3e91c2b44` (après `4b2c1a0d9e77`)
- Migration Alembic `b8e4d2a1c903` (après `a7f3e91c2b44`) — collections
