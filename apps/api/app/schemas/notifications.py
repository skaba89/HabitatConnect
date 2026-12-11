from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class NotificationCreate(BaseModel):
    user_id: UUID
    title: str
    body: str
    channel: str = "in_app"
    category: str = "general"


class NotificationResponse(BaseModel):
    id: UUID
    channel: str
    category: str
    title: str
    body: str
    status: str
    is_read: bool
    related_entity_type: str | None
    related_entity_id: str | None
    created_at: datetime
    sent_at: datetime | None

    model_config = {"from_attributes": True}
