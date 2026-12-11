from datetime import date
from decimal import Decimal

import pytest

from app.services.finance.amortization import build_amortization_schedule
from app.services.finance_math import money


def test_schedule_principal_sums_to_original() -> None:
    principal = Decimal("120000000.00")
    lines = build_amortization_schedule(
        principal=principal,
        annual_rate_percent=Decimal("8.00"),
        term_months=24,
        start_date=date(2026, 1, 15),
    )
    assert len(lines) == 24
    assert lines[-1].remaining_balance_gnf == money(0)
    total_principal = money(
        sum((line.principal_component_gnf for line in lines), Decimal("0"))
    )
    assert total_principal == principal


def test_zero_rate_schedule() -> None:
    principal = Decimal("1200000.00")
    lines = build_amortization_schedule(
        principal=principal,
        annual_rate_percent=Decimal("0"),
        term_months=12,
        start_date=date(2026, 1, 1),
    )
    assert all(line.interest_component_gnf == money(0) for line in lines)
    assert (
        money(sum((line.principal_component_gnf for line in lines), Decimal("0")))
        == principal
    )


def test_invalid_term() -> None:
    with pytest.raises(ValueError):
        build_amortization_schedule(
            principal=Decimal("1000"),
            annual_rate_percent=Decimal("1"),
            term_months=0,
            start_date=date.today(),
        )
