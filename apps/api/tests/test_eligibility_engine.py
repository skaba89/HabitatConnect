from decimal import Decimal

from app.services.eligibility_engine import evaluate_rules


class _P:
    def __init__(self, **kw):
        self.nationality = kw.get("nationality", "GN")
        self.kyc_status = kw.get("kyc_status", "verified")
        self.monthly_income_gnf = kw.get("monthly_income_gnf", Decimal("4500000"))


class _A:
    def __init__(self, **kw):
        self.is_submitted = kw.get("is_submitted", True)
        self.desired_region = kw.get("desired_region", "Conakry")


RULES = [
    {"code": "NAT", "type": "nationality_equals", "value": "GN"},
    {"code": "KYC", "type": "kyc_status_in", "values": ["verified"]},
    {"code": "INC", "type": "min_income_gnf", "value": "1500000"},
    {"code": "SUB", "type": "application_submitted"},
    {"code": "REG", "type": "required_field", "field": "desired_region"},
]


def test_eligible_profile() -> None:
    result, details = evaluate_rules(
        rules=RULES, profile=_P(), application=_A()  # type: ignore[arg-type]
    )
    assert result == "eligible"
    assert all(d["passed"] is True for d in details)


def test_ineligible_nationality() -> None:
    result, details = evaluate_rules(
        rules=RULES,
        profile=_P(nationality="FR"),  # type: ignore[arg-type]
        application=_A(),  # type: ignore[arg-type]
    )
    assert result == "ineligible"
    assert any(d["rule_code"] == "NAT" and d["passed"] is False for d in details)


def test_incomplete_income() -> None:
    result, _ = evaluate_rules(
        rules=RULES,
        profile=_P(monthly_income_gnf=None),  # type: ignore[arg-type]
        application=_A(),  # type: ignore[arg-type]
    )
    assert result == "incomplete"
