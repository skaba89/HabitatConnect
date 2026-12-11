"""Protocole Kora Finance — contrat d'échange futur (pas d'intégration live)."""

from __future__ import annotations

from decimal import Decimal
from typing import Protocol

from app.integrations.base import AdapterResult, IntegrationAdapter


class KoraFinanceProtocol(IntegrationAdapter, Protocol):
    """Contrat d'échange avec Kora Finance (hypothèses métier à valider)."""

    def quote_product(
        self,
        *,
        organization_id: str,
        product_code: str,
        principal_gnf: Decimal,
        term_months: int,
    ) -> AdapterResult:
        ...

    def sync_partner_status(
        self,
        *,
        organization_id: str,
        partner_ref: str,
    ) -> AdapterResult:
        ...
