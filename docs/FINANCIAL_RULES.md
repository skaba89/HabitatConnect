# Règles financières — hypothèses configurables (V71–V74)

**Date :** 2026-12-11 (Europe/Paris)  
**Statut :** hypothèses techniques pour démonstration — **non validées** par AGUIFIL ni par un cadre réglementaire officiel.

## Principes

- Devise de démo : **GNF** (configurable plus tard).
- Tous les montants : `Decimal` / `NUMERIC(18,2)` — arrondi `ROUND_HALF_UP`.
- Aucun rejet définitif automatique par IA.
- Toute décision défavorable reste **humaine** et traçable.

## Paramètres par défaut (moteur d’analyse)

| Paramètre | Défaut | Usage |
|-----------|--------|--------|
| `max_debt_ratio` | 0,33 | (autres dettes + mensualité) / revenu |
| `max_effort_rate` | 0,35 | mensualité / revenu |
| `min_residual_gnf` | 500 000 | reste à vivre indicatif |
| Taux annuel démo | 8 % | configurable à l’appel d’analyse |
| Durée démo | 240 mois | configurable |

Ces valeurs sont des **placeholders** pour la recette. Elles doivent être remplacées après validation métier institutionnelle.

## Règles d’éligibilité additionnelles (V72)

Types supportés en plus du moteur V11–V20 :

- `max_debt_ratio`
- `min_down_payment_ratio`
- `max_effort_rate`

Nécessitent une mensualité estimée (`_estimated_monthly_payment_gnf`) fournie après analyse.

## Non-revendication

Aucun partenariat AGUIFIL, aucun taux légal, aucune condition réglementaire n’est affirmée dans ce document.
