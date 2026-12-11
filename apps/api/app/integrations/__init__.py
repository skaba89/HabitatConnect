"""Couche interop / adaptateurs DSIG 360 — contrats + stubs + registre.

Leader architecture : protocoles stables, stubs déterministes, zero live network
par défaut. Aucun secret partenaire, aucun mock présenté comme intégration réelle.
"""

from app.integrations.base import AdapterOutcome, AdapterResult, IntegrationDescriptor
from app.integrations.registry import IntegrationRegistry, get_registry

__all__ = [
    "AdapterOutcome",
    "AdapterResult",
    "IntegrationDescriptor",
    "IntegrationRegistry",
    "get_registry",
]
