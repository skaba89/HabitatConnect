import secrets
from datetime import UTC, date, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.lending import (
    BankCaseTransfer,
    BankPartner,
    GuaranteeCommitment,
    GuaranteeFund,
    InstallmentSchedule,
    LoanAgreement,
    LoanApplication,
    SubsidyAward,
    SubsidyProgram,
)
from app.models.org import User
from app.schemas.lending import (
    BankDecisionRequest,
    BankPartnerResponse,
    GuaranteeFundResponse,
    GuaranteeReserveRequest,
    LoanAgreementResponse,
    LoanApplicationCreate,
    LoanApplicationResponse,
    ScheduleLineResponse,
    SubsidyAwardRequest,
    SubsidyProgramResponse,
    TransferToBankRequest,
)
from app.services.audit import write_audit
from app.services.finance.amortization import build_amortization_schedule
from app.services.finance_math import money
from app.services.notifications import enqueue_notification

router = APIRouter(prefix="/lending", tags=["lending"])


def _ref(prefix: str) -> str:
    return f"{prefix}-{datetime.now(UTC).strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"


def _citizen_profile(db: Session, user: User) -> CitizenProfile:
    profile = (
        db.query(CitizenProfile)
        .filter(
            CitizenProfile.user_id == user.id,
            CitizenProfile.organization_id == user.organization_id,
        )
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profil citoyen requis")
    return profile


@router.get("/banks", response_model=list[BankPartnerResponse])
def list_banks(
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces("citizen", "instructor", "finance_officer", "admin", "director", "bank_partner")
    ),
) -> list[BankPartner]:
    return (
        db.query(BankPartner)
        .filter(
            BankPartner.organization_id == user.organization_id,
            BankPartner.is_active.is_(True),
        )
        .order_by(BankPartner.name)
        .all()
    )


@router.get("/guarantee-funds", response_model=list[GuaranteeFundResponse])
def list_funds(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("finance_officer", "admin", "director", "bank_partner")),
) -> list[GuaranteeFundResponse]:
    rows = (
        db.query(GuaranteeFund)
        .filter(GuaranteeFund.organization_id == user.organization_id)
        .all()
    )
    return [
        GuaranteeFundResponse(
            id=r.id,
            code=r.code,
            name=r.name,
            ceiling_gnf=r.ceiling_gnf,
            committed_gnf=r.committed_gnf,
            available_gnf=money(r.ceiling_gnf - r.committed_gnf),
            currency=r.currency,
            is_active=r.is_active,
        )
        for r in rows
    ]


@router.get("/subsidy-programs", response_model=list[SubsidyProgramResponse])
def list_subsidies(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("finance_officer", "admin", "director", "instructor")),
) -> list[SubsidyProgramResponse]:
    rows = (
        db.query(SubsidyProgram)
        .filter(SubsidyProgram.organization_id == user.organization_id)
        .all()
    )
    return [
        SubsidyProgramResponse(
            id=r.id,
            code=r.code,
            name=r.name,
            envelope_gnf=r.envelope_gnf,
            consumed_gnf=r.consumed_gnf,
            remaining_gnf=money(r.envelope_gnf - r.consumed_gnf),
            is_active=r.is_active,
        )
        for r in rows
    ]


