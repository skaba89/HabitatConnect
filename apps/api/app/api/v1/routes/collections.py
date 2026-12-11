"""API recouvrement / paiements / arriérés — `/api/v1/collections/...`."""

from __future__ import annotations

from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.collections import CollectionAction, CollectionCase, PaymentAllocation, PaymentRecording
from app.models.lending import LoanAgreement
from app.models.org import User
from app.schemas.collections import (
    ArrearsResponse,
    CollectionActionRequest,
    CollectionActionResponse,
    CollectionCaseOpenRequest,
    CollectionCaseResponse,
    CollectionCaseStatusRequest,
    OverdueLineResponse,
    PaymentAllocationResponse,
    PaymentInitiateRequest,
    PaymentInitiateResponse,
    PaymentRecordingResponse,
    PaymentRecordRequest,
)
from app.services.collections.adapters import (
    BankTransferStubAdapter,
    MobileMoneyStubAdapter,
    PaymentInitiationRequest,
)
from app.services.collections.service import (
    arrears_for_agreement,
    log_collection_action,
    open_or_refresh_case,
    record_and_allocate_payment,
    set_case_status,
)

router = APIRouter(prefix="/collections", tags=["collections"])

FINANCE_SPACES = ("finance_officer", "admin", "director")
COLLECTOR_SPACES = ("finance_officer", "admin", "director", "instructor")


def _payment_response(db: Session, payment: PaymentRecording) -> PaymentRecordingResponse:
    allocs = (
        db.query(PaymentAllocation)
        .filter(PaymentAllocation.payment_recording_id == payment.id)
        .all()
    )
    schedule_numbers: dict[UUID, int] = {}
    if allocs:
        from app.models.lending import InstallmentSchedule

        ids = [a.installment_schedule_id for a in allocs]
        rows = db.query(InstallmentSchedule).filter(InstallmentSchedule.id.in_(ids)).all()
        schedule_numbers = {r.id: r.installment_number for r in rows}

    return PaymentRecordingResponse(
        id=payment.id,
        loan_agreement_id=payment.loan_agreement_id,
        amount_gnf=payment.amount_gnf,
        currency=payment.currency,
        payment_date=payment.payment_date,
        channel=payment.channel,
        status=payment.status,
        external_reference=payment.external_reference,
        unallocated_gnf=payment.unallocated_gnf,
        created_at=payment.created_at,
        allocations=[
            PaymentAllocationResponse(
                installment_schedule_id=a.installment_schedule_id,
                installment_number=schedule_numbers.get(a.installment_schedule_id, 0),
                principal_allocated_gnf=a.principal_allocated_gnf,
                interest_allocated_gnf=a.interest_allocated_gnf,
            )
            for a in allocs
        ],
    )


@router.post("/payments", response_model=PaymentRecordingResponse, status_code=201)
def record_payment(
    payload: PaymentRecordRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE_SPACES)),
) -> PaymentRecordingResponse:
    try:
        payment = record_and_allocate_payment(
            db,
            organization_id=user.organization_id,
            actor_user_id=user.id,
            loan_agreement_id=payload.loan_agreement_id,
            amount_gnf=payload.amount_gnf,
            payment_date=payload.payment_date,
            channel=payload.channel,
            external_reference=payload.external_reference,
            notes=payload.notes,
            allocate=payload.allocate,
        )
        db.commit()
        db.refresh(payment)
    except LookupError:
        raise HTTPException(status_code=404, detail="Convention de prêt introuvable") from None
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="Référence externe déjà enregistrée pour cette organisation"
        ) from None
    return _payment_response(db, payment)


@router.get("/payments", response_model=list[PaymentRecordingResponse])
def list_payments(
    loan_agreement_id: UUID | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*COLLECTOR_SPACES, "bank_partner")),
) -> list[PaymentRecordingResponse]:
    q = db.query(PaymentRecording).filter(
        PaymentRecording.organization_id == user.organization_id
    )
    if loan_agreement_id:
        q = q.filter(PaymentRecording.loan_agreement_id == loan_agreement_id)
    rows = q.order_by(PaymentRecording.payment_date.desc()).limit(200).all()
    return [_payment_response(db, r) for r in rows]


