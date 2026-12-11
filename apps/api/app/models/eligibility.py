import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base
from app.models.base import OrgScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class EligibilityRuleSet(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "eligibility_rule_sets"
    __table_args__ = (
        UniqueConstraint(
            "organization_id", "code", "version", name="uq_eligibility_ruleset_version"
        ),
    )

    code: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    # JSON array of rule objects — versioned, never mutated in place once published
    rules_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class EligibilityEvaluation(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "eligibility_evaluations"

    application_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_applications.id", ondelete="CASCADE"),
        index=True,
    )
    rule_set_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("eligibility_rule_sets.id", ondelete="RESTRICT"),
        index=True,
    )
    evaluated_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    result: Mapped[str] = mapped_column(String(32), nullable=False)
    # JSON: list of {rule_code, passed, message}
    details_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    human_decision: Mapped[str | None] = mapped_column(String(32))
    human_notes: Mapped[str | None] = mapped_column(Text)
    evaluated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
