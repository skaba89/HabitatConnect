"""Stub virement bancaire — contrat clair, aucun credential live."""

from __future__ import annotations

import hashlib
from decimal import Decimal

from app.services.collections.adapters.base import (
    PaymentInitiationRequest,
    PaymentInitiationResult,
)
from app.services.finance_math import money


class BankTransferStubAdapter:
    """Adaptateur STUB virement — simulation déterministe uniquement."""

    name = "bank_transfer_stub"

    def initiate(self, request: PaymentInitiationRequest) -> PaymentInitiationResult:
        amount = money(request.amount_gnf)
        if amount <= Decimal("0.00"):
            return PaymentInitiationResult(
                provider=self.name,
                status="stub_rejected",
                provider_reference="",
                message="Montant invalide",
                live_credentials_used=False,
            )
        if request.currency != "GNF":
            return PaymentInitiationResult(
                provider=self.name,
                status="stub_rejected",
                provider_reference="",
                message="Devise non supportée (GNF uniquement)",
                live_credentials_used=False,
            )
        digest = hashlib.sha256(
            f"{self.name}:{request.idempotency_key}:{request.loan_agreement_id}:{amount}".encode()
        ).hexdigest()[:20].upper()
        return PaymentInitiationResult(
            provider=self.name,
            status="stub_accepted",
            provider_reference=f"BT-STUB-{digest}",
            message=(
                "Virement bancaire simulé — aucun appel réseau, "
                "aucun credential live. Brancher un connecteur bancaire derrière ce contrat."
            ),
            live_credentials_used=False,
        )

    def healthcheck(self) -> dict[str, str]:
        return {
            "provider": self.name,
            "status": "stub_ok",
            "live_credentials": "none",
            "note": "STUB only — not production-ready",
        }
