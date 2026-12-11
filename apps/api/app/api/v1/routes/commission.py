"""V75–V80 — commission, offres, décaissements, garanties (mainlevée), échanges partenaires."""

from __future__ import annotations

import secrets
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.base import utcnow
from app.models.commission import (
    CommissionAgendaItem,
    CommissionDecision,
    CommissionParticipant,
    Disbursement,
    FinancingCommission,
    FinancingOffer,
    PartnerExchange,
)
from app.models.lending import GuaranteeCommitment, GuaranteeFund, LoanAgreement, LoanApplication
from app.models.org import User
from app.schemas.commission import (
    AgendaItemCreate,
    AgendaItemResponse,
    CommissionCreate,
    CommissionResponse,
    DecisionCreate,
    DecisionResponse,
    DisbursementCreate,
    DisbursementResponse,
    GuaranteeReleaseRequest,
    MinutesUpdate,
    OfferCreate,
    OfferRespondRequest,
    OfferResponse,
    ParticipantCreate,
    ParticipantResponse,
    PartnerExchangeCreate,
    PartnerExchangeResponse,
)
from app.services.audit import write_audit
from app.services.finance_math import calculate_annuity_payment, money

router = APIRouter(prefix="/commission", tags=["commission"])

STAFF = ("finance_officer", "instructor", "director", "admin")
FINANCE = ("finance_officer", "admin", "director")


def _ref(prefix: str) -> str:
    return f"{prefix}-{secrets.token_hex(4).upper()}"


def _commission(db: Session, org_id: UUID, commission_id: UUID) -> FinancingCommission:
    row = (
        db.query(FinancingCommission)
        .filter(
            FinancingCommission.id == commission_id,
            FinancingCommission.organization_id == org_id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Commission introuvable")
    return row


def _loan(db: Session, org_id: UUID, loan_id: UUID) -> LoanApplication:
    loan = (
        db.query(LoanApplication)
        .filter(LoanApplication.id == loan_id, LoanApplication.organization_id == org_id)
        .first()
    )
    if not loan:
        raise HTTPException(status_code=404, detail="Demande de financement introuvable")
    return loan


# —— Commission ——


@router.get("/sessions", response_model=list[CommissionResponse])
def list_sessions(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF)),
) -> list[FinancingCommission]:
    return (
        db.query(FinancingCommission)
        .filter(FinancingCommission.organization_id == user.organization_id)
        .order_by(FinancingCommission.scheduled_on.desc())
        .limit(100)
        .all()
    )


@router.post("/sessions", response_model=CommissionResponse, status_code=201)
def create_session(
    payload: CommissionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE, "instructor")),
) -> FinancingCommission:
    session = FinancingCommission(
        organization_id=user.organization_id,
        reference=_ref("COM"),
        title=payload.title,
        scheduled_on=payload.scheduled_on,
        location=payload.location,
        agenda_notes=payload.agenda_notes,
        chair_user_id=payload.chair_user_id or user.id,
        status="draft",
    )
    db.add(session)
    write_audit(
        db,
        action="commission.create",
        entity_type="financing_commission",
        entity_id=session.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"title": payload.title},
    )
    db.commit()
    db.refresh(session)
    return session


@router.get("/sessions/{commission_id}", response_model=CommissionResponse)
def get_session(
    commission_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF)),
) -> FinancingCommission:
    return _commission(db, user.organization_id, commission_id)


@router.post("/sessions/{commission_id}/convene", response_model=CommissionResponse)
def convene_session(
    commission_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE, "instructor")),
) -> FinancingCommission:
    session = _commission(db, user.organization_id, commission_id)
    if session.status not in ("draft", "convened"):
        raise HTTPException(status_code=409, detail="Statut incompatible pour convocation")
    session.status = "convened"
    write_audit(
        db,
        action="commission.convene",
        entity_type="financing_commission",
        entity_id=session.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
    )
    db.commit()
    db.refresh(session)
    return session


