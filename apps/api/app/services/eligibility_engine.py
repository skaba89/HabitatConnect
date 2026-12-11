"""Configurable eligibility rules engine.

IMPORTANT: never auto-attributes housing or grants credit.
Results are advisory until a human records human_decision.
"""

from __future__ import annotations

import json
from decimal import Decimal
from typing import Any

from app.models.citizen import CitizenProfile, HousingApplication


def _as_decimal(value: Any) -> Decimal | None:
    if value is None or value == "":
        return None
    return Decimal(str(value))


def evaluate_rules(
    *,
    rules: list[dict[str, Any]],
    profile: CitizenProfile,
    application: HousingApplication,
) -> tuple[str, list[dict[str, Any]]]:
    """Return (aggregate_result, per_rule_details).

    aggregate_result ∈ {eligible, ineligible, incomplete}
    """
    details: list[dict[str, Any]] = []
    failed = 0
    incomplete = 0

    for rule in rules:
        code = rule.get("code", "unnamed")
        rule_type = rule.get("type")
        message = rule.get("message", "")
        passed: bool | None = None
        note = message

        if rule_type == "nationality_equals":
            expected = rule.get("value", "GN")
            passed = (profile.nationality or "").upper() == str(expected).upper()
            note = note or f"Nationalité requise: {expected}"
        elif rule_type == "kyc_status_in":
            allowed = [str(x) for x in rule.get("values", [])]
            passed = profile.kyc_status in allowed
            note = note or f"KYC doit être dans {allowed}"
        elif rule_type == "min_income_gnf":
            minimum = _as_decimal(rule.get("value"))
            income = profile.monthly_income_gnf
            if income is None or minimum is None:
                passed = None
                incomplete += 1
                note = note or "Revenu mensuel manquant"
            else:
                passed = income >= minimum
                note = note or f"Revenu minimum {minimum} GNF"
        elif rule_type == "required_field":
            field = rule.get("field")
            value = getattr(profile, field, None) if field else None
            if value is None or value == "":
                # also check application fields
                value = getattr(application, field, None) if field else None
            passed = value is not None and value != ""
            if not passed:
                incomplete += 1
            note = note or f"Champ requis: {field}"
        elif rule_type == "application_submitted":
            passed = bool(application.is_submitted)
            note = note or "La demande doit être soumise"
        elif rule_type == "max_debt_ratio":
            # Hypothèse configurable — pas une règle réglementaire AGUIFIL
            maximum = _as_decimal(rule.get("value"))
            income = profile.monthly_income_gnf
            other_debt = getattr(application, "other_monthly_debt_gnf", None)
            payment = getattr(application, "_estimated_monthly_payment_gnf", None)
            if income is None or maximum is None or payment is None:
                passed = None
                incomplete += 1
                note = note or "Revenu / mensualité estimée manquants pour le taux d'endettement"
            else:
                debt = (other_debt or Decimal("0")) + payment
                ratio = debt / income if income > 0 else Decimal("0")
                passed = ratio <= maximum
                note = note or f"Taux d'endettement max {maximum} (observé {ratio.quantize(Decimal('0.0001'))})"
        elif rule_type == "min_down_payment_ratio":
            minimum = _as_decimal(rule.get("value"))
            price = getattr(application, "property_price_gnf", None)
            down = getattr(application, "down_payment_gnf", None)
            if price is None or down is None or minimum is None or price <= 0:
                passed = None
                incomplete += 1
                note = note or "Prix du bien / apport manquants"
            else:
                ratio = down / price
                passed = ratio >= minimum
                note = note or f"Apport minimum {minimum} du prix (observé {ratio.quantize(Decimal('0.0001'))})"
        elif rule_type == "max_effort_rate":
            maximum = _as_decimal(rule.get("value"))
            income = profile.monthly_income_gnf
            payment = getattr(application, "_estimated_monthly_payment_gnf", None)
            if income is None or maximum is None or payment is None or income <= 0:
                passed = None
                incomplete += 1
                note = note or "Revenu / mensualité manquants pour le taux d'effort"
            else:
                rate = payment / income
                passed = rate <= maximum
                note = note or f"Taux d'effort max {maximum} (observé {rate.quantize(Decimal('0.0001'))})"
        else:
            passed = None
            incomplete += 1
            note = f"Type de règle inconnu: {rule_type}"

        if passed is False:
            failed += 1

        details.append(
            {
                "rule_code": code,
                "type": rule_type,
                "passed": passed,
                "message": note,
            }
        )

    if incomplete > 0 and failed == 0:
        result = "incomplete"
    elif failed > 0:
        result = "ineligible"
    else:
        result = "eligible"

    return result, details


def parse_rules_json(raw: str) -> list[dict[str, Any]]:
    data = json.loads(raw or "[]")
    if not isinstance(data, list):
        raise ValueError("rules_json must be a JSON array")
    return data
