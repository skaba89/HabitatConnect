from decimal import Decimal

from app.services.finance_math import calculate_annuity_payment, money


def test_zero_rate_splits_evenly() -> None:
    monthly, interest, total = calculate_annuity_payment(
        Decimal("1200000"), Decimal("0"), 12
    )
    assert monthly == Decimal("100000.00")
    assert interest == Decimal("0.00")
    assert total == Decimal("1200000.00")


def test_positive_rate_uses_decimal_not_float() -> None:
    monthly, interest, total = calculate_annuity_payment(
        Decimal("100000000"), Decimal("8.5"), 240
    )
    assert isinstance(monthly, Decimal)
    assert monthly == money(monthly)
    assert total == money(monthly * 240)
    assert interest == money(total - Decimal("100000000"))
    assert monthly > Decimal("0")


def test_money_half_up() -> None:
    assert money(Decimal("1.005")) == Decimal("1.01")
    assert money(Decimal("1.004")) == Decimal("1.00")
