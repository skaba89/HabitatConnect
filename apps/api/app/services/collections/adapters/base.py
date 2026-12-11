"""Contrats d'adaptateurs de paiement (pas de credentials live)."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import Protocol
from uuid import UUID


@dataclass(frozen=True)
class PaymentInitiationRequest:
    organization_id: UUID
    loan_agreement_id: UUID
    amount_gnf: Decimal
    currency: str
    payer_phone: str | None
    payer_account_ref: str | None
    idempotency_key: str
    metadata: dict[str, str] | None = None


@dataclass(frozen=True)
class PaymentInitiationResult:
    provider: str
    status: str  # stub_accepted | stub_rejected | pending
    provider_reference: str
    message: str
    live_credentials_used: bool = False


class PaymentProviderAdapter(Protocol):
    """Contrat stable pour Mobile Money / virement bancaire.

    Les implémentations de production devront :
    - respecter l'idempotence via idempotency_key
    - ne jamais logger de secrets
    - retourner un provider_reference traçable
    """

    name: str

    def initiate(self, request: PaymentInitiationRequest) -> PaymentInitiationResult:
        ...

    def healthcheck(self) -> dict[str, str]:
        ...
