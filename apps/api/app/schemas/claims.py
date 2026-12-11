from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class ClaimCreate(BaseModel):
    claim_type: str = Field(min_length=2, max_length=64)
    subject: str = Field(min_length=3, max_length=255)
    body: str = Field(min_length=5)
    application_id: UUID | None = None


class ClaimUpdate(BaseModel):
    status: str | None = Field(
        default=None, pattern="^(open|in_progress|resolved|rejected)$"
    )
    resolution_notes: str | None = None


class ClaimResponse(BaseModel):
    id: UUID
    claim_type: str
    subject: str
    body: str
    status: str
    application_id: UUID | None
    resolution_notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
