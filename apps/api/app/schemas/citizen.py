from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class CitizenProfileUpdate(BaseModel):
    national_id: str | None = None
    nationality: str = "GN"
    date_of_birth: str | None = None
    employment_sector: str | None = None
    employer_name: str | None = None
    matricule: str | None = None
    monthly_income_gnf: Decimal | None = None
    household_size: int = Field(default=1, ge=1, le=30)
    preferred_regions: str | None = None


class CitizenProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    organization_id: UUID
    national_id: str | None
    nationality: str
    employment_sector: str | None
    employer_name: str | None
    matricule: str | None
    monthly_income_gnf: Decimal | None
    household_size: int
    kyc_status: str
    preferred_regions: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class HousingApplicationCreate(BaseModel):
    desired_typology: str | None = None
    desired_region: str | None = None
    desired_commune: str | None = None
    requested_amount_gnf: Decimal | None = None


class HousingApplicationUpdate(BaseModel):
    desired_typology: str | None = None
    desired_region: str | None = None
    desired_commune: str | None = None
    requested_amount_gnf: Decimal | None = None
    instructor_notes: str | None = None
    status: str | None = None
    eligibility_status: str | None = None
    eligibility_notes: str | None = None


class HousingApplicationResponse(BaseModel):
    id: UUID
    organization_id: UUID
    citizen_profile_id: UUID
    reference: str
    status: str
    desired_typology: str | None
    desired_region: str | None
    desired_commune: str | None
    requested_amount_gnf: Decimal | None
    eligibility_status: str
    eligibility_notes: str | None
    instructor_notes: str | None
    is_submitted: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
