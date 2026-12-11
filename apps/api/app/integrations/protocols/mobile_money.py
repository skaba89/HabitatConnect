"""Protocole Mobile Money — capacité registre (pas de logique paiements collections).

Alignement de nommage avec les stubs collections :
- provider id : ``mobile_money``
- références stub : préfixe ``MM-STUB-``
- devise : GNF

Ce protocole expose la *capacité* d'interopérabilité pour le registre DSIG 360.
L'initiation de paiement métier reste dans le module collections lorsqu'il est présent.
"""

from __future__ import annotations

from typing import Protocol

from app.integrations.base import AdapterResult, IntegrationAdapter


class MobileMoneyGatewayProtocol(IntegrationAdapter, Protocol):
    """Capacité Mobile Money (Orange/MTN-style) — contrat, zero live par défaut."""

    def capability_probe(
        self,
        *,
        organization_id: str,
        currency: str = "GNF",
    ) -> AdapterResult:
        """Vérifie la disponibilité déclarée du canal (stub déterministe)."""
        ...
