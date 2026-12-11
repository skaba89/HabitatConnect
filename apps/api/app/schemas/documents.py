from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class DocumentResponse(BaseModel):
    id: UUID
    organization_id: UUID
    doc_type: str
    title: str
    original_filename: str
    content_type: str
    size_bytes: int
    version: int
    status: str
    citizen_profile_id: UUID | None
    application_id: UUID | None
    review_notes: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentReviewRequest(BaseModel):
    status: str = Field(pattern="^(accepted|rejected|needs_resubmission)$")
    review_notes: str | None = None