@router.get(
    "/agreements/{agreement_id}/arrears",
    response_model=ArrearsResponse,
)
def get_arrears(
    agreement_id: UUID,
    as_of: date | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*COLLECTOR_SPACES, "bank_partner")),
) -> ArrearsResponse:
    agreement = (
        db.query(LoanAgreement)
        .filter(
            LoanAgreement.id == agreement_id,
            LoanAgreement.organization_id == user.organization_id,
        )
        .first()
    )
    if not agreement:
        raise HTTPException(status_code=404, detail="Convention de prêt introuvable")

    as_of_date = as_of or date.today()
    snapshot = arrears_for_agreement(
        db,
        loan_agreement_id=agreement_id,
        organization_id=user.organization_id,
        as_of=as_of_date,
    )
    return ArrearsResponse(
        loan_agreement_id=agreement_id,
        as_of=snapshot.as_of,
        dpd=snapshot.dpd,
        arrears_principal_gnf=snapshot.arrears_principal_gnf,
        arrears_interest_gnf=snapshot.arrears_interest_gnf,
        arrears_total_gnf=snapshot.arrears_total_gnf,
        overdue_count=snapshot.overdue_count,
        lines=[
            OverdueLineResponse(
                installment_id=line.installment_id,  # type: ignore[arg-type]
                installment_number=line.installment_number,
                due_date=line.due_date,
                dpd=line.dpd,
                outstanding_principal_gnf=line.outstanding_principal_gnf,
                outstanding_interest_gnf=line.outstanding_interest_gnf,
                outstanding_total_gnf=line.outstanding_total_gnf,
            )
            for line in snapshot.lines
        ],
    )


@router.post("/cases", response_model=CollectionCaseResponse, status_code=201)
def open_case(
    payload: CollectionCaseOpenRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE_SPACES)),
) -> CollectionCase:
    try:
        case = open_or_refresh_case(
            db,
            organization_id=user.organization_id,
            actor_user_id=user.id,
            loan_agreement_id=payload.loan_agreement_id,
            as_of=payload.as_of or date.today(),
            assigned_to_user_id=payload.assigned_to_user_id,
            notes=payload.notes,
        )
        db.commit()
        db.refresh(case)
        return case
    except LookupError:
        raise HTTPException(status_code=404, detail="Convention de prêt introuvable") from None
    except ValueError as exc:
        if str(exc) == "no_arrears":
            raise HTTPException(
                status_code=409, detail="Aucun arriéré à la date demandée"
            ) from None
        raise


@router.get("/cases", response_model=list[CollectionCaseResponse])
def list_cases(
    status: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*COLLECTOR_SPACES)),
) -> list[CollectionCase]:
    q = db.query(CollectionCase).filter(
        CollectionCase.organization_id == user.organization_id
    )
    if status:
        q = q.filter(CollectionCase.status == status)
    return q.order_by(CollectionCase.dpd.desc(), CollectionCase.opened_at.desc()).limit(200).all()


@router.get("/cases/{case_id}", response_model=CollectionCaseResponse)
def get_case(
    case_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*COLLECTOR_SPACES)),
) -> CollectionCase:
    case = (
        db.query(CollectionCase)
        .filter(
            CollectionCase.id == case_id,
            CollectionCase.organization_id == user.organization_id,
        )
        .first()
    )
    if not case:
        raise HTTPException(status_code=404, detail="Dossier de recouvrement introuvable")
    return case


@router.post("/cases/{case_id}/actions", response_model=CollectionActionResponse, status_code=201)
def add_action(
    case_id: UUID,
    payload: CollectionActionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE_SPACES)),
) -> CollectionAction:
    case = (
        db.query(CollectionCase)
        .filter(
            CollectionCase.id == case_id,
            CollectionCase.organization_id == user.organization_id,
        )
        .first()
    )
    if not case:
        raise HTTPException(status_code=404, detail="Dossier de recouvrement introuvable")

    action = log_collection_action(
        db,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        case=case,
        action_type=payload.action_type,
        details=payload.details,
        next_follow_up_at=payload.next_follow_up_at,
        promise_amount_gnf=payload.promise_amount_gnf,
        promise_due_date=payload.promise_due_date,
    )
    db.commit()
    db.refresh(action)
    return action


