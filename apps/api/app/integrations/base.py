"""Contrats communs des adaptateurs d'interopérabilité DSIG 360.

Architecture leader : protocoles stables + stubs déterministes.
Aucun appel réseau live par défaut — les flags env sont documentés et OFF.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import UTC, datetime
from enum import StrEnum
from typing import Any, Protocol


class AdapterOutcome(StrEnum):
    """Résultat structuré d'un appel adaptateur."""

    SUCCESS = "success"
    SKIPPED = "skipped"
    ERROR = "error"


@dataclass(frozen=True)
class AdapterResult:
    """Réponse uniforme pour tous les adaptateurs d'interop."""

    outcome: AdapterOutcome
    adapter_id: str
    message: str
    reference: str | None = None
    data: dict[str, Any] = field(default_factory=dict)
    live_network_used: bool = False
    checked_at: str = field(
        default_factory=lambda: datetime.now(UTC).isoformat().replace("+00:00", "Z")
    )

    def to_dict(self) -> dict[str, Any]:
        return {
            "outcome": self.outcome.value,
            "adapter_id": self.adapter_id,
            "message": self.message,
            "reference": self.reference,
            "data": self.data,
            "live_network_used": self.live_network_used,
            "checked_at": self.checked_at,
        }


@dataclass(frozen=True)
class IntegrationDescriptor:
    """Métadonnées exposées par le registre de capacités."""

    id: str
    name: str
    category: str
    protocol: str
    status: str  # stub | disabled | live_ready (live_ready never claimed without credentials)
    capabilities: tuple[str, ...]
    live_enabled: bool
    notes: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "category": self.category,
            "protocol": self.protocol,
            "status": self.status,
            "capabilities": list(self.capabilities),
            "live_enabled": self.live_enabled,
            "notes": self.notes,
        }


class IntegrationAdapter(Protocol):
    """Contrat minimal commun : identité + health + descripteur."""

    id: str
    name: str

    def descriptor(self) -> IntegrationDescriptor:
        ...

    def health(self) -> AdapterResult:
        ...

    def contract(self) -> dict[str, Any]:
        ...
