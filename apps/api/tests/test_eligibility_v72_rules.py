from decimal import Decimal

from app.services.eligibility_engine import evaluate_rules


class _P:
    def __init__(self, **kw):
        self.nationality = "GN"
        self.kyc_status = "verified"
        self.monthly_income_gnf = kw.get("monthly_income_gnf", Decimal("5000000"))


class _A:
    def __init__(self, **kw):
        self.is_submitted = True
        self.desired_region = "Conakry"
        self.other_monthly_debt_gnf = kw.get("other_monthly_debt_gnf", Decimal("100000"))
        self.down_payment_gnf = kw.get("down_payment_gnf", Decimal("15000000"))
        self.property_price_gnf = kw.get("property_price_gnf", Decimal("100000000"))
        self._estimated_monthly_payment_gnf = kw.get(
            "_estimated_monthly_payment_gnf", Decimal("800000")
        )


def test_max_debt_ratio_pass() -> None:
    rules = [{"code": "DTI", "type": "max_debt_ratio", "value": "0.40"}]
    result, details = evaluate_rules(rules=rules, profile=_P(), application=_A())  # type: ignore[arg-type]
    assert result == "eligible"
    assert details[0]["passed"] is True


def test_min_down_payment_fail() -> None:
    rules = [{"code": "DP", "type": "min_down_payment_ratio", "value": "0.20"}]
    result, details = evaluate_rules(
        rules=rules,
        profile=_P(),  # type: ignore[arg-type]
        application=_A(down_payment_gnf=Decimal("5000000")),  # type: ignore[arg-type]
    )
    assert result == "ineligible"
    assert details[0]["passed"] is False


def test_effort_rate_incomplete_without_payment() -> None:
    rules = [{"code": "EFF", "type": "max_effort_rate", "value": "0.35"}]
    app = _A()
    delattr(app, "_estimated_monthly_payment_gnf")
    result, _ = evaluate_rules(rules=rules, profile=_P(), application=app)  # type: ignore[arg-type]
    assert result == "incomplete"