@router.post(
    "/sessions/{commission_id}/participants",
    response_model=ParticipantResponse,
    status_code=201,
)
def add_participant(
    commission_id: UUID,
    payload: ParticipantCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE, "instructor")),
) -> CommissionParticipant:
    session = _commission(db, user.organization_id, commission_id)
    member = (
        db.query(User)
        .filter(User.id == payload.user_id, User.organization_id == user.organization_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Participant introuvable")
    row = CommissionParticipant(
        organization_id=user.organization_id,
        commission_id=session.id,
        user_id=payload.user_id,
        role_label=payload.role_label,
        has_voting_right=payload.has_voting_right,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get(
    "/sessions/{commission_id}/participants",
    response_model=list[ParticipantResponse],
)
def list_participants(
    commission_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF)),
) -> list[CommissionParticipant]:
    _commission(db, user.organization_id, commission_id)
    return (
        db.query(CommissionParticipant)
        .filter(CommissionParticipant.commission_id == commission_id)
        .all()
    )


@router.post(
    "/sessions/{commission_id}/agenda",
    response_model=AgendaItemResponse,
    status_code=201,
)
def add_agenda_item(
    commission_id: UUID,
    payload: AgendaItemCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE, "instructor")),
) -> CommissionAgendaItem:
    session = _commission(db, user.organization_id, commission_id)
    loan = _loan(db, user.organization_id, payload.loan_application_id)
    item = CommissionAgendaItem(
        organization_id=user.organization_id,
        commission_id=session.id,
        loan_application_id=loan.id,
        sort_order=payload.sort_order,
        summary=payload.summary,
        status="pending",
    )
    db.add(item)
    if loan.status not in ("commission_ready", "under_commission", "decided"):
        loan.status = "commission_ready"
    db.commit()
    db.refresh(item)
    return item


@router.get(
    "/sessions/{commission_id}/agenda",
    response_model=list[AgendaItemResponse],
)
def list_agenda(
    commission_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF)),
) -> list[CommissionAgendaItem]:
    _commission(db, user.organization_id, commission_id)
    return (
        db.query(CommissionAgendaItem)
        .filter(CommissionAgendaItem.commission_id == commission_id)
        .order_by(CommissionAgendaItem.sort_order)
        .all()
    )


@router.post(
    "/sessions/{commission_id}/decisions",
    response_model=DecisionResponse,
    status_code=201,
)
def record_decision(
    commission_id: UUID,
    payload: DecisionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE, "director")),
) -> CommissionDecision:
    """Décision humaine obligatoire — aucun rejet automatisé."""
    session = _commission(db, user.organization_id, commission_id)
    if session.status not in ("convened", "in_session", "closed"):
        session.status = "in_session"
    item = (
        db.query(CommissionAgendaItem)
        .filter(
            CommissionAgendaItem.id == payload.agenda_item_id,
            CommissionAgendaItem.commission_id == session.id,
            CommissionAgendaItem.organization_id == user.organization_id,
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Point d'ordre du jour introuvable")

    decision = CommissionDecision(
        organization_id=user.organization_id,
        commission_id=session.id,
        agenda_item_id=item.id,
        loan_application_id=item.loan_application_id,
        decision=payload.decision,
        reserves=payload.reserves,
        rationale=payload.rationale,
        decided_by=user.id,
    )
    db.add(decision)
    item.status = "adjourned" if payload.decision == "adjourn" else "decided"
    loan = _loan(db, user.organization_id, item.loan_application_id)
    status_map = {
        "approve": "commission_approved",
        "reject": "commission_rejected",
        "reserve": "commission_reserved",
        "adjourn": "commission_adjourned",
    }
    loan.status = status_map[payload.decision]
    write_audit(
        db,
        action="commission.decision",
        entity_type="commission_decision",
        entity_id=decision.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={
            "decision": payload.decision,
            "loan_application_id": str(item.loan_application_id),
            "human_validation": True,
        },
    )
    db.commit()
    db.refresh(decision)
    return decision


@router.get(
    "/sessions/{commission_id}/decisions",
    response_model=list[DecisionResponse],
)
def list_decisions(
    commission_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF)),
) -> list[CommissionDecision]:
    _commission(db, user.organization_id, commission_id)
    return (
        db.query(CommissionDecision)
        .filter(CommissionDecision.commission_id == commission_id)
        .order_by(CommissionDecision.decided_at.desc())
        .all()
    )