@router.get("/cases/{case_id}/actions", response_model=list[CollectionActionResponse])
def list_actions(
    case_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*COLLECTOR_SPACES)),
) -> list[CollectionAction]:
    case = (
        db.query(CollectionCase)
        .filter(
            CollectionCase.id == case_id,
            CollectionCase.organization_id == user.organization_id,
        )
        .first()
    )
    if not case:
        raise HTTPException(status_code=404, detail="Dossier de recouvrement introuvable")
    return (
        db.query(CollectionAction)
        .filter(
            CollectionAction.collection_case_id == case.id,
            CollectionAction.organization_id == user.organization_id,
        )
        .order_by(CollectionAction.performed_at.desc())
        .all()
    )


@router.patch("/cases/{case_id}/status", response_model=CollectionCaseResponse)
def change_case_status(
    case_id: UUID,
    payload: CollectionCaseStatusRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("finance_officer", "admin", "director")),
) -> CollectionCase:
    """Décision sensible (ex. written_off) — toujours auditée."""
    case = (
        db.query(CollectionCase)
        .filter(
            CollectionCase.id == case_id,
            CollectionCase.organization_id == user.organization_id,
        )
        .first()
    )
    if not case:
        raise HTTPException(status_code=404, detail="Dossier de recouvrement introuvable")

    if payload.status == "written_off" and user.space not in ("admin", "director"):
        raise HTTPException(
            status_code=403,
            detail="Passation en perte réservée direction / admin",
        )

    set_case_status(
        db,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        case=case,
        status=payload.status,
        notes=payload.notes,
    )
    db.commit()
    db.refresh(case)
    return case


@router.post("/payments/initiate-mobile-money", response_model=PaymentInitiateResponse)
def initiate_mobile_money(
    payload: PaymentInitiateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE_SPACES, "citizen")),
) -> PaymentInitiateResponse:
    agreement = (
        db.query(LoanAgreement)
        .filter(
            LoanAgreement.id == payload.loan_agreement_id,
            LoanAgreement.organization_id == user.organization_id,
        )
        .first()
    )
    if not agreement:
        raise HTTPException(status_code=404, detail="Convention de prêt introuvable")

    result = MobileMoneyStubAdapter().initiate(
        PaymentInitiationRequest(
            organization_id=user.organization_id,
            loan_agreement_id=payload.loan_agreement_id,
            amount_gnf=payload.amount_gnf,
            currency=payload.currency,
            payer_phone=payload.payer_phone,
            payer_account_ref=payload.payer_account_ref,
            idempotency_key=payload.idempotency_key,
        )
    )
    return PaymentInitiateResponse(
        provider=result.provider,
        status=result.status,
        provider_reference=result.provider_reference,
        message=result.message,
        live_credentials_used=result.live_credentials_used,
    )


@router.post("/payments/initiate-bank-transfer", response_model=PaymentInitiateResponse)
def initiate_bank_transfer(
    payload: PaymentInitiateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE_SPACES)),
) -> PaymentInitiateResponse:
    agreement = (
        db.query(LoanAgreement)
        .filter(
            LoanAgreement.id == payload.loan_agreement_id,
            LoanAgreement.organization_id == user.organization_id,
        )
        .first()
    )
    if not agreement:
        raise HTTPException(status_code=404, detail="Convention de prêt introuvable")

    result = BankTransferStubAdapter().initiate(
        PaymentInitiationRequest(
            organization_id=user.organization_id,
            loan_agreement_id=payload.loan_agreement_id,
            amount_gnf=payload.amount_gnf,
            currency=payload.currency,
            payer_phone=payload.payer_phone,
            payer_account_ref=payload.payer_account_ref,
            idempotency_key=payload.idempotency_key,
        )
    )
    return PaymentInitiateResponse(
        provider=result.provider,
        status=result.status,
        provider_reference=result.provider_reference,
        message=result.message,
        live_credentials_used=result.live_credentials_used,
    )


@router.get("/adapters/health", response_model=list[dict])
def adapters_health(
    user: User = Depends(require_spaces(*FINANCE_SPACES)),
) -> list[dict]:
    _ = user
    return [
        MobileMoneyStubAdapter().healthcheck(),
        BankTransferStubAdapter().healthcheck(),
    ]
