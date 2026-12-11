from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class BankPartnerResponse(BaseModel):
    id: UUID
    code: str
    name: str
    contact_email: str | None
    is_active: bool

    model_config = {"from_attributes": True}


class GuaranteeFundResponse(BaseModel):
    id: UUID
    code: str
    name: str
    ceiling_gnf: Decimal
    committed_gnf: Decimal
    available_gnf: Decimal
    currency: str
    is_active: bool


class SubsidyProgramResponse(BaseModel):
    id: UUID
    code: str
    name: str
    envelope_gnf: Decimal
    consumed_gnf: Decimal
    remaining_gnf: Decimal
    is_active: bool


class LoanApplicationCreate(BaseModel):
    housing_application_id: UUID
    requested_principal_gnf: Decimal = Field(gt=0, decimal_places=2)
    requested_term_months: int = Field(gt=0, le=480)
    annual_rate_percent: Decimal = Field(ge=0, le=100, decimal_places=4)
    down_payment_gnf: Decimal = Field(default=Decimal("0.00"), ge=0, decimal_places=2)
    purpose: str | None = None
    bank_partner_id: UUID | None = None


class LoanApplicationResponse(BaseModel):
    id: UUID
    reference: str
    status: str
    housing_application_id: UUID
    citizen_profile_id: UUID
    bank_partner_id: UUID | None
    requested_principal_gnf: Decimal
    requested_term_months: int
    annual_rate_percent: Decimal
    down_payment_gnf: Decimal
    currency: str
    purpose: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class ScheduleLineResponse(BaseModel):
    installment_number: int
    due_date: date
    principal_component_gnf: Decimal
    interest_component_gnf: Decimal
    payment_gnf: Decimal
    remaining_balance_gnf: Decimal
    status: str


class LoanAgreementResponse(BaseModel):
    id: UUID
    reference: str
    status: str
    loan_application_id: UUID
    principal_gnf: Decimal
    annual_rate_percent: Decimal
    term_months: int
    monthly_payment_gnf: Decimal
    currency: str
    schedule: list[ScheduleLineResponse] = []


class TransferToBankRequest(BaseModel):
    bank_partner_id: UUID


class BankDecisionRequest(BaseModel):
    decision: str = Field(pattern="^(approved|rejected|more_info)$")
    notes: str | None = None


class GuaranteeReserveRequest(BaseModel):
    loan_application_id: UUID
    guarantee_fund_id: UUID
    amount_gnf: Decimal = Field(gt=0, decimal_places=2)


class SubsidyAwardRequest(BaseModel):
    subsidy_program_id: UUID
    citizen_profile_id: UUID
    amount_gnf: Decimal = Field(gt=0, decimal_places=2)
    loan_application_id: UUID | None = None
    decision_notes: str | None = None