@router.post("/loans", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(
    payload: LoanApplicationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen", "finance_officer", "instructor", "admin")),
) -> LoanApplication:
    housing = (
        db.query(HousingApplication)
        .filter(
            HousingApplication.id == payload.housing_application_id,
            HousingApplication.organization_id == user.organization_id,
        )
        .first()
    )
    if not housing:
        raise HTTPException(status_code=404, detail="Demande de logement introuvable")

    if user.space == "citizen":
        profile = _citizen_profile(db, user)
        if housing.citizen_profile_id != profile.id:
            raise HTTPException(status_code=403, detail="Demande non autorisée")
        citizen_id = profile.id
    else:
        citizen_id = housing.citizen_profile_id

    loan = LoanApplication(
        organization_id=user.organization_id,
        housing_application_id=housing.id,
        citizen_profile_id=citizen_id,
        bank_partner_id=payload.bank_partner_id,
        reference=_ref("LN"),
        status="submitted",
        requested_principal_gnf=money(payload.requested_principal_gnf),
        requested_term_months=payload.requested_term_months,
        annual_rate_percent=payload.annual_rate_percent,
        down_payment_gnf=money(payload.down_payment_gnf),
        purpose=payload.purpose,
    )
    db.add(loan)
    write_audit(
        db,
        action="lending.loan.create",
        entity_type="loan_application",
        entity_id=loan.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
    )
    db.commit()
    db.refresh(loan)
    return loan


@router.get("/loans/mine", response_model=list[LoanApplicationResponse])
def my_loans(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> list[LoanApplication]:
    profile = _citizen_profile(db, user)
    return (
        db.query(LoanApplication)
        .filter(
            LoanApplication.organization_id == user.organization_id,
            LoanApplication.citizen_profile_id == profile.id,
        )
        .order_by(LoanApplication.created_at.desc())
        .all()
    )


@router.get("/loans/inbox", response_model=list[LoanApplicationResponse])
def loans_inbox(
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces("finance_officer", "admin", "director", "bank_partner", "instructor")
    ),
) -> list[LoanApplication]:
    return (
        db.query(LoanApplication)
        .filter(LoanApplication.organization_id == user.organization_id)
        .order_by(LoanApplication.created_at.desc())
        .limit(200)
        .all()
    )


@router.post("/loans/{loan_id}/agreement", response_model=LoanAgreementResponse)
def create_agreement_with_schedule(
    loan_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("finance_officer", "admin")),
) -> LoanAgreementResponse:
    loan = (
        db.query(LoanApplication)
        .filter(
            LoanApplication.id == loan_id,
            LoanApplication.organization_id == user.organization_id,
        )
        .first()
    )
    if not loan:
        raise HTTPException(status_code=404, detail="Demande de financement introuvable")

    financed = money(loan.requested_principal_gnf - loan.down_payment_gnf)
    if financed <= 0:
        financed = money(loan.requested_principal_gnf)

    lines = build_amortization_schedule(
        principal=financed,
        annual_rate_percent=loan.annual_rate_percent,
        term_months=loan.requested_term_months,
        start_date=date.today(),
    )
    monthly = lines[0].payment_gnf if len(lines) > 1 else lines[0].payment_gnf

    agreement = LoanAgreement(
        organization_id=user.organization_id,
        loan_application_id=loan.id,
        reference=_ref("AG"),
        status="proposed",
        principal_gnf=financed,
        annual_rate_percent=loan.annual_rate_percent,
        term_months=loan.requested_term_months,
        monthly_payment_gnf=monthly,
        dual_control_requested_by=user.id,
    )
    db.add(agreement)
    db.flush()

    for line in lines:
        db.add(
            InstallmentSchedule(
                organization_id=user.organization_id,
                loan_agreement_id=agreement.id,
                installment_number=line.installment_number,
                due_date=line.due_date,
                principal_component_gnf=line.principal_component_gnf,
                interest_component_gnf=line.interest_component_gnf,
                payment_gnf=line.payment_gnf,
                remaining_balance_gnf=line.remaining_balance_gnf,
                status="planned",
            )
        )

    loan.status = "agreement_proposed"
    write_audit(
        db,
        action="lending.agreement.create",
        entity_type="loan_agreement",
        entity_id=agreement.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"installments": len(lines), "principal": str(financed)},
    )
    db.commit()
    db.refresh(agreement)

    schedule_rows = (
        db.query(InstallmentSchedule)
        .filter(InstallmentSchedule.loan_agreement_id == agreement.id)
        .order_by(InstallmentSchedule.installment_number)
        .all()
    )
    return LoanAgreementResponse(
        id=agreement.id,
        reference=agreement.reference,
        status=agreement.status,
        loan_application_id=agreement.loan_application_id,
        principal_gnf=agreement.principal_gnf,
        annual_rate_percent=agreement.annual_rate_percent,
        term_months=agreement.term_months,
        monthly_payment_gnf=agreement.monthly_payment_gnf,
        currency=agreement.currency,
        schedule=[
            ScheduleLineResponse(
                installment_number=s.installment_number,
                due_date=s.due_date,
                principal_component_gnf=s.principal_component_gnf,
                interest_component_gnf=s.interest_component_gnf,
                payment_gnf=s.payment_gnf,
                remaining_balance_gnf=s.remaining_balance_gnf,
                status=s.status,
            )
            for s in schedule_rows
        ],
    )


