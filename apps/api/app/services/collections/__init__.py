"""Services de recouvrement : DPD, allocation, adaptateurs paiement (stubs)."""

from app.services.collections.allocation import allocate_payment, installment_outstanding
from app.services.collections.arrears import ArrearsSnapshot, compute_arrears

__all__ = [
    "ArrearsSnapshot",
    "allocate_payment",
    "compute_arrears",
    "installment_outstanding",
]
