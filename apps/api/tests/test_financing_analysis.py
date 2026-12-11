from decimal import Decimal

from app.services.financing_analysis import analyze_financing


def test_analyze_financing_decimal_invariants() -> None:
    result = analyze_financing(
        monthly_income_gnf=Decimal("5000000"),
        other_monthly_debt_gnf=Decimal("200000"),
        requested_principal_gnf=Decimal("80000000"),
        down_payment_gnf=Decimal("10000000"),
        property_price_gnf=Decimal("90000000"),
        annual_rate_percent=Decimal("8.0000"),
        term_months=240,
    )
    assert result["monthly_payment_gnf"] > 0
    assert result["residual_income_gnf"] == (
        result["monthly_income_gnf"]
        - result["other_monthly_debt_gnf"]
        - result["monthly_payment_gnf"]
    )
    assert result["max_borrowable_gnf"] > 0
    assert '"debt_ratio_ok"' in result["assumptions_json"]


def test_zero_rate_scenario() -> None:
    result = analyze_financing(
        monthly_income_gnf=Decimal("3000000"),
        other_monthly_debt_gnf=Decimal("0"),
        requested_principal_gnf=Decimal("12000000"),
        down_payment_gnf=Decimal("0"),
        property_price_gnf=None,
        annual_rate_percent=Decimal("0"),
        term_months=120,
    )
    assert result["monthly_payment_gnf"] == Decimal("100000.00")
