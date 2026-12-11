from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


INSTRUCTION_TRANSITIONS: dict[str, set[str]] = {
    "draft": {"submitted"},
    "submitted": {"prequalification"},
    "prequalification": {"document_check", "complement_requested"},
    "document_check": {"instruction", "complement_requested"},
    "instruction": {"financial_analysis", "complement_requested", "hierarchical_review"},
    "complement_requested": {"document_check", "instruction"},
    "financial_analysis": {"hierarchical_review", "complement_requested"},
    "hierarchical_review": {"commission_ready", "complement_requested", "decided"},
    "commission_ready": {"decided"},
    "decided": {"closed"},
    "closed": set(),
}


class DossierUpdate(BaseModel):
    desired_typology: str | None = None
    desired_region: str | None = None
    desired_commune: str | None = None
    requested_amount_gnf: Decimal | None = None
    employment_status: str | None = None
    employer_tenure_months: int | None = Field(default=None, ge=0, le=600)
    other_monthly_debt_gnf: Decimal | None = None
    down_payment_gnf: Decimal | None = None
    property_price_gnf: Decimal | None = None
    project_type: str | None = None
    project_description: str | None = None
    household_composition_json: str | None = None


class DossierResponse(BaseModel):
    id: UUID
    reference: str
    status: str
    instruction_stage: str
    assigned_instructor_id: UUID | None
    desired_typology: str | None
    desired_region: str | None
    desired_commune: str | None
    requested_amount_gnf: Decimal | None
    employment_status: str | None
    employer_tenure_months: int | None
    other_monthly_debt_gnf: Decimal | None
    down_payment_gnf: Decimal | None
    property_price_gnf: Decimal | None
    project_type: str | None
    project_description: str | None
    household_composition_json: str | None
    eligibility_status: str
    is_submitted: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class InstructionTransitionRequest(BaseModel):
    to_stage: str
    comment: str | None = None
    assign_to_self: bool = False


class InstructionEventResponse(BaseModel):
    id: UUID
    application_id: UUID
    actor_user_id: UUID
    from_stage: str | None
    to_stage: str
    event_type: str
    comment: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class FinancialAnalysisRequest(BaseModel):
    annual_rate_percent: Decimal = Field(default=Decimal("8.0000"), ge=0, le=100)
    term_months: int = Field(default=240, ge=12, le=480)
    max_debt_ratio: Decimal = Field(default=Decimal("0.33"), gt=0, le=1)
    max_effort_rate: Decimal = Field(default=Decimal("0.35"), gt=0, le=1)
    min_residual_gnf: Decimal = Field(default=Decimal("500000"), ge=0)


class FinancialAnalysisResponse(BaseModel):
    id: UUID
    application_id: UUID
    currency: str
    monthly_income_gnf: Decimal
    other_monthly_debt_gnf: Decimal
    requested_principal_gnf: Decimal
    down_payment_gnf: Decimal
    property_price_gnf: Decimal | None
    annual_rate_percent: Decimal
    term_months: int
    monthly_payment_gnf: Decimal
    debt_ratio: Decimal
    effort_rate: Decimal
    residual_income_gnf: Decimal
    max_borrowable_gnf: Decimal
    assumptions_json: str
    scenarios_json: str
    created_at: datetime

    model_config = {"from_attributes": True}
