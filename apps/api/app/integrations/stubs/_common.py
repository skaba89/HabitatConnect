"""Helpers partagés des stubs — déterministes, sans I/O réseau."""

from __future__ import annotations

import hashlib
from typing import Any

from app.integrations.base import AdapterOutcome, AdapterResult
from app.integrations.flags import IntegrationFlags


def stub_reference(adapter_id: str, *parts: str, prefix: str = "STUB") -> str:
    raw = ":".join([adapter_id, *parts])
    digest = hashlib.sha256(raw.encode()).hexdigest()[:16].upper()
    return f"{prefix}-{digest}"


def refuse_live_if_requested(
    *,
    adapter_id: str,
    flags: IntegrationFlags,
    adapter_live_flag: bool,
) -> AdapterResult | None:
    """Si un flag live est ON mais aucune implémentation live n'existe, ERROR explicite."""
    if flags.is_live(adapter_live_flag):
        return AdapterResult(
            outcome=AdapterOutcome.ERROR,
            adapter_id=adapter_id,
            message=(
                "Flag live activé mais aucune implémentation réseau n'est fournie "
                "dans cette tranche — rester en stub ou brancher un connecteur autorisé."
            ),
            live_network_used=False,
            data={"live_flag": True, "implementation": "missing"},
        )
    return None


def stub_success(
    *,
    adapter_id: str,
    message: str,
    reference: str | None = None,
    data: dict[str, Any] | None = None,
) -> AdapterResult:
    return AdapterResult(
        outcome=AdapterOutcome.SUCCESS,
        adapter_id=adapter_id,
        message=message,
        reference=reference,
        data=data or {},
        live_network_used=False,
    )


def stub_skipped(
    *,
    adapter_id: str,
    message: str,
    data: dict[str, Any] | None = None,
) -> AdapterResult:
    return AdapterResult(
        outcome=AdapterOutcome.SKIPPED,
        adapter_id=adapter_id,
        message=message,
        live_network_used=False,
        data=data or {},
    )
