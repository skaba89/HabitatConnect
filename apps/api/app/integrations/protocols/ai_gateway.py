"""Protocole DSIG AI Gateway — scoring / assistance, pas d'API payante obligatoire."""

from __future__ import annotations

from typing import Any, Protocol

from app.integrations.base import AdapterResult, IntegrationAdapter


class DsigAiGatewayProtocol(IntegrationAdapter, Protocol):
    """Contrat d'échange avec la passerelle IA DSIG (futur)."""

    def score_eligibility_assist(
        self,
        *,
        organization_id: str,
        application_ref: str,
        features: dict[str, Any],
    ) -> AdapterResult:
        ...

    def summarize_dossier(
        self,
        *,
        organization_id: str,
        dossier_ref: str,
        locale: str = "fr",
    ) -> AdapterResult:
        ...
