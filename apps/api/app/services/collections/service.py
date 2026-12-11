"""Orchestration recouvrement : enregistrement paiement, refresh arriérés, dossiers."""

from __future__ import annotations

import secrets
from datetime import UTC, date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.collections import (
    CollectionAction,
    CollectionCase,
    PaymentAllocation,
    PaymentRecording,
)
from app.models.lending import InstallmentSchedule, LoanAgreement, LoanApplication
from app.services.audit import write_audit
from app.services.collections.allocation import (
    InstallmentForAllocation,
    allocate_payment,
    refreshed_installment_status,
)
from app.services.collections.arrears import (
    ArrearsSnapshot,
    InstallmentBalanceInput,
    compute_arrears,
)
from app.services.finance_math import money


def _ref(prefix: str) -> str:
    return f"{prefix}-{datetime.now(UTC).strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"


def load_installments(db: Session, loan_agreement_id: UUID) -> list[InstallmentSchedule]:
    return (
        db.query(InstallmentSchedule)
        .filter(InstallmentSchedule.loan_agreement_id == loan_agreement_id)
        .order_by(InstallmentSchedule.installment_number)
        .all()
    )


def arrears_for_agreement(
    db: Session,
    *,
    loan_agreement_id: UUID,
    organization_id: UUID,
    as_of: date,
) -> ArrearsSnapshot:
    rows = (
        db.query(InstallmentSchedule)
        .filter(
            InstallmentSchedule.loan_agreement_id == loan_agreement_id,
            InstallmentSchedule.organization_id == organization_id,
        )
        .all()
    )
    inputs = [
        InstallmentBalanceInput(
            installment_id=r.id,
            installment_number=r.installment_number,
            due_date=r.due_date,
            principal_component_gnf=r.principal_component_gnf,
            interest_component_gnf=r.interest_component_gnf,
            paid_principal_gnf=r.paid_principal_gnf,
            paid_interest_gnf=r.paid_interest_gnf,
        )
        for r in rows
    ]
    return compute_arrears(inputs, as_of=as_of)


def record_and_allocate_payment(
    db: Session,
    *,
    organization_id: UUID,
    actor_user_id: UUID,
    loan_agreement_id: UUID,
    amount_gnf: Decimal,
    payment_date: date,
    channel: str,
    external_reference: str | None,
    notes: str | None,
    allocate: bool = True,
) -> PaymentRecording:
    agreement = (
        db.query(LoanAgreement)
        .filter(
            LoanAgreement.id == loan_agreement_id,
            LoanAgreement.organization_id == organization_id,
        )
        .first()
    )
    if not agreement:
        raise LookupError("loan_agreement_not_found")

    amount = money(amount_gnf)
    payment = PaymentRecording(
        organization_id=organization_id,
        loan_agreement_id=loan_agreement_id,
        amount_gnf=amount,
        currency="GNF",
        payment_date=payment_date,
        channel=channel,
        status="posted",
        external_reference=external_reference,
        recorded_by_user_id=actor_user_id,
        notes=notes,
        unallocated_gnf=amount,
    )
    db.add(payment)
    db.flush()

    if allocate:
        installments = load_installments(db, loan_agreement_id)
        alloc_inputs = [
            InstallmentForAllocation(
                installment_id=row.id,
                installment_number=row.installment_number,
                due_date=row.due_date,
                principal_component_gnf=row.principal_component_gnf,
                interest_component_gnf=row.interest_component_gnf,
                paid_principal_gnf=row.paid_principal_gnf,
                paid_interest_gnf=row.paid_interest_gnf,
            )
            for row in installments
        ]
        result = allocate_payment(amount, alloc_inputs)
        by_id = {row.id: row for row in installments}
        for line in result.lines:
            row = by_id[line.installment_id]  # type: ignore[index]
            row.paid_principal_gnf = money(row.paid_principal_gnf + line.principal_allocated_gnf)
            row.paid_interest_gnf = money(row.paid_interest_gnf + line.interest_allocated_gnf)
            row.status = refreshed_installment_status(
                principal_component_gnf=row.principal_component_gnf,
                interest_component_gnf=row.interest_component_gnf,
                paid_principal_gnf=row.paid_principal_gnf,
                paid_interest_gnf=row.paid_interest_gnf,
                due_date=row.due_date,
                as_of=payment_date,
            )
            db.add(
                PaymentAllocation(
                    organization_id=organization_id,
                    payment_recording_id=payment.id,
                    installment_schedule_id=row.id,
                    principal_allocated_gnf=line.principal_allocated_gnf,
                    interest_allocated_gnf=line.interest_allocated_gnf,
                )
            )
        payment.unallocated_gnf = result.unallocated_gnf

    write_audit(
        db,
        action="collections.payment.record",
        entity_type="payment_recording",
        entity_id=payment.id,
        organization_id=organization_id,
        actor_user_id=actor_user_id,
        details={
            "amount_gnf": str(amount),
            "channel": channel,
            "loan_agreement_id": str(loan_agreement_id),
            "unallocated_gnf": str(payment.unallocated_gnf),
        },
    )
    return payment


