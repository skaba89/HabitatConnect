from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class PaymentRecordRequest(BaseModel):
    loan_agreement_id: UUID
    amount_gnf: Decimal = Field(gt=0, decimal_places=2)
    payment_date: date
    channel: str = Field(pattern="^(cash|mobile_money|bank_transfer|other)$")
    external_reference: str | None = Field(default=None, max_length=128)
    notes: str | None = None
    allocate: bool = True


class PaymentAllocationResponse(BaseModel):
    installment_schedule_id: UUID
    installment_number: int
    principal_allocated_gnf: Decimal
    interest_allocated_gnf: Decimal


class PaymentRecordingResponse(BaseModel):
    id: UUID
    loan_agreement_id: UUID
    amount_gnf: Decimal
    currency: str
    payment_date: date
    channel: str
    status: str
    external_reference: str | None
    unallocated_gnf: Decimal
    allocations: list[PaymentAllocationResponse] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class OverdueLineResponse(BaseModel):
    installment_id: UUID
    installment_number: int
    due_date: date
    dpd: int
    outstanding_principal_gnf: Decimal
    outstanding_interest_gnf: Decimal
    outstanding_total_gnf: Decimal


class ArrearsResponse(BaseModel):
    loan_agreement_id: UUID
    as_of: date
    dpd: int
    arrears_principal_gnf: Decimal
    arrears_interest_gnf: Decimal
    arrears_total_gnf: Decimal
    overdue_count: int
    lines: list[OverdueLineResponse]


class CollectionCaseOpenRequest(BaseModel):
    loan_agreement_id: UUID
    as_of: date | None = None
    assigned_to_user_id: UUID | None = None
    notes: str | None = None


class CollectionCaseResponse(BaseModel):
    id: UUID
    reference: str
    loan_agreement_id: UUID
    citizen_profile_id: UUID
    status: str
    dpd: int
    arrears_principal_gnf: Decimal
    arrears_interest_gnf: Decimal
    arrears_total_gnf: Decimal
    as_of_date: date
    assigned_to_user_id: UUID | None
    opened_at: datetime
    closed_at: datetime | None
    notes: str | None

    model_config = {"from_attributes": True}


class CollectionActionRequest(BaseModel):
    action_type: str = Field(
        pattern=(
            "^(reminder_logged|call_logged|visit_logged|promise_to_pay|"
            "escalate|note|resolve|write_off_propose)$"
        )
    )
    details: str | None = None
    next_follow_up_at: datetime | None = None
    promise_amount_gnf: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    promise_due_date: date | None = None


class CollectionActionResponse(BaseModel):
    id: UUID
    collection_case_id: UUID
    action_type: str
    performed_by_user_id: UUID
    performed_at: datetime
    details: str | None
    next_follow_up_at: datetime | None
    promise_amount_gnf: Decimal | None
    promise_due_date: date | None

    model_config = {"from_attributes": True}


class CollectionCaseStatusRequest(BaseModel):
    status: str = Field(
        pattern="^(open|in_progress|promised|escalated|resolved|written_off)$"
    )
    notes: str | None = None


class PaymentInitiateRequest(BaseModel):
    loan_agreement_id: UUID
    amount_gnf: Decimal = Field(gt=0, decimal_places=2)
    currency: str = Field(default="GNF", min_length=3, max_length=3)
    payer_phone: str | None = None
    payer_account_ref: str | None = None
    idempotency_key: str = Field(min_length=8, max_length=128)


class PaymentInitiateResponse(BaseModel):
    provider: str
    status: str
    provider_reference: str
    message: str
    live_credentials_used: bool