@router.post("/loans/{loan_id}/transfer-bank", response_model=dict)
def transfer_to_bank(
    loan_id: UUID,
    payload: TransferToBankRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("finance_officer", "admin", "instructor")),
) -> dict:
    loan = (
        db.query(LoanApplication)
        .filter(
            LoanApplication.id == loan_id,
            LoanApplication.organization_id == user.organization_id,
        )
        .first()
    )
    if not loan:
        raise HTTPException(status_code=404, detail="Demande introuvable")
    bank = (
        db.query(BankPartner)
        .filter(
            BankPartner.id == payload.bank_partner_id,
            BankPartner.organization_id == user.organization_id,
            BankPartner.is_active.is_(True),
        )
        .first()
    )
    if not bank:
        raise HTTPException(status_code=404, detail="Banque partenaire introuvable")

    transfer = BankCaseTransfer(
        organization_id=user.organization_id,
        loan_application_id=loan.id,
        bank_partner_id=bank.id,
        status="sent",
    )
    loan.bank_partner_id = bank.id
    loan.status = "sent_to_bank"
    db.add(transfer)
    write_audit(
        db,
        action="lending.transfer_bank",
        entity_type="bank_case_transfer",
        entity_id=transfer.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"bank": bank.code},
    )
    db.commit()
    return {"transfer_id": str(transfer.id), "status": "sent", "bank": bank.code}


@router.get("/bank/cases", response_model=list[LoanApplicationResponse])
def bank_cases(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("bank_partner", "admin", "finance_officer")),
) -> list[LoanApplication]:
    q = db.query(LoanApplication).filter(
        LoanApplication.organization_id == user.organization_id,
        LoanApplication.status.in_(["sent_to_bank", "bank_approved", "bank_rejected"]),
    )
    return q.order_by(LoanApplication.updated_at.desc()).limit(200).all()


@router.post("/bank/cases/{loan_id}/decision", response_model=LoanApplicationResponse)
def bank_decision(
    loan_id: UUID,
    payload: BankDecisionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("bank_partner", "admin")),
) -> LoanApplication:
    loan = (
        db.query(LoanApplication)
        .filter(
            LoanApplication.id == loan_id,
            LoanApplication.organization_id == user.organization_id,
        )
        .first()
    )
    if not loan:
        raise HTTPException(status_code=404, detail="Dossier introuvable")

    transfer = (
        db.query(BankCaseTransfer)
        .filter(
            BankCaseTransfer.loan_application_id == loan.id,
            BankCaseTransfer.organization_id == user.organization_id,
        )
        .order_by(BankCaseTransfer.sent_at.desc())
        .first()
    )
    if not transfer:
        raise HTTPException(status_code=404, detail="Transmission banque introuvable")

    transfer.bank_decision = payload.decision
    transfer.bank_notes = payload.notes
    transfer.decided_at = datetime.now(UTC)
    transfer.status = "decided"
    loan.status = (
        "bank_approved"
        if payload.decision == "approved"
        else "bank_rejected"
        if payload.decision == "rejected"
        else "bank_more_info"
    )

    profile = db.query(CitizenProfile).filter(CitizenProfile.id == loan.citizen_profile_id).first()
    if profile:
        enqueue_notification(
            db,
            organization_id=user.organization_id,
            user_id=profile.user_id,
            title="Décision partenaire bancaire",
            body=f"Dossier {loan.reference}: {payload.decision}",
            category="lending",
            related_entity_type="loan_application",
            related_entity_id=str(loan.id),
        )

    write_audit(
        db,
        action="lending.bank_decision",
        entity_type="loan_application",
        entity_id=loan.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"decision": payload.decision},
    )
    db.commit()
    db.refresh(loan)
    return loan


