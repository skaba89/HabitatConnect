"""Stub Kora Finance — contrat d'échange futur, zero network."""

from __future__ import annotations

from decimal import Decimal
from typing import Any

from app.integrations.base import AdapterResult, IntegrationDescriptor
from app.integrations.flags import IntegrationFlags, get_integration_flags
from app.integrations.stubs._common import (
    refuse_live_if_requested,
    stub_reference,
    stub_skipped,
    stub_success,
)


class KoraFinanceStub:
    id = "kora_finance"
    name = "Kora Finance"
    protocol_name = "KoraFinanceProtocol"

    def __init__(self, flags: IntegrationFlags | None = None) -> None:
        self._flags = flags or get_integration_flags()

    def descriptor(self) -> IntegrationDescriptor:
        live = self._flags.is_live(self._flags.kora_finance_live)
        return IntegrationDescriptor(
            id=self.id,
            name=self.name,
            category="finance",
            protocol=self.protocol_name,
            status="stub",
            capabilities=("quote_product", "sync_partner_status", "health"),
            live_enabled=live,
            notes="Contrat d'échange futur — aucun partenariat commercial revendiqué.",
        )

    def health(self) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.kora_finance_live,
        )
        if blocked:
            return blocked
        return stub_success(
            adapter_id=self.id,
            message="Stub OK — aucun appel réseau Kora Finance",
            reference=stub_reference(self.id, "health", prefix="KORA-STUB"),
            data={"mode": "stub", "credentials": "none"},
        )

    def contract(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "protocol": self.protocol_name,
            "methods": [
                {
                    "name": "quote_product",
                    "inputs": [
                        "organization_id",
                        "product_code",
                        "principal_gnf",
                        "term_months",
                    ],
                    "returns": "AdapterResult",
                },
                {
                    "name": "sync_partner_status",
                    "inputs": ["organization_id", "partner_ref"],
                    "returns": "AdapterResult",
                },
                {"name": "health", "inputs": [], "returns": "AdapterResult"},
            ],
            "live_env_flags": ["INTEGRATIONS_LIVE_ENABLED", "KORA_FINANCE_LIVE"],
            "default_live": False,
        }

    def quote_product(
        self,
        *,
        organization_id: str,
        product_code: str,
        principal_gnf: Decimal,
        term_months: int,
    ) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.kora_finance_live,
        )
        if blocked:
            return blocked
        if principal_gnf <= Decimal("0") or term_months <= 0:
            return stub_skipped(
                adapter_id=self.id,
                message="Paramètres de cotation invalides — appel ignoré (stub)",
            )
        return stub_success(
            adapter_id=self.id,
            message="Cotation Kora simulée — hypothèse non contractuelle",
            reference=stub_reference(
                self.id,
                organization_id,
                product_code,
                str(principal_gnf),
                str(term_months),
                prefix="KORA-STUB",
            ),
            data={
                "mode": "stub",
                "product_code": product_code,
                "currency": "GNF",
                "indicative_only": True,
            },
        )

    def sync_partner_status(
        self,
        *,
        organization_id: str,
        partner_ref: str,
    ) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.kora_finance_live,
        )
        if blocked:
            return blocked
        return stub_success(
            adapter_id=self.id,
            message="Statut partenaire simulé — pas de synchronisation live",
            reference=stub_reference(
                self.id, organization_id, partner_ref, prefix="KORA-STUB"
            ),
            data={"mode": "stub", "partner_ref": partner_ref, "status": "unknown_stub"},
        )
