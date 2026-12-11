"""Tests unitaires du registre et des stubs d'interop (zero network)."""

from __future__ import annotations

from decimal import Decimal

import pytest

from app.integrations.base import AdapterOutcome
from app.integrations.flags import IntegrationFlags
from app.integrations.registry import IntegrationRegistry
from app.integrations.stubs import (
    DsigAiGatewayStub,
    EmailGatewayStub,
    KoraFinanceStub,
    MobileMoneyGatewayStub,
    SmsGatewayStub,
)


@pytest.fixture()
def flags_off() -> IntegrationFlags:
    return IntegrationFlags(
        integrations_live_enabled=False,
        dsig_ai_gateway_live=False,
        kora_finance_live=False,
        sms_gateway_live=False,
        email_gateway_live=False,
        mobile_money_live=False,
    )


def test_registry_lists_five_adapters(flags_off: IntegrationFlags) -> None:
    registry = IntegrationRegistry(flags=flags_off)
    ids = set(registry.ids())
    assert ids == {
        "dsig_ai_gateway",
        "kora_finance",
        "sms_gateway",
        "email_gateway",
        "mobile_money",
    }
    for desc in registry.list_descriptors():
        assert desc.status == "stub"
        assert desc.live_enabled is False


def test_health_all_stubs_success_no_network(flags_off: IntegrationFlags) -> None:
    registry = IntegrationRegistry(flags=flags_off)
    for adapter_id in registry.ids():
        result = registry.health(adapter_id)
        assert result is not None
        assert result.outcome == AdapterOutcome.SUCCESS
        assert result.live_network_used is False
        assert result.data.get("credentials") == "none" or result.data.get("mode") == "stub"


def test_contracts_expose_env_flags(flags_off: IntegrationFlags) -> None:
    registry = IntegrationRegistry(flags=flags_off)
    for adapter_id in registry.ids():
        contract = registry.contract(adapter_id)
        assert contract is not None
        assert contract["default_live"] is False
        assert "INTEGRATIONS_LIVE_ENABLED" in contract["live_env_flags"]


def test_sms_email_stub_queue_refs(flags_off: IntegrationFlags) -> None:
    sms = SmsGatewayStub(flags_off)
    email = EmailGatewayStub(flags_off)
    sms_res = sms.send_sms(
        organization_id="org-1",
        to_e164="+224620000000",
        body="Rappel échéance",
        idempotency_key="k1",
    )
    email_res = email.send_email(
        organization_id="org-1",
        to_address="citoyen@example.gn",
        subject="Rappel",
        body_text="Bonjour",
        idempotency_key="k2",
    )
    assert sms_res.outcome == AdapterOutcome.SUCCESS
    assert sms_res.reference and sms_res.reference.startswith("stub:sms:queued:")
    assert email_res.outcome == AdapterOutcome.SUCCESS
    assert email_res.reference and email_res.reference.startswith("stub:email:queued:")


def test_sms_skipped_on_empty(flags_off: IntegrationFlags) -> None:
    sms = SmsGatewayStub(flags_off)
    res = sms.send_sms(
        organization_id="org-1",
        to_e164="",
        body="",
        idempotency_key="k",
    )
    assert res.outcome == AdapterOutcome.SKIPPED


def test_mobile_money_capability_gnf_only(flags_off: IntegrationFlags) -> None:
    mm = MobileMoneyGatewayStub(flags_off)
    ok = mm.capability_probe(organization_id="org-1", currency="GNF")
    bad = mm.capability_probe(organization_id="org-1", currency="EUR")
    assert ok.outcome == AdapterOutcome.SUCCESS
    assert ok.reference and ok.reference.startswith("MM-STUB-")
    assert ok.data["provider_alias"] == "mobile_money_stub"
    assert bad.outcome == AdapterOutcome.SKIPPED


def test_ai_and_kora_stubs(flags_off: IntegrationFlags) -> None:
    ai = DsigAiGatewayStub(flags_off)
    kora = KoraFinanceStub(flags_off)
    score = ai.score_eligibility_assist(
        organization_id="org-1",
        application_ref="HL-1",
        features={"income": 1},
    )
    quote = kora.quote_product(
        organization_id="org-1",
        product_code="HL-STD",
        principal_gnf=Decimal("100000000"),
        term_months=120,
    )
    assert score.outcome == AdapterOutcome.SUCCESS
    assert score.data["advisory_only"] is True
    assert quote.outcome == AdapterOutcome.SUCCESS
    assert quote.data["indicative_only"] is True


def test_live_flag_without_implementation_errors() -> None:
    flags = IntegrationFlags(
        integrations_live_enabled=True,
        dsig_ai_gateway_live=True,
        kora_finance_live=False,
        sms_gateway_live=False,
        email_gateway_live=False,
        mobile_money_live=False,
    )
    ai = DsigAiGatewayStub(flags)
    result = ai.health()
    assert result.outcome == AdapterOutcome.ERROR
    assert result.live_network_used is False
    assert result.data["implementation"] == "missing"


def test_unknown_adapter_returns_none(flags_off: IntegrationFlags) -> None:
    registry = IntegrationRegistry(flags=flags_off)
    assert registry.get("tender360") is None
    assert registry.health("tender360") is None
    assert registry.contract("tender360") is None
