from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.notifications import Notification
from app.models.org import User
from app.schemas.notifications import NotificationCreate, NotificationResponse
from app.services.audit import write_audit
from app.services.notifications import enqueue_notification

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("/mine", response_model=list[NotificationResponse])
def my_notifications(
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces(
            "citizen",
            "instructor",
            "admin",
            "director",
            "finance_officer",
        )
    ),
) -> list[Notification]:
    return (
        db.query(Notification)
        .filter(
            Notification.organization_id == user.organization_id,
            Notification.user_id == user.id,
        )
        .order_by(Notification.created_at.desc())
        .limit(100)
        .all()
    )


@router.post("/{notification_id}/read", response_model=NotificationResponse)
def mark_read(
    notification_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces(
            "citizen",
            "instructor",
            "admin",
            "director",
            "finance_officer",
        )
    ),
) -> Notification:
    row = (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.organization_id == user.organization_id,
            Notification.user_id == user.id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Notification introuvable")
    row.is_read = True
    db.commit()
    db.refresh(row)
    return row


@router.post("/send", response_model=NotificationResponse, status_code=201)
def send_notification(
    payload: NotificationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> Notification:
    target = (
        db.query(User)
        .filter(
            User.id == payload.user_id,
            User.organization_id == user.organization_id,
        )
        .first()
    )
    if not target:
        raise HTTPException(status_code=404, detail="Destinataire introuvable")

    notif = enqueue_notification(
        db,
        organization_id=user.organization_id,
        user_id=target.id,
        title=payload.title,
        body=payload.body,
        channel=payload.channel,
        category=payload.category,
    )
    write_audit(
        db,
        action="notification.send",
        entity_type="notification",
        entity_id=notif.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"channel": payload.channel, "status": notif.status},
    )
    db.commit()
    db.refresh(notif)
    return notif