@router.put("/sessions/{commission_id}/minutes", response_model=CommissionResponse)
def update_minutes(
    commission_id: UUID,
    payload: MinutesUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE, "director")),
) -> FinancingCommission:
    session = _commission(db, user.organization_id, commission_id)
    session.minutes_text = payload.minutes_text
    if payload.validate_minutes:
        if not payload.minutes_text or len(payload.minutes_text.strip()) < 10:
            raise HTTPException(status_code=400, detail="Procès-verbal trop court pour validation")
        session.minutes_validated_at = utcnow()
        session.minutes_validated_by = user.id
        session.status = "closed"
        write_audit(
            db,
            action="commission.minutes.validate",
            entity_type="financing_commission",
            entity_id=session.id,
            organization_id=user.organization_id,
            actor_user_id=user.id,
            details={"human_validation": True},
        )
    db.commit()
    db.refresh(session)
    return session


# —— Offres ——


@router.post("/offers", response_model=OfferResponse, status_code=201)
def create_offer(
    payload: OfferCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE)),
) -> FinancingOffer:
    loan = _loan(db, user.organization_id, payload.loan_application_id)
    max_version = (
        db.query(func.coalesce(func.max(FinancingOffer.version), 0))
        .filter(FinancingOffer.loan_application_id == loan.id)
        .scalar()
    )
    version = int(max_version) + 1
    # Supercede previous proposed offers
    (
        db.query(FinancingOffer)
        .filter(
            FinancingOffer.loan_application_id == loan.id,
            FinancingOffer.status.in_(("draft", "proposed")),
        )
        .update({"status": "superseded"}, synchronize_session=False)
    )
    principal = money(payload.principal_gnf)
    monthly, _interest, total = calculate_annuity_payment(
        principal, payload.annual_rate_percent, payload.term_months
    )
    offer = FinancingOffer(
        organization_id=user.organization_id,
        loan_application_id=loan.id,
        reference=_ref("OFF"),
        version=version,
        status="proposed",
        principal_gnf=principal,
        annual_rate_percent=payload.annual_rate_percent,
        term_months=payload.term_months,
        monthly_payment_gnf=monthly,
        total_cost_gnf=total,
        down_payment_gnf=money(payload.down_payment_gnf),
        conditions_text=payload.conditions_text,
        guarantees_required=payload.guarantees_required,
        valid_until=payload.valid_until,
        proposed_at=utcnow(),
        created_by=user.id,
    )
    db.add(offer)
    loan.status = "offer_proposed"
    write_audit(
        db,
        action="financing.offer.create",
        entity_type="financing_offer",
        entity_id=offer.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"version": version, "principal": str(principal)},
    )
    db.commit()
    db.refresh(offer)
    return offer


@router.get("/offers", response_model=list[OfferResponse])
def list_offers(
    loan_application_id: UUID | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF, "citizen", "bank_partner")),
) -> list[FinancingOffer]:
    q = db.query(FinancingOffer).filter(FinancingOffer.organization_id == user.organization_id)
    if loan_application_id:
        q = q.filter(FinancingOffer.loan_application_id == loan_application_id)
    return q.order_by(FinancingOffer.created_at.desc()).limit(200).all()


@router.post("/offers/{offer_id}/respond", response_model=OfferResponse)
def respond_offer(
    offer_id: UUID,
    payload: OfferRespondRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen", "finance_officer", "admin")),
) -> FinancingOffer:
    offer = (
        db.query(FinancingOffer)
        .filter(
            FinancingOffer.id == offer_id,
            FinancingOffer.organization_id == user.organization_id,
        )
        .first()
    )
    if not offer:
        raise HTTPException(status_code=404, detail="Offre introuvable")
    if offer.status != "proposed":
        raise HTTPException(status_code=409, detail="Offre non répondable")
    if offer.valid_until and offer.valid_until < date.today():
        offer.status = "expired"
        db.commit()
        raise HTTPException(status_code=409, detail="Offre expirée")
    offer.status = "accepted" if payload.accept else "rejected"
    offer.responded_at = utcnow()
    offer.response_notes = payload.notes
    loan = _loan(db, user.organization_id, offer.loan_application_id)
    loan.status = "offer_accepted" if payload.accept else "offer_rejected"
    write_audit(
        db,
        action="financing.offer.respond",
        entity_type="financing_offer",
        entity_id=offer.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"accepted": payload.accept},
    )
    db.commit()
    db.refresh(offer)
    return offer


