"""Tests déterministes DPD / allocation (Decimal GNF) — sans I/O."""

from datetime import date
from decimal import Decimal
from uuid import uuid4

from app.services.collections.allocation import (
    InstallmentForAllocation,
    allocate_payment,
    refreshed_installment_status,
)
from app.services.collections.arrears import InstallmentBalanceInput, compute_arrears
from app.services.collections.adapters import (
    BankTransferStubAdapter,
    MobileMoneyStubAdapter,
    PaymentInitiationRequest,
)
from app.services.finance_math import money


def test_dpd_max_and_arrears_sum() -> None:
    as_of = date(2026, 6, 15)
    rows = [
        InstallmentBalanceInput(
            installment_id=uuid4(),
            installment_number=1,
            due_date=date(2026, 4, 1),
            principal_component_gnf=Decimal("100000.00"),
            interest_component_gnf=Decimal("10000.00"),
            paid_principal_gnf=Decimal("0.00"),
            paid_interest_gnf=Decimal("0.00"),
        ),
        InstallmentBalanceInput(
            installment_id=uuid4(),
            installment_number=2,
            due_date=date(2026, 5, 1),
            principal_component_gnf=Decimal("100000.00"),
            interest_component_gnf=Decimal("9000.00"),
            paid_principal_gnf=Decimal("0.00"),
            paid_interest_gnf=Decimal("0.00"),
        ),
        InstallmentBalanceInput(
            installment_id=uuid4(),
            installment_number=3,
            due_date=date(2026, 7, 1),  # future — ignored
            principal_component_gnf=Decimal("100000.00"),
            interest_component_gnf=Decimal("8000.00"),
            paid_principal_gnf=Decimal("0.00"),
            paid_interest_gnf=Decimal("0.00"),
        ),
    ]
    snap = compute_arrears(rows, as_of=as_of)
    assert snap.dpd == (as_of - date(2026, 4, 1)).days  # 75
    assert snap.overdue_count == 2
    assert snap.arrears_principal_gnf == Decimal("200000.00")
    assert snap.arrears_interest_gnf == Decimal("19000.00")
    assert snap.arrears_total_gnf == Decimal("219000.00")


def test_dpd_zero_when_fully_paid() -> None:
    as_of = date(2026, 6, 15)
    rows = [
        InstallmentBalanceInput(
            installment_id=uuid4(),
            installment_number=1,
            due_date=date(2026, 4, 1),
            principal_component_gnf=Decimal("100000.00"),
            interest_component_gnf=Decimal("10000.00"),
            paid_principal_gnf=Decimal("100000.00"),
            paid_interest_gnf=Decimal("10000.00"),
        )
    ]
    snap = compute_arrears(rows, as_of=as_of)
    assert snap.dpd == 0
    assert snap.arrears_total_gnf == Decimal("0.00")
    assert snap.overdue_count == 0


def test_allocation_interest_then_principal_oldest_first() -> None:
    i1 = uuid4()
    i2 = uuid4()
    rows = [
        InstallmentForAllocation(
            installment_id=i1,
            installment_number=1,
            due_date=date(2026, 1, 1),
            principal_component_gnf=Decimal("80.00"),
            interest_component_gnf=Decimal("20.00"),
            paid_principal_gnf=Decimal("0.00"),
            paid_interest_gnf=Decimal("0.00"),
        ),
        InstallmentForAllocation(
            installment_id=i2,
            installment_number=2,
            due_date=date(2026, 2, 1),
            principal_component_gnf=Decimal("80.00"),
            interest_component_gnf=Decimal("20.00"),
            paid_principal_gnf=Decimal("0.00"),
            paid_interest_gnf=Decimal("0.00"),
        ),
    ]
    # 30 GNF: covers all interest (20) + 10 principal of installment 1
    result = allocate_payment(Decimal("30.00"), rows)
    assert len(result.lines) == 1
    assert result.lines[0].installment_id == i1
    assert result.lines[0].interest_allocated_gnf == Decimal("20.00")
    assert result.lines[0].principal_allocated_gnf == Decimal("10.00")
    assert result.unallocated_gnf == Decimal("0.00")

    # Apply partial then allocate remaining 200 → finish #1 then #2 + excess
    rows[0].paid_interest_gnf = Decimal("20.00")
    rows[0].paid_principal_gnf = Decimal("10.00")
    result2 = allocate_payment(Decimal("200.00"), rows)
    assert result2.allocated_gnf == Decimal("170.00")  # 70 left on #1 + 100 on #2
    assert result2.unallocated_gnf == Decimal("30.00")
    assert result2.lines[0].principal_allocated_gnf == Decimal("70.00")
    assert result2.lines[1].interest_allocated_gnf == Decimal("20.00")
    assert result2.lines[1].principal_allocated_gnf == Decimal("80.00")


def test_allocation_never_uses_float() -> None:
    result = allocate_payment(
        Decimal("10.005"),  # quantized via money in allocate? amount path uses money()
        [
            InstallmentForAllocation(
                installment_id=uuid4(),
                installment_number=1,
                due_date=date(2026, 1, 1),
                principal_component_gnf=Decimal("10.00"),
                interest_component_gnf=Decimal("0.00"),
                paid_principal_gnf=Decimal("0.00"),
                paid_interest_gnf=Decimal("0.00"),
            )
        ],
    )
    assert isinstance(result.allocated_gnf, Decimal)
    assert result.allocated_gnf == money(Decimal("10.01")) or result.allocated_gnf == Decimal(
        "10.00"
    )
    # money("10.005") → 10.01 HALF_UP; installment only has 10.00 principal
    assert result.allocated_gnf == Decimal("10.00")
    assert result.unallocated_gnf == Decimal("0.01")


def test_refreshed_status() -> None:
    assert (
        refreshed_installment_status(
            principal_component_gnf=Decimal("100"),
            interest_component_gnf=Decimal("10"),
            paid_principal_gnf=Decimal("100"),
            paid_interest_gnf=Decimal("10"),
            due_date=date(2026, 1, 1),
            as_of=date(2026, 2, 1),
        )
        == "paid"
    )
    assert (
        refreshed_installment_status(
            principal_component_gnf=Decimal("100"),
            interest_component_gnf=Decimal("10"),
            paid_principal_gnf=Decimal("0"),
            paid_interest_gnf=Decimal("0"),
            due_date=date(2026, 1, 1),
            as_of=date(2026, 2, 1),
        )
        == "overdue"
    )


def test_payment_stubs_no_live_credentials() -> None:
    req = PaymentInitiationRequest(
        organization_id=uuid4(),
        loan_agreement_id=uuid4(),
        amount_gnf=Decimal("50000.00"),
        currency="GNF",
        payer_phone="+224620000001",
        payer_account_ref=None,
        idempotency_key="idem-test-key-001",
    )
    mm = MobileMoneyStubAdapter().initiate(req)
    bt = BankTransferStubAdapter().initiate(req)
    assert mm.live_credentials_used is False
    assert bt.live_credentials_used is False
    assert mm.status == "stub_accepted"
    assert bt.status == "stub_accepted"
    assert mm.provider_reference.startswith("MM-STUB-")
    assert bt.provider_reference.startswith("BT-STUB-")
    # Idempotence déterministe
    mm2 = MobileMoneyStubAdapter().initiate(req)
    assert mm2.provider_reference == mm.provider_reference
