# Modèle de données (cœur V04)

Tables : `organizations`, `users`, `roles`, `user_roles`, `citizen_profiles`, `households`, `housing_applications`, `financing_simulations`, `audit_logs`.

Exigences respectées :
- UUID PK (`gen_random_uuid`)
- FK + uniques org-scopées
- Montants `Numeric(18,2)` / Decimal
- Devise GNF explicite sur simulations
- Timestamps timezone-aware
- Migration Alembic `1fb47ec0eb22`
