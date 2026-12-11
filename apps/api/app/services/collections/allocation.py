"""Allocation de paiements vers échéances (waterfall institutionnel).

Règles :
1. Échéances ordonnées par due_date ASC, puis installment_number ASC.
2. Sur chaque échéance : intérêts restants d'abord, puis principal restant.
3. Montants Decimal GNF, arrondi HALF_UP via money().
4. Excédent non alloué retourné (unallocated).
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from app.services.finance_math import money


@dataclass
class InstallmentForAllocation:
    installment_id: object
    installment_number: int
    due_date: date
    principal_component_gnf: Decimal
    interest_component_gnf: Decimal
    paid_principal_gnf: Decimal
    paid_interest_gnf: Decimal


@dataclass(frozen=True)
class AllocationLine:
    installment_id: object
    installment_number: int
    principal_allocated_gnf: Decimal
    interest_allocated_gnf: Decimal

    @property
    def total_allocated_gnf(self) -> Decimal:
        return money(self.principal_allocated_gnf + self.interest_allocated_gnf)


@dataclass(frozen=True)
class AllocationResult:
    lines: tuple[AllocationLine, ...]
    allocated_gnf: Decimal
    unallocated_gnf: Decimal


def installment_outstanding(row: InstallmentForAllocation) -> tuple[Decimal, Decimal]:
    op = money(
        max(
            Decimal("0.00"),
            money(row.principal_component_gnf) - money(row.paid_principal_gnf),
        )
    )
    oi = money(
        max(
            Decimal("0.00"),
            money(row.interest_component_gnf) - money(row.paid_interest_gnf),
        )
    )
    return op, oi


def allocate_payment(
    amount_gnf: Decimal,
    installments: list[InstallmentForAllocation],
) -> AllocationResult:
    remaining = money(amount_gnf)
    if remaining < Decimal("0.00"):
        raise ValueError("amount_gnf must be >= 0")

    ordered = sorted(installments, key=lambda r: (r.due_date, r.installment_number))
    lines: list[AllocationLine] = []

    for row in ordered:
        if remaining <= Decimal("0.00"):
            break
        op, oi = installment_outstanding(row)
        if op + oi <= Decimal("0.00"):
            continue

        interest_take = money(min(remaining, oi))
        remaining = money(remaining - interest_take)
        principal_take = money(min(remaining, op))
        remaining = money(remaining - principal_take)

        if interest_take + principal_take <= Decimal("0.00"):
            continue
        lines.append(
            AllocationLine(
                installment_id=row.installment_id,
                installment_number=row.installment_number,
                principal_allocated_gnf=principal_take,
                interest_allocated_gnf=interest_take,
            )
        )

    allocated = money(sum((line.total_allocated_gnf for line in lines), Decimal("0")))
    return AllocationResult(
        lines=tuple(lines),
        allocated_gnf=allocated,
        unallocated_gnf=remaining,
    )


def refreshed_installment_status(
    *,
    principal_component_gnf: Decimal,
    interest_component_gnf: Decimal,
    paid_principal_gnf: Decimal,
    paid_interest_gnf: Decimal,
    due_date: date,
    as_of: date,
) -> str:
    op = money(max(Decimal("0.00"), money(principal_component_gnf) - money(paid_principal_gnf)))
    oi = money(max(Decimal("0.00"), money(interest_component_gnf) - money(paid_interest_gnf)))
    if op + oi <= Decimal("0.00"):
        return "paid"
    paid_any = money(paid_principal_gnf) > 0 or money(paid_interest_gnf) > 0
    if due_date < as_of:
        return "partially_paid" if paid_any else "overdue"
    return "partially_paid" if paid_any else "planned"
