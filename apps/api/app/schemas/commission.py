from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class CommissionCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    scheduled_on: date
    location: str | None = None
    agenda_notes: str | None = None
    chair_user_id: UUID | None = None


class CommissionResponse(BaseModel):
    id: UUID
    reference: str
    title: str
    scheduled_on: date
    status: str
    location: str | None
    agenda_notes: str | None
    minutes_text: str | None
    minutes_validated_at: datetime | None
    chair_user_id: UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ParticipantCreate(BaseModel):
    user_id: UUID
    role_label: str = "membre"
    has_voting_right: bool = True


class ParticipantResponse(BaseModel):
    id: UUID
    user_id: UUID
    role_label: str
    is_present: bool
    has_voting_right: bool

    model_config = {"from_attributes": True}


class AgendaItemCreate(BaseModel):
    loan_application_id: UUID
    sort_order: int = Field(default=1, ge=1)
    summary: str | None = None


class AgendaItemResponse(BaseModel):
    id: UUID
    loan_application_id: UUID
    sort_order: int
    summary: str | None
    status: str

    model_config = {"from_attributes": True}


class DecisionCreate(BaseModel):
    agenda_item_id: UUID
    decision: str = Field(pattern="^(approve|reject|reserve|adjourn)$")
    reserves: str | None = None
    rationale: str | None = None


class DecisionResponse(BaseModel):
    id: UUID
    commission_id: UUID
    agenda_item_id: UUID
    loan_application_id: UUID
    decision: str
    reserves: str | None
    rationale: str | None
    decided_by: UUID
    decided_at: datetime

    model_config = {"from_attributes": True}


class MinutesUpdate(BaseModel):
    minutes_text: str = Field(min_length=10)
    validate_minutes: bool = False


class OfferCreate(BaseModel):
    loan_application_id: UUID
    principal_gnf: Decimal = Field(gt=0, decimal_places=2)
    annual_rate_percent: Decimal = Field(ge=0, le=100, decimal_places=4)
    term_months: int = Field(gt=0, le=480)
    down_payment_gnf: Decimal = Field(default=Decimal("0.00"), ge=0, decimal_places=2)
    conditions_text: str | None = None
    guarantees_required: str | None = None
    valid_until: date | None = None


class OfferResponse(BaseModel):
    id: UUID
    reference: str
    version: int
    status: str
    loan_application_id: UUID
    principal_gnf: Decimal
    annual_rate_percent: Decimal
    term_months: int
    monthly_payment_gnf: Decimal
    total_cost_gnf: Decimal
    down_payment_gnf: Decimal
    currency: str
    conditions_text: str | None
    guarantees_required: str | None
    valid_until: date | None
    proposed_at: datetime | None
    responded_at: datetime | None
    response_notes: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class OfferRespondRequest(BaseModel):
    accept: bool
    notes: str | None = None


class DisbursementCreate(BaseModel):
    loan_agreement_id: UUID
    amount_gnf: Decimal = Field(gt=0, decimal_places=2)
    tranche_number: int = Field(default=1, ge=1)
    prerequisites_met: bool = False
    prerequisites_notes: str | None = None
    supporting_document_ref: str | None = None


class DisbursementResponse(BaseModel):
    id: UUID
    reference: str
    loan_agreement_id: UUID
    loan_application_id: UUID
    tranche_number: int
    amount_gnf: Decimal
    currency: str
    status: str
    prerequisites_met: bool
    prerequisites_notes: str | None
    requested_by: UUID
    authorized_by: UUID | None
    authorized_at: datetime | None
    executed_at: datetime | None
    supporting_document_ref: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class GuaranteeReleaseRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=2000)


class PartnerExchangeCreate(BaseModel):
    bank_partner_id: UUID
    loan_application_id: UUID
    subject: str = Field(min_length=3, max_length=255)
    body: str | None = None
    direction: str = Field(default="outbound", pattern="^(outbound|inbound)$")


class PartnerExchangeResponse(BaseModel):
    id: UUID
    bank_partner_id: UUID
    loan_application_id: UUID
    direction: str
    channel: str
    subject: str
    body: str | None
    status: str
    adapter_ref: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
