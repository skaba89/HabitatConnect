"""Adaptateurs de paiement — contrats stables, implémentations STUB uniquement."""

from app.services.collections.adapters.bank_transfer import BankTransferStubAdapter
from app.services.collections.adapters.base import (
    PaymentInitiationRequest,
    PaymentInitiationResult,
    PaymentProviderAdapter,
)
from app.services.collections.adapters.mobile_money import MobileMoneyStubAdapter

__all__ = [
    "BankTransferStubAdapter",
    "MobileMoneyStubAdapter",
    "PaymentInitiationRequest",
    "PaymentInitiationResult",
    "PaymentProviderAdapter",
]
