"""Protocole passerelle e-mail — aligné sur le canal notifications stub existant."""

from __future__ import annotations

from typing import Protocol

from app.integrations.base import AdapterResult, IntegrationAdapter


class EmailGatewayProtocol(IntegrationAdapter, Protocol):
    """Contrat d'envoi e-mail (credentials / convention requis pour le live)."""

    def send_email(
        self,
        *,
        organization_id: str,
        to_address: str,
        subject: str,
        body_text: str,
        idempotency_key: str,
    ) -> AdapterResult:
        ...
