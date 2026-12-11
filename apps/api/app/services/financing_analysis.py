"""V73 — analyse financière Decimal (hypothèses configurables, non réglementaires)."""

from __future__ import annotations

import json
from decimal import Decimal
from typing import Any

from app.services.finance_math import calculate_annuity_payment, money


# Hypothèses par défaut — documentées dans docs/FINANCIAL_RULES.md
DEFAULT_MAX_DEBT_RATIO = Decimal("0.33")
DEFAULT_MAX_EFFORT_RATE = Decimal("0.35")
DEFAULT_MIN_RESIDUAL_GNF = Decimal("500000")


def analyze_financing(
    *,
    monthly_income_gnf: Decimal,
    other_monthly_debt_gnf: Decimal,
    requested_principal_gnf: Decimal,
    down_payment_gnf: Decimal,
    property_price_gnf: Decimal | None,
    annual_rate_percent: Decimal,
    term_months: int,
    max_debt_ratio: Decimal = DEFAULT_MAX_DEBT_RATIO,
    max_effort_rate: Decimal = DEFAULT_MAX_EFFORT_RATE,
    min_residual_gnf: Decimal = DEFAULT_MIN_RESIDUAL_GNF,
) -> dict[str, Any]:
    income = money(monthly_income_gnf)
    other_debt = money(other_monthly_debt_gnf)
    principal = money(requested_principal_gnf)
    down = money(down_payment_gnf)
    rate = Decimal(str(annual_rate_percent))

    monthly, total_interest, total_repayment = calculate_annuity_payment(
        principal, rate, term_months
    )
    debt_ratio_precise = (
        ((other_debt + monthly) / income).quantize(Decimal("0.0001"))
        if income > 0
        else Decimal("0.0000")
    )
    effort_rate = (
        (monthly / income).quantize(Decimal("0.0001")) if income > 0 else Decimal("0.0000")
    )
    residual = money(income - other_debt - monthly)

    # Capacité d'emprunt indicative : mensualité max = min(effort, debt) * income - other_debt
    max_payment_effort = money(income * max_effort_rate)
    max_payment_debt = money(income * max_debt_ratio - other_debt)
    max_payment = min(max_payment_effort, max_payment_debt)
    if max_payment < 0:
        max_payment = money(Decimal("0"))

    max_borrowable = _principal_from_payment(max_payment, rate, term_months)

    scenarios = []
    for months in (term_months, max(12, term_months - 60), term_months + 60):
        if months < 12:
            continue
        m, ti, tr = calculate_annuity_payment(principal, rate, months)
        scenarios.append(
            {
                "term_months": months,
                "monthly_payment_gnf": str(m),
                "total_interest_gnf": str(ti),
                "total_repayment_gnf": str(tr),
            }
        )

    assumptions = {
        "max_debt_ratio": str(max_debt_ratio),
        "max_effort_rate": str(max_effort_rate),
        "min_residual_gnf": str(min_residual_gnf),
        "note": "Hypothèses configurables — non validées institutionnellement",
        "flags": {
            "debt_ratio_ok": debt_ratio_precise <= max_debt_ratio,
            "effort_rate_ok": effort_rate <= max_effort_rate,
            "residual_ok": residual >= min_residual_gnf,
            "within_max_borrowable": principal <= max_borrowable,
        },
    }

    return {
        "monthly_income_gnf": income,
        "other_monthly_debt_gnf": other_debt,
        "requested_principal_gnf": principal,
        "down_payment_gnf": down,
        "property_price_gnf": money(property_price_gnf) if property_price_gnf is not None else None,
        "annual_rate_percent": rate,
        "term_months": term_months,
        "monthly_payment_gnf": monthly,
        "total_interest_gnf": total_interest,
        "total_repayment_gnf": total_repayment,
        "debt_ratio": debt_ratio_precise,
        "effort_rate": effort_rate,
        "residual_income_gnf": residual,
        "max_borrowable_gnf": max_borrowable,
        "assumptions_json": json.dumps(assumptions, ensure_ascii=False),
        "scenarios_json": json.dumps(scenarios, ensure_ascii=False),
    }


def _principal_from_payment(
    monthly_payment: Decimal, annual_rate_percent: Decimal, term_months: int
) -> Decimal:
    """Inverse annuity — Decimal only."""
    payment = money(monthly_payment)
    if payment <= 0 or term_months <= 0:
        return money(Decimal("0"))
    if annual_rate_percent == 0:
        return money(payment * Decimal(term_months))
    monthly_rate = (annual_rate_percent / Decimal("100")) / Decimal("12")
    factor = (Decimal("1") + monthly_rate) ** term_months
    principal = payment * (factor - Decimal("1")) / (monthly_rate * factor)
    return money(principal)