def open_or_refresh_case(
    db: Session,
    *,
    organization_id: UUID,
    actor_user_id: UUID,
    loan_agreement_id: UUID,
    as_of: date,
    assigned_to_user_id: UUID | None = None,
    notes: str | None = None,
) -> CollectionCase:
    agreement = (
        db.query(LoanAgreement)
        .filter(
            LoanAgreement.id == loan_agreement_id,
            LoanAgreement.organization_id == organization_id,
        )
        .first()
    )
    if not agreement:
        raise LookupError("loan_agreement_not_found")

    loan_app = (
        db.query(LoanApplication)
        .filter(
            LoanApplication.id == agreement.loan_application_id,
            LoanApplication.organization_id == organization_id,
        )
        .first()
    )
    if not loan_app:
        raise LookupError("loan_application_not_found")

    snapshot = arrears_for_agreement(
        db,
        loan_agreement_id=loan_agreement_id,
        organization_id=organization_id,
        as_of=as_of,
    )

    existing = (
        db.query(CollectionCase)
        .filter(
            CollectionCase.organization_id == organization_id,
            CollectionCase.loan_agreement_id == loan_agreement_id,
            CollectionCase.status.notin_(["resolved", "written_off"]),
        )
        .order_by(CollectionCase.opened_at.desc())
        .first()
    )

    if existing:
        existing.dpd = snapshot.dpd
        existing.arrears_principal_gnf = snapshot.arrears_principal_gnf
        existing.arrears_interest_gnf = snapshot.arrears_interest_gnf
        existing.arrears_total_gnf = snapshot.arrears_total_gnf
        existing.as_of_date = as_of
        if assigned_to_user_id:
            existing.assigned_to_user_id = assigned_to_user_id
        if notes:
            existing.notes = notes
        if snapshot.arrears_total_gnf <= Decimal("0.00") and existing.status not in (
            "resolved",
            "written_off",
        ):
            existing.status = "resolved"
            existing.closed_at = datetime.now(UTC)
        write_audit(
            db,
            action="collections.case.refresh",
            entity_type="collection_case",
            entity_id=existing.id,
            organization_id=organization_id,
            actor_user_id=actor_user_id,
            details={"dpd": snapshot.dpd, "arrears_total": str(snapshot.arrears_total_gnf)},
        )
        return existing

    if snapshot.arrears_total_gnf <= Decimal("0.00"):
        raise ValueError("no_arrears")

    case = CollectionCase(
        organization_id=organization_id,
        loan_agreement_id=loan_agreement_id,
        citizen_profile_id=loan_app.citizen_profile_id,
        reference=_ref("COL"),
        status="open",
        dpd=snapshot.dpd,
        arrears_principal_gnf=snapshot.arrears_principal_gnf,
        arrears_interest_gnf=snapshot.arrears_interest_gnf,
        arrears_total_gnf=snapshot.arrears_total_gnf,
        as_of_date=as_of,
        assigned_to_user_id=assigned_to_user_id or actor_user_id,
        notes=notes,
    )
    db.add(case)
    db.flush()
    write_audit(
        db,
        action="collections.case.open",
        entity_type="collection_case",
        entity_id=case.id,
        organization_id=organization_id,
        actor_user_id=actor_user_id,
        details={"dpd": snapshot.dpd, "arrears_total": str(snapshot.arrears_total_gnf)},
    )
    return case


def log_collection_action(
    db: Session,
    *,
    organization_id: UUID,
    actor_user_id: UUID,
    case: CollectionCase,
    action_type: str,
    details: str | None,
    next_follow_up_at: datetime | None,
    promise_amount_gnf: Decimal | None,
    promise_due_date: date | None,
) -> CollectionAction:
    action = CollectionAction(
        organization_id=organization_id,
        collection_case_id=case.id,
        action_type=action_type,
        performed_by_user_id=actor_user_id,
        details=details,
        next_follow_up_at=next_follow_up_at,
        promise_amount_gnf=money(promise_amount_gnf) if promise_amount_gnf is not None else None,
        promise_due_date=promise_due_date,
    )
    db.add(action)

    status_map = {
        "reminder_logged": "in_progress",
        "call_logged": "in_progress",
        "visit_logged": "in_progress",
        "promise_to_pay": "promised",
        "escalate": "escalated",
        "resolve": "resolved",
        "write_off_propose": "escalated",
    }
    if action_type in status_map:
        case.status = status_map[action_type]
        if action_type == "resolve":
            case.closed_at = datetime.now(UTC)

    write_audit(
        db,
        action=f"collections.action.{action_type}",
        entity_type="collection_action",
        entity_id=action.id,
        organization_id=organization_id,
        actor_user_id=actor_user_id,
        details={
            "case_id": str(case.id),
            "case_status": case.status,
            "promise_amount_gnf": str(promise_amount_gnf) if promise_amount_gnf else None,
        },
    )
    return action


def set_case_status(
    db: Session,
    *,
    organization_id: UUID,
    actor_user_id: UUID,
    case: CollectionCase,
    status: str,
    notes: str | None,
) -> CollectionCase:
    previous = case.status
    case.status = status
    if notes:
        case.notes = notes
    if status in ("resolved", "written_off"):
        case.closed_at = datetime.now(UTC)
    elif case.closed_at and status not in ("resolved", "written_off"):
        case.closed_at = None

    write_audit(
        db,
        action="collections.case.status_change",
        entity_type="collection_case",
        entity_id=case.id,
        organization_id=organization_id,
        actor_user_id=actor_user_id,
        details={"from": previous, "to": status, "notes": notes},
    )
    return case
