"""Stub passerelle e-mail — cohérent avec ``StubChannelAdapter('email')`` notifications."""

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


class EmailGatewayStub:
    id = "email_gateway"
    name = "Email Gateway"
    protocol_name = "EmailGatewayProtocol"

    def __init__(self, flags: IntegrationFlags | None = None) -> None:
        self._flags = flags or get_integration_flags()

    def descriptor(self) -> IntegrationDescriptor:
        live = self._flags.is_live(self._flags.email_gateway_live)
        return IntegrationDescriptor(
            id=self.id,
            name=self.name,
            category="messaging",
            protocol=self.protocol_name,
            status="stub",
            capabilities=("send_email", "health"),
            live_enabled=live,
            notes=(
                "Aligné sur le canal notifications e-mail stub — "
                "intégration réelle non configurée."
            ),
        )

    def health(self) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.email_gateway_live,
        )
        if blocked:
            return blocked
        return stub_success(
            adapter_id=self.id,
            message="Stub OK — aucun e-mail envoyé sur le réseau",
            reference=stub_reference(self.id, "health", prefix="EMAIL-STUB"),
            data={"mode": "stub", "credentials": "none", "channel": "email"},
        )

    def contract(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "protocol": self.protocol_name,
            "methods": [
                {
                    "name": "send_email",
                    "inputs": [
                        "organization_id",
                        "to_address",
                        "subject",
                        "body_text",
                        "idempotency_key",
                    ],
                    "returns": "AdapterResult",
                },
                {"name": "health", "inputs": [], "returns": "AdapterResult"},
            ],
            "live_env_flags": ["INTEGRATIONS_LIVE_ENABLED", "EMAIL_GATEWAY_LIVE"],
            "default_live": False,
            "aligns_with": "app.services.notifications.StubChannelAdapter(email)",
        }

    def send_email(
        self,
        *,
        organization_id: str,
        to_address: str,
        subject: str,
        body_text: str,
        idempotency_key: str,
    ) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.email_gateway_live,
        )
        if blocked:
            return blocked
        if not to_address or not subject:
            return stub_skipped(
                adapter_id=self.id,
                message="Destinataire ou sujet manquant — e-mail non mis en file (stub)",
            )
        ref = stub_reference(
            self.id, organization_id, to_address, idempotency_key, prefix="EMAIL-STUB"
        )
        return stub_success(
            adapter_id=self.id,
            message="E-mail mis en file stub — stub:email:queued (pas de provider live)",
            reference=f"stub:email:queued:{ref}",
            data={
                "mode": "stub",
                "channel": "email",
                "idempotency_key": idempotency_key,
                "body_chars": len(body_text),
            },
        )
