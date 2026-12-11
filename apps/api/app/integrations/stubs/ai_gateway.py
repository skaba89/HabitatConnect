"""Stub DSIG AI Gateway — zero network, zero API payante."""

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


class DsigAiGatewayStub:
    id = "dsig_ai_gateway"
    name = "DSIG AI Gateway"
    protocol_name = "DsigAiGatewayProtocol"

    def __init__(self, flags: IntegrationFlags | None = None) -> None:
        self._flags = flags or get_integration_flags()

    def descriptor(self) -> IntegrationDescriptor:
        live = self._flags.is_live(self._flags.dsig_ai_gateway_live)
        return IntegrationDescriptor(
            id=self.id,
            name=self.name,
            category="ai",
            protocol=self.protocol_name,
            status="stub",
            capabilities=("score_eligibility_assist", "summarize_dossier", "health"),
            live_enabled=live,
            notes=(
                "Adaptateur stub — pas d'API payante obligatoire. "
                "Aucune revendication d'IA live."
            ),
        )

    def health(self) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.dsig_ai_gateway_live,
        )
        if blocked:
            return blocked
        return stub_success(
            adapter_id=self.id,
            message="Stub OK — aucun appel réseau DSIG AI Gateway",
            reference=stub_reference(self.id, "health", prefix="AI-STUB"),
            data={"mode": "stub", "credentials": "none"},
        )

    def contract(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "protocol": self.protocol_name,
            "methods": [
                {
                    "name": "score_eligibility_assist",
                    "inputs": ["organization_id", "application_ref", "features"],
                    "returns": "AdapterResult",
                },
                {
                    "name": "summarize_dossier",
                    "inputs": ["organization_id", "dossier_ref", "locale"],
                    "returns": "AdapterResult",
                },
                {"name": "health", "inputs": [], "returns": "AdapterResult"},
            ],
            "live_env_flags": [
                "INTEGRATIONS_LIVE_ENABLED",
                "DSIG_AI_GATEWAY_LIVE",
            ],
            "default_live": False,
        }

    def score_eligibility_assist(
        self,
        *,
        organization_id: str,
        application_ref: str,
        features: dict[str, Any],
    ) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.dsig_ai_gateway_live,
        )
        if blocked:
            return blocked
        if not application_ref:
            return stub_skipped(
                adapter_id=self.id,
                message="application_ref manquant — appel ignoré (stub)",
            )
        return stub_success(
            adapter_id=self.id,
            message="Score d'assistance simulé — non décisionnel, non live",
            reference=stub_reference(
                self.id, organization_id, application_ref, prefix="AI-STUB"
            ),
            data={
                "mode": "stub",
                "feature_keys": sorted(features.keys()),
                "advisory_only": True,
            },
        )

    def summarize_dossier(
        self,
        *,
        organization_id: str,
        dossier_ref: str,
        locale: str = "fr",
    ) -> AdapterResult:
        blocked = refuse_live_if_requested(
            adapter_id=self.id,
            flags=self._flags,
            adapter_live_flag=self._flags.dsig_ai_gateway_live,
        )
        if blocked:
            return blocked
        return stub_success(
            adapter_id=self.id,
            message="Résumé de dossier simulé — aucun modèle IA invoqué",
            reference=stub_reference(
                self.id, organization_id, dossier_ref, locale, prefix="AI-STUB"
            ),
            data={"mode": "stub", "locale": locale, "advisory_only": True},
        )
