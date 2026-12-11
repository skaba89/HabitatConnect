"""Notification dispatch with pluggable adapters.

Real SMS/Email/WhatsApp require authorized connectors and credentials.
Without credentials, non in-app channels are marked as stubbed — never claimed live.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.notifications import Notification


class InAppAdapter:
    channel = "in_app"

    def send(self, notification: Notification) -> str:
        return f"in_app:{notification.id}"


class StubChannelAdapter:
    """Contractual stub for SMS / email / WhatsApp — not a live integration."""

    def __init__(self, channel: str) -> None:
        self.channel = channel

    def send(self, notification: Notification) -> str:
        return f"stub:{self.channel}:queued:{notification.id}"


ADAPTERS = {
    "in_app": InAppAdapter(),
    "email": StubChannelAdapter("email"),
    "sms": StubChannelAdapter("sms"),
    "whatsapp": StubChannelAdapter("whatsapp"),
}


def enqueue_notification(
    db: Session,
    *,
    organization_id: UUID,
    user_id: UUID,
    title: str,
    body: str,
    channel: str = "in_app",
    category: str = "general",
    related_entity_type: str | None = None,
    related_entity_id: str | None = None,
    dispatch_now: bool = True,
) -> Notification:
    if channel not in ADAPTERS:
        raise ValueError(f"Canal non supporté: {channel}")

    notif = Notification(
        organization_id=organization_id,
        user_id=user_id,
        channel=channel,
        category=category,
        title=title,
        body=body,
        status="pending",
        related_entity_type=related_entity_type,
        related_entity_id=related_entity_id,
    )
    db.add(notif)
    db.flush()

    if dispatch_now:
        adapter = ADAPTERS[channel]
        try:
            ref = adapter.send(notif)
            notif.adapter_ref = ref
            notif.status = "delivered" if channel == "in_app" else "stubbed"
            notif.sent_at = datetime.now(UTC)
            if channel != "in_app":
                # Explicit marker: not a real provider delivery
                notif.error_message = (
                    "Adaptateur stub — intégration réelle non configurée "
                    "(credentials/convention requis)."
                )
        except Exception as exc:  # noqa: BLE001 — capture adapter failures
            notif.status = "failed"
            notif.error_message = str(exc)

    return notif
