import json
from typing import Any
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.audit import AuditLog


def write_audit(
    db: Session,
    *,
    action: str,
    entity_type: str,
    entity_id: str | UUID | None = None,
    organization_id: UUID | None = None,
    actor_user_id: UUID | None = None,
    ip_address: str | None = None,
    details: dict[str, Any] | None = None,
) -> AuditLog:
    entry = AuditLog(
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        organization_id=organization_id,
        actor_user_id=actor_user_id,
        ip_address=ip_address,
        details=json.dumps(details, default=str) if details else None,
    )
    db.add(entry)
    return entry
