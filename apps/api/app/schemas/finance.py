from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class SimulationRequest(BaseModel):
    principal_gnf: Decimal = Field(gt=0, decimal_places=2)
    annual_rate_percent: Decimal = Field(ge=0, le=100, decimal_places=4)
    term_months: int = Field(gt=0, le=480)
    down_payment_gnf: Decimal = Field(default=Decimal("0.00"), ge=0, decimal_places=2)
    application_id: UUID | None = None


class SimulationResponse(BaseModel):
    id: UUID | None = None
    principal_gnf: Decimal
    annual_rate_percent: Decimal
    term_months: int
    down_payment_gnf: Decimal
    financed_amount_gnf: Decimal
    monthly_payment_gnf: Decimal
    total_interest_gnf: Decimal
    total_repayment_gnf: Decimal
    currency: str = "GNF"
    created_at: datetime | None = None

    model_config = {"from_attributes": True}
