"""Calcul déterministe des arriérés et DPD (days past due).

Règles (documentées, testées) :
- Une échéance est en retard si due_date < as_of et solde dû > 0
  (principal_component - paid_principal + interest_component - paid_interest).
- DPD d'une échéance = (as_of - due_date).days.
- DPD du prêt = max(DPD échéances en retard), sinon 0.
- Arriérés = somme des soldes dus des échéances en retard uniquement
  (les échéances futures non échues ne comptent pas).
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from app.services.finance_math import money


@dataclass(frozen=True)
class InstallmentBalanceInput:
    installment_id: object
    installment_number: int
    due_date: date
    principal_component_gnf: Decimal
    interest_component_gnf: Decimal
    paid_principal_gnf: Decimal
    paid_interest_gnf: Decimal


@dataclass(frozen=True)
class OverdueLine:
    installment_id: object
    installment_number: int
    due_date: date
    dpd: int
    outstanding_principal_gnf: Decimal
    outstanding_interest_gnf: Decimal
    outstanding_total_gnf: Decimal


@dataclass(frozen=True)
class ArrearsSnapshot:
    as_of: date
    dpd: int
    arrears_principal_gnf: Decimal
    arrears_interest_gnf: Decimal
    arrears_total_gnf: Decimal
    overdue_count: int
    lines: tuple[OverdueLine, ...]


def _outstanding_parts(
    principal: Decimal,
    interest: Decimal,
    paid_principal: Decimal,
    paid_interest: Decimal,
) -> tuple[Decimal, Decimal]:
    op = money(max(Decimal("0.00"), money(principal) - money(paid_principal)))
    oi = money(max(Decimal("0.00"), money(interest) - money(paid_interest)))
    return op, oi


def compute_arrears(
    installments: list[InstallmentBalanceInput],
    *,
    as_of: date,
) -> ArrearsSnapshot:
    """Calcule DPD et arriérés de façon pure / déterministe."""
    overdue: list[OverdueLine] = []
    for row in installments:
        op, oi = _outstanding_parts(
            row.principal_component_gnf,
            row.interest_component_gnf,
            row.paid_principal_gnf,
            row.paid_interest_gnf,
        )
        total = money(op + oi)
        if total <= Decimal("0.00"):
            continue
        if row.due_date >= as_of:
            continue
        dpd = (as_of - row.due_date).days
        overdue.append(
            OverdueLine(
                installment_id=row.installment_id,
                installment_number=row.installment_number,
                due_date=row.due_date,
                dpd=dpd,
                outstanding_principal_gnf=op,
                outstanding_interest_gnf=oi,
                outstanding_total_gnf=total,
            )
        )

    overdue.sort(key=lambda x: (x.due_date, x.installment_number))
    dpd = max((line.dpd for line in overdue), default=0)
    arrears_principal = money(sum((line.outstanding_principal_gnf for line in overdue), Decimal("0")))
    arrears_interest = money(sum((line.outstanding_interest_gnf for line in overdue), Decimal("0")))
    arrears_total = money(arrears_principal + arrears_interest)
    return ArrearsSnapshot(
        as_of=as_of,
        dpd=dpd,
        arrears_principal_gnf=arrears_principal,
        arrears_interest_gnf=arrears_interest,
        arrears_total_gnf=arrears_total,
        overdue_count=len(overdue),
        lines=tuple(overdue),
    )
