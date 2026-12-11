"""Stub capacité Mobile Money — registre interop (pas de logique paiements).

Nommage aligné sur les stubs collections (`mobile_money`, préfixe ``MM-STUB-``).
N'initie pas de paiement : expose uniquement la capacité + probe santé.
"""

from __future__ import annotations

from typing import Any

from app.integrations.base import AdapterResult, IntegrationDescriptor
from app.integrations.flags import IntegrationFlags, get_integration_flags
from app.integrations.stubs._common import (
    refuse_live_if_requested,
    stub_reference,
    stub_skipped,
    stub_success,
)


class MobileMoneyGatewayStub:
    id = "mobile_money"
    name = "Mobile Money Gateway"
    protocol_name = "MobileMoneyGatewayProtocol"

    def __init__(self, flags: IntegrationFlags | None = None) -> None:
        self._flags = flags or get_integration_flags()

    def descriptor(self) -> IntegrationDescriptor:
        live = self._flags.is_live(self._flags.mobile_money_live)
        return IntegrationDescriptor(
            id=self.id,
            name=self.name,
            category="payments",
            protocol=self.protocol_name,
            status="stub",
            capabilities=("capability_probe", "health"),
            live_enabled=live,
            notes=(
                "Capacité registre uniquement — l'initiation paiement reste dans "
                "collections (MobileMoneyStubAdapter) lorsqu'il est disponible. "
                "Préfixe référence stub : MM-STUB-."
            ),
        )

    def health(self) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.mobile_money_live,
        )
        if blocked:
            return blocked
        return stub_success(
            adapter_id=self.id,
            message="Stub OK — capacité Mobile Money déclarée, zero live",
            reference=stub_reference(self.id, "health", prefix="MM-STUB"),
            data={
                "mode": "stub",
                "credentials": "none",
                "provider_alias": "mobile_money_stub",
                "currency": "GNF",
            },
        )

    def contract(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "protocol": self.protocol_name,
            "methods": [
                {
                    "name": "capability_probe",
                    "inputs": ["organization_id", "currency"],
                    "returns": "AdapterResult",
                },
                {"name": "health", "inputs": [], "returns": "AdapterResult"},
            ],
            "live_env_flags": ["INTEGRATIONS_LIVE_ENABLED", "MOBILE_MONEY_LIVE"],
            "default_live": False,
            "aligns_with": (
                "collections MobileMoneyStubAdapter "
                "(provider=mobile_money_stub, MM-STUB-*)"
            ),
            "does_not_duplicate": "payment initiation / allocation logic",
        }

    def capability_probe(
        self,
        *,
        organization_id: str,
        currency: str = "GNF",
    ) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.mobile_money_live,
        )
        if blocked:
            return blocked
        if currency != "GNF":
            return stub_skipped(
                adapter_id=self.id,
                message="Devise non supportée (GNF uniquement) — capacité non exposée",
                data={"currency": currency},
            )
        return stub_success(
            adapter_id=self.id,
            message=(
                "Capacité Mobile Money disponible en mode stub — "
                "aucun appel PSP, aucun credential live"
            ),
            reference=stub_reference(
                self.id, organization_id, currency, prefix="MM-STUB"
            ),
            data={
                "mode": "stub",
                "currency": "GNF",
                "provider_alias": "mobile_money_stub",
                "supports_initiation_elsewhere": True,
            },
        )
