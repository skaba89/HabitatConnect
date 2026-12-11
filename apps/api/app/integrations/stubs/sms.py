"""Stub passerelle SMS — cohérent avec ``StubChannelAdapter('sms')`` notifications."""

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


class SmsGatewayStub:
    id = "sms_gateway"
    name = "SMS Gateway"
    protocol_name = "SmsGatewayProtocol"

    def __init__(self, flags: IntegrationFlags | None = None) -> None:
        self._flags = flags or get_integration_flags()

    def descriptor(self) -> IntegrationDescriptor:
        live = self._flags.is_live(self._flags.sms_gateway_live)
        return IntegrationDescriptor(
            id=self.id,
            name=self.name,
            category="messaging",
            protocol=self.protocol_name,
            status="stub",
            capabilities=("send_sms", "health"),
            live_enabled=live,
            notes=(
                "Aligné sur le canal notifications SMS stub — "
                "intégration réelle non configurée."
            ),
        )

    def health(self) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.sms_gateway_live,
        )
        if blocked:
            return blocked
        return stub_success(
            adapter_id=self.id,
            message="Stub OK — aucun SMS envoyé sur le réseau",
            reference=stub_reference(self.id, "health", prefix="SMS-STUB"),
            data={"mode": "stub", "credentials": "none", "channel": "sms"},
        )

    def contract(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "protocol": self.protocol_name,
            "methods": [
                {
                    "name": "send_sms",
                    "inputs": [
                        "organization_id",
                        "to_e164",
                        "body",
                        "idempotency_key",
                    ],
                    "returns": "AdapterResult",
                },
                {"name": "health", "inputs": [], "returns": "AdapterResult"},
            ],
            "live_env_flags": ["INTEGRATIONS_LIVE_ENABLED", "SMS_GATEWAY_LIVE"],
            "default_live": False,
            "aligns_with": "app.services.notifications.StubChannelAdapter(sms)",
        }

    def send_sms(
        self,
        *,
        organization_id: str,
        to_e164: str,
        body: str,
        idempotency_key: str,
    ) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.sms_gateway_live,
        )
        if blocked:
            return blocked
        if not to_e164 or not body:
            return stub_skipped(
                adapter_id=self.id,
                message="Destinataire ou corps manquant — SMS non mis en file (stub)",
            )
        ref = stub_reference(
            self.id, organization_id, to_e164, idempotency_key, prefix="SMS-STUB"
        )
        return stub_success(
            adapter_id=self.id,
            message="SMS mis en file stub — stub:sms:queued (pas de provider live)",
            reference=f"stub:sms:queued:{ref}",
            data={
                "mode": "stub",
                "channel": "sms",
                "idempotency_key": idempotency_key,
                "body_chars": len(body),
            },
        )