# —— Décaissements ——


@router.post("/disbursements", response_model=DisbursementResponse, status_code=201)
def request_disbursement(
    payload: DisbursementCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE)),
) -> Disbursement:
    agreement = (
        db.query(LoanAgreement)
        .filter(
            LoanAgreement.id == payload.loan_agreement_id,
            LoanAgreement.organization_id == user.organization_id,
        )
        .first()
    )
    if not agreement:
        raise HTTPException(status_code=404, detail="Contrat de prêt introuvable")
    amount = money(payload.amount_gnf)
    if amount > money(agreement.principal_gnf):
        raise HTTPException(
            status_code=409,
            detail="Montant de tranche supérieur au principal contractuel",
        )
    existing = (
        db.query(func.coalesce(func.sum(Disbursement.amount_gnf), 0))
        .filter(
            Disbursement.loan_agreement_id == agreement.id,
            Disbursement.status.in_(("pending_approval", "authorized", "executed")),
        )
        .scalar()
    )
    if money(existing) + amount > money(agreement.principal_gnf):
        raise HTTPException(
            status_code=409,
            detail="Somme des décaissements dépasse le principal",
        )
    row = Disbursement(
        organization_id=user.organization_id,
        loan_agreement_id=agreement.id,
        loan_application_id=agreement.loan_application_id,
        reference=_ref("DIS"),
        tranche_number=payload.tranche_number,
        amount_gnf=amount,
        status="pending_approval",
        prerequisites_met=payload.prerequisites_met,
        prerequisites_notes=payload.prerequisites_notes,
        supporting_document_ref=payload.supporting_document_ref,
        requested_by=user.id,
    )
    db.add(row)
    write_audit(
        db,
        action="disbursement.request",
        entity_type="disbursement",
        entity_id=row.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"amount": str(amount), "tranche": payload.tranche_number},
    )
    db.commit()
    db.refresh(row)
    return row


@router.get("/disbursements", response_model=list[DisbursementResponse])
def list_disbursements(
    loan_agreement_id: UUID | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF)),
) -> list[Disbursement]:
    q = db.query(Disbursement).filter(Disbursement.organization_id == user.organization_id)
    if loan_agreement_id:
        q = q.filter(Disbursement.loan_agreement_id == loan_agreement_id)
    return q.order_by(Disbursement.created_at.desc()).limit(200).all()