@router.post("/guarantees/reserve", response_model=dict)
def reserve_guarantee(
    payload: GuaranteeReserveRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("finance_officer", "admin")),
) -> dict:
    fund = (
        db.query(GuaranteeFund)
        .filter(
            GuaranteeFund.id == payload.guarantee_fund_id,
            GuaranteeFund.organization_id == user.organization_id,
            GuaranteeFund.is_active.is_(True),
        )
        .with_for_update()
        .first()
    )
    if not fund:
        raise HTTPException(status_code=404, detail="Fonds de garantie introuvable")

    amount = money(payload.amount_gnf)
    available = money(fund.ceiling_gnf - fund.committed_gnf)
    if amount > available:
        raise HTTPException(
            status_code=409,
            detail=f"Plafond dépassé: disponible {available} GNF",
        )

    loan = (
        db.query(LoanApplication)
        .filter(
            LoanApplication.id == payload.loan_application_id,
            LoanApplication.organization_id == user.organization_id,
        )
        .first()
    )
    if not loan:
        raise HTTPException(status_code=404, detail="Demande de financement introuvable")

    fund.committed_gnf = money(fund.committed_gnf + amount)
    commitment = GuaranteeCommitment(
        organization_id=user.organization_id,
        guarantee_fund_id=fund.id,
        loan_application_id=loan.id,
        amount_gnf=amount,
        status="reserved",
    )
    db.add(commitment)
    write_audit(
        db,
        action="lending.guarantee.reserve",
        entity_type="guarantee_commitment",
        entity_id=commitment.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"amount": str(amount), "available_after": str(money(fund.ceiling_gnf - fund.committed_gnf))},
    )
    db.commit()
    return {
        "commitment_id": str(commitment.id),
        "committed_gnf": str(fund.committed_gnf),
        "available_gnf": str(money(fund.ceiling_gnf - fund.committed_gnf)),
    }


@router.post("/subsidies/award", response_model=dict)
def award_subsidy(
    payload: SubsidyAwardRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("finance_officer", "admin", "director")),
) -> dict:
    program = (
        db.query(SubsidyProgram)
        .filter(
            SubsidyProgram.id == payload.subsidy_program_id,
            SubsidyProgram.organization_id == user.organization_id,
            SubsidyProgram.is_active.is_(True),
        )
        .with_for_update()
        .first()
    )
    if not program:
        raise HTTPException(status_code=404, detail="Programme d'aide introuvable")

    amount = money(payload.amount_gnf)
    remaining = money(program.envelope_gnf - program.consumed_gnf)
    if amount > remaining:
        raise HTTPException(status_code=409, detail=f"Enveloppe insuffisante: {remaining} GNF")

    program.consumed_gnf = money(program.consumed_gnf + amount)
    award = SubsidyAward(
        organization_id=user.organization_id,
        subsidy_program_id=program.id,
        citizen_profile_id=payload.citizen_profile_id,
        loan_application_id=payload.loan_application_id,
        amount_gnf=amount,
        status="awarded",
        decision_notes=payload.decision_notes,
    )
    db.add(award)
    write_audit(
        db,
        action="lending.subsidy.award",
        entity_type="subsidy_award",
        entity_id=award.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"amount": str(amount)},
    )
    db.commit()
    return {
        "award_id": str(award.id),
        "consumed_gnf": str(program.consumed_gnf),
        "remaining_gnf": str(money(program.envelope_gnf - program.consumed_gnf)),
    }
