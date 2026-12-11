"""Amortization schedule generation — Decimal only, HALF_UP money rounding."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from dateutil.relativedelta import relativedelta

from app.services.finance_math import calculate_annuity_payment, money


@dataclass(frozen=True)
class ScheduleLine:
    installment_number: int
    due_date: date
    principal_component_gnf: Decimal
    interest_component_gnf: Decimal
    payment_gnf: Decimal
    remaining_balance_gnf: Decimal


def build_amortization_schedule(
    *,
    principal: Decimal,
    annual_rate_percent: Decimal,
    term_months: int,
    start_date: date,
) -> list[ScheduleLine]:
    if term_months <= 0:
        raise ValueError("term_months must be > 0")
    principal = money(principal)
    monthly_payment, _, _ = calculate_annuity_payment(
        principal, annual_rate_percent, term_months
    )
    monthly_rate = (annual_rate_percent / Decimal("100")) / Decimal("12")
    balance = principal
    lines: list[ScheduleLine] = []

    for n in range(1, term_months + 1):
        interest = money(balance * monthly_rate) if annual_rate_percent != 0 else money(0)
        if n == term_months:
            # Last installment absorbs residual principal to keep balance at 0.00
            principal_part = balance
            payment = money(principal_part + interest)
            balance = money(Decimal("0.00"))
        else:
            principal_part = money(monthly_payment - interest)
            if principal_part > balance:
                principal_part = balance
            payment = money(principal_part + interest)
            balance = money(balance - principal_part)

        lines.append(
            ScheduleLine(
                installment_number=n,
                due_date=start_date + relativedelta(months=n),
                principal_component_gnf=principal_part,
                interest_component_gnf=interest,
                payment_gnf=payment,
                remaining_balance_gnf=balance,
            )
        )

    # Integrity: sum of principal components must equal original principal
    total_principal = money(sum((line.principal_component_gnf for line in lines), Decimal("0")))
    if total_principal != principal:
        raise ValueError(
            f"Schedule principal integrity failed: {total_principal} != {principal}"
        )
    if lines[-1].remaining_balance_gnf != money(0):
        raise ValueError("Final remaining balance must be 0.00")
    return lines