@router.post("/disbursements/{disbursement_id}/authorize", response_model=DisbursementResponse)
def authorize_disbursement(
    disbursement_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("director", "admin", "finance_officer")),
) -> Disbursement:
    row = (
        db.query(Disbursement)
        .filter(
            Disbursement.id == disbursement_id,
            Disbursement.organization_id == user.organization_id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Décaissement introuvable")
    if row.status != "pending_approval":
        raise HTTPException(status_code=409, detail="Statut incompatible")
    if row.requested_by == user.id:
        raise HTTPException(
            status_code=409,
            detail="Séparation des responsabilités: l'auteur ne peut pas autoriser",
        )
    if not row.prerequisites_met:
        raise HTTPException(
            status_code=409,
            detail="Conditions préalables non confirmées",
        )
    row.status = "authorized"
    row.authorized_by = user.id
    row.authorized_at = utcnow()
    write_audit(
        db,
        action="disbursement.authorize",
        entity_type="disbursement",
        entity_id=row.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"dual_control": True},
    )
    db.commit()
    db.refresh(row)
    return row


@router.post("/disbursements/{disbursement_id}/execute", response_model=DisbursementResponse)
def execute_disbursement(
    disbursement_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE)),
) -> Disbursement:
    row = (
        db.query(Disbursement)
        .filter(
            Disbursement.id == disbursement_id,
            Disbursement.organization_id == user.organization_id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Décaissement introuvable")
    if row.status != "authorized":
        raise HTTPException(status_code=409, detail="Autorisation humaine requise avant exécution")
    row.status = "executed"
    row.executed_at = utcnow()
    write_audit(
        db,
        action="disbursement.execute",
        entity_type="disbursement",
        entity_id=row.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"amount": str(row.amount_gnf)},
    )
    db.commit()
    db.refresh(row)
    return row


@router.post("/disbursements/{disbursement_id}/cancel", response_model=DisbursementResponse)
def cancel_disbursement(
    disbursement_id: UUID,
    reason: str = "Annulation tracée",
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE)),
) -> Disbursement:
    row = (
        db.query(Disbursement)
        .filter(
            Disbursement.id == disbursement_id,
            Disbursement.organization_id == user.organization_id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Décaissement introuvable")
    if row.status == "executed":
        raise HTTPException(
            status_code=409,
            detail="Décaissement exécuté: correction comptable requise, pas d'annulation silencieuse",
        )
    row.status = "cancelled"
    row.cancellation_reason = reason
    write_audit(
        db,
        action="disbursement.cancel",
        entity_type="disbursement",
        entity_id=row.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"reason": reason},
    )
    db.commit()
    db.refresh(row)
    return row


# —— Garanties mainlevée ——


@router.post("/guarantees/{commitment_id}/release")
def release_guarantee(
    commitment_id: UUID,
    payload: GuaranteeReleaseRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE)),
) -> dict:
    commitment = (
        db.query(GuaranteeCommitment)
        .filter(
            GuaranteeCommitment.id == commitment_id,
            GuaranteeCommitment.organization_id == user.organization_id,
        )
        .with_for_update()
        .first()
    )
    if not commitment:
        raise HTTPException(status_code=404, detail="Engagement de garantie introuvable")
    if commitment.status not in ("reserved", "active"):
        raise HTTPException(status_code=409, detail="Engagement déjà clôturé")
    fund = (
        db.query(GuaranteeFund)
        .filter(GuaranteeFund.id == commitment.guarantee_fund_id)
        .with_for_update()
        .first()
    )
    if not fund:
        raise HTTPException(status_code=404, detail="Fonds introuvable")
    fund.committed_gnf = money(fund.committed_gnf - commitment.amount_gnf)
    if fund.committed_gnf < 0:
        fund.committed_gnf = money(0)
    commitment.status = "released"
    commitment.released_at = utcnow()
    commitment.release_reason = payload.reason
    commitment.released_by = user.id
    write_audit(
        db,
        action="lending.guarantee.release",
        entity_type="guarantee_commitment",
        entity_id=commitment.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"reason": payload.reason, "amount": str(commitment.amount_gnf)},
    )
    db.commit()
    return {
        "commitment_id": str(commitment.id),
        "status": commitment.status,
        "available_gnf": str(money(fund.ceiling_gnf - fund.committed_gnf)),
    }


# —— Échanges partenaires (simulés) ——


@router.post("/partner-exchanges", response_model=PartnerExchangeResponse, status_code=201)
def create_partner_exchange(
    payload: PartnerExchangeCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*FINANCE, "bank_partner", "instructor")),
) -> PartnerExchange:
    _loan(db, user.organization_id, payload.loan_application_id)
    row = PartnerExchange(
        organization_id=user.organization_id,
        bank_partner_id=payload.bank_partner_id,
        loan_application_id=payload.loan_application_id,
        direction=payload.direction,
        channel="simulated",
        subject=payload.subject,
        body=payload.body,
        status="sent",
        adapter_ref=f"sim-{secrets.token_hex(4)}",
        created_by=user.id,
    )
    db.add(row)
    write_audit(
        db,
        action="partner.exchange",
        entity_type="partner_exchange",
        entity_id=row.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"channel": "simulated", "not_production_integration": True},
    )
    db.commit()
    db.refresh(row)
    return row


@router.get("/partner-exchanges", response_model=list[PartnerExchangeResponse])
def list_partner_exchanges(
    loan_application_id: UUID | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*STAFF, "bank_partner")),
) -> list[PartnerExchange]:
    q = db.query(PartnerExchange).filter(PartnerExchange.organization_id == user.organization_id)
    if loan_application_id:
        q = q.filter(PartnerExchange.loan_application_id == loan_application_id)
    return q.order_by(PartnerExchange.created_at.desc()).limit(200).all()
