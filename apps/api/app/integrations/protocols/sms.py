"""Protocole passerelle SMS — aligné sur le canal notifications stub existant."""

from __future__ import annotations

from typing import Protocol

from app.integrations.base import AdapterResult, IntegrationAdapter


class SmsGatewayProtocol(IntegrationAdapter, Protocol):
    """Contrat d'envoi SMS (credentials / convention requis pour le live)."""

    def send_sms(
        self,
        *,
        organization_id: str,
        to_e164: str,
        body: str,
        idempotency_key: str,
    ) -> AdapterResult:
        ...
