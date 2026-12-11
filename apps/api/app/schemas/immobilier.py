from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


# --- Housing programs ---


class HousingProgramCreate(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=255)
    description: str | None = None
    commune: str = Field(min_length=1, max_length=128)
    region: str = Field(default="Conakry", max_length=128)
    status: str = Field(default="draft", pattern="^(draft|active|completed|archived)$")
    planned_units: int = Field(default=0, ge=0)
    promoter_name: str | None = None


class HousingProgramUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    description: str | None = None
    commune: str | None = Field(default=None, min_length=1, max_length=128)
    region: str | None = Field(default=None, max_length=128)
    status: str | None = Field(
        default=None, pattern="^(draft|active|completed|archived)$"
    )
    planned_units: int | None = Field(default=None, ge=0)
    promoter_name: str | None = None


class HousingProgramResponse(BaseModel):
    id: UUID
    code: str
    name: str
    description: str | None
    commune: str
    region: str
    status: str
    planned_units: int
    promoter_name: str | None
    currency: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Parcels ---


class LandParcelCreate(BaseModel):
    housing_program_id: UUID
    cadastral_ref: str = Field(min_length=2, max_length=64)
    commune: str = Field(min_length=1, max_length=128)
    quartier: str | None = None
    area_m2: Decimal = Field(gt=0, decimal_places=2)
    status: str = Field(
        default="identified",
        pattern="^(identified|secured|titled|disputed|released)$",
    )
    title_number: str | None = None
    notes: str | None = None


class LandParcelUpdate(BaseModel):
    commune: str | None = None
    quartier: str | None = None
    area_m2: Decimal | None = Field(default=None, gt=0, decimal_places=2)
    status: str | None = Field(
        default=None, pattern="^(identified|secured|titled|disputed|released)$"
    )
    title_number: str | None = None
    notes: str | None = None


class LandParcelResponse(BaseModel):
    id: UUID
    housing_program_id: UUID
    cadastral_ref: str
    commune: str
    quartier: str | None
    area_m2: Decimal
    status: str
    title_number: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Units ---


class HousingUnitCreate(BaseModel):
    housing_program_id: UUID
    land_parcel_id: UUID | None = None
    code: str = Field(min_length=1, max_length=64)
    typology: str = Field(min_length=1, max_length=32)
    surface_m2: Decimal = Field(gt=0, decimal_places=2)
    price_gnf: Decimal = Field(gt=0, decimal_places=2)
    status: str = Field(
        default="draft",
        pattern="^(draft|available|reserved|attributed)$",
    )
    building_block: str | None = None
    floor_number: int | None = None


class HousingUnitUpdate(BaseModel):
    land_parcel_id: UUID | None = None
    typology: str | None = Field(default=None, min_length=1, max_length=32)
    surface_m2: Decimal | None = Field(default=None, gt=0, decimal_places=2)
    price_gnf: Decimal | None = Field(default=None, gt=0, decimal_places=2)
    status: str | None = Field(
        default=None, pattern="^(draft|available|reserved|attributed)$"
    )
    building_block: str | None = None
    floor_number: int | None = None


class HousingUnitResponse(BaseModel):
    id: UUID
    housing_program_id: UUID
    land_parcel_id: UUID | None
    code: str
    typology: str
    surface_m2: Decimal
    price_gnf: Decimal
    status: str
    building_block: str | None
    floor_number: int | None
    currency: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Attributions ---


class AttributionProposeRequest(BaseModel):
    housing_unit_id: UUID
    citizen_profile_id: UUID
    housing_application_id: UUID | None = None
    proposal_notes: str | None = None


class AttributionDecisionRequest(BaseModel):
    decision: str = Field(pattern="^(approved|rejected)$")
    decision_notes: str | None = None


class UnitAttributionResponse(BaseModel):
    id: UUID
    reference: str
    housing_unit_id: UUID
    citizen_profile_id: UUID
    housing_application_id: UUID | None
    status: str
    proposed_by_user_id: UUID | None
    decided_by_user_id: UUID | None
    proposed_at: datetime
    decided_at: datetime | None
    proposal_notes: str | None
    decision_notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Land registry ---


class LandRegistryRecordCreate(BaseModel):
    land_parcel_id: UUID
    record_type: str = Field(
        pattern="^(title|mutation|survey|encumbrance|other)$",
    )
    reference: str = Field(min_length=2, max_length=64)
    holder_name: str = Field(min_length=1, max_length=255)
    recorded_on: date
    status: str = Field(default="active", pattern="^(active|superseded|cancelled)$")
    notes: str | None = None


class LandRegistryRecordResponse(BaseModel):
    id: UUID
    land_parcel_id: UUID
    record_type: str
    reference: str
    holder_name: str
    recorded_on: date
    status: str
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
